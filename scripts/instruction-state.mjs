#!/usr/bin/env node
// ConcertoAI —— 指令进度记录（instruction state）：让「上次做到哪」与「到底做完没有」落盘
//
// 【它解决的两次事故，都是一个形状】
//   ① 会话重启后没有「上次做到哪」的记录 ⇒ 我从看板重挑了一个**已被别的提交做完**的任务，
//      又做了一遍（`git diff f11c583 d2d8f15 -- CHANGELOG.md` 为空），还宣布完成。
//   ② 同一份「继续」被两个实例各执行了一遍（本轮实测：`6864772` 不是我这条命令链提交的）。
//   两次都**不报错**，只在事后对照时暴露 ⇒ 判据不能是「我读一遍觉得对了」，
//   必须是「现跑一条能证伪的命令」（`check` 子命令起子进程，只认 `exitCode === 0`）。
//
// 【它是什么 / 不是什么】
//   是：**意图与进度**的记录（`.git/concertoai-current-instruction.json`）+ 判据执行器（`check`）。
//   不是：完成证据。`status = done` 只是索引，真正的证据是 `doneCriteria` 逐条 `exit 0` 的落盘日志。
//   仍然靠自律：另一个会话可以完全不读不写这个文件（ADR-051「已知局限 ①」）。
//
// 【用法】
//   node scripts/instruction-state.mjs write --file <payload.json> [--on-conflict abandon|keep] [--skip-baseline] [--allow-untracked-targets]
//   node scripts/instruction-state.mjs check [--step <id>]
//   node scripts/instruction-state.mjs dedup [--step <id>] [--targets a,b] [--baseline <ref>] [--force] [--ttl <分钟>] [--no-save]
//   node scripts/instruction-state.mjs show [--json] [--full]
//   node scripts/instruction-state.mjs update --step <id> --status <pending|in_progress|done|skipped|superseded> [--reuse-evidence]
//   node scripts/instruction-state.mjs update --followup "<原话>" --kind criteria --check "<命令>" [--id C9] [--step <id>]
//   node scripts/instruction-state.mjs update --followup "<原话>" --kind step [--targets a,b] [--goal "<目标>"]
//   node scripts/instruction-state.mjs update --followup "<原话>" --kind note --why "<为何无需验证>"
//   node scripts/instruction-state.mjs update --adjust-steps <steps.json> --approved-by user
//   node scripts/instruction-state.mjs update --supersede-criterion <id> --by <取代者id[,..]> --reason "<原因>" --approved-by user
//   node scripts/instruction-state.mjs update --set-flag <键>=<on|off> [--by <id>]
//   node scripts/instruction-state.mjs update --set-status done|blocked|abandoned [--reason "<原因>"]
//
// 【退出码】
//   0 成功 / 1 旧 in_progress 冲突未解决 / 2 用法或校验错（含状态文件被 git 跟踪）/ 3 无记录（或记录损坏）
//   4 写盘失败 / 20 判据有 fail / 21 门槛不满足 / 22 未获用户批准 / 23 并发冲突（lastUpdated 被外部改动）
//   10 dedup 结论「已完成」（**不要重做**；刻意与 0 分开：0 = 可以接着做）
//   11 dedup 结论「记录与实际不符」（产物没变但判据不满足 ⇒ 报用户，不擅自做）
//
// 【写死在代码里的五条安全约束（docs/12 §9.2）】
//   1. 终态 `--set-status done` **重跑全部**判据，一律不复用历史 evidence；单步 `--step … --status done`
//      按 §4.5 复用「exitCode === 0 + 新鲜（≤10 分钟）+ head 一致」的 evidence，任一不成立就重跑。
//   2. 任何写操作**原子 rename**；写前比对磁盘内容是否被外部改过（改过 → exit 23，不覆盖）。
//   3. `instruction` **只允许 `write` 写入**，其它子命令/形态改它一律拒绝。
//   4. `steps` 重排/删除必须 `--approved-by user`（写 `self` 一律 exit 22）。
//   5. 状态文件**不得**被 git 跟踪：命中 `git ls-files --error-unmatch` 就拒绝写入（exit 2）。
//
// 【判据怎么表达「已入库」（2026-11-08 事故的直接对策）】
//   判据可声明 `mustBeTracked: ["scripts/x.mjs"]`；执行器除了跑 `check`，还会对每个路径
//   跑 `git ls-files --error-unmatch`，任一未命中即该判据 fail（digest 明说「未入库」）。
//   另：`write` 时若某 step 的 target 还不在版本库里、而该步判据没有任何一条声明
//   mustBeTracked 覆盖它 ⇒ **拒绝写入**（提示怎么改）。真不需要入库的，显式
//   `--allow-untracked-targets` 或在载荷里写 `allowUntrackedTargets: true`，并留痕。
//   为什么：判据只看工作区时，`status=done` 而文件是 `??` —— 换台机器 clone 下来
//   「完成」就蒸发了（`docs/09-踩坑记录/2026-11-08-done不等于入库判据漏了缴库这一步.md`）。
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// 信号行的口径与 A 层 `scripts/verify-guard.mjs` **同一套实现**（v5.6 候选 7）：
// 两处各写一份「什么算失败信号」，迟早会出现「guard 说有、摘要说没有」的分裂。
import { collectSignalLines, stripAnsi } from './lib/signal-lines.mjs';

// ── 常量 ──────────────────────────────────────────────────────

const EXIT = Object.freeze({
  OK: 0,
  CONFLICT: 1,
  USAGE: 2,
  NO_RECORD: 3,
  WRITE_FAIL: 4,
  CRITERIA_FAIL: 20,
  THRESHOLD: 21,
  NOT_APPROVED: 22,
  CONCURRENT: 23,
  // 查重专用：10 = 已完成（不是 0）。同码会让「已完成」被当成「待开工」再干一遍。
  DEDUP_DONE: 10,
  DEDUP_MISMATCH: 11,
});

const SCHEMA_VERSION = 1;
const REUSE_TTL_MS = 10 * 60 * 1000; // docs/12 §4.5：单步复用的 TTL
const DEDUP_TTL_MS = 10 * 60 * 1000; // docs/12 §5.2：轻量查重的「多久必须重查」阈值（裁决 5）
const DIGEST_MAX = 300; // 落 JSON 的摘要上限，全文进 evidence/*.log
/**
 * 失败摘要里最多带几条信号行（v5.6 候选 7 B 层）。
 *
 * 为什么是 2 而不是 8：这是**塞进 300 字摘要**的量，不是打印的量（A 层 guard 有自己的
 * 8 条窗口）。一条 vitest 失败行常 60–120 字，2 条正好够说「哪条用例 + 什么错」。
 */
const DIGEST_SIGNALS = 2;
const DEFAULT_TIMEOUT_MS = 300_000;
const TIMEOUT_EXIT_CODE = 124; // 与 coreutils timeout 同口径：超时不是 0，也不是「没跑」
const MAX_BUFFER = 10 * 1024 * 1024;

const INSTRUCTION_STATUSES = ['in_progress', 'done', 'blocked', 'abandoned'];
const STEP_STATUSES = ['pending', 'in_progress', 'done', 'skipped', 'superseded'];

/**
 * 会话级运行标志的白名单（v5.1 T1.4）。
 *
 * ## 为什么这类开关要落在这里，而不是 config
 *
 * 用户 2026-11-10 裁决：`--auto-low` **不进 config**，但要记进会话状态记录。
 * 两条约束合起来只有一个解：
 *
 * - 进 config ⇒ 写成永久默认，下次没人记得自己开过（安全开关一旦被默认打开，
 *   就再也说不清「那次是谁放的」）；
 * - 只活在进程内存 ⇒ 进程一退就归零，用户下次说「继续」时回答不了「上次到底开没开」。
 *
 * 所以落在 `.git/` 下的状态记录：**会话级、不进版本库、不跨机器**（与 ADR-051
 * 红线① 同口径）。它是「记录」不是「配置」——`show` 会显示，但**没有任何代码
 * 会因为它的值改变行为**。要改行为只能在命令行上显式传参。
 *
 * ## 为什么是白名单，不是自由键值 map
 *
 * 一旦能存任意键值，它就变成**第二个 config**，而且是没有版本、没有 schema、
 * 没有校验的那个——比 config 更糟。新增一项必须改这里 + 补用例。
 */
const SESSION_FLAG_KEYS = Object.freeze(['autoLow']);

/** 布尔型标志的取值词表（只认这些，其余报错；不做「非空即真」的猜测）。 */
const SESSION_FLAG_TRUE = Object.freeze(['on', 'true', '1', 'yes']);
const SESSION_FLAG_FALSE = Object.freeze(['off', 'false', '0', 'no']);


/**
 * 「完成」的三档口径（2026-11-08 用户裁决，见 `docs/12` §一）。
 *
 * 事故的形状是**两头都歪**：我把「未提交」说成「已完成」（偏乐观）；用户读到
 * 一堆英文告警，以为是「写入失败」（偏悲观）。两者同一个真空——**没有档位**。
 *
 *   ① 已写入（磁盘上有）     ← `check` 命令本身在测这个
 *   ② 已提交（进版本库）     ← 只有判据声明了 `mustBeTracked` 才算测过
 *   ③ 已推送（远端有）       ← **本命令不判**：本地 `origin/main` 可能过时，
 *                              拿它当证据就是「安静地给出有利结论」
 *
 * 所以每次 `check` / `--set-status done` 都**固定打印**这行，逼读的人知道边界在哪。
 */
const TIER_LINE =
  'instruction-state: 档位 —— ①已写入 + ②已提交（判据声明 mustBeTracked 时才算）已判；③已推送 **未判**（本地 origin/main 可能过时，要自己跑 git log origin/main..HEAD 复核）';

// ── 时间与路径 ────────────────────────────────────────────────

const pad = (n, w = 2) => String(Math.abs(n)).padStart(w, '0');

/** 本地时区 ISO（`2026-11-08T09:46:34+08:00`）。不用 `toISOString()`：UTC 时间戳读起来要心算。 */
function nowIso(d = new Date()) {
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${pad(Math.trunc(off / 60))}:${pad(off % 60)}`;
}

/** 文件名用紧凑时间戳（冒号在 Windows 文件名里非法）。 */
function tsToken(d = new Date()) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}-${pad(d.getMilliseconds(), 3)}`;
}

function git(args, opts = {}) {
  const r = spawnSync('git', args, { encoding: 'utf8', cwd: opts.cwd, maxBuffer: MAX_BUFFER });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
}

function repoRoot() {
  const r = git(['rev-parse', '--show-toplevel']);
  return r.ok && r.out ? r.out : process.cwd();
}

function currentHead() {
  const r = git(['rev-parse', '--short', 'HEAD']);
  return r.ok ? r.out : null;
}

/**
 * 状态目录：
 *   · 默认 `.git/`（会话级、不进版本库、不跨机器 —— ADR-051 红线①）
 *   · `CONCERTOAI_INSTRUCTION_DIR` 可改写（测试隔离用：绝不许测试碰开发者真实状态）
 */
function stateDir() {
  const override = (process.env.CONCERTOAI_INSTRUCTION_DIR ?? '').trim();
  if (override) return path.resolve(override);
  const r = git(['rev-parse', '--git-dir']);
  return path.resolve(r.ok && r.out ? r.out : '.git');
}

const statePath = () => path.join(stateDir(), 'concertoai-current-instruction.json');
const historyPath = () => path.join(stateDir(), 'concertoai-instruction-history.jsonl');
const evidenceDir = () => path.join(stateDir(), 'concertoai-instruction-evidence');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

