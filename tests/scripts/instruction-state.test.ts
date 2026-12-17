/**
 * `scripts/instruction-state.mjs` 的验收测试（ADR-051 / docs/12）。
 *
 * ## 这组用例存在的唯一理由
 *
 * 该脚本是「我自证」的升级版：**如果它自己没牙，我只是把「我说通过」换成了「我写的脚本说通过」**。
 * 所以每条断言都对着一个**可能悄悄为真**的废实现来写：
 *
 * | 废实现 | 会被哪条用例抓住 |
 * |---|---|
 * | `check` 恒返 0（恒绿） | 「有 fail 必须 exit 20」「超时必须 exit 20」 |
 * | `check` 恒返 20（恒空） | 「全 pass 必须 exit 0」 |
 * | 只看 `exitCode === 0`、不看 `expectContains` | 「exit 0 但输出缺标记必须 exit 20」 |
 * | `--step done` 无 evidence 也放行 | 「判据 fail 时必须拒绝」 |
 * | 复用不看新鲜度/HEAD | 「TTL 过期必须重跑」「head 变了必须重跑」 |
 * | `--approved-by self` 也认 | 「self 必须 exit 22 且原文件未改」 |
 * | 终态复用历史 evidence | 「`--set-status done` 必须全部 `reused: false`」 |
 * | 覆盖别人的进度 | 「运行中文件被外部改动 ⇒ exit 23」 |
 * | `dedup` 恒判「已完成」（或恒判「未完成」） | 「空+有红 ⇒ mismatch」「非空+有红 ⇒ not-done」「两格 done」 |
 * | `dedup` 只看 diff 不看判据 | 「空+有红 ⇒ mismatch」 |
 * | `dedup` 把「已完成」的退出码写成 0 | 「已完成必须 exit 10（不是 0）」 |
 *
 * 所有用例都用 `CONCERTOAI_INSTRUCTION_DIR` 指向临时目录：**绝不许碰开发者真实的 `.git/` 状态**
 * （与 `tests/setup.ts` 关掉复盘/提示同一个理由）。
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * spawn 类用例的显式超时（**2026-11-25 并发满载实测咬到**，候选 6 的第四个实例）。
 *
 * 本文件 100 条用例几乎每条都起真实 Node 进程跑 `scripts/instruction-state.mjs`
 * （单次 ~100–400ms，阶梯自证 / dedup 那几条要连起多次）。vitest 默认 `testTimeout`
 * 是 **5000ms**，两个全量并发跑时超 ⇒ `Error: Test timed out in 5000ms`，**产品无错**。
 *
 * 实测读数：并发探针下红的是「**exit 0 但输出缺 expectContains 标记 ⇒ exit 20**」这条
 * （单跑 100/100 绿）。同族前三例见 `instruction-state-show` / `doctor-readonly` / `githooks`。
 *
 * ⚠️ 抬高阈值**不改判据**：本文件断言的是退出码与回显内容，超时与它们无关。
 */
const SPAWN_TIMEOUT_MS = 60_000;

vi.setConfig({ testTimeout: SPAWN_TIMEOUT_MS });

const SCRIPT = path.resolve(process.cwd(), 'scripts/instruction-state.mjs');
const REPO_ROOT = process.cwd();

let stateDir = '';
let counter = '';

type RunResult = { code: number | null; out: string };

function runCli(
  args: string[],
  opts: { cwd?: string; env?: Record<string, string> } = {},
): RunResult {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: 'utf8',
    cwd: opts.cwd ?? REPO_ROOT,
    env: { ...process.env, CONCERTOAI_INSTRUCTION_DIR: stateDir, ...(opts.env ?? {}) },
    timeout: 60_000,
  });
  return { code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

const statePath = () => path.join(stateDir, 'concertoai-current-instruction.json');
const historyPath = () => path.join(stateDir, 'concertoai-instruction-history.jsonl');
const readState = () => JSON.parse(fs.readFileSync(statePath(), 'utf8'));
const readHistory = () =>
  fs.existsSync(historyPath())
    ? fs
        .readFileSync(historyPath(), 'utf8')
        .split('\n')
        .filter((l) => l.trim())
        .map((l) => JSON.parse(l))
    : [];

/** 计数型判据：每跑一次往计数器追一个 x —— 用来区分「重跑」与「复用」。 */
function countingCriterion(id: string, exitCode = 0) {
  const target = counter.split(path.sep).join('/');
  return {
    id,
    desc: `计数判据 ${id}`,
    check: `node -e "require('fs').appendFileSync('${target}','x');process.exit(${exitCode})"`,
    expectContains: [],
    covers: [],
  };
}

function countRuns() {
  return fs.existsSync(counter) ? fs.readFileSync(counter, 'utf8').length : 0;
}

function writePayload(payload: Record<string, unknown>, name = 'payload.json') {
  const file = path.join(stateDir, name);
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(payload, null, 2), 'utf8');
  return file;
}

function basePayload(overrides: Record<string, unknown> = {}) {
  return {
    instruction: '六件裁决 + 脚本现在写',
    doneCriteria: [countingCriterion('C1')],
    steps: [{ id: 1, goal: '第一步', targets: ['docs/12'], criteria: ['C1'], status: 'pending' }],
    ...overrides,
  };
}

function writeBase(overrides: Record<string, unknown> = {}) {
  const file = writePayload(basePayload(overrides));
  return runCli(['write', '--file', file]);
}

beforeEach(() => {
  stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'instruction-state-'));
  counter = path.join(stateDir, 'counter.txt');
});

afterEach(() => {
  fs.rmSync(stateDir, { recursive: true, force: true });
});

// ── write ─────────────────────────────────────────────────────

describe('write：写入新指令', () => {
  it('首次运行（目录/文件都不存在）⇒ 自动建目录、写入成功、currentStep 指向首个 pending 步', () => {
    const r = writeBase();
    expect(r.code).toBe(0);
    const state = readState();
    expect(state.status).toBe('in_progress');
    expect(state.currentStep).toBe(1);
    expect(state.instruction).toBe('六件裁决 + 脚本现在写');
    expect(state.steps[0].status).toBe('pending');
    expect(state.schemaVersion).toBe(1);
  });

  it('写盘时实测基线：判据真的 pass 记 GREEN、真的 fail 记 RED（证明 baseline 不是恒绿空转）', () => {
    // 一条必过、一条必失败 —— 若实现把 baseline 写死成 GREEN，第二条会红
    const failing = countingCriterion('C2', 1);
    const r = writeBase({ doneCriteria: [countingCriterion('C1'), failing] });
    expect(r.code).toBe(0);
    const baseline = readState().baselineCriteriaState;
    expect(baseline.C1).toBe('GREEN');
    expect(baseline.C2).toBe('RED');
  });

  it('--skip-baseline ⇒ 如实记 skipped（不假装测过）', () => {
    const file = writePayload(basePayload());
    const r = runCli(['write', '--file', file, '--skip-baseline']);
    expect(r.code).toBe(0);
    expect(readState().baselineCriteriaState.skipped).toBe(true);
  });

  it('缺 instruction ⇒ exit 2（原话是唯一锚点，不能有默认值）', () => {
    const file = writePayload({
      doneCriteria: [countingCriterion('C1')],
      steps: [{ id: 1, goal: 'g', criteria: ['C1'] }],
    });
    expect(runCli(['write', '--file', file]).code).toBe(2);
  });

  it('doneCriteria 为空 ⇒ exit 2（没有判据就无法机械判定 done，拒绝恒绿空转）', () => {
    const file = writePayload(basePayload({ doneCriteria: [] }));
    const r = runCli(['write', '--file', file]);
    expect(r.code).toBe(2);
    expect(r.out).toContain('非空数组');
  });

  it('steps 引用不存在的判据 ⇒ exit 2（拼错判据 id 不许静默当成「无判据」）', () => {
    const file = writePayload(basePayload({ steps: [{ id: 1, goal: 'g', criteria: ['C404'] }] }));
    expect(runCli(['write', '--file', file]).code).toBe(2);
  });

  it('旧 in_progress 未结 ⇒ exit 1，打印三选一，且**文件一字未改**', () => {
    expect(writeBase().code).toBe(0);
    const before = fs.readFileSync(statePath(), 'utf8');
    const file = writePayload({ ...basePayload(), instruction: '另一件事' }, 'payload2.json');
    const r = runCli(['write', '--file', file]);
    expect(r.code).toBe(1);
    expect(r.out).toContain('上一条指令还没到 done');
    expect(r.out).toContain('① 继续它');
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  });

  it('--on-conflict abandon ⇒ 旧记录归档进 history.jsonl 后才覆盖（不静默丢弃）', () => {
    expect(writeBase().code).toBe(0);
    const file = writePayload({ ...basePayload(), instruction: '另一件事' }, 'payload2.json');
    const r = runCli(['write', '--file', file, '--on-conflict', 'abandon']);
    expect(r.code).toBe(0);
    expect(readState().instruction).toBe('另一件事');
    const archived = readHistory().filter((h) => h.kind === 'instruction-archived');
    expect(archived).toHaveLength(1);
    expect(archived[0].instruction).toBe('六件裁决 + 脚本现在写');
  });

  it('状态文件被 git 跟踪 ⇒ 拒绝写入 exit 2（ADR-051 红线①代码化）', () => {
    // 真造一个 git 仓库并把状态文件 add 进去，再让脚本往里写。
    //
    // 路径必须 canonicalize（`realpathSync.native`）：脚本的 `isGitTracked` 拿
    // `git rev-parse --show-toplevel`（实际路径）与 `CONCERTOAI_INSTRUCTION_DIR`（本用例给的）
    // 做 `path.relative` 比较 —— 「同一个目录，两种写法」时 relative 会出 `..\..\…`
    // ⇒ 判成未跟踪（exit 0 而非 2）。CI 实测两处：macOS `os.tmpdir()` 是 `/var/folders/…`
    // 而 git 回 `/private/var/…`（`/var` 是符号链接）；windows runner 是 8.3 短名
    // `C:\Users\RUNNER~1\…` 而 git 回 `C:/Users/runneradmin/…`
    // （run 114 实测：Windows + macOS 红、ubuntu 绿）。
    // 本机实机自证：8.3 短名经 `realpathSync.native` 回长名（`.tmp-rn-probe.mjs`）。
    const repo = fs.realpathSync.native(
      fs.mkdtempSync(path.join(os.tmpdir(), 'instruction-state-tracked-')),
    );
    try {
      spawnSync('git', ['init', '-q'], { cwd: repo });
      fs.writeFileSync(
        path.join(repo, 'concertoai-current-instruction.json'),
        '{"old":true}\n',
        'utf8',
      );
      spawnSync('git', ['add', 'concertoai-current-instruction.json'], { cwd: repo });
      const payloadFile = path.join(repo, 'payload.json');
      fs.writeFileSync(payloadFile, JSON.stringify(basePayload()), 'utf8');

      const r = spawnSync(process.execPath, [SCRIPT, 'write', '--file', payloadFile], {
        encoding: 'utf8',
        cwd: repo,
        env: { ...process.env, CONCERTOAI_INSTRUCTION_DIR: repo },
      });
      const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
      expect(r.status).toBe(2);
      expect(out).toContain('不得被 git 跟踪');
      // 原文件必须没被改写
      expect(fs.readFileSync(path.join(repo, 'concertoai-current-instruction.json'), 'utf8')).toBe(
        '{"old":true}\n',
      );
    } finally {
      fs.rmSync(repo, { recursive: true, force: true });
    }
  });
});

// ── write：判据须覆盖「已入库」（2026-11-08 事故对策） ─────────

