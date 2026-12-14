/**
 * v5.6 候选 12：`instruction-state write` 覆盖旧记录必须归档（**不论 status**）。
 *
 * ## 缺陷形态（2026-12-14 实测，不是推断）
 *
 * `cmdWrite` 原先只在 `loaded.data.status === 'in_progress'` 时才 `appendHistory`。
 * 于是覆盖一条 `done` 记录时，上一份记录（含 `doneProof` / `evidence`）**无声消失**、
 * `concertoai-instruction-history.jsonl` 里查不到这一笔——实测：候选 11 的 done 记录被
 * 候选 5 的 `write` 覆盖后，history 里 18 行中最后三条 `instruction-archived` 仍是 12-07 的。
 * 「`done` 的记录也是历史，不该被覆盖就丢」。
 *
 * ## 用户裁决（2026-12-14）：取向 ① + kind 复用 `instruction-archived`
 *
 * - 不论 status 都先归档再覆盖；`done` / `blocked` / `abandoned` **不提问、不 exit**
 *   （`done` 不是「冲突」，也不是「被放弃的」）；
 * - `kind` 复用 `instruction-archived`（不新造 kind）：靠 `status` 区分
 *   「被放弃的 in_progress」与「已收尾被覆盖的 done」；
 * - `status` 取**旧记录真实值**（不能沿用 in_progress 分支那条写死的 `'abandoned'` ——
 *   把 done 记成 abandoned 是假话）；
 * - `done` 记录附 `doneProof` **摘要**（`at` / `head` / `reason` / `tiers`，不含逐条
 *   `criteria`——逐条证据另有 `concertoai-instruction-evidence/*.log`）；
 * - `blocked` 记录附 `blockedReason`；
 * - `in_progress` 分支**原样不动**（仍须 `--on-conflict abandon`、仍报三选一、仍 exit 1）。
 *
 * ## 配变异探针验证有牙（见执行日志）
 *
 * | 变异 | 咬点 |
 * |---|---|
 * | 退回「只归档 in_progress」 | T1（done 归档）必红 |
 * | `status` 写死 `'abandoned'` | T1（done 真值）与 T3（blocked 真值）红 |
 * | 每次 write 都归档（连「首次 write」也写一条空壳） | T6 否定面红（该变异同时污染每条用例的首次 write，故不止 T6 红） |
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** spawn 类用例的显式超时（同 `instruction-state.test.ts` 的先例：满载下默认 5s 不够）。 */
vi.setConfig({ testTimeout: 60_000 });

const SCRIPT = path.resolve(process.cwd(), 'scripts/instruction-state.mjs');
const REPO_ROOT = process.cwd();

let stateDir = '';

type RunResult = { code: number | null; out: string };

function runCli(args: string[]): RunResult {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: 'utf8',
    cwd: REPO_ROOT,
    // 绝不许碰开发者真实的 `.git/` 状态（同 instruction-state.test.ts 的隔离口径）
    env: { ...process.env, CONCERTOAI_INSTRUCTION_DIR: stateDir },
    timeout: 60_000,
  });
  return { code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

const statePath = () => path.join(stateDir, 'concertoai-current-instruction.json');
const historyPath = () => path.join(stateDir, 'concertoai-instruction-history.jsonl');
const readState = () => JSON.parse(fs.readFileSync(statePath(), 'utf8'));
const readHistory = (): Array<Record<string, unknown>> =>
  fs.existsSync(historyPath())
    ? fs
        .readFileSync(historyPath(), 'utf8')
        .split('\n')
        .filter((l) => l.trim())
        .map((l) => JSON.parse(l) as Record<string, unknown>)
    : [];
const archived = () => readHistory().filter((h) => h.kind === 'instruction-archived');

/** 恒过判据：只为让 `write` / `update --set-status done` 跑得通（判据本身不是本文件的被测对象）。 */
const PASSING_CRITERION = {
  id: 'C1',
  desc: '恒过判据（本文件测的是归档，不是判据执行器）',
  check: `node -e "process.exit(0)"`,
  expectContains: [],
  covers: [],
};

function payloadOf(instruction: string) {
  return {
    instruction,
    doneCriteria: [PASSING_CRITERION],
    steps: [
      {
        id: 1,
        goal: '第一步',
        // 已入库文件：不触发「未入库 target 须 mustBeTracked」那条守卫（本文件与此无关）
        targets: ['docs/12-指令进度记录机制.md'],
        criteria: ['C1'],
        status: 'pending',
      },
    ],
  };
}

let payloadSeq = 0;
function writeInstruction(instruction: string, extra: string[] = []): RunResult {
  payloadSeq += 1;
  const file = path.join(stateDir, `payload-${payloadSeq}.json`);
  fs.writeFileSync(file, JSON.stringify(payloadOf(instruction), null, 2), 'utf8');
  return runCli(['write', '--file', file, ...extra]);
}

beforeEach(() => {
  stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'instruction-state-archive-'));
});

afterEach(() => {
  fs.rmSync(stateDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 });
});