// ── 读写（原子 + 并发检测 + 不得被 git 跟踪） ──────────────────

function readRaw() {
  try {
    return fs.readFileSync(statePath(), 'utf8');
  } catch {
    return null;
  }
}

/**
 * 读状态。三态：missing（首次运行）/ corrupt（备份后不猜）/ ok。
 * corrupt 时**不改动原文件**（只 copy 一份备份）——「损坏」不代表可以替我重写。
 */
function readState() {
  const raw = readRaw();
  if (raw === null) return { kind: 'missing' };
  try {
    return { kind: 'ok', data: JSON.parse(raw), raw };
  } catch (error) {
    let backup = null;
    try {
      backup = `${statePath()}.corrupt-${tsToken()}`;
      fs.copyFileSync(statePath(), backup);
    } catch {
      backup = null;
    }
    return { kind: 'corrupt', backup, error: error.message, raw };
  }
}

function isGitTracked(absPath) {
  const root = repoRoot();
  const rel = path.relative(root, absPath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false;
  const posix = rel.split(path.sep).join('/');
  return git(['ls-files', '--error-unmatch', '--', posix], { cwd: root }).ok;
}

/**
 * 按**仓库相对路径**判定「是否已进版本库」。
 *
 * 为什么需要这一条：`2026-11-08` 的事故里，判据只断言了「文件存在 + 测试绿」，
 * 于是 `status=done` 而 `scripts/` `tests/` 一直 `??` 未跟踪——**换台机器 clone 下来
 * 「完成」就蒸发了**。工作区绿 ≠ 交付可用，判据必须自己覆盖这一步。
 */
function isTrackedRel(relPath) {
  const root = repoRoot();
  const posix = String(relPath).split(path.sep).join('/');
  return git(['ls-files', '--error-unmatch', '--', posix], { cwd: root }).ok;
}

function fail(message, code = EXIT.USAGE) {
  console.error(`instruction-state: ${message}`);
  process.exit(code);
}

/** 原子写（tmp + rename），写前做两件事：git 跟踪检查、外部改动检查。 */
function writeState(data, loaded) {
  const target = statePath();
  if (isGitTracked(target)) {
    fail(`状态文件不得被 git 跟踪（ADR-051 红线①）：${target}`, EXIT.USAGE);
  }
  const rawNow = readRaw();
  const rawBefore = loaded && loaded.kind === 'ok' ? loaded.raw : rawNow;
  if (rawBefore !== rawNow) {
    fail('并发冲突：状态文件在本次操作期间被外部改动，已中止且未写入（重读后再决定，别覆盖别人的进度）', EXIT.CONCURRENT);
  }
  data.lastUpdated = nowIso();
  const tmp = `${target}.${process.pid}.tmp`;
  try {
    ensureDir(path.dirname(target));
    fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    fs.renameSync(tmp, target);
  } catch (error) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* 清理失败不影响主结论 */
    }
    fail(`写盘失败：${error.message}`, EXIT.WRITE_FAIL);
  }
  return data;
}

/** 历史归档（O_APPEND，追加不改写）。 */
function appendHistory(entry) {
  try {
    ensureDir(stateDir());
    fs.appendFileSync(historyPath(), `${JSON.stringify({ at: nowIso(), ...entry })}\n`, 'utf8');
  } catch (error) {
    // 进度记录写盘失败不得阻断主任务（ADR-051 红线⑦）
    console.error(`instruction-state: 警告：历史归档写盘失败（${error.message}），本次结论不受影响`);
  }
}

// ── 判据执行 ──────────────────────────────────────────────────

/**
 * 跑一条判据。**只认 `exitCode === 0` + `expectContains` 逐条命中**。
 * 超时/被杀 → `TIMEOUT_EXIT_CODE`（124），记 fail，绝不记 pass。
 */
function runCriterion(criterion, opts = {}) {
  const timeoutMs = Number(criterion.timeoutMs) > 0 ? Number(criterion.timeoutMs) : DEFAULT_TIMEOUT_MS;
  // v5.6 候选 9：只测子进程这一段（诊断读数，写进证据 header，不参与判定）
  const startedAt = Date.now();
  const r = spawnSync(criterion.check, {
    shell: true,
    cwd: opts.cwd ?? repoRoot(),
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: MAX_BUFFER,
  });
  const durationMs = Date.now() - startedAt;
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  // 判定面与摘要面同源（v5.6 候选 13）：`expectContains` 比对的是**屏幕可见文本**，颜色码
  // （`\u001b[…m`）不进比对——`digestOf` / `collectSignalLines` 早已 `stripAnsi`，这里是唯一漏的判定点
  // （2026-12-15 实测：vitest 带色输出下 plain 期望 `"Test Files  1 passed"` 恒假红，而摘要里没有颜色码）。
  // 只剥**输出侧**：`run.output` 仍是原始带色文本（证据全文原样落盘）；期望值按可见文本写
  // （期望自带颜色码不承诺命中）。
  const plainOutput = stripAnsi(output);
  const timedOut = r.status === null;
  const exitCode = timedOut ? TIMEOUT_EXIT_CODE : r.status;
  const expect = Array.isArray(criterion.expectContains) ? criterion.expectContains : [];
  const missing = expect.filter(
    (s) => typeof s === 'string' && s.length > 0 && !plainOutput.includes(s),
  );
  // 「已入库」断言：判据自己声明 mustBeTracked，执行器逐个跑 `git ls-files --error-unmatch`。
  // 执行器仍然只做一件事（起子进程、看退出码），**要不要入库由判据自己声明**——
  // 把口径硬编码进执行器，不同判据的不同要求（有的要入库、有的只要本地产物）就表达不出来了。
  const tracked = Array.isArray(criterion.mustBeTracked) ? criterion.mustBeTracked : [];
  const untracked = tracked.filter((p) => typeof p === 'string' && p.length > 0 && !isTrackedRel(p));
  const pass = !timedOut && exitCode === 0 && missing.length === 0 && untracked.length === 0;
  return {
    checkId: criterion.id,
    cmd: criterion.check,
    exitCode,
    pass,
    missing,
    untracked,
    timedOut,
    durationMs,
    output,
  };
}

/**
 * 摘要的第一行来源。
 *
 * ⚠️ `stripAnsi` 现在从 `lib/signal-lines.mjs` 导入（与 A 层同一实现）。原来的本地定义
 * 已删除——留着两份就是给「以后只改一处」埋雷。
 */
function firstNonEmptyLine(output) {
  return stripAnsi(output)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0);
}

/**
 * 落 JSON 的一行摘要。**失败时把「失败信号行」也带进来**（v5.6 候选 7 B 层）。
 *
 * ## 为什么首行不够
 *
 * 原来的实现只取「第一个非空行」。真机上 verify 的第一个非空行常是
 * `> @concertoai/cli@5.4.0 verify` 这种**与失败无关**的噪声，或者（更糟）判据自己打的
 * 那一句「退出码=1」——于是摘要里没有任何「哪条用例红了」的信息，只能去翻 3000 行日志。
 *
 * ## 三条不能破的既有约束（都有用例钉着）
 *
 * 1. ≤ `DIGEST_MAX`（300）字——**先给信号行留预算，再截首行**，反过来会把最有价值的
 *    那段截掉，得到一条「格式正确但没用」的摘要；
 * 2. 剥 ANSI（`\u001b[36m` 存进 JSON 只会让人读不了）；
 * 3. 三个既有前缀 `未入库` / `expectContains 缺` / `超时/被杀` 一字不动（用例与看板都引它们）。
 */
function digestOf(run) {
  let digest = firstNonEmptyLine(run.output) ?? '(无输出)';
  if (run.untracked.length > 0) {
    digest = `未入库：${run.untracked.join(', ')}（工作区有，但 git 里没有 ⇒ 换台机器就没了） ｜ ${digest}`;
  }
  if (run.missing.length > 0) {
    digest = `expectContains 缺 ${run.missing.map((s) => JSON.stringify(s)).join(', ')} ｜ ${digest}`;
  }
  if (run.timedOut) digest = `超时/被杀 ｜ ${digest}`;

  if (!run.pass) {
    // 去重 + 去掉已经出现在首行里的那条（否则摘要变成同一句说两遍）
    const signals = collectSignalLines(run.output, DIGEST_SIGNALS)
      .filter((line) => !digest.includes(line))
      .map((line) => (line.length > 120 ? `${line.slice(0, 120)}…` : line));
    if (signals.length > 0) {
      const SEP = ' ｜ ';
      const ELLIPSIS = '…';
      const suffix = `信号行：${signals.join(' / ')}`.slice(0, DIGEST_MAX);
      // 预算必须把**分隔符与省略号本身**算进去：本轮实测漏算 1 个字（`…`），
      // 结果末尾的 `信号行：` 被最后那句 `slice(0, DIGEST_MAX)` 切掉半句
      // ——摘要里出现 `信号行：AssertionError: expected 1 to be` 这种断头话。
      const room = DIGEST_MAX - SEP.length - suffix.length - ELLIPSIS.length;
      // 首行留 20 字以上才有「谁在说话」的价值；连这都放不下就只留信号行
      // （信号行比噪声首行值钱 —— 这条取舍写在这里，不留给读的人猜）。
      // 省略号只在**真截断时**才加，否则摘要会谎称「后面还有」。
      const head = room < 20 ? '' : digest.length > room ? `${digest.slice(0, room)}${ELLIPSIS}` : digest;
      digest = head === '' ? suffix : `${head}${SEP}${suffix}`;
    }
  }
  return digest.slice(0, DIGEST_MAX);
}

/** 全文落 evidence 日志，JSON 只留路径 + 摘要（文档 §4.2 落盘口径）。 */
function writeEvidenceLog(run, stepId) {
  const dir = evidenceDir();
  ensureDir(dir);
  const file = path.join(dir, `${stepId ?? 'instruction'}-${run.checkId}-${tsToken()}-${process.pid}.log`);
  const header = [
    `# checkId: ${run.checkId}`,
    `# stepId: ${stepId ?? '(none)'}`,
    `# cmd: ${run.cmd}`,
    `# exitCode: ${run.exitCode}`,
    `# pass: ${run.pass}`,
    `# at: ${nowIso()}`,
    // v5.6 候选 9：耗时是**诊断读数**——只写证据 header，不进 JSON 证据条目、
    // 不进 digest / pass 判定（任何断言都不许拿耗时做比较，guard 更不许因它判红判绿）。
    `# durationMs: ${run.durationMs}`,
    '# --- 以下为 stdout+stderr 全文 ---',
    '',
  ].join('\n');
  try {
    fs.writeFileSync(file, `${header}${run.output}`, 'utf8');
  } catch (error) {
    console.error(`instruction-state: 警告：证据日志写盘失败（${error.message}），JSON 仍会记录摘要`);
    return null;
  }
  const root = repoRoot();
  const rel = path.relative(root, file);
  return rel && !rel.startsWith('..') ? rel.split(path.sep).join('/') : file;
}

/**
 * 落盘证据，并把路径**挂在 run 上**（v5.6 候选 7 B 层）。
 *
 * 为什么挂在 run 上：四处失败打印（`check` / `dedup` / 步进 done / 终态 done）手里
 * 只有 `run`，没有 entry。要么四处各写一遍「按 checkId 去 data.evidence 里倒查」，
 * 要么在这里一次性挂上——后者只有一处真相。
 */