describe('write：未入库的 target 必须有 mustBeTracked 覆盖（否则拒绝写入）', () => {
  /**
   * 这组用例只做一件事：把「判据说 done、产物没入库」这条坑**堵在写入入口**。
   * 事故原文：`status=done` + `C1/C2/C3 全绿`，而 `scripts/` `tests/` 一直是 `??`。
   *
   * 配变异探针验证有牙：把 `findUntrackedTargetsWithoutGuard` 改成 `return []`
   * ⇒ 「必须拒绝」两条红；把 `looksLikeFile` 改成 `return false`（过滤放宽到失明）
   * ⇒ 「违规仍必须红」那条红（正例 fixture 绿不能证明它有牙）。
   */
  const UNTRACKED = 'scripts/.never-committed-probe.mjs';
  const TRACKED = 'package.json';

  function payloadWithTarget(target: string, criterionOverrides: Record<string, unknown> = {}) {
    return {
      instruction: '测试：判据是否覆盖已入库',
      doneCriteria: [{ ...countingCriterion('C1'), ...criterionOverrides }],
      steps: [{ id: 1, goal: '改一个还没入库的文件', targets: [target], criteria: ['C1'] }],
    };
  }

  it('target 未入库且判据没声明 mustBeTracked ⇒ **拒绝写入 exit 2**，并给出改法', () => {
    const r = runCli(['write', '--file', writePayload(payloadWithTarget(UNTRACKED))]);
    expect(r.code).toBe(2);
    expect(r.out).toContain('判据漏了「已入库」这一步');
    expect(r.out).toContain('mustBeTracked');
    expect(r.out).toContain(UNTRACKED);
    // 拒绝时必须一点都没写
    expect(fs.existsSync(statePath())).toBe(false);
  });

  it('判据声明 mustBeTracked 覆盖该 target ⇒ 放行（正例：护栏没有把合法载荷也拦下）', () => {
    const payload = payloadWithTarget(UNTRACKED, { mustBeTracked: [UNTRACKED] });
    const r = runCli(['write', '--file', writePayload(payload), '--skip-baseline']);
    expect(r.code).toBe(0);
    expect(readState().doneCriteria[0].mustBeTracked).toEqual([UNTRACKED]);
  });

  it('target **已入库**（无需 mustBeTracked）⇒ 放行（不该红必不红）', () => {
    const r = runCli([
      'write',
      '--file',
      writePayload(payloadWithTarget(TRACKED)),
      '--skip-baseline',
    ]);
    expect(r.code).toBe(0);
  });

  it('目录类 target（`docs/`）不触发该检查（边界写清：目录是否入库由其中文件决定）', () => {
    const r = runCli([
      'write',
      '--file',
      writePayload(payloadWithTarget('docs/')),
      '--skip-baseline',
    ]);
    expect(r.code).toBe(0);
  });

  it('确不需要入库时显式放行 ⇒ exit 0 且**留痕**（放行本身也要能事后查出来）', () => {
    const file = writePayload(payloadWithTarget(UNTRACKED));
    const r = runCli(['write', '--file', file, '--skip-baseline', '--allow-untracked-targets']);
    expect(r.code).toBe(0);
    expect(readState().untrackedTargetsAck).toBe(true);
  });

  it('载荷里写 allowUntrackedTargets:true 与命令行等价（两条入口都留痕）', () => {
    const payload = { ...payloadWithTarget(UNTRACKED), allowUntrackedTargets: true };
    const r = runCli(['write', '--file', writePayload(payload), '--skip-baseline']);
    expect(r.code).toBe(0);
    expect(readState().untrackedTargetsAck).toBe(true);
  });

  it('mustBeTracked 类型非法（不是字符串数组）⇒ exit 2', () => {
    const payload = payloadWithTarget(UNTRACKED, { mustBeTracked: 'scripts/x.mjs' });
    const r = runCli(['write', '--file', writePayload(payload)]);
    expect(r.code).toBe(2);
    expect(r.out).toContain('mustBeTracked 必须是非空字符串数组');
  });
});

// ── check ─────────────────────────────────────────────────────