describe('候选 12：覆盖旧记录必须归档（不论 status）', () => {
  it('★ 覆盖一条 done 记录 ⇒ history 多一条 instruction-archived，status=done，旧 instruction 原话保留', () => {
    expect(writeInstruction('第一件：已经收尾的指令').code).toBe(0);
    expect(runCli(['update', '--set-status', 'done', '--reason', '第一件收尾']).code).toBe(0);
    expect(readState().status).toBe('done');

    // done 不是「冲突」：不带 --on-conflict abandon 也必须写成功（取向 ① 的硬要求）
    const second = writeInstruction('第二件：新指令');
    expect(second.code).toBe(0);
    expect(readState().instruction).toBe('第二件：新指令');

    const entries = archived();
    expect(
      entries,
      `history 里应有一条 instruction-archived：${JSON.stringify(readHistory())}`,
    ).toHaveLength(1);
    const entry = entries[0] ?? {};
    expect(entry.status, 'status 必须取旧记录真实值 done（不是写死的 abandoned）').toBe('done');
    expect(entry.instruction).toBe('第一件：已经收尾的指令');
    expect(entry.kind).toBe('instruction-archived');
  });

  it('★ done 记录的归档带 doneProof 摘要（at/head/reason/tiers），不带逐条 criteria 全量', () => {
    writeInstruction('带收尾说明的 done 指令');
    expect(runCli(['update', '--set-status', 'done', '--reason', '全部判据绿']).code).toBe(0);
    expect(writeInstruction('下一件').code).toBe(0);

    const entry = archived()[0] as { doneProof?: Record<string, unknown> } | undefined;
    expect(entry?.doneProof, 'done 记录的归档必须附 doneProof 摘要').toBeTruthy();
    const dp = entry?.doneProof ?? {};
    for (const key of ['at', 'head', 'reason', 'tiers']) {
      expect(dp[key], `doneProof.${key} 应在摘要里`).toBeTruthy();
    }
    expect(dp.reason).toBe('全部判据绿');
    // 只留摘要：逐条 criteria 证据另有 evidence/*.log（不制造第二个真相源，也不让 history 膨胀）
    expect(dp).not.toHaveProperty('criteria');
  });

  it('★ 覆盖一条 blocked 记录 ⇒ 归档 status=blocked + blockedReason（不是 abandoned）', () => {
    writeInstruction('卡住的指令');
    expect(runCli(['update', '--set-status', 'blocked', '--reason', '等用户裁决']).code).toBe(0);
    expect(writeInstruction('新指令').code).toBe(0);

    const entries = archived();
    expect(entries).toHaveLength(1);
    const entry = entries[0] ?? {};
    expect(entry.status, 'blocked 不能被记成 abandoned').toBe('blocked');
    expect(entry.blockedReason).toBe('等用户裁决');
    expect(entry.instruction).toBe('卡住的指令');
  });

  it('覆盖一条 abandoned 记录 ⇒ 也归档（status=abandoned）', () => {
    writeInstruction('被放弃的指令');
    expect(runCli(['update', '--set-status', 'abandoned', '--reason', '改主意了']).code).toBe(0);
    expect(writeInstruction('新指令').code).toBe(0);

    const entries = archived();
    expect(entries).toHaveLength(1);
    const entry = entries[0] ?? {};
    expect(entry.status).toBe('abandoned');
    expect(entry.instruction).toBe('被放弃的指令');
  });

  it('连续覆盖两条 done 记录 ⇒ history 按顺序累积两条（不互相覆盖）', () => {
    writeInstruction('甲');
    expect(runCli(['update', '--set-status', 'done']).code).toBe(0);
    writeInstruction('乙');
    expect(runCli(['update', '--set-status', 'done']).code).toBe(0);
    writeInstruction('丙');

    const entries = archived();
    expect(entries.map((e) => e.instruction)).toEqual(['甲', '乙']);
    expect(entries.every((e) => e.status === 'done')).toBe(true);
  });

  it('**否定面**：首次 write（盘上没有旧记录）⇒ history 不新增（不许写一条空壳）', () => {
    expect(readHistory()).toHaveLength(0);
    expect(writeInstruction('第一次').code).toBe(0);
    expect(readHistory(), '首次 write 不该往 history 里写任何东西').toHaveLength(0);
    expect(fs.existsSync(historyPath())).toBe(false);
  });

  it('**in_progress 分支不回归**：不带 --on-conflict abandon ⇒ exit 1 + 三选一 + 文件未改 + history 无新增', () => {
    expect(writeInstruction('进行中的指令').code).toBe(0);
    const before = fs.readFileSync(statePath(), 'utf8');

    payloadSeq += 1;
    const file = path.join(stateDir, `payload-${payloadSeq}.json`);
    fs.writeFileSync(file, JSON.stringify(payloadOf('另一件'), null, 2), 'utf8');
    const r = runCli(['write', '--file', file]);

    expect(r.code).toBe(1);
    expect(r.out).toContain('上一条指令还没到 done');
    expect(fs.readFileSync(statePath(), 'utf8')).toBe(before);
    expect(readHistory(), 'in_progress 未结时不该归档（等用户选 ②）').toHaveLength(0);

    // 选 ② 后才归档（且这条既有路径的 status 仍是 abandoned）
    const abandonedRun = runCli(['write', '--file', file, '--on-conflict', 'abandon']);
    expect(abandonedRun.code).toBe(0);
    const entries = archived();
    expect(entries).toHaveLength(1);
    const entry = entries[0] ?? {};
    expect(entry.status).toBe('abandoned');
    expect(entry.instruction).toBe('进行中的指令');
  });
});