function recordEvidence(run, stepId, extra = {}) {
  const entry = evidenceEntry(run, stepId, extra);
  run.logPath = entry.logPath;
  return entry;
}

/**
 * 失败时屏上多打一行「证据全文在哪」。
 *
 * 摘要被 300 字上限卡着，真正的原因（栈、上下文）常在日志更下面；只给摘要不给路径，
 * 读的人得自己去 `.git/concertoai-instruction-evidence/` 里翻文件名猜时间戳。
 */
function printEvidenceHint(run, log = console.log) {
  if (run.pass) return;
  const where = run.logPath ?? '(证据日志写盘失败，只有摘要)';
  log(`  证据全文：${where}`);
}

function evidenceEntry(run, stepId, extra = {}) {
  return {
    checkId: run.checkId,
    stepId: stepId ?? null,
    cmd: run.cmd,
    exitCode: run.exitCode,
    digest: digestOf(run),
    logPath: writeEvidenceLog(run, stepId),
    at: nowIso(),
    by: 'self',
    head: currentHead(),
    reused: false,
    ...extra,
  };
}

// ── 记录操作小工具 ────────────────────────────────────────────

function requireRecord() {
  const loaded = readState();
  if (loaded.kind === 'missing') {
    fail('无记录：没有找到指令状态（首次运行属正常；先 write 一条，或按 docs/12 §5.1 手工查重后问我做到哪）', EXIT.NO_RECORD);
  }
  if (loaded.kind === 'corrupt') {
    fail(
      `记录损坏（JSON 解析失败：${loaded.error}）；已备份到 ${loaded.backup ?? '(备份失败)'}，原文件未改动。不猜、不覆盖。`,
      EXIT.NO_RECORD,
    );
  }
  return loaded;
}

const criteriaById = (data) => new Map((data.doneCriteria ?? []).map((c) => [c.id, c]));

/**
 * 有效判据 = 没被 superseded 的那些（判据作废后仍留在 doneCriteria 里作历史，但不参与判定）。
 *
 * 【为什么必须是**唯一**来源，而不是每个入口各写一遍】
 *   这条过滤器一度只接在 `check` 与 `--set-status done` 两个入口上，`--step … --status done`
 *   与 `dedup` 漏了，于是功能**半失效**：作废掉一条期望值写错的判据后 `check` 是 9 PASS，
 *   但推步进照样跑那条已作废的判据 ⇒ 整条指令「写对了却永远推不动」。实测撞见：
 *   `update --step 1 --status done` ⇒ `FAIL V1 ｜ expectContains 缺 "zh 键数=26"`。
 *   「要过滤的地方有几处」只能有一个答案来源，故收敛成下面两个函数；
 *   新增任何「跑判据」的入口都必须从这里取。
 */
const activeCriteria = (data) => (data.doneCriteria ?? []).filter((c) => c.status !== 'superseded');

/** 按 id 列表取判据并剔除已 superseded 的（未知 id 静默丢弃，与原先 `filter(Boolean)` 同口径）。 */
function activeCriteriaById(data, ids) {
  const map = criteriaById(data);
  return (ids ?? []).map((cid) => map.get(cid)).filter((c) => Boolean(c) && c.status !== 'superseded');
}

function latestEvidence(data, checkId) {
  const pool = [
    ...(data.evidence ?? []),
    ...(data.steps ?? []).flatMap((s) => (s.evidence ?? []).map((e) => ({ ...e, stepId: e.stepId ?? s.id }))),
  ].filter((e) => e && e.checkId === checkId);
  if (pool.length === 0) return null;
  return pool.sort((a, b) => new Date(b.at ?? 0).getTime() - new Date(a.at ?? 0).getTime())[0];
}

const ageMs = (at) => Date.now() - new Date(at ?? 0).getTime();

function nextPendingStepId(steps) {
  const next = (steps ?? []).find((s) => s.status === 'pending' || s.status === 'in_progress');
  return next ? next.id : null;
}

// ── 参数解析 ──────────────────────────────────────────────────

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      opts._.push(token);
      continue;
    }
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) {
      opts[key] = true;
    } else {
      opts[key] = next;
      i += 1;
    }
  }
  return opts;
}

function readJsonFile(file, what) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    fail(`读不到${what}：${file}（${error.message}）`);
  }
  try {
    return JSON.parse(raw);
  } catch (error) {
    fail(`${what}不是合法 JSON：${file}（${error.message}）`);
  }
}

// ── 校验 ──────────────────────────────────────────────────────

/**
 * `mustBeTracked` 的**唯一**类型口径（载荷 `write` 与命令行 `update --followup` 共用）。
 *
 * 【为什么必须抽出来，而不是各写一遍】
 *   同一件事有两个入口就有两种写法，也就有两种悄悄不一致的机会——`--followup --kind criteria`
 *   当初漏掉 `mustBeTracked` 正是这个形状的后果（构造判据的那一行手抄了四个键）。抽成一个函数后，
 *   新增入口**无法**写第二套口径，错误文案也只有一份（既有用例钉着它）。
 */
function assertMustBeTracked(cid, value) {
  if (!Array.isArray(value) || value.some((p) => typeof p !== 'string' || !p.trim())) {
    fail(`判据 ${cid} 的 mustBeTracked 必须是非空字符串数组（仓库相对路径）`);
  }
}

function validateCriteria(criteria) {
  if (!Array.isArray(criteria) || criteria.length === 0) {
    fail('doneCriteria 必须是非空数组（没有判据就无法机械判定 done —— 拒绝恒绿空转）');
  }
  const seen = new Set();
  for (const c of criteria) {
    if (!c || typeof c.id !== 'string' || !c.id) fail('doneCriteria 每条必须有字符串 id');
    if (seen.has(c.id)) fail(`doneCriteria 判据 id 重复：${c.id}`);
    seen.add(c.id);
    if (typeof c.check !== 'string' || !c.check.trim()) fail(`判据 ${c.id} 缺少 check 命令`);
    if (c.expectContains !== undefined && !Array.isArray(c.expectContains)) {
      fail(`判据 ${c.id} 的 expectContains 必须是字符串数组（desc 里的自然语言不算判据）`);
    }
    if (c.desc !== undefined && typeof c.desc !== 'string') fail(`判据 ${c.id} 的 desc 必须是字符串`);
    if (c.mustBeTracked !== undefined) assertMustBeTracked(c.id, c.mustBeTracked);
  }
  return criteria;
}

function validateSteps(steps, criteria) {
  if (!Array.isArray(steps) || steps.length === 0) fail('steps 必须是非空数组');
  const ids = new Set();
  for (const s of steps) {
    if (!s || !Number.isInteger(s.id)) fail('steps 每步必须有整数 id');
    if (ids.has(s.id)) fail(`steps 步骤 id 重复：${s.id}`);
    ids.add(s.id);
    if (typeof s.goal !== 'string' || !s.goal.trim()) fail(`步骤 ${s.id} 缺少 goal`);
    if (s.targets !== undefined && !Array.isArray(s.targets)) fail(`步骤 ${s.id} 的 targets 必须是数组`);
    for (const cid of s.criteria ?? []) {
      if (!criteria.has(cid)) fail(`步骤 ${s.id} 引用了不存在的判据：${cid}`);
    }
    if (s.status !== undefined && !STEP_STATUSES.includes(s.status)) {
      fail(`步骤 ${s.id} 的 status 非法：${s.status}（允许 ${STEP_STATUSES.join(' / ')}）`);
    }
  }
  return steps;
}