describe('check：判据执行（只认 exitCode === 0 + expectContains 命中）', () => {
  it('全部通过 ⇒ exit 0，且末尾固定打印「不等于查重」（防止把判据全绿误读成已查重）', () => {
    expect(writeBase().code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('PASS C1');
    expect(r.out).toContain('不等于查重');
    // 「check 全绿」同样必须带档位说明（与终态同一口径，防止只在收尾时提醒）
    expect(r.out).toContain('①已写入');
    expect(r.out).toContain('③已推送');
    expect(r.out).toContain('未判');
  });

  it('判据 exit 1 ⇒ exit 20（恒绿废实现会红在这条）', () => {
    expect(writeBase({ doneCriteria: [countingCriterion('C1', 1)] }).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(20);
    expect(r.out).toContain('FAIL C1');
  });

  it('**exit 0 但输出缺 expectContains 标记 ⇒ exit 20**（只看退出码的实现会红在这条）', () => {
    const noMarker = {
      id: 'C1',
      desc: '必须打印 MARKER-OK',
      check: `node -e "process.exit(0)"`,
      expectContains: ['MARKER-OK'],
      covers: [],
    };
    expect(writeBase({ doneCriteria: [noMarker] }).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(20);
    expect(r.out).toContain('FAIL C1');

    // 正例对照：同一个判据，只要真打印标记就必须变成 PASS（否则上面的 FAIL 可能是别的原因）
    const withMarker = { ...noMarker, check: `node -e "console.log('MARKER-OK')"` };
    const file = writePayload(
      { ...basePayload(), doneCriteria: [withMarker] },
      'payload-marker.json',
    );
    expect(runCli(['write', '--file', file, '--on-conflict', 'abandon']).code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
  });

  it('超时 ⇒ 记 fail（exit 20），digest 明说「超时」，exitCode 记 124（恒绿废实现会红在这条）', () => {
    const slow = {
      id: 'C1',
      desc: '故意睡 4 秒，超时设 300ms',
      check: `node -e "setTimeout(()=>{},4000)"`,
      expectContains: [],
      timeoutMs: 300,
      covers: [],
    };
    expect(writeBase({ doneCriteria: [slow] }).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(20);
    const evidence = readState().evidence.at(-1);
    expect(evidence.exitCode).toBe(124);
    expect(evidence.digest).toContain('超时');
  });

  it('阶梯自证：exit 0 / exit 1 / 超时 三种判据分别得 0 / 20 / 20（「恒绿」与「恒空」两种废实现都过不去）', () => {
    /**
     * 配变异探针验证有牙：把 `pass = !timedOut && exitCode === 0 && missing.length === 0`
     * 改成 `pass = true` ⇒ 本用例红；改成 `pass = false` ⇒ 第一条断言红。
     * 单测若只断言「有 fail 时 exit 20」，一个「恒 20」的实现照样能骗过。
     */
    /**
     * 每条用例各自带预算，**不再共用一个 300ms**（2026-11-14 T4.1 实测修正）。
     *
     * 坏尺子实录：这条阶梯原先给三条都设 `timeoutMs: 300`，本意是「让它快点跑完」。
     * 但 300ms 同时是**「这台机器起一个 node 进程要多久」**的预算——空载实测 p50=68ms
     * 看着有 4.4 倍余量，一旦并发（全量 verify 15 个 worker / 或 16 核满载）实测
     * p50=636ms、p90=1272ms、max=5298ms，**30/30 次都超 300ms** ⇒ `spawnSync` 记
     * `status === null` ⇒ 记 124 ⇒ 判据 fail ⇒ 这条用例红在「expected 20 to be 0」。
     * 也就是说：**机器一忙，它就指控「判据语义坏了」**，而语义压根没动。
     *
     * 分开口径：前两条的论点是「成败判定」（exit 0 ⇒ pass、exit 1 ⇒ fail），与快慢无关，
     * 给足预算；只有第三条「超时」必须保留小预算——它测的正是「超时要记 fail」，
     * 4s 睡眠 vs 300ms 有 13 倍余量，机器再忙也仍然是超时。
     */
    const cases = [
      [`node -e "process.exit(0)"`, 0, 300_000],
      [`node -e "process.exit(1)"`, 20, 300_000],
      [`node -e "setTimeout(()=>{},4000)"`, 20, 300],
    ] as const;
    for (const [check, expected, timeoutMs] of cases) {
      fs.rmSync(statePath(), { force: true });
      const criterion = {
        id: 'C1',
        desc: check,
        check,
        expectContains: [],
        timeoutMs,
        covers: [],
      };
      const file = writePayload(
        { ...basePayload(), doneCriteria: [criterion] },
        `p-${expected}-${Math.random()}.json`,
      );
      expect(runCli(['write', '--file', file, '--skip-baseline']).code).toBe(0);
      expect(runCli(['check']).code).toBe(expected);
    }
    // 同上：本用例三轮 × 每轮 2 次进程启动，默认 5s 是「机器快不快」的预算。
    // 改成 300ms 预算后负载下不再红在断言上，而是红在 vitest 的 5s 上（实测）——
    // 换了个地方却还是同一把坏尺子，所以这里也要显式给足。
  }, 60_000);

  it('无记录 ⇒ exit 3 且明说「无记录」（不许把「没判据」当成「全部通过」）', () => {
    const r = runCli(['check']);
    expect(r.code).toBe(3);
    expect(r.out).toContain('无记录');
  });

  it('JSON 损坏 ⇒ exit 3 + 生成 .corrupt-* 备份 + 原文件一字未改', () => {
    fs.writeFileSync(statePath(), '{ this is not json', 'utf8');
    const r = runCli(['check']);
    expect(r.code).toBe(3);
    expect(r.out).toContain('记录损坏');
    const backups = fs.readdirSync(stateDir).filter((f) => f.includes('.corrupt-'));
    expect(backups.length).toBe(1);
    expect(fs.readFileSync(statePath(), 'utf8')).toBe('{ this is not json');
  });

  it('证据落盘：JSON 只存 ≤300 字摘要 + logPath，全文进日志文件（超长输出不胀大 JSON）', () => {
    const noisy = {
      id: 'C1',
      desc: '输出 5000 字符',
      check: `node -e "console.log('y'.repeat(5000))"`,
      expectContains: [],
      covers: [],
    };
    expect(writeBase({ doneCriteria: [noisy] }).code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
    const evidence = readState().evidence.at(-1);
    expect(evidence.digest.length).toBeLessThanOrEqual(300);
    expect(evidence.logPath).toBeTruthy();
    const logAbs = path.isAbsolute(evidence.logPath)
      ? evidence.logPath
      : path.join(REPO_ROOT, evidence.logPath);
    expect(fs.existsSync(logAbs)).toBe(true);
    expect(fs.readFileSync(logAbs, 'utf8').length).toBeGreaterThan(5000);
  });

  it('mustBeTracked 未入库 ⇒ 即使 check 命令 exit 0 也判 **FAIL（exit 20）**，digest 明说「未入库」', () => {
    const criterion = {
      ...countingCriterion('C1'), // exit 0
      mustBeTracked: ['scripts/.never-committed-probe.mjs'],
    };
    const payload = {
      instruction: '测试：已入库断言',
      doneCriteria: [criterion],
      steps: [{ id: 1, goal: 'g', targets: [], criteria: ['C1'] }],
    };
    expect(runCli(['write', '--file', writePayload(payload), '--skip-baseline']).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(20);
    expect(r.out).toContain('FAIL C1');
    const evidence = readState().evidence.at(-1);
    expect(evidence.exitCode).toBe(0); // 命令本身是 0 —— 失败只能来自入库断言
    expect(evidence.digest).toContain('未入库');
  });

  it('mustBeTracked 已入库 ⇒ PASS（正例：证明上一条的 FAIL 只因为「未入库」）', () => {
    const criterion = { ...countingCriterion('C1'), mustBeTracked: ['package.json'] };
    const payload = {
      instruction: '测试：已入库断言正例',
      doneCriteria: [criterion],
      steps: [{ id: 1, goal: 'g', targets: [], criteria: ['C1'] }],
    };
    expect(runCli(['write', '--file', writePayload(payload), '--skip-baseline']).code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
  });

  it('digest 去掉 ANSI 颜色码（真机上 C3 的摘要曾是一条 `\u001b[36m RUN`，人读不了）', () => {
    const colored = {
      id: 'C1',
      desc: '带颜色的输出',
      // 真跑 vitest 时输出就是这样：摘要若不剥色，JSON 里存的是转义字节而不是人话
      check: `node -e "console.log('\\u001b[36mMARKER\\u001b[39m')"`,
      expectContains: [],
      covers: [],
    };
    expect(writeBase({ doneCriteria: [colored] }).code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
    const evidence = readState().evidence.at(-1);
    expect(evidence.digest).toContain('MARKER');
    expect(evidence.digest).not.toContain('\u001b[');
  });

  it('check --step：只跑该步关联的判据（别的步的判据不进本次证据）', () => {
    const c1 = countingCriterion('C1');
    const c2 = countingCriterion('C2', 1);
    const file = writePayload({
      ...basePayload(),
      doneCriteria: [c1, c2],
      steps: [
        { id: 1, goal: '第一步', criteria: ['C1'] },
        { id: 2, goal: '第二步', criteria: ['C2'] },
      ],
    });
    expect(runCli(['write', '--file', file]).code).toBe(0);
    const r = runCli(['check', '--step', '1']);
    expect(r.code).toBe(0);
    const evidence = readState().evidence;
    expect(evidence.map((e: { checkId: string }) => e.checkId)).toEqual(['C1']);
  });

  it('check --step 到没有判据的步 ⇒ exit 2（「无事可做」不等于「通过」）', () => {
    const file = writePayload({
      ...basePayload(),
      steps: [
        { id: 1, goal: '第一步', criteria: ['C1'] },
        { id: 2, goal: '没有判据的步', criteria: [] },
      ],
    });
    expect(runCli(['write', '--file', file]).code).toBe(0);
    expect(runCli(['check', '--step', '2']).code).toBe(2);
  });
});

// ── 候选 13：expectContains 比对前先剥 ANSI（与摘要同源）──────────────

describe('候选 13：expectContains 比对前先剥 ANSI（与摘要同源；期望值按屏幕可见文本写）', () => {
  /**
   * ## 缺陷（2026-12-15 候选 12 收尾实测，不是推断）
   *
   * `runCriterion` 的 `missing` 拿 `output.includes(s)` 比对**含 ANSI 的原始输出**，
   * 而 `digestOf` 早已 `stripAnsi` ⇒ 同一份 vitest 带色输出「摘要里没有颜色码、判据却不命中」：
   * 候选 12 的 C1/C2（`expectContains` = `"Test Files  1 passed"`）让 `dedup` 报 `verdict=not-done`，
   * 而目标用例实跑 7/7、既有 127 条全绿。同族：`verify-guard.mjs:234` 早就 `const clean = stripAnsi(output)`。
   *
   * ## 口径（用户裁决取向 ①）
   *
   * **只剥输出侧**：`plainOutput = stripAnsi(output)` 后再比对（与摘要同一份 `stripAnsi` 实现，
   * `lib/signal-lines.mjs`；不新造正则）。
   * - `run.output` 仍是**原始带色文本**（证据全文原样落盘，T5 钉住）——**这一条是 M3 的断言落点**：
   *   「把 output 整个换成 stripAnsi 后」T5 必须红，否则 M3 只证明了「用例红了」，
   *   没证明「run.output 该保持原始带色」；
   * - **期望值按屏幕可见文本写**：期望自带颜色码**不承诺命中**（两边都剥是另一个取向，本轮不做）。
   *
   * ## 配变异探针验证有牙（见执行日志 `.tmp-20261215-c13-mutation.mjs`）
   *
   * | 变异 | 咬点 |
   * |---|---|
   * | M1 撤掉剥色（`missing` 用回 `output`） | T1 / T4 红 |
   * | M2 `missing` 恒空 | T2 红（+ 既有「exit 0 但缺 expectContains ⇒ exit 20」） |
   * | M3 `output` 整体换成 `stripAnsi(output)` | T1 / T4 / T5 红（T5 = 落盘证据丢了原始带色） |
   */

  /** 真 vitest 汇总行的带色形状（`Test Files` 与 `1 passed` 之间夹着颜色码）——实测取自此机输出。 */
  const COLORED_CHECK = `node -e "console.log('\\u001b[2m Test Files \\u001b[22m \\u001b[1m\\u001b[32m1 passed\\u001b[39m \\u001b[90m(1)\\u001b[39m')"`;

  const coloredCriterion = {
    id: 'C1',
    desc: '带色输出 + 期望按可见文本写',
    check: COLORED_CHECK,
    expectContains: ['Test Files  1 passed'],
    covers: [],
  };

  it('T1 带色输出命中 plain 期望（修前红：raw.includes=false / plain.includes=true）', () => {
    expect(writeBase({ doneCriteria: [coloredCriterion] }).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code, `带色输出 + 可见文本期望必须 PASS：\n${r.out}`).toBe(0);
    expect(r.out).toContain('PASS C1');
  });

  it('T2 **否定面**：带色输出但缺期望 ⇒ 仍 exit 20，digest 明说 expectContains 缺（剥色不得把缺失判定变成恒绿）', () => {
    const missing = { ...coloredCriterion, expectContains: ['NOT-THERE'] };
    expect(writeBase({ doneCriteria: [missing] }).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(20);
    expect(r.out).toContain('FAIL C1');
    const evidence = readState().evidence.at(-1);
    expect(evidence.digest).toContain('expectContains 缺 "NOT-THERE"');
  });

  it('T3 带色 OK 但 exit(1) ⇒ 仍 exit 20（命中文本不得松掉 exitCode 那条 AND）', () => {
    const fail = {
      id: 'C1',
      desc: '打印了期望文本（带色）但退出码 1',
      check: `node -e "console.log('\\u001b[32mOK\\u001b[39m'); process.exit(1)"`,
      expectContains: ['OK'],
      covers: [],
    };
    expect(writeBase({ doneCriteria: [fail] }).code).toBe(0);
    expect(runCli(['check']).code).toBe(20);
  });

  it('T4 终态入口同源：带色判据 ⇒ update --set-status done 也走剥色后的比对（exit 0）', () => {
    expect(writeBase({ doneCriteria: [coloredCriterion] }).code).toBe(0);
    const r = runCli(['update', '--set-status', 'done', '--reason', '带色输出在终态入口也应命中']);
    expect(r.code, `终态重跑同样走 runCriterion：\n${r.out}`).toBe(0);
    expect(readState().status).toBe('done');
  });

  it('T5 证据全文保留原始带色文本（run.output 不剥色；M3 的断言落点）', () => {
    expect(writeBase({ doneCriteria: [coloredCriterion] }).code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
    const evidence = readState().evidence.at(-1);
    expect(evidence.logPath).toBeTruthy();
    const logAbs = path.isAbsolute(evidence.logPath)
      ? evidence.logPath
      : path.join(REPO_ROOT, evidence.logPath);
    const raw = fs.readFileSync(logAbs, 'utf8');
    expect(raw, '证据全文必须保留原始带色字节（只剥比对面，不剥落盘面）').toContain('\u001b[');
    expect(raw).toContain('Test Files');
  });
});

// ── 候选 9：耗时进证据 header，guard 不碰时钟 ────────────────────
//
// 病：`verify-guard` 通过时证据只有一行（`C4a OK 202 文件 / 2924 用例`），
// 事后看不出「verify 真跑了多久」。
//
// 口径（2026-12-15 用户裁决）：**耗时只进 `instruction-state` 证据 header**
// （`# durationMs: <毫秒>`，紧跟 `# at:`），只测子进程那段；**不进 JSON 证据条目**、
// **不进 digest / pass 判定**；`verify-guard.mjs` 一行不改（通过行仍是
// `C9a OK N 文件 / N 用例`，不含耗时）。
//
// 配变异探针验证有牙（M1 删 header 行 / M2 durationMs 恒 0 / M3 拿 durationMs 做 pass 判定）：
//
// | 变异 | 咬点 |
// |---|---|
// | M1 删 `# durationMs:` header 行 | T1 / T2 / T3 / T4 红（T4 也要从 header 读耗时） |
// | M2 durationMs 恒 0 | T3（下界 0.8×timeoutMs）+ T4（相对比较）红 |
// | M3 拿 durationMs 做 pass 判定 | T6（源码护栏）+ 行为上 sleep 判据变 fail |
describe('候选 9：耗时进证据 header（诊断读数，不参与判定）', () => {
  const logTextOf = (evidence: { logPath: string }): string => {
    const abs = path.isAbsolute(evidence.logPath)
      ? evidence.logPath
      : path.join(REPO_ROOT, evidence.logPath);
    return fs.readFileSync(abs, 'utf8');
  };

  const durationOf = (logText: string): number => {
    const m = logText.match(/^# durationMs: (\d+)$/m);
    expect(m, `header 缺 # durationMs: <毫秒>：\n${logText.slice(0, 400)}`).toBeTruthy();
    return Number(m?.[1]);
  };

  it('T1 通过判据：证据 header 有 # durationMs: \\d+；JSON 证据条目不写 durationMs', () => {
    expect(writeBase({ doneCriteria: [countingCriterion('C1')] }).code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
    const evidence = readState().evidence.at(-1);
    expect(evidence.logPath).toBeTruthy();
    const logText = logTextOf(evidence);
    expect(durationOf(logText)).toBeGreaterThanOrEqual(0);
    // 紧跟在 `# at:` 之后（# at: 后下一行就是 durationMs）
    expect(logText).toMatch(/^# at: .*\n# durationMs: \d+\n/m);
    // JSON 证据条目**不写** durationMs（不进 digest、不进 pass 判定）
    expect(evidence).not.toHaveProperty('durationMs');
    expect(JSON.stringify(evidence)).not.toContain('durationMs');
  });

  it('T2 失败判据：证据 header 也有 # durationMs: \\d+（诊断只加在绿上没有意义）', () => {
    expect(writeBase({ doneCriteria: [countingCriterion('C1', 1)] }).code).toBe(0);
    expect(runCli(['check']).code).toBe(20);
    const evidence = readState().evidence.at(-1);
    const logText = logTextOf(evidence);
    expect(durationOf(logText)).toBeGreaterThanOrEqual(0);
    expect(evidence).not.toHaveProperty('durationMs');
  });

  it('T3 超时路径：durationMs ≈ timeoutMs（下界 0.8×timeoutMs 咬住恒 0，上界 3×timeoutMs 防满载假红）', () => {
    const timeoutMs = 300;
    const timeoutCriterion = {
      id: 'C1',
      desc: '超时判据（sleep 4s，budget 300ms）',
      check: 'node -e "setTimeout(()=>{}, 4000)"',
      expectContains: [],
      covers: [],
      timeoutMs,
    };
    const file = writePayload(basePayload({ doneCriteria: [timeoutCriterion] }));
    expect(runCli(['write', '--file', file, '--skip-baseline']).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(20);
    expect(r.out).toContain('超时');
    const evidence = readState().evidence.at(-1);
    const durationMs = durationOf(logTextOf(evidence));
    // 下界不能是 0：否则「durationMs 恒 0」也能过下界（M2 探针的咬点）
    expect(durationMs).toBeGreaterThanOrEqual(timeoutMs * 0.8);
    // 上界取宽：满载时 spawnSync 结束可能略晚于 timeoutMs，硬卡 close 值有假红风险
    expect(durationMs).toBeLessThanOrEqual(timeoutMs * 3);
    expect(evidence).not.toHaveProperty('durationMs');
  });

  it('T4 相对比较：sleep 1500ms 的判据 durationMs 严格大于立即返回的判据（咬「恒 0」废实现）', () => {
    const sleepCriterion = {
      id: 'C1',
      desc: 'sleep 1500ms',
      check: 'node -e "setTimeout(()=>{}, 1500)"',
      expectContains: [],
      covers: [],
    };
    const fastCriterion = {
      id: 'C2',
      desc: '立即返回',
      check: 'node -e "process.exit(0)"',
      expectContains: [],
      covers: [],
    };
    const file = writePayload(
      basePayload({
        doneCriteria: [sleepCriterion, fastCriterion],
        steps: [
          {
            id: 1,
            goal: '第一步',
            targets: ['docs/12'],
            criteria: ['C1', 'C2'],
            status: 'pending',
          },
        ],
      }),
    );
    expect(runCli(['write', '--file', file, '--skip-baseline']).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code, `两条判据都应通过：\n${r.out}`).toBe(0);
    const evidence = readState().evidence.slice(-2);
    const sleepEv = evidence.find((e: { checkId: string }) => e.checkId === 'C1');
    const fastEv = evidence.find((e: { checkId: string }) => e.checkId === 'C2');
    expect(sleepEv).toBeTruthy();
    expect(fastEv).toBeTruthy();
    const sleepMs = durationOf(logTextOf(sleepEv));
    const fastMs = durationOf(logTextOf(fastEv));
    expect(sleepMs).toBeGreaterThan(fastMs);
  });

  it('T6 源码护栏：durationMs 不参与比较、不进 pass 判定（M3 拿它做判定 ⇒ 这条红）', () => {
    const src = fs.readFileSync(path.join(REPO_ROOT, 'scripts/instruction-state.mjs'), 'utf8');
    const withDur = src.split(/\r?\n/).filter((l) => l.includes('durationMs'));
    // 正例自证：源码里必须真有 durationMs 字样，否则本条护栏恒绿
    expect(withDur.length).toBeGreaterThan(0);
    const comparison = /(>=|<=|===|!==|==|!=|>|<)/;
    const offenders = withDur.filter((l) => {
      const stripped = l.replace(/=>/g, '');
      return comparison.test(stripped) || /\bpass\b/.test(stripped);
    });
    expect(
      offenders,
      `durationMs 只允许「记时间 / 写 header / 回传」，不许出现在比较或 pass 判定里：\n${offenders.join('\n')}`,
    ).toEqual([]);
  });
});

// ── update：推进步骤 ──────────────────────────────────────────

describe('update --step：推进与「单步 done」的复用语义（docs/12 §4.5）', () => {
  it('--status in_progress ⇒ currentStep 指向该步', () => {
    const file = writePayload({
      ...basePayload(),
      steps: [
        { id: 1, goal: '一', criteria: ['C1'] },
        { id: 2, goal: '二', criteria: ['C1'] },
      ],
    });
    expect(runCli(['write', '--file', file]).code).toBe(0);
    expect(runCli(['update', '--step', '2', '--status', 'in_progress']).code).toBe(0);
    expect(readState().currentStep).toBe(2);
  });

  it('--status done 且无 evidence ⇒ 现跑判据，通过则 done + evidence 记 reused:false', () => {
    expect(writeBase().code).toBe(0);
    const r = runCli(['update', '--step', '1', '--status', 'done']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('复用 0 条');
    const step = readState().steps[0];
    expect(step.status).toBe('done');
    expect(step.evidence.length).toBe(1);
    expect(step.evidence[0].reused).toBe(false);
    expect(readState().currentStep).toBeNull();
  });

  it('**判据 fail ⇒ 拒绝标记 done（exit 21），步骤状态不变**（无 evidence 也不能想当然放行）', () => {
    expect(writeBase({ doneCriteria: [countingCriterion('C1', 1)] }).code).toBe(0);
    const r = runCli(['update', '--step', '1', '--status', 'done']);
    expect(r.code).toBe(21);
    expect(readState().steps[0].status).toBe('pending');
  });

  it('没有关联判据的步骤不许标 done（exit 21：无法证明 ≠ 已证明）', () => {
    const file = writePayload({
      ...basePayload(),
      steps: [{ id: 1, goal: '无边界的步', criteria: [] }],
    });
    expect(runCli(['write', '--file', file]).code).toBe(0);
    expect(runCli(['update', '--step', '1', '--status', 'done']).code).toBe(21);
  });

  it('复用：刚 check 过的 evidence（≤10 分钟）⇒ 不重跑（计数器不变），记 reused:true + reusedFrom', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
    const afterCheck = countRuns();
    // 1 次来自 write 的基线实测（没给 --skip-baseline），1 次来自 check —— 数清是为了让下一条断言有牙
    expect(afterCheck).toBe(2);
    const r = runCli(['update', '--step', '1', '--status', 'done']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('复用 1 条');
    expect(countRuns()).toBe(afterCheck); // 没有重跑
    const entry = readState().steps[0].evidence.at(-1);
    expect(entry.reused).toBe(true);
    expect(typeof entry.reusedFrom).toBe('string');
  });

  it('TTL 过期（evidence 是 30 分钟前）⇒ 强制重跑（计数器 +1）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
    const before = countRuns();
    const state = readState();
    const old = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    for (const e of state.evidence) e.at = old;
    fs.writeFileSync(statePath(), JSON.stringify(state, null, 2), 'utf8');

    expect(runCli(['update', '--step', '1', '--status', 'done']).code).toBe(0);
    expect(countRuns()).toBe(before + 1);
  });

  it('HEAD 变了（evidence.head 与当前不一致）⇒ 强制重跑（10 分钟只防旧，防不了「刚改完又复用」）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
    const before = countRuns();
    const state = readState();
    for (const e of [...state.evidence, ...state.steps[0].evidence]) e.head = 'deadbee';
    fs.writeFileSync(statePath(), JSON.stringify(state, null, 2), 'utf8');

    expect(runCli(['update', '--step', '1', '--status', 'done']).code).toBe(0);
    expect(countRuns()).toBe(before + 1);
  });

  it('--reuse-evidence ⇒ 允许跨 HEAD 复用，并留痕 reusedAcrossHead:true（不静默放宽）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
    const before = countRuns();
    const state = readState();
    for (const e of state.evidence) e.head = 'deadbee';
    fs.writeFileSync(statePath(), JSON.stringify(state, null, 2), 'utf8');

    expect(runCli(['update', '--step', '1', '--status', 'done', '--reuse-evidence']).code).toBe(0);
    expect(countRuns()).toBe(before);
    const entry = readState().steps[0].evidence.at(-1);
    expect(entry.reused).toBe(true);
    expect(entry.reusedAcrossHead).toBe(true);
  });

  it('--status 非法 ⇒ exit 2；步骤不存在 ⇒ exit 2', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['update', '--step', '1', '--status', 'finished']).code).toBe(2);
    expect(runCli(['update', '--step', '99', '--status', 'done']).code).toBe(2);
  });
});

// ── update：终态 ──────────────────────────────────────────────

describe('update --set-status：终态门槛', () => {
  it('**有判据 fail ⇒ 拒绝 done（exit 21），status 仍 in_progress、doneProof 仍 null**', () => {
    expect(writeBase({ doneCriteria: [countingCriterion('C1', 1)] }).code).toBe(0);
    const r = runCli(['update', '--set-status', 'done']);
    expect(r.code).toBe(21);
    const state = readState();
    expect(state.status).toBe('in_progress');
    expect(state.doneProof).toBeNull();
  });

  it('全部通过 ⇒ done，且**全部 reused:false**（终态不豁免：宁可多跑一次）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['check']).code).toBe(0); // 先制造「新鲜且通过」的历史证据
    const r = runCli(['update', '--set-status', 'done']);
    expect(r.code).toBe(0);
    const state = readState();
    expect(state.status).toBe('done');
    expect(state.doneProof.criteria.length).toBe(1);
    expect(state.doneProof.head).toBeTruthy();
    const lastEvidence = state.evidence.at(-1);
    expect(lastEvidence.reused).toBe(false);
  });

  it('**档位说明必须打印**（护栏的护栏）：done 只覆盖 ①②，③已推送 明说「未判」', () => {
    /**
     * 这行是防止「判据全绿 = 已推送」误读的唯一机制（2026-11-08 用户裁决的三档口径）。
     * 没有它，看的人只会看到一堆 PASS，然后以为远端也有了。
     * 本地 `origin/main` 是缓存引用，可能过时——所以本机制**刻意不判** ③，只明示边界。
     */
    expect(writeBase().code).toBe(0);
    const r = runCli(['update', '--set-status', 'done']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('①已写入');
    expect(r.out).toContain('③已推送');
    expect(r.out).toContain('未判');
    expect(r.out).toContain('git log origin/main..HEAD'); // 要判就自己跑的那条命令
  });

  it('doneProof.tiers 留痕：committed 由 mustBeTracked 决定，pushed 恒为 unjudged', () => {
    const withTrack = { ...countingCriterion('C1'), mustBeTracked: ['package.json'] };
    const payload = {
      instruction: '测试：tiers 留痕',
      doneCriteria: [withTrack],
      steps: [{ id: 1, goal: 'g', targets: [], criteria: ['C1'] }],
    };
    expect(runCli(['write', '--file', writePayload(payload), '--skip-baseline']).code).toBe(0);
    expect(runCli(['update', '--set-status', 'done']).code).toBe(0);
    const tiers = readState().doneProof.tiers;
    expect(tiers.written).toBe('covered');
    expect(tiers.committed).toBe('covered-by:C1');
    expect(tiers.pushed).toBe('unjudged'); // 刻意不判，不是「已推送」
  });

  it('没有 mustBeTracked 的判据 ⇒ committed 记 not-covered（不许默认当已提交）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['update', '--set-status', 'done']).code).toBe(0);
    const tiers = readState().doneProof.tiers;
    expect(tiers.committed).toBe('not-covered');
    expect(tiers.pushed).toBe('unjudged');
  });

  /**
   * 2026-11-12 收尾时踩到：`--set-status done --reason "..."` 的 reason 被**静默丢弃**
   * （脚本只在 blocked/abandoned 分支用它）。调用方认真写了「这次 done 覆盖到哪、发布提交是谁」，
   * 收下后一个字没存、也不报错 ⇒ 事后只能看到 head 与一堆 exitCode，看不出「凭什么 done」。
   *
   * 这是本仓定义的**危险失败**：不报错、安静地丢掉用户输入。故补三条（含否定面与变异探针口径）：
   * ① 给了 reason ⇒ 落进 `doneProof.reason`，且 stdout 回显（存了不打印 = 要人翻 JSON）；
   * ② **否定面**：不给 reason ⇒ `doneProof` 里**不许**出现 `reason` 键（空壳字段比没有更糟，
   *    后人看到 `reason: ""` 会以为「当时确实没说明」，而实际是脚本没记）；
   * ③ 与 blocked 的 `blockedReason` 不串（两条路径各记各的字段）。
   */
  it('done 收下 --reason ⇒ 记进 doneProof.reason 并回显（曾经被静默丢弃）', () => {
    const payload = {
      instruction: '测试：done 的 reason 留痕',
      doneCriteria: [countingCriterion('C1')],
      steps: [{ id: 1, goal: 'g', targets: [], criteria: ['C1'] }],
    };
    expect(runCli(['write', '--file', writePayload(payload), '--skip-baseline']).code).toBe(0);
    const note = 'v5.1.0 已发布，发布提交 61a1fc1';
    const r = runCli(['update', '--set-status', 'done', '--reason', note]);
    expect(r.code).toBe(0);
    // 落盘
    expect(readState().doneProof.reason).toBe(note);
    // 回显（存了却不打印，等于要人去翻 JSON）
    expect(r.out).toContain(note);
  });

  it('否定面：不给 --reason ⇒ doneProof 里不出现 reason 空壳键（老调用方仍可 done）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['update', '--set-status', 'done']).code).toBe(0);
    const proof = readState().doneProof;
    // 改坏方式：写成 `reason: doneReason || ''` ⇒ 这条红（空字符串键会出现）
    expect(Object.hasOwn(proof, 'reason'), '不传 reason 却出现了 reason 键').toBe(false);
    // 反向自证：doneProof 本身是写了的（否则上面那条会因为「根本没有 doneProof」而假绿）
    expect(proof.head).toBeTruthy();
    expect(proof.criteria.length).toBeGreaterThan(0);
  });

  it('blocked 缺 --reason ⇒ exit 2（否则下次「继续」只能猜）；给了 reason ⇒ 记 blockedReason', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['update', '--set-status', 'blocked']).code).toBe(2);
    expect(runCli(['update', '--set-status', 'blocked', '--reason', '等你裁决口径']).code).toBe(0);
    expect(readState().blockedReason).toBe('等你裁决口径');
  });

  it('**终态也因此堵死「done 但没入库」**：mustBeTracked 未入库 ⇒ 拒绝 done（exit 21）', () => {
    /**
     * 这条是 2026-11-08 事故的正面收口：当时 `--set-status done` 只重跑 `check` 命令，
     * 而判据没断言入库，于是 done 与 `??` 同时成立。现在终态会连 mustBeTracked 一起重跑。
     */
    const criterion = {
      ...countingCriterion('C1'),
      mustBeTracked: ['scripts/.never-committed-probe.mjs'],
    };
    const payload = {
      instruction: '测试：终态也要求已入库',
      doneCriteria: [criterion],
      steps: [{ id: 1, goal: 'g', targets: [], criteria: ['C1'] }],
    };
    expect(runCli(['write', '--file', writePayload(payload), '--skip-baseline']).code).toBe(0);
    const r = runCli(['update', '--set-status', 'done']);
    expect(r.code).toBe(21);
    const state = readState();
    expect(state.status).toBe('in_progress');
    expect(state.doneProof).toBeNull();
  });

  it('--set-status in_progress ⇒ exit 2（推进由 --step 隐含，不提供两个入口）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['update', '--set-status', 'in_progress']).code).toBe(2);
  });
});

// ── update：followUp 转化 ────────────────────────────────────

describe('update --followup：记录不是目的，当场转化才是（docs/12 §3.2）', () => {
  it('--kind criteria 缺 --check ⇒ exit 2（否则只是一句备注，不是判据）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['update', '--followup', '别忘了先跑 verify', '--kind', 'criteria']).code).toBe(
      2,
    );
  });

  it('--kind criteria ⇒ doneCriteria 新增 + 挂到 currentStep 的步 + followUps 记 turnedInto', () => {
    expect(writeBase().code).toBe(0);
    const r = runCli([
      'update',
      '--followup',
      '别忘了先跑 verify',
      '--kind',
      'criteria',
      '--check',
      `node -e "process.exit(0)"`,
      '--id',
      'C2',
    ]);
    expect(r.code).toBe(0);
    const state = readState();
    expect(state.doneCriteria.map((c: { id: string }) => c.id)).toContain('C2');
    expect(state.steps[0].criteria).toContain('C2');
    expect(state.followUps[0].turnedInto).toEqual({ kind: 'criteria', id: 'C2', stepId: 1 });
  });

  it('--kind step ⇒ 只追加到末尾（不插队，插队属须报批的 --adjust-steps）', () => {
    const file = writePayload({
      ...basePayload(),
      steps: [
        { id: 1, goal: '一', criteria: ['C1'] },
        { id: 2, goal: '二', criteria: ['C1'] },
      ],
    });
    expect(runCli(['write', '--file', file]).code).toBe(0);
    expect(
      runCli([
        'update',
        '--followup',
        '顺便把 X 也改了',
        '--kind',
        'step',
        '--targets',
        'src/a.ts,src/b.ts',
      ]).code,
    ).toBe(0);
    const steps = readState().steps;
    expect(steps).toHaveLength(3);
    expect(steps[2].id).toBe(3);
    expect(steps[2].targets).toEqual(['src/a.ts', 'src/b.ts']);
  });

  // ── 候选 8：`--followup --kind criteria` 现在能声明「产物必须已入库」 ──
  //
  // 这组用例守的是「写入口」而不是判定逻辑：`runCriterion` / `digestOf` / `doneProof` 早就会按
  // `mustBeTracked` 判「已入库」，缺的只是命令行表达不出来。所以断言必须证明
  // **声明流到了执行器**（G2/G3 成对：同一条 check 命令，只差路径入没入库），
  // 而不是只证明「JSON 里多了一个键」——后者在「只写不读」的实现下照样绿。
  describe('候选 8：--must-be-tracked（新判据的「已入库」这一层要能声明）', () => {
    /** 仓库里确实不存在、也不会被误提交的探针路径（既有用例同款）。 */
    const UNTRACKED = 'scripts/.never-committed-probe.mjs';
    const OK_CHECK = `node -e "process.exit(0)"`;

    const addCriterion = (extra: string[]) =>
      runCli([
        'update',
        '--followup',
        '这条判据的产物必须进版本库',
        '--kind',
        'criteria',
        '--check',
        OK_CHECK,
        '--id',
        'C2',
        ...extra,
      ]);

    it('G1 传了 ⇒ 路径逐项落进 doneCriteria（挂到 currentStep 上）', () => {
      expect(writeBase().code).toBe(0);
      expect(addCriterion(['--must-be-tracked', UNTRACKED]).code).toBe(0);
      const state = readState();
      const c2 = state.doneCriteria.find((c: { id: string }) => c.id === 'C2');
      expect(c2.mustBeTracked).toEqual([UNTRACKED]);
      expect(state.steps[0].criteria).toContain('C2');
    });

    it('G2 声明了**未入库**路径 ⇒ check 判 FAIL（exit 20），digest 的路径就是那条完整相对路径', () => {
      expect(writeBase().code).toBe(0);
      expect(addCriterion(['--must-be-tracked', UNTRACKED]).code).toBe(0);
      const r = runCli(['check', '--step', '1']);
      expect(r.code).toBe(20);
      expect(r.out).toContain('FAIL C2');
      const ev = readState()
        .evidence.filter((e: { checkId: string }) => e.checkId === 'C2')
        .at(-1);
      expect(ev.exitCode).toBe(0); // 命令本身 0 —— 失败只能来自入库断言
      /**
       * 断言的是**完整相对路径**，不是「含『未入库』三个字」。
       * 后者在「路径被截断 / 归一化错了 / 报了一条别的未跟踪文件」三种实现下照样绿，
       * 而那三种实现给出的提示会把人指向错的文件。故用锚定正则钉住「未入库：<路径>（」整段。
       */
      expect(ev.digest).toMatch(/^未入库：scripts\/\.never-committed-probe\.mjs（/);
    });

    it('G3 声明了**已入库**路径 ⇒ check 通过（否定面：G2 的红只因未入库，不是恒红）', () => {
      expect(writeBase().code).toBe(0);
      expect(addCriterion(['--must-be-tracked', 'package.json']).code).toBe(0);
      expect(runCli(['check', '--step', '1']).code).toBe(0);
    });

    it('G4 空项（`a,,b`）⇒ exit 2 且状态文件一字未改（不许静默过滤）', () => {
      expect(writeBase().code).toBe(0);
      const before = fs.readFileSync(statePath(), 'utf8');
      const r = addCriterion(['--must-be-tracked', 'package.json,,scripts/x.mjs']);
      expect(r.code).toBe(2);
      expect(r.out).toContain('空项');
      expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
    });

    it('G4b 只写标志不给值 ⇒ exit 2（`--must-be-tracked --step 1` 不许被当成「没声明」）', () => {
      expect(writeBase().code).toBe(0);
      const r = addCriterion(['--must-be-tracked', '--step', '1']);
      expect(r.code).toBe(2);
      expect(r.out).toContain('需要一个逗号分隔');
      expect(readState().doneCriteria.map((c: { id: string }) => c.id)).toEqual(['C1']);
    });

    it('G5 --kind note / --kind step 同给 ⇒ exit 2（静默忽略 = 假的「已覆盖」）', () => {
      expect(writeBase().code).toBe(0);
      const before = fs.readFileSync(statePath(), 'utf8');
      for (const kind of ['note', 'step']) {
        const r = runCli([
          'update',
          '--followup',
          '顺便记一下',
          '--kind',
          kind,
          ...(kind === 'note' ? ['--why', '纯说明'] : []),
          '--must-be-tracked',
          UNTRACKED,
        ]);
        expect(r.code, `--kind ${kind} 必须被拒`).toBe(2);
        expect(r.out).toContain('只对 --kind criteria 有意义');
      }
      expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
    });

    it('G6 **不传** ⇒ 新判据里没有这个键（「不传保持今天行为」是字节事实，不是阅读结论）', () => {
      expect(writeBase().code).toBe(0);
      expect(addCriterion([]).code).toBe(0);
      const c2 = readState().doneCriteria.find((c: { id: string }) => c.id === 'C2');
      expect('mustBeTracked' in c2).toBe(false); // 不是 `=== undefined`：键存在但为空也要抓
    });
  });

  it('--kind note 缺 --why ⇒ exit 2；给了 why ⇒ 只记录不改造判据，且 instruction 一字未改', () => {
    expect(writeBase().code).toBe(0);
    const before = readState().instruction;
    expect(runCli(['update', '--followup', '这个不急', '--kind', 'note']).code).toBe(2);
    expect(
      runCli([
        'update',
        '--followup',
        '这个不急',
        '--kind',
        'note',
        '--why',
        '纯说明，无可验证内容',
      ]).code,
    ).toBe(0);
    const state = readState();
    expect(state.followUps[0].turnedInto).toEqual({ kind: 'note', why: '纯说明，无可验证内容' });
    expect(state.doneCriteria).toHaveLength(1);
    expect(state.instruction).toBe(before);
  });
});

// ── update：调整 steps ───────────────────────────────────────

describe('update --adjust-steps：自己不许改顺序（docs/12 §4.4）', () => {
  function twoStepPayload() {
    return writePayload({
      ...basePayload(),
      steps: [
        { id: 1, goal: '一', criteria: ['C1'] },
        { id: 2, goal: '二', criteria: ['C1'] },
        { id: 3, goal: '三', criteria: ['C1'] },
      ],
    });
  }

  it('**--approved-by self ⇒ exit 22，且 steps 与文件都一字未改**', () => {
    expect(runCli(['write', '--file', twoStepPayload()]).code).toBe(0);
    const before = fs.readFileSync(statePath(), 'utf8');
    const stepsFile = writePayload(
      {
        reason: '想插队',
        steps: [
          { id: 3, goal: '三', criteria: ['C1'] },
          { id: 1, goal: '一', criteria: ['C1'] },
          { id: 2, goal: '二', criteria: ['C1'] },
        ],
      },
      'steps.json',
    );
    const r = runCli(['update', '--adjust-steps', stepsFile, '--approved-by', 'self']);
    expect(r.code).toBe(22);
    expect(r.out).toContain('self 不算已批准');
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  });

  it('不给 --approved-by ⇒ exit 22（缺省不是「默认批准」）', () => {
    expect(runCli(['write', '--file', twoStepPayload()]).code).toBe(0);
    const stepsFile = writePayload(
      { steps: [{ id: 1, goal: '一', criteria: ['C1'] }] },
      'steps.json',
    );
    expect(runCli(['update', '--adjust-steps', stepsFile]).code).toBe(22);
  });

  it('--approved-by user ⇒ 写入成功 + revisions 留痕 + 旧 steps 归档进 history', () => {
    expect(runCli(['write', '--file', twoStepPayload()]).code).toBe(0);
    const stepsFile = writePayload(
      {
        reason: '第 3 步的判据依赖第 2 步产物，原顺序会假红',
        steps: [
          { id: 3, goal: '三', criteria: ['C1'] },
          { id: 1, goal: '一', criteria: ['C1'] },
          { id: 2, goal: '二', criteria: ['C1'] },
        ],
      },
      'steps.json',
    );
    const r = runCli(['update', '--adjust-steps', stepsFile, '--approved-by', 'user']);
    expect(r.code).toBe(0);
    const state = readState();
    expect(state.steps.map((s: { id: number }) => s.id)).toEqual([3, 1, 2]);
    expect(state.revisions[0].approvedBy).toBe('user');
    expect(state.revisions[0].before.length).toBe(3);
    expect(readHistory().filter((h) => h.kind === 'steps-revision')).toHaveLength(1);
  });

  it('删除已 done 的步骤 ⇒ exit 2（它的 evidence 指向具体产物状态）', () => {
    expect(runCli(['write', '--file', twoStepPayload()]).code).toBe(0);
    expect(runCli(['update', '--step', '1', '--status', 'done']).code).toBe(0);
    const stepsFile = writePayload(
      { steps: [{ id: 2, goal: '二', criteria: ['C1'] }] },
      'steps.json',
    );
    const r = runCli(['update', '--adjust-steps', stepsFile, '--approved-by', 'user']);
    expect(r.code).toBe(2);
    expect(r.out).toContain('不许删除');
  });

  it('重排已 done 的步骤 ⇒ exit 2（重排会让 currentStep 语义错乱）', () => {
    expect(runCli(['write', '--file', twoStepPayload()]).code).toBe(0);
    expect(runCli(['update', '--step', '1', '--status', 'done']).code).toBe(0);
    expect(runCli(['update', '--step', '2', '--status', 'done']).code).toBe(0);
    const stepsFile = writePayload(
      {
        steps: [
          { id: 2, goal: '二', criteria: ['C1'] },
          { id: 1, goal: '一', criteria: ['C1'] },
          { id: 3, goal: '三', criteria: ['C1'] },
        ],
      },
      'steps.json',
    );
    const r = runCli(['update', '--adjust-steps', stepsFile, '--approved-by', 'user']);
    expect(r.code).toBe(2);
    expect(r.out).toContain('不许重排');
  });
});

// ── update --supersede-criterion（判据作废，须用户批准） ──────
//
// 这组用例防的「废实现」各有不同，缺一条就漏一种：
//   | 废实现 | 会被哪条抓住 |
//   |---|---|
//   | 标 superseded 后 `check` **仍跑**它 | 「被取代的判据不再执行（计数器不变）」 |
//   | 标 superseded 时**删掉**原判据 | 「原判据仍在 doneCriteria 里，desc/check 逐字未改」 |
//   | 全部判据都能被标掉 ⇒ 零判据也能 done | 「最后一条不许被取代（恒绿防护）」 |
//   | `--approved-by self` 也认 | 「self ⇒ exit 22 且文件一字未改」 |
//   | `--by` 随便写个不存在的 id 也认 | 「取代者必须是真判据」 |
//   | 不给理由也能标 | 「缺 --reason ⇒ exit 22」 |
//   | 重复标记不报错 | 「已 superseded 再标 ⇒ exit 22」 |
describe('update --supersede-criterion：判据作废要用户批准，且原判据保留作历史', () => {
  /**
   * 两条判据：C1 计数、C2 计数；各自挂在一个步骤上。
   *
   * ⚠️ 必须配 `--skip-baseline` 写入：`write` 默认会**实测跑一遍**判据（写 baseline），
   * 那会让计数型判据的计数先 +2，从而把「check 只跑了 1 条」这条断言污染成 4。
   * 第一版就是这么红的（`expected 4 to be 2`）——**红在用例自己的前置动作**，
   * 不是产品。凡是「计数」当判据的用例，写入路径必须能证明**谁在计数**。
   */
  function writeTwoCriteria() {
    const file = writePayload({
      ...basePayload(),
      doneCriteria: [countingCriterion('C1'), countingCriterion('C2')],
      steps: [
        { id: 1, goal: '一', criteria: ['C1'], status: 'pending' },
        { id: 2, goal: '二', criteria: ['C2'], status: 'pending' },
      ],
    });
    return runCli(['write', '--file', file, '--skip-baseline']);
  }

  const supersede = (args: string[]) => runCli(['update', '--supersede-criterion', ...args]);

  it('--approved-by user ⇒ 标成 superseded，**原判据仍在且 desc/check 逐字未改**（历史不删）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    const before = readState().doneCriteria.find((c: { id: string }) => c.id === 'C1');
    const r = supersede([
      'C1',
      '--by',
      'C2',
      '--reason',
      '原期望值 26 是估算',
      '--approved-by',
      'user',
    ]);
    expect(r.code).toBe(0);

    const after = readState().doneCriteria.find((c: { id: string }) => c.id === 'C1');
    // 关键：不是删、不是改，而是**追加标记**
    expect(after).toBeDefined();
    expect(after.desc).toBe(before.desc);
    expect(after.check).toBe(before.check);
    expect(after.status).toBe('superseded');
    expect(after.supersededBy).toEqual(['C2']);
    expect(after.supersedeReason).toContain('26');
    expect(after.supersedeApprovedBy).toBe('user');
    // 取代者本身不受影响
    expect(
      readState().doneCriteria.find((c: { id: string }) => c.id === 'C2').status,
    ).toBeUndefined();
  });

  it('**被取代的判据 check 时不再执行**（计数判据的计数不变 ⇒ 不是「跑了也算 PASS」）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    // 先确认两条都会跑：跑一次 check，计数应 +2
    expect(runCli(['check']).code).toBe(0);
    const afterFirst = countRuns();
    expect(afterFirst).toBe(2);

    expect(
      supersede(['C1', '--by', 'C2', '--reason', '测试用', '--approved-by', 'user']).code,
    ).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(0);
    // 只跑了 C2 一条 ⇒ 计数只 +1。若实现「标了但照跑」，这里会是 4
    expect(countRuns()).toBe(afterFirst + 1);
    // 而且屏幕上要**明说**跳过了谁（否则「全 PASS」会被读成「每条都过」）
    expect(r.out).toContain('SKIP C1');
    expect(r.out).toContain('被 C2 取代');
  });

  it('**最后一条判据不许被取代**（零判据 ≠ 通过，恒绿防护）⇒ exit 20 且文件未改', () => {
    // 只有一条判据
    const file = writePayload({
      ...basePayload(),
      doneCriteria: [countingCriterion('C1')],
      steps: [{ id: 1, goal: '一', criteria: ['C1'], status: 'pending' }],
    });
    expect(runCli(['write', '--file', file]).code).toBe(0);
    const before = fs.readFileSync(statePath(), 'utf8');
    // 想用自己取代自己也不行；换一个也不存在的也不行 —— 这里测「无剩余」
    const r = supersede(['C1', '--by', 'C404', '--reason', '想全作废', '--approved-by', 'user']);
    expect(r.code).not.toBe(0);
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  });

  it('**--approved-by self ⇒ exit 22，且文件一字未改**（改判据 = 改「什么算做完」）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    const before = fs.readFileSync(statePath(), 'utf8');
    const r = supersede(['C1', '--by', 'C2', '--reason', '自己批准', '--approved-by', 'self']);
    expect(r.code).toBe(22);
    expect(r.out).toContain('self 不算已批准');
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  });

  it('不给 --approved-by ⇒ exit 22（缺省不是「默认批准」）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    expect(supersede(['C1', '--by', 'C2', '--reason', 'x']).code).toBe(22);
  });

  it('缺 --reason ⇒ exit 2（参数缺失；没理由的作废与「删掉」事后无法区分）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    const r = supersede(['C1', '--by', 'C2', '--approved-by', 'user']);
    // 退出码刻意**不是** 22：22 在本脚本专指「没批准」（NOT_APPROVED），
    // 参数缺失是 USAGE(2)。两类原因在调用方要能分开判，不许都塞一个码。
    expect(r.code).toBe(2);
    expect(r.out).toContain('--reason');
  });

  it('--by 指向不存在的判据 ⇒ exit 2（取代者必须是真判据，不能只写个编号）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    const r = supersede(['C1', '--by', 'C404', '--reason', 'x', '--approved-by', 'user']);
    expect(r.code).toBe(2);
    expect(r.out).toContain('不存在');
  });

  it('--by 为空 ⇒ exit 2（否则等于「悄悄删掉这条判据」）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    expect(supersede(['C1', '--reason', 'x', '--approved-by', 'user']).code).toBe(2);
  });

  it('重复标记 ⇒ exit 2（并说明已被谁取代）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    expect(supersede(['C1', '--by', 'C2', '--reason', 'x', '--approved-by', 'user']).code).toBe(0);
    const r = supersede(['C1', '--by', 'C2', '--reason', 'y', '--approved-by', 'user']);
    expect(r.code).toBe(2);
    expect(r.out).toContain('已经是 superseded');
  });

  it('留下审计痕迹：revisions 与 history 各一条 criteria-supersede（含原因与批准人）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    expect(
      supersede(['C1', '--by', 'C2', '--reason', '期望值漂移', '--approved-by', 'user']).code,
    ).toBe(0);
    const rev = readState().revisions.filter(
      (x: { kind?: string }) => x.kind === 'criteria-supersede',
    );
    expect(rev).toHaveLength(1);
    expect(rev[0].reason).toBe('期望值漂移');
    expect(rev[0].approvedBy).toBe('user');
    expect(rev[0].before.id).toBe('C1');
    const hist = readHistory().filter((h) => h.kind === 'criteria-supersede');
    expect(hist).toHaveLength(1);
    expect(hist[0].supersededBy).toEqual(['C2']);
  });

  it('与其它 update 形态互斥（同时给 --supersede-criterion 与 --set-status ⇒ exit 2）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    const r = runCli([
      'update',
      '--supersede-criterion',
      'C1',
      '--by',
      'C2',
      '--reason',
      'x',
      '--approved-by',
      'user',
      '--set-status',
      'done',
    ]);
    expect(r.code).toBe(2);
    expect(r.out).toContain('必须且只能用一种形态');
  });

  it('show 里被取代的判据显式标 SUPERSEDED（历史不能长得像现状）', () => {
    expect(writeTwoCriteria().code).toBe(0);
    expect(
      supersede(['C1', '--by', 'C2', '--reason', '期望值漂移', '--approved-by', 'user']).code,
    ).toBe(0);
    const r = runCli(['show']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('C1 🔁 SUPERSEDED');
    expect(r.out).toContain('被 C2 取代');
    expect(r.out).toContain('期望值漂移');
  });
});

