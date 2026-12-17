/**
 * `scripts/verify-guard.mjs` 的验收测试（v5.6 候选 7 A 层）。
 *
 * ## 这组用例存在的唯一理由
 *
 * 候选 7 的病是：判据失败时把 verify 的输出吞成一句「退出码=1」，于是**红时不可归因**。
 * 所以这里每条断言都对着一个「看起来通过、实际没牙」的废实现来写：
 *
 * | 废实现 | 会被哪条用例抓住 |
 * |---|---|
 * | 失败时不打尾部（回到只打一行） | 「失败输出必须含尾部最后一行」 |
 * | 只打尾部、不单独收集信号行 | 「信号行在尾部窗口之外（300 行里的第 20 行）仍必须出现」 |
 * | 通过时也打尾部（把诊断当默认） | 「通过时只许一行 OK」 |
 * | 不比对数字（恒 OK） | 「README 与实测不一致 ⇒ exit 1 且两个读数都给」 |
 * | 解析不出读数时当通过 | 「读数无效 ⇒ exit 1 且明说读数无效」 |
 * | `--env` / `--cmd` 不真正生效（空转绿） | 「探针通电：注入的标记文件真的被写出来」「`--env` 真的传进子进程」 |
 *
 * ## 为什么用 `--cmd` 注入假 verify
 *
 * 真 `npm run verify` 要 ~75s 且会引入候选 6 的超时噪音——**用被测对象去测尺子本身**
 * 正是本轮踩过的坑。注入假输出后，每条用例 < 1s，且测的正是「尺子怎么读输出」。
 *
 * ⚠️ M1 / M2 的「300 行」是**真造出来的 300 行**（emitter 循环打印），不是「假设信号行
 * 在第 20 行」——若信号行恰好落在尾部窗口内，M2 就退化成「测尾部」，假绿。
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** spawn 类用例的显式预算（候选 6 同族：默认 5000ms 在满载下会红在超时上）。 */
vi.setConfig({ testTimeout: 30_000 });

const GUARD = path.resolve(process.cwd(), 'scripts/verify-guard.mjs');

let workDir = '';

type RunResult = { code: number | null; out: string };

