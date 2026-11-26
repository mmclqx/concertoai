#!/usr/bin/env node
/**
 * `scripts/verify-guard.mjs` —— verify 类判据的**唯一执行形状**（v5.6 候选 7 A 层）。
 *
 * ## 它替代的是什么
 *
 * 原来的 C4a/C4b/C4c 是三条各自内联的 `node -e "…"`：起 `npm run verify`、抓
 * stdout/stderr，**失败时只打一句 `C4a FAIL verify 退出码=1`，抓到的输出一个字都不印**。
 * 于是 `.git/concertoai-instruction-evidence/*.log` 里的「全文」真的就只有那一行，
 * 谁也查不出「哪条用例红了 / 是超时还是断言 / 子进程起没起来」。
 *
 * 三条判据的脚本 95% 相同，差异只在于注入哪个 env（`CONCERTOAI_AGENT` / `LUMEN_LOCALE`）
 * ——「同一段逻辑抄三遍」正是「改一处漏两处」的温床，所以抽成一个文件。
 *
 * ## 输出契约（改动会影响 `instruction-state` 的判据，必须同步用例）
 *
 * 通过（exit 0）：**只打一行**，与旧文案同形：
 *
 *     C4a OK 201 文件 / 2906 用例
 *
 * 失败（exit 1）：**第一行保持旧文案**（既有 grep / 证据摘要依赖它），其后追加诊断：
 *
 *     C4a FAIL verify 退出码=1
 *       ✗ 信号行（最多 8 条）：
 *         × tests/cli/x.test.ts > …
 *         Error: Test timed out in 5000ms.
 *       ⋯ 尾部 40 行（共 1234 行，已省略 1194 行）：
 *         …
 *
 * **信号行与尾部是两个独立的窗口**：失败点常在中段，300 行里只看尾部会漏掉
 * 第 20 行那句 `Error: Test timed out`——这正是 M2 变异探针要咬的假绿。
 *
 * **全文不另存**：本脚本的 stdout/stderr 会被 `writeEvidenceLog()` 原样收走，
 * 证据仍然只有一份（不制造第二个真相源）。
 *
 * ## 为什么 `--cmd` 是「注入用」而不是「生产用」
 *
 * 用被测对象（真 `npm run verify`，~75s）去测尺子本身，会让尺子的用例又慢又引入
 * 候选 6 的超时噪音——用被测对象测尺子，是本轮踩过的坑。所以用例一律 `--cmd` 注入
 * 一个假的 verify 输出；生产判据才用默认的 `npm run verify`。
 *
 * 用法：
 *
 *     node scripts/verify-guard.mjs [--id C4a] [--env K=V ...] [--readme README.md]
 *                                   [--cmd "<命令>"] [--tail 40] [--signal-limit 8]
 *                                   [--timeout-ms 900000]
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { collectSignalLines, stripAnsi, tailWindow } from './lib/signal-lines.mjs';

/** README 状态行必须同时含这三个词（与旧 C4a 的定位口径一致，别放宽）。 */
const README_HINTS = ['用例', '测试文件', '三环境'];
const DEFAULT_CMD = 'npm run verify';
const DEFAULT_TAIL = 40;
const DEFAULT_SIGNAL_LIMIT = 8;
/**
 * 子进程预算：真 verify 实测 ~75s，满载（两个全量同跑）下可能到几分钟。
 * 15 分钟 = 10 倍余量；**这是子进程预算，不是判据结果的判据**——
 * 超时只会让本脚本 exit 1 并明说「超时/被杀」，不会静默变成绿。
 */
const DEFAULT_TIMEOUT_MS = 900_000;
/** verify 的输出可能很长（vitest 失败栈）；旧判据用的也是 64MB。 */
const MAX_BUFFER = 64 * 1024 * 1024;
/** 单行落盘上限：摘要给人读，一行 2000 字的栈等于没给（AGENTS 边缘路径 ④）。 */
const LINE_MAX = 200;

function usage(message) {
  if (message) console.error(`verify-guard: ${message}`);
  console.error(
    '用法：node scripts/verify-guard.mjs [--id C4a] [--env K=V ...] [--readme README.md] ' +
      '[--cmd "<命令>"] [--tail 40] [--signal-limit 8] [--timeout-ms 900000]',
  );
  process.exit(2);
}

function nonNegativeInt(raw, flag) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) usage(`${flag} 需要非负整数（收到 ${JSON.stringify(raw)}）`);
  return n;
}

function positiveInt(raw, flag) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) usage(`${flag} 需要正整数（收到 ${JSON.stringify(raw)}）`);
  return n;
}

function parseArgs(argv) {
  const opts = {
    id: 'verify',
    env: [],
    readme: 'README.md',
    cmd: DEFAULT_CMD,
    tail: DEFAULT_TAIL,
    signalLimit: DEFAULT_SIGNAL_LIMIT,
    timeoutMs: DEFAULT_TIMEOUT_MS,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const value = () => {
      i += 1;
      if (argv[i] === undefined) usage(`${flag} 缺少值`);
      return argv[i];
    };
    switch (flag) {
      case '--id':
        opts.id = value();
        break;
      case '--env': {
        const pair = value();
        if (!pair.includes('=')) usage(`--env 需要 K=V 形式（收到 ${JSON.stringify(pair)}）`);
        opts.env.push(pair);
        break;
      }
      case '--readme':
        opts.readme = value();
        break;
      case '--cmd':
        opts.cmd = value();
        break;
      case '--tail':
        opts.tail = nonNegativeInt(value(), flag);
        break;
      case '--signal-limit':
        opts.signalLimit = nonNegativeInt(value(), flag);
        break;
      case '--timeout-ms':
        opts.timeoutMs = positiveInt(value(), flag);
        break;
      case '-h':
      case '--help':
        usage();
        break;
      default:
        usage(`未知参数：${flag}`);
    }
  }
  return opts;
}