// ── superseded 判据不许拦住**其它**入口（步进 / 查重） ─────────
//
// 上面那组只钉住了 `check` / `show` / `--set-status done` 三个入口。**这正是缺陷的形状**：
// 过滤器一度只接在 `check` 与 `--set-status done` 上，`update --step … --status done` 与
// `dedup` 漏接，于是功能**半失效**——
//
//   · 作废掉一条期望值写错的判据后，`check` 读出 9 PASS / 3 SKIP（看起来修好了）；
//   · 推步进照样去跑那条已作废的判据 ⇒ `FAIL V1 ｜ expectContains 缺 "zh 键数=26"`
//     ⇒ 整条指令「写对了却永远推不动」；
//   · `dedup` 也一样：拿一条永远红的旧判据判出 not-done，把**已完成**报成「没做完」。
//
// 半失效比全失效更难发现：屏幕上有一半入口说 PASS、另一半说 FAIL，看的人只会怀疑产品。
// 「要过滤的地方有几处」只能有一个答案来源（`activeCriteria` / `activeCriteriaById`），
// 下面两条用例正是证明「另外两个入口也从那里取」——**把过滤去掉任一处，它们必红**。
describe('superseded 判据不许拦住步进（--step --status done）', () => {
  const supersedeC2ByC1 = () =>
    runCli([
      'update',
      '--supersede-criterion',
      'C2',
      '--by',
      'C1',
      '--reason',
      '原期望值写错',
      '--approved-by',
      'user',
    ]);

  it('步骤里有已 superseded 的判据 ⇒ 不跑它、照常 done，且屏上打 SKIP（计数器为证）', () => {
    const file = writePayload({
      ...basePayload(),
      // C2 是 **exit=1** 的判据：只要它被跑一次，这条步进必然 exit 20 ⇒ 这条用例就红
      doneCriteria: [countingCriterion('C1'), countingCriterion('C2', 1)],
      steps: [{ id: 1, goal: '一', criteria: ['C1', 'C2'], status: 'pending' }],
    });
    expect(runCli(['write', '--file', file, '--skip-baseline']).code).toBe(0);
    expect(supersedeC2ByC1().code).toBe(0);

    const before = countRuns();
    const r = runCli(['update', '--step', '1', '--status', 'done']);
    expect(r.code).toBe(0);
    // 「没跑」必须用计数证明，不能靠屏幕文案：exit 0 也可能来自「一条都没跑」
    expect(countRuns()).toBe(before + 1);
    expect(r.out).toContain('SKIP C2');
    expect(readState().steps[0].status).toBe('done');
  });

  it('步骤的判据**全被** superseded ⇒ exit 21，且一条都不跑（没有有效判据 ≠ 通过）', () => {
    const file = writePayload({
      ...basePayload(),
      doneCriteria: [countingCriterion('C1'), countingCriterion('C2')],
      steps: [
        { id: 1, goal: '一', criteria: ['C2'], status: 'pending' },
        { id: 2, goal: '二', criteria: ['C1'], status: 'pending' },
      ],
    });
    expect(runCli(['write', '--file', file, '--skip-baseline']).code).toBe(0);
    // 步骤 1 只挂 C2；把 C2 作废后，这一步就没有有效判据了
    expect(supersedeC2ByC1().code).toBe(0);

    const before = countRuns();
    const r = runCli(['update', '--step', '1', '--status', 'done']);
    // 21（门槛不满足）而不是 20（判据有 fail）：这里**一条判据都没跑**，
    // 说「判据失败」是假话；真实结论是「没有有效判据 ⇒ 无法证明」。
    // 与 `check` 的「全被 superseded ⇒ exit 21」同码，调用方不必读文案去猜是哪一类。
    expect(r.code).toBe(21);
    expect(r.out).toContain('全被 superseded');
    expect(countRuns()).toBe(before);
    expect(readState().steps[0].status).toBe('pending');
  });
});