const normRel = (p) => String(p).trim().split(path.sep).join('/').replace(/^\.\//, '');

/**
 * 只判「看起来是文件」的 target（有扩展名、不以 `/` 结尾）。
 * 目录类 target（`docs/`、`src/`）不在本检查范围：目录是否入库由其中文件决定，
 * 对目录做 `git ls-files --error-unmatch` 只会得到无意义的否定。这条边界要写清，
 * 否则「过滤掉一切」的实现也能让护栏看起来全绿。
 */
function looksLikeFile(relPath) {
  const p = normRel(relPath);
  if (!p || p.endsWith('/')) return false;
  return /\.[A-Za-z0-9]+$/.test(path.posix.basename(p));
}

/**
 * 找出「target 还没入库、而该步判据没有任何一条声明 mustBeTracked 覆盖它」的组合。
 *
 * 这是把 `2026-11-08` 那条踩坑（判据说 done、产物没入库）从文档条款变成**可执行断言**：
 * 光写「凡新增文件类判据必须断言已入库」只是纪律，纪律靠自觉；这条让它**写不出来**。
 */
function findUntrackedTargetsWithoutGuard(steps, criteria) {
  const map = new Map(criteria.map((c) => [c.id, c]));
  const out = [];
  for (const step of steps) {
    const guarded = new Set(
      (step.criteria ?? []).flatMap((cid) => map.get(cid)?.mustBeTracked ?? []).map((p) => normRel(p)),
    );
    for (const target of step.targets ?? []) {
      if (!looksLikeFile(target)) continue;
      if (guarded.has(normRel(target))) continue;
      if (isTrackedRel(target)) continue;
      out.push({ stepId: step.id, target, criteria: step.criteria ?? [] });
    }
  }
  return out;
}

// ── write ─────────────────────────────────────────────────────

function conflictPrompt(data) {
  const steps = data.steps ?? [];
  const doneSteps = steps.filter((s) => s.status === 'done');
  const lines = [
    '上一条指令还没到 done：',
    `  指令：${String(data.instruction ?? '').slice(0, 60)}`,
    `  进度：第 ${data.currentStep ?? '?'} / ${steps.length} 步（currentStep=${data.currentStep ?? 'null'}，已完成 ${doneSteps.length} 步）`,
    `  最后更新：${data.lastUpdated ?? '(未知)'}`,
    '',
    '选一个（脚本不会替你选）：',
    '  ① 继续它 —— 保持现状，新指令先别写（本命令不加 --on-conflict 即是这个行为，文件未改动）',
    '  ② 放弃它 —— 旧记录标 abandoned 归档后写新指令：加 --on-conflict abandon',
    '  ③ 先看它卡在哪 —— 读记录：node -e "console.log(require(\'fs\').readFileSync(\'.git/concertoai-current-instruction.json\',\'utf8\'))"',
  ];
  console.error(lines.join('\n'));
}

/**
 * `doneProof` 的摘要（v5.6 候选 12）：归档一条 `done` 记录时一并留下「怎么收的尾」。
 *
 * 只留四点（`at` / `head` / `reason` / `tiers`），不含逐条判据的 digest：
 * history.jsonl 是「每次覆盖追加一行」的日志，整段 doneProof 会让它迅速膨胀；
 * 逐条判据的证据在 `.git/concertoai-instruction-evidence/*.log` 里（不制造第二个真相源）。
 */
function doneProofDigest(dp) {
  if (dp === null || typeof dp !== 'object') return null;
  return {
    at: dp.at ?? null,
    head: dp.head ?? null,
    reason: dp.reason ?? null,
    tiers: dp.tiers ?? null,
  };
}

function measureBaseline(criteria) {
  const state = { measuredAt: nowIso(), note: '写入时实测一遍全部判据：非恒绿空转的自证（docs/12 §9.1）' };
  for (const c of criteria) {
    const run = runCriterion(c);
    state[c.id] = run.pass ? 'GREEN' : 'RED';
    console.error(`instruction-state: baseline ${c.id} = ${run.pass ? 'GREEN' : 'RED'} ｜ ${digestOf(run)}`);
  }
  return state;
}

function cmdWrite(opts) {
  if (!opts.file) fail('write 需要 --file <payload.json>');
  const payload = readJsonFile(opts.file, '指令载荷');
  if (typeof payload.instruction !== 'string' || !payload.instruction.trim()) {
    fail('载荷缺少 instruction（用户原话，唯一锚点，禁止摘要化）');
  }
  const criteria = validateCriteria(payload.doneCriteria);
  const criteriaMap = criteriaById({ doneCriteria: criteria });
  const steps = validateSteps(payload.steps, criteriaMap);
  const untrackedAck = Boolean(opts['allow-untracked-targets']) || payload.allowUntrackedTargets === true;
  const uncovered = findUntrackedTargetsWithoutGuard(steps, criteria);
  if (uncovered.length > 0 && !untrackedAck) {
    const detail = uncovered.map((u) => `  步骤 ${u.stepId} 的 target「${u.target}」尚未入库，而该步判据（${u.criteria.join(', ') || '无'}）没有声明 mustBeTracked 覆盖它`).join('\n');
    fail(
      [
        '判据漏了「已入库」这一步（2026-11-08 事故的直接对策）：',
        detail,
        '',
        '二选一：',
        '  ① 在相关判据里加 mustBeTracked（推荐）：{"id":"C2","check":"...","mustBeTracked":["scripts/x.mjs"]}',
        '  ② 确认这些文件本来就不该入库，显式声明：加 --allow-untracked-targets 或在载荷里写 allowUntrackedTargets:true',
        '',
        '为什么不能默认放行：判据只看工作区时，status=done 而文件是 ?? 未跟踪 —— 换台机器 clone 下来「完成」就蒸发了。',
      ].join('\n'),
    );
  }

  const loaded = readState();
  if (loaded.kind === 'corrupt') {
    fail(`记录损坏，先人工处理（已备份 ${loaded.backup ?? '(备份失败)'}），不覆盖`, EXIT.CONFLICT);
  }
  if (loaded.kind === 'ok') {
    const prev = loaded.data;
    const prevStatus = prev.status;
    if (prevStatus === 'in_progress') {
      // 旧 in_progress 未结：不静默覆盖（docs/12 §3.3）——先报三选一，选 ② 才归档。
      if (opts['on-conflict'] !== 'abandon') {
        conflictPrompt(prev);
        process.exit(EXIT.CONFLICT);
      }
      appendHistory({
        kind: 'instruction-archived',
        reason: 'write --on-conflict abandon：用户选择放弃旧 in_progress',
        instruction: prev.instruction,
        status: 'abandoned',
        currentStep: prev.currentStep ?? null,
        lastUpdated: prev.lastUpdated ?? null,
      });
    } else {
      // ── v5.6 候选 12（用户裁决取向 ①）：`done` / `blocked` / `abandoned` 也是历史 ──
      //
      // 原先这里只在 `status === 'in_progress'` 时归档 ⇒ 覆盖一条 `done` 记录时上一份
      // 记录（含 `doneProof`）无条件消失、history.jsonl 里查不到（2026-12-14 实测：
      // 候选 11 的 done 记录被候选 5 的 write 覆盖后，历史里没有这一笔）。
      //
      // 三条口径（用户裁决）：
      //   ① 不论 status 都先归档再覆盖——不问、不 exit（`done` 不是「冲突」，
      //      也不是「被放弃的」；把它做成要 `--on-conflict abandon` 是语义错位）；
      //   ② `kind` **复用 `instruction-archived`**（不新造 kind）：靠 `status` 区分
      //      「被放弃的 in_progress」与「已收尾被覆盖的 done」；
      //   ③ `status` 取**旧记录真实值**——不能沿用上面那条写死的 `'abandoned'`
      //      （把 done 记成 abandoned 是假话）。
      appendHistory({
        kind: 'instruction-archived',
        reason: `write 覆盖旧记录（status=${prevStatus}）自动归档（v5.6 候选 12）`,
        instruction: prev.instruction,
        status: prevStatus,
        currentStep: prev.currentStep ?? null,
        lastUpdated: prev.lastUpdated ?? null,
        // done 记录附 doneProof 摘要（只留 at/head/reason/tiers：逐条判据证据另有
        // `.git/concertoai-instruction-evidence/*.log`，不制造第二个真相源）；
        ...(prevStatus === 'done' ? { doneProof: doneProofDigest(prev.doneProof) } : {}),
        ...(prevStatus === 'blocked' && prev.blockedReason
          ? { blockedReason: prev.blockedReason }
          : {}),
      });
    }
  }

  const data = {
    schemaVersion: SCHEMA_VERSION,
    writtenBy: opts.by ?? process.env.CONCERTOAI_AGENT ?? 'unmarked',
    instruction: payload.instruction,
    instructionRaw: payload.instructionRaw ?? payload.instruction,
    receivedAt: nowIso(),
    baselineHead: opts['baseline-head'] ?? currentHead(),
    status: 'in_progress',
    doneCriteria: criteria.map((c) => ({
      id: c.id,
      desc: c.desc ?? '',
      check: c.check,
      expectContains: c.expectContains ?? [],
      mustBeTracked: c.mustBeTracked ?? [],
      ...(c.timeoutMs ? { timeoutMs: c.timeoutMs } : {}),
      covers: c.covers ?? [],
    })),
    steps: steps.map((s) => ({
      id: s.id,
      goal: s.goal,
      targets: s.targets ?? [],
      criteria: s.criteria ?? [],
      status: s.status ?? 'pending',
      evidence: [],
      dedup: null,
    })),
    currentStep: null,
    followUps: [],
    evidence: [],
    revisions: [],
    doneProof: null,
    blockedReason: null,
    /**
     * 会话级运行标志（v5.1 T1.4，见 SESSION_FLAG_KEYS 注释）。
     *
     * 初始为空对象而不是省略：字段本身要「在脸上」，否则后人读 JSON 时看不出
     * 这里本来就有个位置可以放会话开关，只好又去加一个 config 项。
     */
    sessionFlags: {},
    // 留痕：本轮是否显式放行了「未入库 target」（放行也必须能事后查出来）
    untrackedTargetsAck: untrackedAck,
    baselineCriteriaState: opts['skip-baseline']
      ? { skipped: true, reason: '--skip-baseline：本轮未实测基线（仅限脚本自举/测试用）' }
      : measureBaseline(criteria),
    notes: payload.notes ?? [],
  };
  data.currentStep = nextPendingStepId(data.steps);
  writeState(data, loaded);
  console.log(`instruction-state: 已写入 ${statePath()}（判据 ${criteria.length} 条 / 步骤 ${steps.length} 个 / currentStep=${data.currentStep}）`);
  process.exit(EXIT.OK);
}

// ── check ─────────────────────────────────────────────────────

function cmdCheck(opts) {
  const loaded = requireRecord();
  const data = loaded.data;
  // 只跑**有效**判据：已标 superseded 的不再执行（它们保留在 doneCriteria 里作历史，
  // 由 `--supersede-criterion` 追加 supersededBy/原因/批准人 —— 见该函数头注释）。
  const skipped = (data.doneCriteria ?? []).filter((c) => c.status === 'superseded');
  const all = activeCriteria(data);
  let targets = all;
  let stepId = null;
  if (opts.step !== undefined) {
    const step = (data.steps ?? []).find((s) => String(s.id) === String(opts.step));
    if (!step) fail(`没有这个步骤：${opts.step}`);
    stepId = step.id;
    // 有效判据只从 `activeCriteriaById` 取（唯一来源，见该函数注释）
    targets = activeCriteriaById(data, step.criteria);
    if (targets.length === 0) fail(`步骤 ${step.id} 没有关联判据，check 无事可做（这不等于通过）`);
  }
  if (targets.length === 0) {
    fail('没有任何有效判据（全被 superseded 了）—— 这不等于通过（恒绿防护）', EXIT.THRESHOLD);
  }

  const runs = targets.map((c) => runCriterion(c));
  data.evidence = data.evidence ?? [];
  for (const run of runs) data.evidence.push(recordEvidence(run, stepId));
  writeState(data, loaded);

  for (const run of runs) {
    console.log(`${run.pass ? 'PASS' : 'FAIL'} ${run.checkId} ｜ exit=${run.exitCode} ｜ ${digestOf(run)}`);
    printEvidenceHint(run);
  }
  // 跳过的必须**写在脸上**：否则「12 条判据全 PASS」这个读数会被读成「契约里每一条都过了」
  for (const c of skipped) {
    console.log(
      `SKIP ${c.id} ｜ superseded，被 ${(c.supersededBy ?? []).join(', ') || '(未记)'} 取代（原判据保留作历史，不执行）`,
    );
  }
  // 固定尾行：防止把「判据全绿」误读成「已查重」（查重是 dedup 子命令，它看 git 产物）
  console.log('instruction-state: 本命令只判定判据，不等于查重（查重请用 dedup 子命令）');
  console.log(TIER_LINE);
  process.exit(runs.every((r) => r.pass) ? EXIT.OK : EXIT.CRITERIA_FAIL);
}

// ── show：人读摘要（docs/12 §9.1「有第二个读状态的人时」） ──────
//
// 【它是只读的，且必须明说自己不是证据】
//   `show` 只把 JSON 摆成人能读的样子：命令、步、证据、查重结论、未决事项。
//   但它**不跑任何判据** —— 所以 `status=done` 在 show 里也只是一个字段，
//   不是「已完成」的证明（docs/12 §十 局限 3：JSON 的 done 是索引不是证据）。
//   为了不让读的人误读，摘要末尾固定打印一行 `SHOW_NOT_PROOF`，与 check/dedup
//   的 `TIER_LINE` 同一个用意：把「这条命令没证明什么」写在脸上。
//
//   `--json` 给机器读（第二个会话 / 脚本），`--full` 才展开全部 evidence
//   （默认只显示每步最近 1 条 + 计数，避免刷屏——AGENTS 边缘路径「输出超长」）。

const SHOW_NOT_PROOF =
  'instruction-state: show 只回显记录，**没有跑任何判据** —— status/verdict 是索引，不是证据；要判「到底做完没有」请用 dedup（查重）或 check（判据）';

const fmtTime = (iso) => (typeof iso === 'string' && iso.length >= 16 ? iso.slice(0, 16).replace('T', ' ') : '(未知)');

function summarizeEvidence(e) {
  const flag = e.reused ? ' [复用]' : '';
  return `${e.checkId} exit=${e.exitCode}${flag} ${fmtTime(e.at)} ｜ ${String(e.digest ?? '').slice(0, 120)}`;
}

function cmdShow(opts) {
  const loaded = readState();
  if (loaded.kind === 'missing') {
    fail('无记录：还没有指令状态（首次运行属正常）。可从 dedup 起步：node scripts/instruction-state.mjs dedup --targets <路径>', EXIT.NO_RECORD);
  }
  if (loaded.kind === 'corrupt') {
    fail(
      `记录损坏（${loaded.error}）；已备份到 ${loaded.backup ?? '(备份失败)'}，原文件未改动。不猜、不覆盖 —— 人工处理后再看`,
      EXIT.NO_RECORD,
    );
  }
  const data = loaded.data;

  // 机器可读出口：原样输出，不做摘要（摘要会丢字段，第二个会话需要完整记录）
  if (opts.json) {
    console.log(JSON.stringify(data, null, 2));
    process.exit(EXIT.OK);
  }

  const steps = data.steps ?? [];
  const doneSteps = steps.filter((s) => s.status === 'done');
  const o = [];
  o.push(`指令：${String(data.instruction ?? '').slice(0, 200)}${String(data.instruction ?? '').length > 200 ? '…（原文见 --json）' : ''}`);
  o.push(`状态：${data.status ?? '(未知)'} ｜ 进度：${doneSteps.length}/${steps.length} 步完成 ｜ currentStep=${data.currentStep ?? 'null'}`);
  o.push(`收到：${fmtTime(data.receivedAt)} ｜ 基线：${data.baselineHead ?? '(未知)'} ｜ 当前 HEAD：${currentHead() ?? '(未知)'}`);
  if (data.writtenBy) o.push(`写入者：${data.writtenBy}`);

  if (data.blockedReason) o.push(`卡住原因：${data.blockedReason}`);

  /**
   * 会话级标志（v5.1 T1.4）：显示在这里的意义是「下次说『继续』时能看见上次开没开」。
   *
   * 空对象不打印——状态记录每行都要值得读，一个永远为空的「会话标志：（无）」
   * 只会让人练成略过这一行的习惯。
   */
  const flagEntries = Object.entries(data.sessionFlags ?? {});
  if (flagEntries.length > 0) {
    const text = flagEntries
      .map(([k, v]) => `${k}=${v?.value ? 'on' : 'off'}${v?.at ? `（${fmtTime(v.at)} 设${v?.by ? ` by ${v.by}` : ''}）` : ''}`)
      .join(' ｜ ');
    o.push(`会话标志：${text}`);
  }

  if (data.doneProof) {
    const tiers = data.doneProof.tiers ?? {};
    o.push(
      `doneProof：${fmtTime(data.doneProof.at)} head=${data.doneProof.head ?? '?'} ｜ ①${tiers.written ?? '?'} ②${tiers.committed ?? '?'} ③${tiers.pushed ?? '?'}`,
    );
  }

  o.push('');
  o.push('判据：');
  const stepCriteria = new Set(steps.flatMap((s) => s.criteria ?? []));
  for (const c of data.doneCriteria ?? []) {
    const latest = latestEvidence(data, c.id);
    const idle = stepCriteria.has(c.id) ? '' : '（未挂任何步骤）';
    // 被取代的判据必须**显式标出来**并说明被谁取代：否则 show 里它仍是一行
    // 「PASS/FAIL/未验证」，读的人会以为它还在判。原判据保留是**有意的历史**，
    // 但历史不能长得像现状。
    if (c.status === 'superseded') {
      const by = (c.supersededBy ?? []).join(', ') || '(未记取代者)';
      o.push(
        `  ${c.id} 🔁 SUPERSEDED（被 ${by} 取代，不参与判定）｜ ${String(c.desc ?? '').slice(0, 60)}`,
      );
      if (c.supersedeReason) o.push(`      · 理由：${String(c.supersedeReason).slice(0, 160)}`);
      continue;
    }
    o.push(`  ${c.id} ${latest ? (latest.exitCode === 0 ? 'PASS' : `FAIL(exit=${latest.exitCode})`) : '未验证'} ${fmtTime(latest?.at)} ｜ ${String(c.desc ?? '').slice(0, 80)}${idle}`);
  }

  o.push('');
  o.push('步骤：');
  for (const s of steps) {
    const mark = { done: '✅', in_progress: '🔵', pending: '⬜', skipped: '⏭', superseded: '🔁' }[s.status] ?? '?';
    const crit = (s.criteria ?? []).join(',') || '无判据';
    const dedup = s.dedup ? ` 查重=${s.dedup.verdict}@${fmtTime(s.dedup.checkedAt)}` : '';
    o.push(`  ${mark} #${s.id} ${String(s.goal ?? '').slice(0, 70)}（判据 ${crit}${dedup}）`);
    // 证据有**两处**：`steps[].evidence`（update --step 追加）与顶层 `data.evidence`
    // 里带 `stepId` 的记录（check / check --step / 终态追加）。只看前者会漏掉
    // 「刚跑过 check --step 却显示未验证」——2026-11-10 由用例抓出。
    // 合并后按 `at` 排序，保证「最近 1 条」真的是最近那条。
    const ev = [
      ...(s.evidence ?? []).map((e) => ({ ...e, stepId: e.stepId ?? s.id })),
      ...(data.evidence ?? []).filter((e) => String(e.stepId) === String(s.id)),
    ].sort((a, b) => new Date(a.at ?? 0).getTime() - new Date(b.at ?? 0).getTime());
    const showEv = opts.full ? ev : ev.slice(-1);
    for (const e of showEv) o.push(`      · ${summarizeEvidence(e)}`);
    if (!opts.full && ev.length > 1) o.push(`      · …另有 ${ev.length - 1} 条证据（--full 展开）`);
  }

  const topDedup = data.dedup;
  if (topDedup) {
    o.push('');
    o.push(
      `最近查重（整条指令）：${topDedup.verdict} @${fmtTime(topDedup.checkedAt)} ｜ 基线=${topDedup.baseline ?? '?'} ｜ 产物变更 ${(topDedup.changedFiles ?? []).length} 个 / 期间提交 ${(topDedup.newCommits ?? []).length} 个${topDedup.verdictSource === 'reused' ? '（结论沿用上次）' : ''}`,
    );
  }

  const pending = data.pendingDecisions ?? [];
  if (pending.length > 0) {
    o.push('');
    o.push('未决事项（等用户裁决）：');
    for (const d of pending) o.push(`  ${d.id} ${String(d.text ?? '').slice(0, 70)}${d.mySuggestion ? ` ｜ 我的建议：${d.mySuggestion}` : ''}`);
  }

  const followUps = data.followUps ?? [];
  if (followUps.length > 0) {
    o.push('');
    o.push('中途补充（followUps）：');
    for (const f of followUps) o.push(`  ${f.id} [${f.kind ?? '?'}/${f.status ?? '?'}] ${String(f.text ?? '').slice(0, 70)}`);
  }

  o.push('');
  o.push(SHOW_NOT_PROOF);
  console.log(o.join('\n'));
  process.exit(EXIT.OK);
}

// ── dedup：查重（docs/12 §5.1 开工第一道 / §5.2 每步第二道） ────
//
// 【为什么它比状态文件硬】
//   另一个会话可以完全不读不写这个 JSON（ADR-051 局限①），但它**没法不留下提交**。
//   所以「这件事到底有没有被做完」只认产物 + 判据，「产物变没变」只认 git。
//   JSON 只省掉「我自己」的重复劳动；dedup 才是那道硬防线。
//
// 【四格矩阵（docs/12 §5.1）——不只看 diff 空不空，还要逐条跑判据】
//   | 产物 diff | 判据 | verdict  | 怎么办 |
//   | 空        | 全绿 | done     | 不要重做（exit 10） |
//   | 空        | 有红 | mismatch | 记录与实际不符 ⇒ 报用户，别动手（exit 11） |
//   | 非空      | 全绿 | done     | 别人用别的实现做完了，不要重做（exit 10） |
//   | 非空      | 有红 | not-done | 部分完成，从红的那条接着做（exit 0） |
//
// 【为什么不只看 diff】`git diff` 非空 ≠ 没过关（别人可能用别的实现满足判据）；
//   `git diff` 空 ≠ 一定过（产物可能被回退）。**只有判据 exit 0 才是证据。**

const DEDUP_VERDICT_NOTE = Object.freeze({
  done: '已完成 —— 不要重做（矩阵：判据全绿）。收尾仍要走 update --set-status done（终态重跑全部判据，不复用）',
  'not-done': '未完成 —— 部分产物已在，从 FAIL 的那条判据接着做（不要从头再来）',
  mismatch: '记录与实际不符 —— 产物自基线以来没变化，判据却不满足；先别动手，把这条报给用户（docs/12 §5.1 第 2 格）',
  'changes-only': '只报了产物变更 —— 本次没有判据可跑（无记录 / 未指定范围）⇒ **这既不是完成，也不是未完成**',
});

function refExists(ref) {
  if (!ref) return false;
  const r = git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
  return r.ok && Boolean(r.out);
}

/**
 * 基线：显式 `--baseline` → 记录里的 `baselineHead` → `HEAD~3` → （提交不足时）首个提交。
 * `--baseline` 给错**不静默换**：悄悄换一个更近的基线，diff 会更空 —— 那正是
 * 「安静地给出有利结论」的形态（docs/12 §一）。
 */
function pickBaseline(explicit, data) {
  if (typeof explicit === 'string' && explicit.trim()) {
    const ref = explicit.trim();
    if (!refExists(ref)) {
      fail(`--baseline 不是有效提交：${ref}（拒绝静默换基线：换近了 diff 会更空，等于安静地给出有利结论）`);
    }
    return { ref, source: '--baseline' };
  }
  const candidates = [
    data?.baselineHead ? { ref: data.baselineHead, source: 'record.baselineHead' } : null,
    { ref: 'HEAD~3', source: 'HEAD~3（无记录时的默认，docs/12 §5.1）' },
    { ref: 'HEAD', source: 'HEAD（提交数不足 4）' },
  ].filter(Boolean);
  for (const c of candidates) if (refExists(c.ref)) return c;
  const first = git(['rev-list', '--max-parents=0', 'HEAD']);
  if (first.ok && first.out) return { ref: first.out.split('\n').pop().trim(), source: '首个提交' };
  return null;
}

const dedupPathArgs = (targets) => {
  const list = (targets ?? []).filter((t) => typeof t === 'string' && t.trim());
  return list.length > 0 ? ['--', ...list] : [];
};

const splitLines = (s) =>
  String(s ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

/** 三样都取：提交级 diff（矩阵用）、期间提交（人读）、工作区状态（未提交的产物也是产物）。 */
function dedupChangeSet(baselineRef, targets) {
  const range = `${baselineRef}..HEAD`;
  const args = dedupPathArgs(targets);
  const diff = git(['diff', '--name-only', range, ...args]);
  const log = git(['log', '--format=%h|%ad|%s', '--date=iso', range, ...args]);
  const status = git(['status', '--porcelain', ...args]);
  return {
    changedFiles: splitLines(diff.out),
    commits: splitLines(log.out),
    worktree: splitLines(status.out),
  };
}

function cmdDedup(opts) {
  if (!git(['rev-parse', '--show-toplevel']).ok) {
    fail('dedup 需要 git 仓库（查重的唯一依据是提交与 diff，没有 git 就只能靠猜）');
  }
  const loaded = readState();
  if (loaded.kind === 'corrupt') {
    fail(`记录损坏（${loaded.error}），已备份 ${loaded.backup ?? '(备份失败)'}；不猜、不覆盖`, EXIT.NO_RECORD);
  }
  const data = loaded.kind === 'ok' ? loaded.data : null;

  // ── 范围：--step 优先，其次 --targets，最后取整条指令的全部 targets ──
  let step = null;
  let targets = [];
  let criteriaIds = null;
  if (opts.step !== undefined) {
    if (!data) fail('无记录：--step 需要状态记录（只查某段路径请用 --targets a,b）', EXIT.NO_RECORD);
    step = (data.steps ?? []).find((s) => String(s.id) === String(opts.step));
    if (!step) fail(`没有这个步骤：${opts.step}`);
    targets = step.targets ?? [];
    criteriaIds = step.criteria ?? [];
    if (criteriaIds.length === 0) {
      fail(
        `步骤 ${step.id} 没有关联判据 ⇒ dedup 无法判定「是否已被做完」（「没判据」不等于「未完成」，先补判据）`,
        EXIT.THRESHOLD,
      );
    }
  } else if (typeof opts.targets === 'string') {
    targets = opts.targets
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  } else if (data) {
    targets = [...new Set((data.steps ?? []).flatMap((s) => s.targets ?? []))];
  }

  const baseline = pickBaseline(typeof opts.baseline === 'string' ? opts.baseline : null, data);
  if (!baseline) fail('找不到可用基线：这个仓库还没有任何提交', EXIT.USAGE);
  const { changedFiles, commits, worktree } = dedupChangeSet(baseline.ref, targets);
  const head = currentHead();

  // 判据范围与 check / `--step --status done` / `--set-status done` **同源**：已作废的判据
  // 不参与判定。漏了这一处，dedup 会拿一条「期望值写错、永远红」的旧判据判出 not-done，
  // 把「已完成」报成「没做完」—— 与「把没做报成做完」同一种错，只是方向相反。
  const spec = data
    ? criteriaIds === null
      ? activeCriteria(data)
      : activeCriteriaById(data, criteriaIds)
    : [];

  // ── 轻量查重（§5.2）：HEAD 没变 + 无新增提交 + 距上次查重不超阈值 ⇒ 沿用上次结论，不跑判据 ──
  const prev = step ? (step.dedup ?? null) : (data?.dedup ?? null);
  const ttlMs = Number(opts.ttl) > 0 ? Number(opts.ttl) * 60_000 : DEDUP_TTL_MS;
  const canReuse = Boolean(
    prev?.verdict &&
      prev.logHead &&
      prev.logHead === head &&
      ageMs(prev.checkedAt) <= ttlMs &&
      commits.length === 0 &&
      changedFiles.length === 0 &&
      !opts.force,
  );

  let verdict;
  let verdictSource = 'measured';
  let runs = [];
  let criteriaRecord = [];
  if (canReuse) {
    verdict = prev.verdict;
    verdictSource = 'reused';
    criteriaRecord = prev.criteria ?? [];
  } else if (spec.length === 0) {
    verdict = 'changes-only';
    criteriaRecord = [];
  } else {
    runs = spec.map((c) => runCriterion(c));
    const allPass = runs.every((r) => r.pass);
    // 四格矩阵：diff 空 + 有红 = 记录与实际不符；diff 非空 + 有红 = 部分完成
    verdict = allPass ? 'done' : changedFiles.length > 0 ? 'not-done' : 'mismatch';
    criteriaRecord = runs.map((r) => {
      const logPath = writeEvidenceLog(r, step ? step.id : null);
      r.logPath = logPath; // 供下面的失败打印给出「全文在哪」
      return {
        id: r.checkId,
        exitCode: r.exitCode,
        pass: r.pass,
        digest: digestOf(r),
        logPath,
      };
    });
  }

  const record = {
    checkedAt: nowIso(),
    logHead: head,
    baseline: baseline.ref,
    baselineSource: baseline.source,
    scope: step ? `step:${step.id}` : targets.length > 0 ? 'targets' : 'repo',
    targets,
    changedFiles: changedFiles.slice(0, 50),
    newCommits: commits.slice(0, 10),
    worktreeChanges: worktree.slice(0, 10),
    criteria: criteriaRecord,
    verdict,
    verdictSource,
    ...(canReuse ? { reusedFrom: prev.checkedAt } : {}),
  };

  if (data && !opts['no-save']) {
    if (step) step.dedup = record;
    else data.dedup = record; // 指令级（开工第一道）结论；字段说明见 docs/12 §2.3
    writeState(data, loaded);
  }

  // ── 输出：先事实，再结论，最后固定档位行（与 check / 终态同一口径） ──
  console.log(
    `instruction-state: dedup 范围=${record.scope} 基线=${baseline.ref}（${baseline.source}）HEAD=${head ?? '(未知)'}`,
  );
  console.log(
    `  产物变更：${changedFiles.length} 个文件${changedFiles.length > 0 ? `（${changedFiles.slice(0, 5).join(', ')}${changedFiles.length > 5 ? ' …' : ''}）` : ''}`,
  );
  console.log(
    `  期间提交：${commits.length} 个${commits.length > 0 ? `（最新 ${commits[0]}）` : ''}`,
  );
  console.log(
    `  工作区未提交：${worktree.length} 项${worktree.length > 0 ? `（${worktree.slice(0, 3).join(' / ')}${worktree.length > 3 ? ' …' : ''}）` : ''}`,
  );
  if (canReuse) {
    console.log(
      `  判据：沿用 ${prev.checkedAt} 的结论（HEAD 未变 + 无新增提交 + ${Math.round(ttlMs / 60_000)} 分钟内查过；判据这次没重跑）`,
    );
  } else {
    for (const r of runs) {
      console.log(`  ${r.pass ? 'PASS' : 'FAIL'} ${r.checkId} ｜ exit=${r.exitCode} ｜ ${digestOf(r)}`);
      printEvidenceHint(r);
    }
    if (spec.length === 0) console.log('  判据：无可执行判据（本次只报变更）');
  }
  console.log(`instruction-state: verdict=${verdict}（${verdictSource}）—— ${DEDUP_VERDICT_NOTE[verdict]}`);
  if (data && !opts['no-save']) {
    console.log(`  结论已写回 ${step ? `steps[${step.id}].dedup` : 'data.dedup'}（${statePath()}）`);
  }
  console.log(TIER_LINE);
  process.exit(verdict === 'done' ? EXIT.DEDUP_DONE : verdict === 'mismatch' ? EXIT.DEDUP_MISMATCH : EXIT.OK);
}

// ── update：形态 1（推进步骤） ────────────────────────────────

function cmdUpdateStep(opts) {
  const loaded = requireRecord();
  const data = loaded.data;
  const status = String(opts.status);
  if (!STEP_STATUSES.includes(status)) fail(`--status 非法：${status}（允许 ${STEP_STATUSES.join(' / ')}）`);
  const step = (data.steps ?? []).find((s) => String(s.id) === String(opts.step));
  if (!step) fail(`没有这个步骤：${opts.step}`);

  if (status !== 'done') {
    step.status = status;
    if (status === 'in_progress') data.currentStep = step.id;
    if (status === 'superseded' || status === 'skipped') data.currentStep = nextPendingStepId(data.steps);
    writeState(data, loaded);
    console.log(`instruction-state: 步骤 ${step.id} → ${status}（currentStep=${data.currentStep ?? 'null'}）`);
    process.exit(EXIT.OK);
  }

  // ── status === done：按 §4.5「新鲜则复用，否则重跑」 ──
  //
  // 【只跑**有效**判据 —— 且必须与 check / `--set-status done` / dedup 同源】
  //   已标 superseded 的判据不再执行（它们保留在 doneCriteria 里作历史，由
  //   `--supersede-criterion` 追加 supersededBy / 原因 / 批准人）。
  //
  //   这一处曾漏接过滤器，实测形态是**功能半失效**：作废掉一条期望值写错的判据后
  //   `check` 读出 9 PASS / 3 SKIP，而 `update --step 1 --status done` 照样去跑那条
  //   已作废的判据 ⇒ `FAIL V1 ｜ expectContains 缺 "zh 键数=26"` ⇒ 整条指令
  //   「写对了却永远推不动」。半失效比全失效更难发现：屏幕上有一半入口说 PASS、
  //   另一半说 FAIL，看的人只会怀疑产品，而真相是「有一处忘了接」。
  const specIds = step.criteria ?? [];
  if (specIds.length === 0) {
    fail(`步骤 ${step.id} 没有关联判据，不能标记 done（没有判据 = 无法证明，拒绝恒绿）`, EXIT.THRESHOLD);
  }
  const byId = criteriaById(data);
  const active = activeCriteriaById(data, specIds);
  const activeIds = new Set(active.map((c) => c.id));
  // 只用于「跳过」回显：按 specIds 原顺序保留，未知 id 静默丢弃（与 activeCriteriaById 同口径）
  const superseded = specIds
    .filter((cid) => !activeIds.has(cid))
    .map((cid) => byId.get(cid))
    .filter((c) => Boolean(c));
  if (active.length === 0) {
    fail(
      `步骤 ${step.id} 的判据全被 superseded（${superseded.map((c) => c.id).join(', ')}）—— 没有有效判据 ≠ 通过（恒绿防护，先补一条真判据）`,
      EXIT.THRESHOLD,
    );
  }
  const head = currentHead();
  const allowCrossHead = Boolean(opts['reuse-evidence']);
  const fresh = [];
  const rerun = [];
  for (const criterion of active) {
    const prev = latestEvidence(data, criterion.id);
    const reusable =
      prev &&
      prev.exitCode === 0 &&
      ageMs(prev.at) <= REUSE_TTL_MS &&
      (allowCrossHead || prev.head === head);
    if (reusable) fresh.push({ cid: criterion.id, prev });
    else rerun.push(criterion);
  }

  const newEntries = [];
  for (const { cid, prev } of fresh) {
    newEntries.push({
      checkId: cid,
      stepId: step.id,
      cmd: prev.cmd,
      exitCode: prev.exitCode,
      digest: prev.digest,
      logPath: prev.logPath,
      at: prev.at, // 复用必须保留原 at，否则事后无法判断是否过期
      by: prev.by ?? 'self',
      head: prev.head ?? null,
      reused: true,
      reusedFrom: prev.at,
      ...(allowCrossHead && prev.head !== head ? { reusedAcrossHead: true } : {}),
    });
  }
  const rerunResults = [];
  for (const criterion of rerun) {
    const run = runCriterion(criterion);
    rerunResults.push(run);
    newEntries.push(recordEvidence(run, step.id, { reused: false }));
  }

  const failed = rerunResults.filter((r) => !r.pass);
  step.evidence = [...(step.evidence ?? []), ...newEntries];
  if (failed.length > 0) {
    writeState(data, loaded);
    for (const run of failed) {
      console.error(`instruction-state: FAIL ${run.checkId} ｜ exit=${run.exitCode} ｜ ${digestOf(run)}`);
      printEvidenceHint(run, console.error);
    }
    fail(`步骤 ${step.id} 的判据未通过，未标记 done（证据已落盘，供你查看）`, EXIT.THRESHOLD);
  }

  step.status = 'done';
  data.currentStep = nextPendingStepId(data.steps);
  writeState(data, loaded);
  const reusedCount = fresh.length;
  console.log(
    `instruction-state: 步骤 ${step.id} → done（复用 ${reusedCount} 条 / 实跑 ${rerunResults.length} 条；currentStep=${data.currentStep ?? 'null'}）`,
  );
  // 跳过的必须**写在脸上**：否则「本步判据全部通过」这个读数会被读成「挂在这一步的每一条都过了」
  for (const c of superseded) {
    console.log(
      `SKIP ${c.id} ｜ superseded，被 ${(c.supersededBy ?? []).join(', ') || '(未记)'} 取代（原判据保留作历史，不执行）`,
    );
  }
  process.exit(EXIT.OK);
}

// ── update：形态 2（followUp 当场转化） ──────────────────────

/**
 * 解析 `--must-be-tracked a,b`（v5.6 候选 8）。
 *
 * 【这条标志补的是什么缺口】
 *   `--followup --kind criteria` 构造判据时手抄了四个键（`id` / `desc` / `check` / `expectContains`
 *   / `covers`），于是「这条判据的产物必须在版本库里」这一层**表达不出来**——判据能判「脚本跑绿了」，
 *   判不了「脚本还在 git 里」。这正是 2026-11-08 那次事故的形状：工作区绿、`status=done`，
 *   而 `scripts/` 一直是 `??`，换台机器 clone 下来「完成」就蒸发了。
 *
 * 【判定逻辑一行没加】
 *   `runCriterion` 早就会按 `mustBeTracked` 逐条跑 `git ls-files --error-unmatch`，
 *   `digestOf` 早就会打 `未入库：<paths>`，`doneProof.tiers` 早就会据此判 committed 档。
 *   这里只补**写入口**，口径与载荷 `write` 共用 `assertMustBeTracked`。
 *
 * 【三处不许静默】
 *   ① 无值（`--must-be-tracked` 后面直接是 `--kind`）⇒ exit 2：给不出路径就等于没声明；
 *   ② 空项（`a,,b` / `""`）⇒ exit 2：丢掉的那一项正是「悄悄少声明一条」；
 *   ③ `--kind step|note` 同给 ⇒ exit 2：静默忽略会让作者以为已经覆盖了入库这一层。
 *
 * 返回 `null` 表示**没传**（不写这个键，状态文件字节与今天一致）；否则返回去空白后的路径数组。
 */
function parseMustBeTrackedFlag(raw, kind) {
  if (raw === undefined) return null;
  if (kind !== 'criteria') {
    fail(`--must-be-tracked 只对 --kind criteria 有意义（收到 --kind ${kind}）——静默忽略等于假的「已覆盖」`);
  }
  if (raw === true || typeof raw !== 'string') {
    fail(
      '--must-be-tracked 需要一个逗号分隔的仓库相对路径列表（如 --must-be-tracked scripts/x.mjs）；只写标志不给值等于没声明',
    );
  }
  const parts = raw.split(',').map((p) => p.trim());
  if (parts.some((p) => !p)) {
    fail(`--must-be-tracked 里有空项（"${raw}"）：空项不声明任何东西，等于悄悄少声明一条`);
  }
  return parts;
}

function cmdUpdateFollowup(opts) {
  const loaded = requireRecord();
  const data = loaded.data;
  const text = typeof opts.followup === 'string' ? opts.followup.trim() : '';
  if (!text) fail('--followup 需要一句原话（禁止空备注）');
  const kind = String(opts.kind ?? '');
  if (!['criteria', 'step', 'note'].includes(kind)) {
    fail('--kind 必须是 criteria / step / note（docs/12 §3.2：记录不是目的，当场转化才是）');
  }
  // 先解析再动 data：格式错的标志必须在**任何写盘之前**把这次调用整条拒掉
  const mustBeTracked = parseMustBeTrackedFlag(opts['must-be-tracked'], kind);

  data.followUps = data.followUps ?? [];
  const id = `F${data.followUps.length + 1}`;
  const record = { id, text, at: nowIso(), kind, status: 'applied', turnedInto: null };

  if (kind === 'criteria') {
    const check = typeof opts.check === 'string' ? opts.check.trim() : '';
    if (!check) fail('--kind criteria 必须给 --check "<可执行判据命令>"（否则只是一句备注，不是判据）');
    const cid = typeof opts.id === 'string' ? opts.id : `C${(data.doneCriteria ?? []).length + 1}`;
    if (criteriaById(data).has(cid)) fail(`判据 id 已存在：${cid}`);
    // 只在传了的时候写这个键：不传 ⇒ 状态文件里**没有** mustBeTracked，与今天字节一致
    // （写 `mustBeTracked: []` 会让 `doneProof.tiers` 的 committed 判定与既有形状断言一起变味）
    const criterion = { id: cid, desc: text, check, expectContains: [], covers: [] };
    if (mustBeTracked) {
      assertMustBeTracked(cid, mustBeTracked); // 与载荷 write 同一口径、同一句报错
      criterion.mustBeTracked = mustBeTracked;
    }
    data.doneCriteria.push(criterion);
    const stepTarget =
      opts.step !== undefined
        ? (data.steps ?? []).find((s) => String(s.id) === String(opts.step))
        : (data.steps ?? []).find((s) => s.id === data.currentStep);
    if (!stepTarget) fail('找不到要挂判据的步骤（用 --step <id> 指定）');
    stepTarget.criteria = [...(stepTarget.criteria ?? []), cid];
    record.turnedInto = { kind: 'criteria', id: cid, stepId: stepTarget.id };
  } else if (kind === 'step') {
    const maxId = (data.steps ?? []).reduce((m, s) => Math.max(m, s.id), 0);
    const newStep = {
      id: maxId + 1,
      goal: typeof opts.goal === 'string' ? opts.goal : text,
      targets: typeof opts.targets === 'string' ? opts.targets.split(',').map((t) => t.trim()).filter(Boolean) : [],
      criteria: [],
      status: 'pending',
      evidence: [],
      dedup: null,
    };
    data.steps.push(newStep); // 只追加到末尾，不插队（插队属 --adjust-steps，须报批）
    data.currentStep = data.currentStep ?? newStep.id;
    record.turnedInto = { kind: 'step', id: newStep.id };
  } else {
    const why = typeof opts.why === 'string' ? opts.why.trim() : '';
    if (!why) fail('--kind note 必须给 --why "<为何不需要验证>"（只存备注不转化也必须说清理由）');
    record.turnedInto = { kind: 'note', why };
  }

  data.followUps.push(record);
  writeState(data, loaded);
  console.log(`instruction-state: followUp ${id} 已${kind === 'note' ? '记录（无需验证），理由：' + record.turnedInto.why : '转化'} → ${JSON.stringify(record.turnedInto)}`);
  process.exit(EXIT.OK);
}

// ── update：形态 3（调整 steps，须用户批准） ─────────────────

function cmdUpdateAdjustSteps(opts) {
  const approvedBy = String(opts['approved-by'] ?? '');
  if (approvedBy !== 'user') {
    fail(
      `steps 调整必须 --approved-by user（收到的是 ${approvedBy || '(空)'}）——self 不算已批准（docs/12 §4.4）`,
      EXIT.NOT_APPROVED,
    );
  }
  if (!opts['adjust-steps']) fail('需要 --adjust-steps <steps.json>');
  const loaded = requireRecord();
  const data = loaded.data;
  const payload = readJsonFile(opts['adjust-steps'], 'steps 载荷');
  const nextSteps = validateSteps(payload.steps ?? payload, criteriaById(data));

  // 已 done 的步骤不许重排/删除：既要在，也要保持相对顺序
  const doneBefore = (data.steps ?? []).filter((s) => s.status === 'done').map((s) => s.id);
  const doneAfter = nextSteps.filter((s) => doneBefore.includes(s.id)).map((s) => s.id);
  const missing = doneBefore.filter((id) => !doneAfter.includes(id));
  if (missing.length > 0) {
    fail(`已完成的步骤不许删除：${missing.join(', ')}（要撤销请重开一条指令或标 superseded）`, EXIT.USAGE);
  }
  if (doneAfter.join(',') !== doneBefore.join(',')) {
    fail(`已完成的步骤不许重排（原序 ${doneBefore.join(',')} → 新序 ${doneAfter.join(',')}）`, EXIT.USAGE);
  }

  const before = (data.steps ?? []).map((s) => ({ id: s.id, goal: s.goal, status: s.status }));
  appendHistory({ kind: 'steps-revision', reason: payload.reason ?? '(未说明)', before, approvedBy });

  data.steps = nextSteps.map((s) => {
    const old = (data.steps ?? []).find((o) => o.id === s.id);
    return {
      id: s.id,
      goal: s.goal,
      targets: s.targets ?? old?.targets ?? [],
      criteria: s.criteria ?? old?.criteria ?? [],
      status: old?.status ?? s.status ?? 'pending',
      evidence: old?.evidence ?? [],
      dedup: old?.dedup ?? null,
    };
  });
  data.revisions = data.revisions ?? [];
  data.revisions.push({
    at: nowIso(),
    reason: payload.reason ?? '(未说明)',
    before,
    after: data.steps.map((s) => ({ id: s.id, goal: s.goal })),
    approvedBy,
    approvedAt: nowIso(),
  });
  data.currentStep = nextPendingStepId(data.steps);
  writeState(data, loaded);
  console.log(`instruction-state: steps 已调整（${before.length} → ${data.steps.length} 步，approvedBy=${approvedBy}，currentStep=${data.currentStep ?? 'null'}）`);
  process.exit(EXIT.OK);
}

// ── update：形态 6（把一条判据标 superseded，须用户批准） ────
//
// 【为什么需要这个入口】
//   docs/12 §3.2 写着「若 followUp 与 instruction 语义冲突……**报给用户确认**后再调整
//   doneCriteria」，但此前**没有任何机械入口**：`check` 与 `--set-status done` 都会跑
//   `doneCriteria` 全量，判据一旦写错，整条指令永远 done 不了。文档承诺了一个动作却没给
//   工具，人就只能手改 JSON —— 那等于绕开「update 是唯一推进入口」。
//
// 【为什么不是删掉重写】
//   被取代的判据是**历史**：「当时为什么这么定期望值」比「现在的期望值」更容易被下一个人
//   再犯。所以：**不删、不改 desc/check**，只追加 supersededBy / 原因 / 批准人 / 时间。
//   这与 step 的 `superseded` 同构（§4.4：撤销已完成步也是「标 superseded 并说明」）。
//
// 【为什么不许 self 批准】
//   改判据 = 改「什么算做完」。自己批准自己，等于把门槛调到自己已经跨过去的高度。
//   与 `--adjust-steps` 同一取向（§4.4 明写 self 不算已批准）。
function cmdUpdateSupersedeCriterion(opts) {
  const approvedBy = String(opts['approved-by'] ?? '');
  if (approvedBy !== 'user') {
    // 用 NOT_APPROVED(22) 而不是 USAGE(2)：与 `--adjust-steps` 同码，
    // 这样「没批准」在调用方是**可判别的一类**，不必读文案去猜。
    fail(
      `判据标 superseded 必须 --approved-by user（收到的是 ${approvedBy || '(空)'}）——self 不算已批准（docs/12 §3.2 / §4.4 同一取向：改判据就是改「什么算做完」）`,
      EXIT.NOT_APPROVED,
    );
  }
  const loaded = requireRecord();
  const data = loaded.data;
  const targetId = String(opts['supersede-criterion'] ?? '').trim();
  if (!targetId) fail('--supersede-criterion 需要判据 id（如 V1）', EXIT.USAGE);

  const byRaw = String(opts.by ?? '').trim();
  const by = byRaw.split(',').map((s) => s.trim()).filter(Boolean);
  if (by.length === 0) {
    fail('--by 需要至少一条取代它的判据 id（如 V1b）—— 否则「标 superseded」等于「把它删了」', EXIT.USAGE);
  }

  const reason = String(opts.reason ?? '').trim();
  if (!reason) {
    // 理由不是排版要求：没有理由的 supersede 与「删掉这条判据」在事后看没有区别
    fail('--reason 必须写明为什么原期望值不成立（否则下一个人只会看到「红过，然后消失了」）', EXIT.USAGE);
  }

  const map = criteriaById(data);
  const target = map.get(targetId);
  if (!target) fail(`没有这条判据：${targetId}`, EXIT.USAGE);
  if (target.status === 'superseded') {
    fail(`判据 ${targetId} 已经是 superseded（被 ${(target.supersededBy ?? []).join(', ')} 取代），不重复标记`, EXIT.USAGE);
  }
  const missingBy = by.filter((id) => !map.has(id));
  if (missingBy.length > 0) {
    fail(`--by 里的判据不存在：${missingBy.join(', ')}（取代者必须是真的判据，不能只写个编号）`, EXIT.USAGE);
  }
  if (by.includes(targetId)) fail('--by 不能包含被取代的那条自己', EXIT.USAGE);

  // 防塌陷：全部判据都被 superseded ⇒ 「没有任何判据」也能 done，那是恒绿空转
  const remaining = (data.doneCriteria ?? []).filter(
    (c) => c.id !== targetId && c.status !== 'superseded',
  );
  if (remaining.length === 0) {
    fail(
      `拒绝：标完之后没有任何有效判据了（${targetId} 之后无剩余）——「没有判据」不许等于「通过」（恒绿防护）`,
      EXIT.THRESHOLD,
    );
  }

  target.status = 'superseded';
  target.supersededBy = by;
  target.supersedeReason = reason;
  target.supersedeApprovedBy = approvedBy;
  target.supersededAt = nowIso();
  data.revisions = data.revisions ?? [];
  data.revisions.push({
    at: nowIso(),
    kind: 'criteria-supersede',
    reason,
    before: { id: targetId, check: target.check, expectContains: target.expectContains ?? [] },
    after: { id: targetId, status: 'superseded', supersededBy: by },
    approvedBy,
    approvedAt: nowIso(),
  });
  writeState(data, loaded);
  appendHistory({ kind: 'criteria-supersede', targetId, supersededBy: by, reason, approvedBy });
  console.log(
    `instruction-state: 判据 ${targetId} → superseded（被 ${by.join(', ')} 取代；原判据保留作历史，check 时跳过）`,
  );
  process.exit(EXIT.OK);
}

// 有效判据的取法**只在**上方「记录操作小工具」段有一处定义（`activeCriteria` /
// `activeCriteriaById`）。这里不要再写第二份：曾经两处各写一遍，`--step … --status done`
// 与 `dedup` 漏接，于是作废的判据照样拦住步进（详见那段注释的实测读数）。

// ── update：形态 4（终态） ───────────────────────────────────

function cmdUpdateSetStatus(opts) {
  // 注意：终态的取值在 `--set-status <值>` 里，**不是** `--status`（那是单步推进形参）
  const status = String(opts['set-status'] ?? '');
  if (!INSTRUCTION_STATUSES.includes(status) || status === 'in_progress') {
    fail('--set-status 只接受 done / blocked / abandoned（in_progress 由推进步骤隐含）');
  }
  const loaded = requireRecord();
  const data = loaded.data;

  if (status === 'blocked' || status === 'abandoned') {
    const reason = typeof opts.reason === 'string' ? opts.reason.trim() : '';
    if (!reason) fail(`--set-status ${status} 必须给 --reason（否则下次「继续」时我只能猜）`);
    data.status = status;
    data.blockedReason = status === 'blocked' ? reason : null;
    writeState(data, loaded);
    console.log(`instruction-state: 整条指令 → ${status}（原因：${reason}）`);
    process.exit(EXIT.OK);
  }

  // ── done：**重跑全部有效判据，不复用**（最后一道门，宁可多跑一次） ──
  // 「有效」= 没被 superseded：被取代的判据是历史记录，不该拦住整条指令（否则写错一条判据
  // 就永远 done 不了）；但**全被取代**时下面会拒绝 —— 没有判据 ≠ 通过。
  const criteria = activeCriteria(data);
  if (criteria.length === 0) fail('没有 doneCriteria，不能标记 done（恒绿防护）', EXIT.THRESHOLD);
  const runs = criteria.map((c) => runCriterion(c));
  data.evidence = data.evidence ?? [];
  for (const run of runs) data.evidence.push(recordEvidence(run, null));
  const failed = runs.filter((r) => !r.pass);
  if (failed.length > 0) {
    writeState(data, loaded);
    for (const run of failed) {
      console.error(`instruction-state: FAIL ${run.checkId} ｜ exit=${run.exitCode} ｜ ${digestOf(run)}`);
      printEvidenceHint(run, console.error);
    }
    fail(`有 ${failed.length} 条判据未通过，拒绝标记 done（证据已落盘）`, EXIT.THRESHOLD);
  }
  data.status = 'done';
  // 档位留痕：事后翻 doneProof 就能看出这次 done 到底覆盖到哪一档（不用猜、不用重读判据）
  const committedIds = (data.doneCriteria ?? []).filter((c) => (c.mustBeTracked ?? []).length > 0).map((c) => c.id);
  /**
   * `--reason` 在 done 分支**曾经被静默丢弃**（只给 blocked/abandoned 用）：
   * 调用方认真写了一段「这次 done 覆盖到哪里、发布提交是哪个」，脚本收下后一个字都没存，
   * 也不报错——事后只能看到 head 与 7 个 exitCode，看不出「为什么可以 done」。
   * 这正是本仓定义的**危险失败**（不报错、安静地丢掉用户输入），故这里如实落进 doneProof。
   *
   * 仍然是**可选**：老调用方（含既有测试）不传也能 done，只是 doneProof 里没有这个键
   * （不写 `reason: undefined`，避免 JSON 里出现空壳字段骗人）。
   */
  const doneReason = typeof opts.reason === 'string' ? opts.reason.trim() : '';
  data.doneProof = {
    at: nowIso(),
    head: currentHead(),
    ...(doneReason === '' ? {} : { reason: doneReason }),
    tiers: {
      written: 'covered',
      committed: committedIds.length > 0 ? `covered-by:${committedIds.join(',')}` : 'not-covered',
      pushed: 'unjudged',
    },
    criteria: runs.map((r) => ({ checkId: r.checkId, exitCode: r.exitCode, digest: digestOf(r) })),
  };
  writeState(data, loaded);
  console.log(`instruction-state: 整条指令 → done（${runs.length} 条判据全部 exit 0，head=${data.doneProof.head ?? '(未知)'}）`);
  // 回显 reason（收下就让人看得见；存了却不打印，等于要人去翻 JSON）
  if (doneReason !== '') console.log(`instruction-state: 收尾说明已记入 doneProof.reason：${doneReason}`);
  // 终态更要防误读：done 只覆盖到 ①②，**不等于已推送**
  console.log(TIER_LINE);
  process.exit(EXIT.OK);
}

// ── update：形态 5（会话级标志） ──────────────────────────────

/**
 * 设置一个会话级标志：`update --set-flag autoLow=on`。
 *
 * 刻意**只写记录、不读它做决策**：本机制是「进度与意图的记录」，不是配置源。
 * 若哪天有代码按这里的值改变行为，那就等于把 config 搬进了 `.git/`——
 * 不可审查、不可共享、换机器就变，比 config 更糟（见 SESSION_FLAG_KEYS 注释）。
 */
function cmdUpdateSetFlag(opts) {
  const loaded = requireRecord();
  const data = loaded.data;
  const raw = String(opts['set-flag']);
  const eq = raw.indexOf('=');
  if (eq <= 0 || eq === raw.length - 1) {
    fail(`--set-flag 要写成 <键>=<值>（收到 "${raw}"）`);
  }
  const key = raw.slice(0, eq).trim();
  const valueText = raw.slice(eq + 1).trim();

  if (!SESSION_FLAG_KEYS.includes(key)) {
    // 否定面必须报得清楚：告诉允许什么，否则下一个人会去加一个「自由键值」的口子
    fail(`未知的会话标志 "${key}"（只允许 ${SESSION_FLAG_KEYS.join(' / ')}；新增一项要改 SESSION_FLAG_KEYS 并补用例）`);
  }

  const lower = valueText.toLowerCase();
  const value = SESSION_FLAG_TRUE.includes(lower)
    ? true
    : SESSION_FLAG_FALSE.includes(lower)
      ? false
      : null;
  if (value === null) {
    fail(
      `会话标志 "${key}" 的取值无法识别："${valueText}"（布尔标志只认 ${[...SESSION_FLAG_TRUE, ...SESSION_FLAG_FALSE].join(' / ')}；不做「非空即真」的猜测）`,
    );
  }

  const prev = data.sessionFlags?.[key] ?? null;
  data.sessionFlags = data.sessionFlags ?? {};
  data.sessionFlags[key] = {
    value,
    at: nowIso(),
    by: opts.by ?? process.env.CONCERTOAI_AGENT ?? 'unmarked',
    ...(prev === null ? {} : { previous: prev.value }),
  };
  writeState(data, loaded);
  const prevText = prev === null ? '' : `（原值 ${prev.value ? 'on' : 'off'}）`;
  console.log(`instruction-state: 会话标志 ${key} = ${value ? 'on' : 'off'}${prevText} —— 只记录，不改任何行为`);
  process.exit(EXIT.OK);
}

// ── 入口 ──────────────────────────────────────────────────────

function main() {
  const [sub, ...rest] = process.argv.slice(2);
  const opts = parseArgs(rest);

  if (!sub || opts.help) {
    console.error(
      [
        '用法: node scripts/instruction-state.mjs <write|check|dedup|show|update> [...]',
        '',
        '  write  --file <payload.json> [--on-conflict abandon|keep] [--skip-baseline] [--by <id>] [--allow-untracked-targets]',
        '  check  [--step <id>]',
        '  dedup  [--step <id>] [--targets a,b] [--baseline <ref>] [--force] [--ttl <分钟>] [--no-save]   （exit 10=已完成 / 11=记录与实际不符）',
        '  show   [--json] [--full]   （只读摘要，不跑判据；--json 给机器读）',
        '  update --step <id> --status <status> [--reuse-evidence]',
        '  update --followup "<原话>" --kind criteria --check "<命令>" [--id C9] [--step <id>] [--must-be-tracked a,b]',
        '  update --followup "<原话>" --kind step [--targets a,b] [--goal "<目标>"]',
        '  update --followup "<原话>" --kind note --why "<为何无需验证>"',
        '  update --adjust-steps <steps.json> --approved-by user',
        '  update --supersede-criterion <id> --by <取代者id[,..]> --reason "<原因>" --approved-by user',
        '  update --set-status done|blocked|abandoned [--reason "<原因>"]',
        '  update --set-flag <键>=<on|off> [--by <id>]   （会话级记录，只写不读：不改任何行为、不进 config）',
      ].join('\n'),
    );
    process.exit(EXIT.USAGE);
  }

  if (sub === 'write') return cmdWrite(opts);
  if (sub === 'check') return cmdCheck(opts);
  if (sub === 'dedup') return cmdDedup(opts);
  if (sub === 'show') return cmdShow(opts);
  if (sub !== 'update') fail(`未知子命令：${sub}`);

  const forms = [
    ['step', opts.step !== undefined && opts.status !== undefined],
    ['followup', opts.followup !== undefined],
    ['adjust-steps', opts['adjust-steps'] !== undefined],
    ['set-status', opts['set-status'] !== undefined],
    ['set-flag', opts['set-flag'] !== undefined],
    ['supersede-criterion', opts['supersede-criterion'] !== undefined],
  ].filter(([, on]) => on);
  if (forms.length !== 1) {
    fail(`update 必须且只能用一种形态（收到 ${forms.length} 个：${forms.map(([n]) => n).join(', ') || '无'}）`);
  }
  const which = forms[0][0];
  if (which === 'step') return cmdUpdateStep(opts);
  if (which === 'followup') return cmdUpdateFollowup(opts);
  if (which === 'adjust-steps') return cmdUpdateAdjustSteps(opts);
  if (which === 'set-flag') return cmdUpdateSetFlag(opts);
  if (which === 'supersede-criterion') return cmdUpdateSupersedeCriterion(opts);
  return cmdUpdateSetStatus(opts);
}

main();