function runGuard(args: string[], env: Record<string, string> = {}): RunResult {
  const r = spawnSync(process.execPath, [GUARD, ...args], {
    encoding: 'utf8',
    cwd: workDir,
    env: { ...process.env, ...env },
    timeout: 30_000,
  });
  return { code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

/** 造一个「像 README 状态行」的 README：三个提示词必须同时出现（判据的定位口径）。 */
function writeReadme(files: number, cases: number): void {
  fs.writeFileSync(
    path.join(workDir, 'README.md'),
    [
      '# demo',
      '',
      `> 版本：**v0.0.0**（\`npm run verify\` 全绿，**${cases} 用例 / ${files} 测试文件**，默认 / \`CONCERTOAI_AGENT=concertoai-loop\` / \`LUMEN_LOCALE=en\` 三环境同数）。`,
      '',
    ].join('\n'),
    'utf8',
  );
}

/**
 * 假 verify：行为由 `GUARD_MODE` 决定。
 *
 * 写成独立文件（而不是 `node -e "…"`）是为了避开 Windows 下 shell + 引号的多重转义；
 * 顺带让「注入的命令真的跑了」这件事可以用「marker 文件是否存在」来证明（探针通电）。
 */
function writeEmitter(): string {
  // ⚠️ 假 verify 只用 `process.exitCode = N`，**绝不用 `process.exit(N)`**：
  // stdout 是管道时（verify-guard 用 spawnSync 捕获）Node 的 process.stdout 是异步写，
  // `process.exit()` 不等待 flush ⇒ 300 行在 POSIX 上被截成 ~180 行
  // （run 114 实测 ubuntu：「共 300 行，已省略 290 行」红；Windows 管道同步写 ⇒ 本机绿）。
  // 设 exitCode 后让脚本自然结束，libuv 会把流写完再退出。
  const source = [
    "const fs = require('node:fs');",
    "const mode = process.env.GUARD_MODE || 'ok';",
    'const out = (s) => process.stdout.write(s + String.fromCharCode(10));',
    "if (mode === 'ok') {",
    "  out('\\u001b[32m Test Files  2 passed (2)\\u001b[39m');",
    "  out('Tests  3 passed (3)');",
    "  out('TAIL-END-MARKER');",
    '}',
    "if (mode === 'ok-mismatch') {",
    "  out(' Test Files  1 passed (1)');",
    "  out('Tests  2 passed (2)');",
    '}',
    "if (mode === 'no-readings') {",
    "  out('随便一串没有读数的输出');",
    '}',
    "if (mode === 'fail-300') {",
    '  for (let i = 1; i <= 300; i += 1) {',
    "    if (i === 20) out('Error: Test timed out in 5000ms.');",
    "    else if (i === 300) out('TAIL-END-MARKER');",
    "    else out('line-' + i);",
    '  }',
    '  process.exitCode = 1;',
    '}',
    "if (mode === 'sleep') {",
    // 2s 足够跑赢 300ms 的预算，又不会让临时目录被占用太久（Windows 上被杀的孙进程
    // 仍持有 cwd，rmdir 会 EBUSY——见 afterEach 的重试）
    '  setTimeout(() => {}, 2000);',
    '}',
    "if (mode === 'env') {",
    "  if (process.env.GUARD_FLAG !== 'yes') {",
    '    process.exitCode = 9;',
    '  } else {',
    "    out(' Test Files  2 passed (2)');",
    "    out('Tests  3 passed (3)');",
    '  }',
    '}',
    "if (mode === 'touch') {",
    "  fs.writeFileSync(process.env.GUARD_MARKER, 'ran');",
    "  out(' Test Files  2 passed (2)');",
    "  out('Tests  3 passed (3)');",
    '}',
  ].join('\n');
  const file = path.join(workDir, 'fake-verify.cjs');
  fs.writeFileSync(file, source, 'utf8');
  return file;
}

function cmdFor(emitter: string): string {
  return `node "${emitter}"`;
}

beforeEach(() => {
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-guard-'));
});

afterEach(() => {
  // 「超时」那条用例会故意留一个正在 sleep 的子进程，Windows 上它仍持有 cwd ⇒
  // `rmdir` 报 EBUSY。重试到它退出为止；仍失败就忽略——**清理失败不改变断言结论**
  // （这里不是「被测行为」，不能让它把一条已经通过的用例标红）。
  try {
    fs.rmSync(workDir, { recursive: true, force: true, maxRetries: 25, retryDelay: 200 });
  } catch {
    /* 临时目录归 OS 清；断言结论不受影响 */
  }
});

describe('verify-guard：通过路径', () => {
  it('通过 ⇒ **只打一行** OK（含两个实测读数），且不打尾部（M3 否定面：把诊断当默认必须红）', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const r = runGuard(['--id', 'C4a', '--cmd', cmdFor(emitter)], { GUARD_MODE: 'ok' });
    expect(r.code).toBe(0);
    expect(r.out).toContain('C4a OK 2 文件 / 3 用例');
    // 通过路径不许带诊断噪音
    expect(r.out).not.toContain('TAIL-END-MARKER');
    expect(r.out).not.toContain('尾部');
    expect(r.out.trim().split(/\r?\n/)).toHaveLength(1);
  });

  it('ANSI 颜色码不影响读数解析（真 vitest 输出是带色的）', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const r = runGuard(['--cmd', cmdFor(emitter)], { GUARD_MODE: 'ok' });
    expect(r.code).toBe(0);
  });
});

describe('verify-guard：失败时必须可归因', () => {
  it('M1 探针：失败输出必须含**尾部最后一行**（不打尾部 ⇒ 这条红）', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const r = runGuard(['--id', 'C4a', '--cmd', cmdFor(emitter), '--tail', '10'], {
      GUARD_MODE: 'fail-300',
    });
    expect(r.code).toBe(1);
    expect(r.out).toContain('C4a FAIL verify 退出码=1'); // 旧文案保持（既有 grep 依赖）
    expect(r.out).toContain('TAIL-END-MARKER');
  });

  it('M2 探针：信号行在尾部窗口**之外**（真造 300 行，信号在第 20 行）仍必须出现', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    // tail=10 ⇒ 窗口 = 第 291–300 行；信号在第 20 行 ⇒ **只打尾部会漏**
    const r = runGuard(['--id', 'C4a', '--cmd', cmdFor(emitter), '--tail', '10'], {
      GUARD_MODE: 'fail-300',
    });
    expect(r.code).toBe(1);
    // 先自证「这一段输出真的是 300 行、且窗口里没有信号行」——否则本用例可能测的是尾部
    expect(r.out).toContain('共 300 行，已省略 290 行');
    expect(r.out).not.toContain('line-20');
    // 再看信号行是否被单独收进来
    expect(r.out).toContain('Error: Test timed out in 5000ms.');
  });

  it('边缘 ④（输出超长）：300 行失败输出**有省略提示、行数、且不刷屏**', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const r = runGuard(['--cmd', cmdFor(emitter)], { GUARD_MODE: 'fail-300' });
    expect(r.code).toBe(1);
    expect(r.out).toContain('共 300 行');
    // 默认 tail=40 / signal-limit=8 ⇒ 1 首行 + 2 标题 + 1 信号 + 40 尾行 ≈ 44 行
    expect(r.out.trim().split(/\r?\n/).length).toBeLessThanOrEqual(60);
  });

  it('超时 ⇒ exit 1 且明说「超时」，不静默变绿', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const r = runGuard(['--id', 'C4a', '--cmd', cmdFor(emitter), '--timeout-ms', '300'], {
      GUARD_MODE: 'sleep',
    });
    expect(r.code).toBe(1);
    expect(r.out).toContain('超时');
  });
});