// ── 并发与形态校验 ───────────────────────────────────────────

describe('并发与形态校验', () => {
  it('判据运行期间状态文件被外部改动 ⇒ exit 23，且**不覆盖别人的写入**', () => {
    // 判据自己就是那个「另一个写入者」：它往状态文件里加一个字段
    const writer = {
      id: 'C1',
      desc: '模拟另一实例同时写状态文件',
      check: `node -e "const fs=require('fs');const p=process.env.CONCERTOAI_INSTRUCTION_DIR+'/concertoai-current-instruction.json';const j=JSON.parse(fs.readFileSync(p,'utf8'));j.touchedByOther=true;fs.writeFileSync(p,JSON.stringify(j,null,2))"`,
      expectContains: [],
      covers: [],
    };
    expect(writeBase({ doneCriteria: [writer] }).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(23);
    expect(r.out).toContain('并发冲突');
    // 别人的改动必须还在（没被我用旧内存版本盖掉）
    expect(readState().touchedByOther).toBe(true);
  });

  it('update 必须且只能用一种形态（同时给 --step 与 --set-status ⇒ exit 2）', () => {
    expect(writeBase().code).toBe(0);
    const r = runCli(['update', '--step', '1', '--status', 'done', '--set-status', 'done']);
    expect(r.code).toBe(2);
    expect(r.out).toContain('只能用一种形态');
  });

  it('未知子命令 / 无参数 ⇒ exit 2 并打印用法', () => {
    const unknown = runCli(['nope']);
    expect(unknown.code).toBe(2);
    const none = runCli([]);
    expect(none.code).toBe(2);
    expect(none.out).toContain('用法');
  });

  it('任何形态都不许改 instruction（推进/追加 followUp 后仍与原文逐字相同）', () => {
    const original = '六件裁决 + 脚本现在写（原话，含限定词）';
    expect(writeBase({ instruction: original }).code).toBe(0);
    expect(runCli(['update', '--step', '1', '--status', 'in_progress']).code).toBe(0);
    expect(runCli(['update', '--followup', '顺便 X', '--kind', 'step']).code).toBe(0);
    expect(readState().instruction).toBe(original);
  });
});

// ── update --set-flag：会话级标志（v5.1 T1.4） ─────────────────

describe('update --set-flag：会话级标志（只记录，不进 config）', () => {
  /**
   * 守的是用户 2026-11-10 的一条裁决：`--auto-low` **不进 config**，但要记进会话状态。
   *
   * 这组用例的靶子，是四个很容易悄悄写出来的废实现：
   *
   * | 废实现 | 会被哪条抓住 |
   * |---|---|
   * | 什么键都收（自由键值 map，等于第二个 config） | 「未知键必须 exit 2 且原文件未改」 |
   * | 「非空即真」（`autoLow=maybe` 也当 on） | 「无法识别的取值必须 exit 2」 |
   * | 只写内存/别处、没落盘 | 「写进 sessionFlags 且 show 能看见」 |
   * | 连带把状态记录写进 config / 用户 home | 「跑完不碰 home 下的 config」 |
   */
  const flagOf = (key: string) => readState().sessionFlags?.[key];

  it('首次设置 ⇒ 落进 sessionFlags，值为布尔真，带 at/by', () => {
    expect(writeBase().code).toBe(0);
    const r = runCli(['update', '--set-flag', 'autoLow=on', '--by', 'cli-test']);
    expect(r.code).toBe(0);
    const flag = flagOf('autoLow');
    expect(flag.value).toBe(true);
    expect(flag.by).toBe('cli-test');
    // 记时间是为了回答「什么时候开的」，缺了它就只剩一个孤立布尔值
    expect(typeof flag.at).toBe('string');
    expect(flag.at.length).toBeGreaterThan(0);
  });

  it('**否定面**：白名单外的键 ⇒ exit 2，且**原文件未改**（防「什么都能存」）', () => {
    expect(writeBase().code).toBe(0);
    const before = fs.readFileSync(statePath(), 'utf8');
    const r = runCli(['update', '--set-flag', 'someFlag=on']);
    expect(r.code).toBe(2);
    expect(r.out).toContain('未知的会话标志');
    // 报错必须说清允许什么，否则下一个人会去加一个自由键值口子
    expect(r.out).toContain('autoLow');
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  });

  it('**否定面**：取值无法识别（`maybe`）⇒ exit 2，且原文件未改（防「非空即真」）', () => {
    expect(writeBase().code).toBe(0);
    const before = fs.readFileSync(statePath(), 'utf8');
    const r = runCli(['update', '--set-flag', 'autoLow=maybe']);
    expect(r.code).toBe(2);
    expect(r.out).toContain('无法识别');
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
  });

  it('格式不对（缺等号 / 缺值 / 缺键）⇒ exit 2', () => {
    expect(writeBase().code).toBe(0);
    for (const bad of ['autoLow', 'autoLow=', '=on']) {
      expect(runCli(['update', '--set-flag', bad]).code).toBe(2);
    }
  });

  it('on/off 双向 + 阶梯自证：on ⇒ true，off ⇒ false，且留下 previous（不是静默覆盖）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['update', '--set-flag', 'autoLow=on']).code).toBe(0);
    expect(flagOf('autoLow').value).toBe(true);
    expect(runCli(['update', '--set-flag', 'autoLow=off']).code).toBe(0);
    const flag = flagOf('autoLow');
    expect(flag.value).toBe(false);
    // 覆盖时留住原值：事后要能回答「先开后关」还是「一直关」
    expect(flag.previous).toBe(true);
  });

  it('其它 update 形态之后标志**仍在**（防「更新时把不认识的字段冲掉」）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['update', '--set-flag', 'autoLow=on']).code).toBe(0);
    // 三次不同形态的写盘：步骤推进 / followUp / 终态
    expect(runCli(['update', '--step', '1', '--status', 'in_progress']).code).toBe(0);
    expect(runCli(['update', '--followup', '补一条', '--kind', 'step']).code).toBe(0);
    expect(flagOf('autoLow')?.value).toBe(true);
  });

  it('`show` 的人类可读摘要里能看到（否则「记了但看不见」等于没记）', () => {
    expect(writeBase().code).toBe(0);
    expect(runCli(['update', '--set-flag', 'autoLow=on', '--by', 'cli-test']).code).toBe(0);
    const r = runCli(['show']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('会话标志');
    expect(r.out).toContain('autoLow=on');
  });

  it('`show` 在从未设置时**不打印**标志行（空行只会让人练成略过它）', () => {
    expect(writeBase().code).toBe(0);
    const r = runCli(['show']);
    expect(r.out).not.toContain('会话标志');
  });

  it('**不进 config**：跑完在临时 HOME 下不产生 config.json（标志只活在状态记录里）', () => {
    /**
     * 用户裁决的另一半是「不进 config」。这里把 HOME / USERPROFILE 指到临时目录，
     * 跑一次 set-flag，然后断言**没有**写出任何 config 文件。
     *
     * 正例自证：确认 HOME 真的被改了（否则「没产生 config」可能只是因为
     * 这段代码根本没走到用户目录，探针空转）。
     */
    const fakeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'flag-home-'));
    try {
      expect(writeBase().code).toBe(0);
      const r = runCli(['update', '--set-flag', 'autoLow=on'], {
        env: { HOME: fakeHome, USERPROFILE: fakeHome },
      });
      expect(r.code).toBe(0);
      // 正例自证：注入的 HOME 确实是那个临时目录（不是空转）
      const probe = spawnSync(
        process.execPath,
        ['-e', 'process.stdout.write(process.env.HOME ?? "")'],
        {
          encoding: 'utf8',
          env: { ...process.env, HOME: fakeHome, USERPROFILE: fakeHome },
        },
      );
      expect(probe.stdout).toBe(fakeHome);
      // 目标断言：临时 HOME 下没有 .concertoai/config.json（标志没被写成配置）
      expect(fs.existsSync(path.join(fakeHome, '.concertoai', 'config.json'))).toBe(false);
      expect(fs.existsSync(path.join(fakeHome, '.concertoai'))).toBe(false);
    } finally {
      fs.rmSync(fakeHome, { recursive: true, force: true });
    }
  });

  it('与其它形态互斥：`--set-flag` 和 `--set-status` 同时给 ⇒ exit 2', () => {
    expect(writeBase().code).toBe(0);
    const r = runCli(['update', '--set-flag', 'autoLow=on', '--set-status', 'done']);
    expect(r.code).toBe(2);
    expect(r.out).toContain('只能用一种形态');
  });
});