/** 从 README 状态行读「N 用例 / M 测试文件」——**读不到就 fail，不猜默认值**。 */
function readExpected(readmePath) {
  const abs = path.resolve(readmePath);
  let text;
  try {
    text = fs.readFileSync(abs, 'utf8');
  } catch (error) {
    return { error: `README 读不到（${abs}）：${error.message}` };
  }
  const line = text
    .split(/\r?\n/)
    .find((l) => README_HINTS.every((hint) => l.includes(hint)));
  if (!line) {
    return { error: `README 状态行未找到（需同时含 ${README_HINTS.join(' / ')}；--readme 可指定路径）` };
  }
  const cases = line.match(/(\d+)\s*用例/);
  const files = line.match(/(\d+)\s*测试文件/);
  if (!cases || !files) {
    return { error: `README 状态行读数解析失败：${line.trim().slice(0, 120)}` };
  }
  return { files: Number(files[1]), cases: Number(cases[1]) };
}

const clip = (line) => (line.length > LINE_MAX ? `${line.slice(0, LINE_MAX)}…` : line);

/**
 * 失败诊断块。第一行由调用方给（保持旧文案），其后是**两个独立窗口** + 行数。
 */
function failureReport(firstLine, output, opts) {
  const { tail, total } = tailWindow(output, opts.tail);
  const signals = collectSignalLines(output, opts.signalLimit);
  const omitted = Math.max(0, total - tail.length);
  const lines = [firstLine];
  lines.push(`  ✗ 信号行（最多 ${opts.signalLimit} 条）：${signals.length === 0 ? '(未识别到)' : ''}`);
  for (const signal of signals) lines.push(`    ${clip(signal)}`);
  lines.push(
    `  ⋯ 尾部 ${tail.length} 行（共 ${total} 行${omitted > 0 ? `，已省略 ${omitted} 行` : '，未省略'}）：`,
  );
  for (const line of tail) lines.push(`    ${clip(line)}`);
  return lines.join('\n');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));

  // 先读 README：读不到就没必要花 75s 跑 verify（也避免「跑完才发现没有可比对象」）。
  const expected = readExpected(opts.readme);
  if (expected.error) {
    console.error(`${opts.id} FAIL ${expected.error}`);
    process.exit(1);
  }

  const env = { ...process.env };
  for (const pair of opts.env) {
    const at = pair.indexOf('=');
    env[pair.slice(0, at)] = pair.slice(at + 1);
  }

  const result = spawnSync(opts.cmd, {
    shell: true,
    cwd: process.cwd(),
    encoding: 'utf8',
    timeout: opts.timeoutMs,
    maxBuffer: MAX_BUFFER,
    env,
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;

  // 三种「不是 0」要分开说：起不来 / 超时 / 非 0 退出。把它们混成一句「失败」，
  // 下一个人就得重新猜一遍「是依赖没装还是用例红」——这正是候选 7 的病根。
  let exitLabel;
  // 注意 `spawnSync` 的两种「status === null」在 Windows 上长得不一样：
  // 超时时 `error.code === 'ETIMEDOUT'`（子进程被我们杀掉），而**命令本身不存在**时
  // 是 `ENOENT` 且输出为空。把前者说成「无法启动」会把「太慢」误报成「没装」。
  const timedOut = result.error?.code === 'ETIMEDOUT' || (result.status === null && result.signal !== null);
  if (timedOut) {
    exitLabel = '超时/被杀';
  } else if (result.error && result.status === null) {
    exitLabel = `无法启动（${result.error.code ?? result.error.message}）`;
  } else if (result.status === null) {
    exitLabel = '超时/被杀';
  } else {
    exitLabel = String(result.status);
  }

  if (exitLabel !== '0') {
    console.error(failureReport(`${opts.id} FAIL verify 退出码=${exitLabel}`, output, opts));
    process.exit(1);
  }

  const clean = stripAnsi(output);
  const cases = clean.match(/Tests\s+(\d+)\s+passed/);
  const files = clean.match(/Test Files\s+(\d+)\s+passed/);
  if (!cases || !files) {
    // 「exit 0 但读不出数字」必须 fail：否则一个把 vitest 输出改走的配置会让判据恒绿。
    console.error(failureReport(`${opts.id} FAIL 用例数解析失败（读数无效）`, output, opts));
    process.exit(1);
  }

  const measured = { files: Number(files[1]), cases: Number(cases[1]) };
  if (measured.cases !== expected.cases || measured.files !== expected.files) {
    // 两个读数都打出来：只报「不一致」等于要人自己去数。
    console.error(
      `${opts.id} FAIL README=${expected.files}/${expected.cases} 实测=${measured.files}/${measured.cases}`,
    );
    process.exit(1);
  }

  console.log(`${opts.id} OK ${measured.files} 文件 / ${measured.cases} 用例`);
  process.exit(0);
}

main();