describe('verify-guard：读数必须被比对（恒 OK / 读数无效两种废实现）', () => {
  it('M4 探针：README 与实测不一致 ⇒ exit 1，且**两个读数都给出**（不比对 ⇒ 恒 OK 会红在这条）', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const r = runGuard(['--id', 'C4a', '--cmd', cmdFor(emitter)], { GUARD_MODE: 'ok-mismatch' });
    expect(r.code).toBe(1);
    expect(r.out).toContain('README=2/3 实测=1/2');
  });

  it('M5 探针：exit 0 但读不出 `Tests N passed` ⇒ exit 1 且明说读数无效（当成通过会红在这条）', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const r = runGuard(['--id', 'C4a', '--cmd', cmdFor(emitter)], { GUARD_MODE: 'no-readings' });
    expect(r.code).toBe(1);
    expect(r.out).toContain('读数无效');
  });

  it('README 状态行未找到 ⇒ exit 1 且**不跑命令**（省下 75s，也不拿没比对对象的读数当通过）', () => {
    // 故意不写 README
    const emitter = writeEmitter();
    const marker = path.join(workDir, 'ran.marker');
    const r = runGuard(['--cmd', cmdFor(emitter)], { GUARD_MODE: 'touch', GUARD_MARKER: marker });
    expect(r.code).toBe(1);
    expect(r.out).toContain('README');
    expect(fs.existsSync(marker)).toBe(false);
  });
});

describe('verify-guard：注入开关真的生效（探针通电）', () => {
  it('`--cmd` 真的被执行：标记文件被写出来（否则前面所有绿都是空转）', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const marker = path.join(workDir, 'ran.marker');
    const r = runGuard(['--cmd', cmdFor(emitter)], { GUARD_MODE: 'touch', GUARD_MARKER: marker });
    expect(r.code).toBe(0);
    expect(fs.existsSync(marker)).toBe(true);
    expect(fs.readFileSync(marker, 'utf8')).toBe('ran');
  });

  it('`--env K=V` 真的传进子进程（不传 ⇒ 子进程 exit 9，正好做否定面）', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const ok = runGuard(['--cmd', cmdFor(emitter), '--env', 'GUARD_FLAG=yes'], {
      GUARD_MODE: 'env',
    });
    expect(ok.code).toBe(0);

    // 否定面：同一个 emitter，不传 --env ⇒ 必须失败（证明上一条的绿来自 --env）
    const without = runGuard(['--cmd', cmdFor(emitter)], { GUARD_MODE: 'env' });
    expect(without.code).toBe(1);
    expect(without.out).toContain('退出码=9');
  });
});

describe('候选 9：verify-guard 不碰时钟（耗时只进 instruction-state 证据 header）', () => {
  it('T5 通过行行尾无耗时后缀（^C\\w+ OK \\d+ 文件 / \\d+ 用例$）+ 源码不含时钟调用', () => {
    writeReadme(2, 3);
    const emitter = writeEmitter();
    const r = runGuard(['--id', 'C4a', '--cmd', cmdFor(emitter)], { GUARD_MODE: 'ok' });
    expect(r.code).toBe(0);
    // 通过行整行匹配：行尾不许出现 `（12.3ms）` 之类的耗时后缀
    expect(r.out.trim()).toMatch(/^C\w+ OK \d+ 文件 \/ \d+ 用例$/);

    // 源码护栏：guard 不读时钟（耗时由 instruction-state 在 runCriterion 里测）
    const src = fs.readFileSync(GUARD, 'utf8');
    expect(src).not.toMatch(/Date\.now|performance\.now|hrtime/);
  });
});