// ── dedup：查重（docs/12 §5.1 四格矩阵 / §5.2 轻量查重） ────────

describe('dedup：查重（唯一「硬」的防线：产物 + 判据，不依赖状态文件）', () => {
  /**
   * 这组用例守的是**本机制的核心断言**：另一个会话可以完全不读不写状态文件
   * （ADR-051 局限①），所以「这件事到底做完没有」只能靠 git 产物 + 判据脚本。
   *
   * 四格矩阵（docs/12 §5.1）每条一格，一格不能少：
   *   空 + 全绿 ⇒ done(10) ｜ 空 + 有红 ⇒ mismatch(11) ｜ 非空 + 全绿 ⇒ done(10) ｜ 非空 + 有红 ⇒ not-done(0)
   *
   * 配变异探针验证有牙：
   *   · `verdict = allPass ? 'done' : ...` 改成 `verdict = 'done'`（恒「已完成」）
   *     ⇒ 「有红必须 not-done」「有红必须 mismatch」两条红；
   *   · 改成 `verdict = 'not-done'`（恒「未完成」）⇒ 「第一格」「非空+全绿」两条红；
   *   · 把 `changedFiles.length > 0` 从 `not-done`/`mismatch` 的判定里删掉（不再看 diff）
   *     ⇒ 「空 + 有红 = mismatch」红（因为会被判成 not-done）；
   *   · 退出码把 10 改回 0 ⇒ 「已完成必须 exit 10」红（这是「已完成被当成待开工」的直接防线）。
   */

  type GitRepo = { repo: string; run: (args: string[]) => void };

  /** 建一个真 git 仓库：dedup 的判据全是 git 事实，mock 不出来。 */
  function tempGitRepo(): GitRepo {
    const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'instruction-dedup-'));
    const raw = (args: string[]) => spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
    raw(['init', '-q']);
    raw(['config', 'user.email', 'test@example.com']);
    raw(['config', 'user.name', 'instruction-state-test']);
    raw(['config', 'commit.gpgsign', 'false']);
    return {
      repo,
      run: (args) => {
        const r = raw(args);
        if (r.status !== 0) throw new Error(`git ${args.join(' ')} 失败：${r.stderr ?? ''}`);
      },
    };
  }

  function commitFiles(g: GitRepo, files: Record<string, string>, message: string) {
    for (const [rel, content] of Object.entries(files)) {
      const abs = path.join(g.repo, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, content, 'utf8');
    }
    g.run(['add', '-A']);
    g.run(['commit', '-q', '-m', message]);
  }

  /** 判据：rel 存在 **且已入库**（② 档），用于造「另一会话做完」的场景。 */
  function artifactCriterion(id: string, rel: string) {
    const posix = rel.split(path.sep).join('/');
    return {
      id,
      desc: `产物存在且已入库：${rel}`,
      check: `node -e "process.exit(require('fs').existsSync('${posix}')?0:1)"`,
      expectContains: [],
      mustBeTracked: [posix],
      covers: [posix],
    };
  }

  function payloadFor(
    criteria: Record<string, unknown>[],
    steps: Record<string, unknown>[],
  ): Record<string, unknown> {
    return { instruction: '测试 dedup', doneCriteria: criteria, steps };
  }

  it('**第一格：产物没变（基线=HEAD）+ 判据全绿 ⇒ verdict=done、exit 10**（不是 0）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'out.txt': 'done\n' }, 'base: 产物已在');
      const file = writePayload(
        payloadFor(
          [artifactCriterion('C1', 'out.txt')],
          [{ id: 1, goal: '写 out.txt', targets: ['out.txt'], criteria: ['C1'] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);

      const r = runCli(['dedup'], { cwd: g.repo });
      expect(r.code).toBe(10);
      expect(r.out).toContain('verdict=done');
      expect(r.out).toContain('不要重做');
      // 「已完成」不许顺手改 status：判定 done 与「收尾」是两道门（终态要重跑全部判据）
      expect(readState().status).toBe('in_progress');
      // 档位说明是「护栏的护栏」：dedup 结论同样只覆盖到 ①②
      expect(r.out).toContain('③已推送');
      expect(r.out).toContain('未判');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('已 superseded 的判据不参与查重 ⇒ 仍 verdict=done（否则把「已完成」报成 not-done）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'out.txt': 'done\n' }, 'base: 产物已在');
      // C2 是「期望值写错、永远红」的旧判据 —— 作废它之后，它不该再影响查重结论
      const stale = {
        id: 'C2',
        desc: '旧期望值（永远红）',
        check: 'node -e "process.exit(1)"',
        expectContains: [],
        covers: [],
      };
      const file = writePayload(
        payloadFor(
          [artifactCriterion('C1', 'out.txt'), stale],
          [
            { id: 1, goal: '写 out.txt', targets: ['out.txt'], criteria: ['C1'] },
            { id: 2, goal: '旧范围', criteria: ['C2'] },
          ],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);
      expect(
        runCli(
          [
            'update',
            '--supersede-criterion',
            'C2',
            '--by',
            'C1',
            '--reason',
            '期望值写错',
            '--approved-by',
            'user',
          ],
          { cwd: g.repo },
        ).code,
      ).toBe(0);

      const r = runCli(['dedup'], { cwd: g.repo });
      // 漏接过滤器的实现：C2 一跑就红 + 产物没变 ⇒ mismatch / exit 11
      expect(r.code).toBe(10);
      expect(r.out).toContain('verdict=done');
      expect(r.out).not.toContain('FAIL');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('**第二格：产物没变 + 判据有红 ⇒ verdict=mismatch、exit 11**（记录与实际不符，报用户别动手）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [artifactCriterion('C1', 'never.txt')],
          [{ id: 1, goal: '写 never.txt', targets: ['never.txt'], criteria: ['C1'] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);

      const r = runCli(['dedup'], { cwd: g.repo });
      expect(r.code).toBe(11);
      expect(r.out).toContain('verdict=mismatch');
      expect(r.out).toContain('报给用户');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('**第三格：产物变了 + 判据全绿 ⇒ done、exit 10**（别人用不同实现做完了，不要重做）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [artifactCriterion('C1', 'out.txt')],
          [{ id: 1, goal: '写 out.txt', targets: ['out.txt'], criteria: ['C1'] }],
        ),
      );
      // 不用 --skip-baseline：写记录时产物还不存在 ⇒ 基线必须实测为 RED
      //（否则这条用例证明不了「判据转绿」是因为产物真的变了）
      expect(runCli(['write', '--file', file], { cwd: g.repo }).code).toBe(0);
      expect(readState().baselineCriteriaState.C1).toBe('RED');

      // 模拟「另一个会话做完并提交」：本实例没动过状态文件，只看到新提交
      commitFiles(g, { 'out.txt': 'by other session\n' }, 'feat: 别的会话把这件做完了');

      const r = runCli(['dedup'], { cwd: g.repo });
      expect(r.code).toBe(10);
      expect(r.out).toContain('verdict=done');
      expect(r.out).toContain('产物变更：1 个文件');
      expect(r.out).toContain('期间提交：1 个');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('**第四格：产物变了 + 判据有红 ⇒ verdict=not-done、exit 0 并点名缺哪条**（部分完成，别从头再来）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [artifactCriterion('C1', 'src/a.txt'), artifactCriterion('C2', 'src/b.txt')],
          [
            {
              id: 1,
              goal: '写 a 和 b',
              targets: ['src/a.txt', 'src/b.txt'],
              criteria: ['C1', 'C2'],
            },
          ],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);

      // 只做完一半
      commitFiles(g, { 'src/a.txt': 'a\n' }, 'feat: 只有 a');

      const r = runCli(['dedup'], { cwd: g.repo });
      expect(r.code).toBe(0);
      expect(r.out).toContain('verdict=not-done');
      expect(r.out).toContain('PASS C1');
      expect(r.out).toContain('FAIL C2');
      expect(r.out).toContain('从 FAIL 的那条判据接着做');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('--step ⇒ 结论写回 steps[<id>].dedup（含 checkedAt / logHead / verdict / targets）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [artifactCriterion('C1', 'out.txt')],
          [{ id: 1, goal: '写 out.txt', targets: ['out.txt'], criteria: ['C1'] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);

      const r = runCli(['dedup', '--step', '1'], { cwd: g.repo });
      expect(r.code).toBe(11); // 基线=HEAD、out.txt 不存在 ⇒ 记录与实际不符
      const dedup = readState().steps[0].dedup;
      expect(dedup.verdict).toBe('mismatch');
      expect(dedup.scope).toBe('step:1');
      expect(dedup.targets).toEqual(['out.txt']);
      expect(dedup.logHead).toBeTruthy();
      expect(dedup.checkedAt).toBeTruthy();
      expect(r.out).toContain('steps[1].dedup');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('轻量查重（§5.2）：刚查过 + HEAD 未变 + 无新增提交 ⇒ **不重跑判据**，结论标 reused', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [countingCriterion('C1')],
          [{ id: 1, goal: '计数判据', targets: ['README.md'], criteria: ['C1'] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);

      const first = runCli(['dedup', '--step', '1'], { cwd: g.repo });
      expect(first.code).toBe(10);
      expect(first.out).toContain('（measured）');
      expect(countRuns()).toBe(1);

      const second = runCli(['dedup', '--step', '1'], { cwd: g.repo });
      expect(second.code).toBe(10);
      expect(countRuns()).toBe(1); // 没有重跑
      expect(second.out).toContain('（reused）');
      expect(second.out).toContain('判据这次没重跑');

      // --force：不信上次结论，强制重跑
      const forced = runCli(['dedup', '--step', '1', '--force'], { cwd: g.repo });
      expect(forced.code).toBe(10);
      expect(countRuns()).toBe(2);
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('TTL 过期（上次查重是 30 分钟前）⇒ 强制重跑（「两小时前那句 PASS」不算数）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [countingCriterion('C1')],
          [{ id: 1, goal: '计数判据', targets: ['README.md'], criteria: ['C1'] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);
      expect(runCli(['dedup', '--step', '1'], { cwd: g.repo }).code).toBe(10);
      expect(countRuns()).toBe(1);

      // 把上次查重时间改成 30 分钟前（TLT 默认 10 分钟）
      const state = readState();
      state.steps[0].dedup.checkedAt = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      fs.writeFileSync(statePath(), `${JSON.stringify(state, null, 2)}\n`, 'utf8');

      const r = runCli(['dedup', '--step', '1'], { cwd: g.repo });
      expect(r.code).toBe(10);
      expect(countRuns()).toBe(2);
      expect(r.out).toContain('（measured）');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('HEAD 变了 ⇒ 不复用（新提交来了就必须重新验，10 分钟只防旧不防「刚改完」）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n', 'out.txt': 'x\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [countingCriterion('C1')],
          [{ id: 1, goal: '计数判据', targets: ['out.txt'], criteria: ['C1'] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);
      expect(runCli(['dedup', '--step', '1'], { cwd: g.repo }).code).toBe(10);
      expect(countRuns()).toBe(1);

      commitFiles(g, { 'out.txt': 'y\n' }, 'feat: 改了产物');

      const r = runCli(['dedup', '--step', '1'], { cwd: g.repo });
      expect(r.code).toBe(10);
      expect(countRuns()).toBe(2);
      expect(r.out).toContain('（measured）');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('HEAD 变了但**改动不在 targets 内** ⇒ 仍不复用（logHead 一条单独钉死，不许被「无新增提交」掩盖）', () => {
    /**
     * 这条用例是为了钉住 `prev.logHead === head` 这个条件本身：
     * 单看「targets 内有没有新提交」会漏掉「HEAD 换了、但换的是别的文件」——
     * 判据完全可能依赖 targets 之外的东西（比如全局配置、依赖版本），
     * 所以宁可多跑一次判据（与 §4.5「head 变了必须重跑」同一口径）。
     *
     * 探针实证：把 `prev.logHead === head &&` 删掉 ⇒ 本用例红（而不是红在别的原因上）。
     */
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n', 'out.txt': 'x\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [countingCriterion('C1')],
          [{ id: 1, goal: '计数判据', targets: ['out.txt'], criteria: ['C1'] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);
      expect(runCli(['dedup', '--step', '1'], { cwd: g.repo }).code).toBe(10);
      expect(countRuns()).toBe(1);

      // 提交一个**不在 targets 内**的文件：targets 内「无新增提交」，但 HEAD 变了
      commitFiles(g, { 'docs/unrelated.txt': 'noise\n' }, 'docs: 无关改动');

      const r = runCli(['dedup', '--step', '1'], { cwd: g.repo });
      expect(r.code).toBe(10);
      expect(countRuns()).toBe(2); // 重跑了
      expect(r.out).toContain('（measured）');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('无记录 + --targets ⇒ verdict=changes-only、exit 0（「没判据」不等于「已完成」，也不等于「未完成」）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      commitFiles(g, { 'README.md': 'changed\n' }, 'docs: 改 README');

      const r = runCli(['dedup', '--targets', 'README.md', '--baseline', 'HEAD~1'], {
        cwd: g.repo,
      });
      expect(r.code).toBe(0);
      expect(r.out).toContain('verdict=changes-only');
      expect(r.out).toContain('既不是完成，也不是未完成');
      expect(r.out).toContain('产物变更：1 个文件');
      // 没有记录 ⇒ 一定不许凭空建一条
      expect(fs.existsSync(statePath())).toBe(false);
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('--baseline 给错 ⇒ exit 2 且**不静默换基线**（换近了 diff 会更空）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const r = runCli(['dedup', '--targets', 'README.md', '--baseline', 'no-such-ref'], {
        cwd: g.repo,
      });
      expect(r.code).toBe(2);
      expect(r.out).toContain('不是有效提交');
      expect(r.out).toContain('安静地给出有利结论');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('--step 指向没有判据的步 ⇒ exit 21（无法证明 ≠ 已证明完）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [countingCriterion('C1')],
          [{ id: 1, goal: '还没定判据', targets: ['README.md'], criteria: [] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);
      const r = runCli(['dedup', '--step', '1'], { cwd: g.repo });
      expect(r.code).toBe(21);
      expect(r.out).toContain('没有关联判据');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });

  it('--step 指向不存在的步 ⇒ exit 2；无记录时 --step ⇒ exit 3；非 git 目录 ⇒ exit 2', () => {
    const g = tempGitRepo();
    const plain = fs.mkdtempSync(path.join(os.tmpdir(), 'instruction-dedup-nogit-'));
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [countingCriterion('C1')],
          [{ id: 1, goal: 'x', targets: ['README.md'], criteria: ['C1'] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);
      expect(runCli(['dedup', '--step', '99'], { cwd: g.repo }).code).toBe(2);

      const noRecordDir = fs.mkdtempSync(path.join(os.tmpdir(), 'instruction-dedup-empty-'));
      try {
        fs.rmSync(stateDir, { recursive: true, force: true });
        const noRecord = runCli(['dedup', '--step', '1'], { cwd: g.repo });
        expect(noRecord.code).toBe(3);
        expect(noRecord.out).toContain('无记录');
      } finally {
        fs.rmSync(noRecordDir, { recursive: true, force: true });
      }

      // 非 git 目录：没有提交就没有查重依据，必须报错而不是「0 变更 = 干净」
      const plainRet = spawnSync(process.execPath, [SCRIPT, 'dedup', '--targets', 'a.txt'], {
        encoding: 'utf8',
        cwd: plain,
        env: { ...process.env, CONCERTOAI_INSTRUCTION_DIR: plain },
      });
      expect(plainRet.status).toBe(2);
      expect(`${plainRet.stdout ?? ''}${plainRet.stderr ?? ''}`).toContain('需要 git 仓库');
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
      fs.rmSync(plain, { recursive: true, force: true });
    }
  });

  it('--no-save ⇒ 只报结论、不写状态（查重本身不该产生副作用）', () => {
    const g = tempGitRepo();
    try {
      commitFiles(g, { 'README.md': 'base\n' }, 'base');
      const file = writePayload(
        payloadFor(
          [artifactCriterion('C1', 'never.txt')],
          [{ id: 1, goal: 'x', targets: ['never.txt'], criteria: ['C1'] }],
        ),
      );
      expect(runCli(['write', '--file', file, '--skip-baseline'], { cwd: g.repo }).code).toBe(0);
      const before = readState();
      const r = runCli(['dedup', '--step', '1', '--no-save'], { cwd: g.repo });
      expect(r.code).toBe(11);
      expect(readState().steps[0].dedup).toBeNull();
      expect(readState().lastUpdated).toBe(before.lastUpdated);
    } finally {
      fs.rmSync(g.repo, { recursive: true, force: true });
    }
  });
});

// ── 候选 7 B 层：失败可归因（摘要带信号行 + 屏上给证据全文路径） ──────
//
// 病：三条 verify 判据失败 65 次，证据日志全文只有一句「退出码=1」，
// 「哪个用例红了 / 是超时还是断言」查不到 ⇒ 本轮为此多跑 6 次全量。
//
// 这组用例对着的废实现（每条都能悄悄变绿）：
//
// | 废实现 | 会被哪条抓住 |
// |---|---|
// | 摘要仍只取首行 | 「失败摘要含信号行」 |
// | 摘要靠「抄一段尾巴」冒充信号行 | 「信号行在尾部窗口之外仍必须进摘要」 |
// | 摘要只留信号行、把三个既有前缀挤掉 | 既有的「超时 / 未入库」两条用例 |
// | 失败时不给证据全文路径 | 「屏上给出证据全文：且文件真的存在」 |
// | 通过时也打诊断（把成本加在绿上） | 「通过时摘要不含信号行 / 不打路径」 |
describe('候选 7 B 层：失败摘要可归因', () => {
  /**
   * **真造** 300 行输出：第 20 行是失败信号，第 300 行是尾部标记，exit 1。
   *
   * 为什么要真造：若信号行恰好落在「尾部窗口」内，本组用例测的就成了「抄尾巴」，
   * 与「摘要带信号行」是两件事——这正是用户点名要防的假绿。
   */
  const noisyFailure = (id = 'C1') => ({
    id,
    desc: '300 行输出，失败信号在第 20 行',
    check:
      "node -e \"for(let i=1;i<=300;i++){if(i===20)console.error('Error: Test timed out in 5000ms.');else if(i===300)console.log('TAIL-END-MARKER');else console.log('line-'+i);}process.exit(1)\"",
    expectContains: [],
    covers: [],
  });

  it('失败 ⇒ 摘要含信号行，且**不是抄尾巴**（尾部末行不进摘要）', () => {
    expect(writeBase({ doneCriteria: [noisyFailure()] }).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(20);
    const evidence = readState().evidence.at(-1);
    expect(evidence.digest).toContain('信号行');
    expect(evidence.digest).toContain('Test timed out in 5000ms.');
    // 否定面：尾部最后一行不该出现在摘要里（那说明实现只是抄了尾巴）
    expect(evidence.digest).not.toContain('TAIL-END-MARKER');
    // 既有硬约束不破：≤300 字
    expect(evidence.digest.length).toBeLessThanOrEqual(300);
  });

  it('首行是长噪声时，**先给信号行留预算**再截首行（否则信号行会被截掉）', () => {
    const longFirst = {
      id: 'C1',
      desc: '首行 400 字噪声 + 第 3 行是失败信号',
      check:
        "node -e \"console.log('N'.repeat(400));console.error('AssertionError: expected 1 to be 2');process.exit(1)\"",
      expectContains: [],
      covers: [],
    };
    expect(writeBase({ doneCriteria: [longFirst] }).code).toBe(0);
    expect(runCli(['check']).code).toBe(20);
    const evidence = readState().evidence.at(-1);
    expect(evidence.digest).toContain('AssertionError: expected 1 to be 2');
    expect(evidence.digest.length).toBeLessThanOrEqual(300);
  });

  it('通过 ⇒ 摘要**不含**信号行（诊断只加在失败上，绿路径不加负担）', () => {
    const passing = {
      id: 'C1',
      desc: '输出里有一行像错误、但其实 exit 0',
      /**
       * 信号行**不能放在首行**：`digestOf` 会把「已在首行里」的信号去重掉，
       * 于是「通过时也补信号行」这个废实现照样绿 ⇒ 用例没牙（本轮 M6b 实测）。
       * 首行是 `OK-FIRST`、第二行才是 `Error: …`，两者都能被看见。
       */
      check:
        "node -e \"console.log('OK-FIRST');console.log('Error: 这只是普通日志，我 exit 0');process.exit(0)\"",
      expectContains: [],
      covers: [],
    };
    expect(writeBase({ doneCriteria: [passing] }).code).toBe(0);
    expect(runCli(['check']).code).toBe(0);
    const evidence = readState().evidence.at(-1);
    expect(evidence.digest).not.toContain('信号行');
  });

  it('失败时屏上给出「证据全文：<路径>」，且该文件真的存在（否则等于把线索指到空处）', () => {
    expect(writeBase({ doneCriteria: [noisyFailure()] }).code).toBe(0);
    const r = runCli(['check']);
    expect(r.code).toBe(20);
    expect(r.out).toContain('证据全文：');
    const evidence = readState().evidence.at(-1);
    const logAbs = path.isAbsolute(evidence.logPath)
      ? evidence.logPath
      : path.join(REPO_ROOT, evidence.logPath);
    expect(fs.existsSync(logAbs)).toBe(true);
    expect(r.out).toContain(evidence.logPath);
  });

  it('通过时**不打**证据全文（否则每次全绿都多一行噪音，人就会开始忽略它）', () => {
    expect(writeBase().code).toBe(0); // countingCriterion：exit 0
    const r = runCli(['check']);
    expect(r.code).toBe(0);
    expect(r.out).not.toContain('证据全文：');
  });

  it('步进 done 的失败路径与终态 done 的失败路径也给出证据全文（两处不能漏）', () => {
    // 步进：--step 1 --status done，判据必红
    expect(writeBase({ doneCriteria: [noisyFailure()] }).code).toBe(0);
    const stepRun = runCli(['update', '--step', '1', '--status', 'done']);
    expect(stepRun.code).toBe(21);
    expect(stepRun.out).toContain('证据全文：');

    // 终态：--set-status done，同样必红（重跑全部有效判据）
    const statusRun = runCli(['update', '--set-status', 'done']);
    expect(statusRun.code).toBe(21);
    expect(statusRun.out).toContain('证据全文：');
  });

  it('信号行带 ANSI 颜色码 ⇒ 进摘要前必须剥掉（既有 300 字 + 剥色两条断言在新路径上仍成立）', () => {
    const colored = {
      id: 'C1',
      desc: '带色的失败信号',
      check: 'node -e "console.error(\'\\u001b[31mError: boom\\u001b[39m\');process.exit(1)"',
      expectContains: [],
      covers: [],
    };
    expect(writeBase({ doneCriteria: [colored] }).code).toBe(0);
    expect(runCli(['check']).code).toBe(20);
    const evidence = readState().evidence.at(-1);
    expect(evidence.digest).toContain('Error: boom');
    expect(evidence.digest).not.toContain('\u001b[');
    expect(evidence.digest.length).toBeLessThanOrEqual(300);
  });
});
