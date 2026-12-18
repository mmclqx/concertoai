/**
 * CI 容量补跑（macOS）判据 —— 5.6.3 / CI 候选 #7。
 *
 * ## 这条为什么必须存在
 *
 * CI run 的 macOS job 因 GitHub hosted arm64 **容量**排队 15:00 后 `cancelled`（runner_name 空、steps 0），
 * 最近 15 个 run 里 8 次如此，failure 0 次。自动化只能在**这一种真因**下 `rerun --failed`，并且**有上限**。
 * 两个方向都会造成真实伤害：
 *   - 判太宽（把真红也重跑）⇒ **重跑掩盖缺陷**（测试红被 rerun 洗掉，等于没有门）；
 *   - 判太窄 / 判不出 ⇒ 每次都红（人工重跑，等于没有自动化）。
 * 所以本文件必须同时给「该重跑的必重跑」与「不该重跑的必不重跑」，外加**上限阶梯**。
 *
 * ## 判据编号（与 `.github/workflows/macos-rerun.yml` / `scripts/lib/macos-rerun.mjs` 逐条对应）
 *
 * | 编号 | 判据 | 挡住的废实现 |
 * |---|---|---|
 * | D1 | 容量 cancelled（cancelled + runner_name 空 + steps 空）⇒ `rerun` | 判不出 / 恒 skip |
 * | D2 | **真红（failure / timed_out / startup_failure）⇒ `skip`（real-failure）** | 判太宽 ⇒ 重跑掩盖缺陷（**核心否定面**） |
 * | D3 | 全绿 ⇒ `skip`（all-green） | 恒 rerun |
 * | D4 | cancelled 但有 runner / 有 step ⇒ `skip`（not-capacity） | 把「跑了一半被取消」当容量 |
 * | D5 | 没有 verify job / run_attempt 缺失 ⇒ **`invalid`**（fail-closed） | 读不到读数当成 skip 放行 |
 * | D6 | 上限阶梯：attempt 1/2 允许、3 起停（`rerun` → `rerun` → `skip/max-attempts`） | 恒 rerun 死循环 / 上限常数写错 |
 * | E1 | `apply=false` ⇒ **不发 POST**（只读） | 只读模式误发动作 |
 * | E2 | `apply=true` ⇒ POST 一次，URL / 方法 / Bearer 头正确 | 打错端点 / 用 GET |
 * | E3 | **watch 阶梯**：attempt1 容量→重跑→attempt2 容量→重跑→attempt3 容量→停（POST 恰好 2 次） | 循环不止 / 少跑一次 |
 * | E4 | 重跑后转绿 ⇒ 停（POST 1 次） | 绿了还继续重跑 |
 * | E5 | 真红 ⇒ `apply=true` 也**0 次 POST** | 见 D2，这条是动作层的对照 |
 * | E6 | POST 403 ⇒ 出错停手（不重试、不继续循环） | 无限重试把 API 打爆 |
 * | E7 | rerun 后 `run_attempt` 未推进 ⇒ fail-closed 停 | 死循环 |
 * | E8 | watch 超时 ⇒ 出错停（不无限等） | 占着 runner 永不退出 |
 * | F1 | workflow 文件接线（workflow_run / CI / completed / PAT / --apply --watch / run_attempt==1） | YAML 写歪 ⇒ 永远不触发 |
 * | F2 | **否定面**：workflow 与 ci.yml 里都不许出现 `continue-on-error`；ci.yml 仍有 macOS | 「用 continue-on-error 假绿」= 用户明确禁止 |
 * | F3 | workflow 不把 GITHUB_TOKEN 当 rerun 凭据（只给 contents: read） | 用错 token ⇒ 403 恒红 |
 *
 * ## 变异探针（配这对实测：见执行日志 `execution-log-20261219-*.md`）
 *
 * 本文件用到的关键「有牙」证据（临时改坏实现 ⇒ 用例必红 ⇒ 改回）：
 *   - M1 `isCapacityCancelled` 去掉 `steps` 条件 ⇒ D4 红；
 *   - M2 上限判据 `runAttempt > maxReruns` → `>=` ⇒ D6 / E3 红；
 *   - M3 去掉 `REAL_RED_CONCLUSIONS` 那一支（真红当容量处理）⇒ D2 / E5 红；
 *   - M4 `driveReruns` 去掉 `apply` 闸 ⇒ E1 红（只读也会 POST）；
 *   - M5 watch 分支去掉「attempt 未推进」的 fail-closed ⇒ E7 红。
 */

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_MAX_RERUNS,
  decideRerun,
  driveReruns,
  type FetchLike,
  type FetchResponseLike,
  isCapacityCancelled,
  isVerifyJob,
  renderStepSummary,
  type WorkflowJob,
} from '../../scripts/lib/macos-rerun.mjs';

const REPO = process.cwd();

// ── 夹具：形状对齐 GitHub `GET /actions/runs/{id}/jobs` 的真实读数（2026-12-18 实测）──

const OK_UBUNTU = (): WorkflowJob => ({
  name: 'verify (ubuntu-latest, 22)',
  status: 'completed',
  conclusion: 'success',
  runner_name: 'GitHub Actions 1000000445',
  steps: Array.from({ length: 8 }, () => ({})),
});
const OK_WINDOWS = (): WorkflowJob => ({
  name: 'verify (windows-latest, 22)',
  status: 'completed',
  conclusion: 'success',
  runner_name: 'GitHub Actions 1000000444',
  steps: Array.from({ length: 8 }, () => ({})),
});
/** 容量 cancelled：runner_name 空 + steps 0（run 50339751584 的 macOS 实测形状）。 */
const CAPACITY_MAC = (): WorkflowJob => ({
  name: 'verify (macos-latest, 22)',
  status: 'completed',
  conclusion: 'cancelled',
  runner_name: null,
  steps: [],
});
const OK_MAC = (): WorkflowJob => ({
  name: 'verify (macos-latest, 22)',
  status: 'completed',
  conclusion: 'success',
  runner_name: 'GitHub Actions 1000000452',
  steps: Array.from({ length: 8 }, () => ({})),
});
/** 真实 run 里 smoke 是 skipped（且 runner_name 空、steps 0）——不许被当成容量。 */
const SMOKE_SKIPPED = (): WorkflowJob => ({
  name: 'smoke',
  status: 'completed',
  conclusion: 'skipped',
  runner_name: null,
  steps: [],
});

const jobsCapacity = (): WorkflowJob[] => [
  OK_UBUNTU(),
  OK_WINDOWS(),
  CAPACITY_MAC(),
  SMOKE_SKIPPED(),
];
const jobsGreen = (): WorkflowJob[] => [OK_UBUNTU(), OK_WINDOWS(), OK_MAC(), SMOKE_SKIPPED()];
const jobsRealRed = (): WorkflowJob[] => [
  OK_UBUNTU(),
  { ...OK_WINDOWS(), conclusion: 'failure' },
  CAPACITY_MAC(),
  SMOKE_SKIPPED(),
];

// ── 假 GitHub（fetch 注入）：状态机 = 当前 attempt + 各 attempt 的 jobs ──────

interface Recorded {
  url: string;
  method: string;
  headers: Record<string, string> | undefined;
}

function jsonResponse(status: number, body: unknown): FetchResponseLike {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

class FakeGitHub {
  calls: Recorded[] = [];
  attempt = 1;
  status: 'completed' | 'in_progress' = 'completed';
  postStatus = 201;
  /** `stall` = POST 成功后 run_attempt 不推进（E7）。 */
  promotion: 'ok' | 'stall' = 'ok';
  /** POST 后新 attempt 的状态（E8 给 in_progress + 假时钟 ⇒ 超时）。 */
  afterPostStatus: 'completed' | 'in_progress' = 'completed';
  jobsByAttempt: Record<number, WorkflowJob[]>;

  constructor(jobsByAttempt: Record<number, WorkflowJob[]>) {
    this.jobsByAttempt = jobsByAttempt;
  }

  get postCount(): number {
    return this.calls.filter((c) => c.method === 'POST').length;
  }

  fetch: FetchLike = async (url, init) => {
    const method = init?.method ?? 'GET';
    this.calls.push({ url, method, headers: init?.headers });
    if (method === 'POST' && url.endsWith('/rerun-failed-jobs')) {
      if (this.postStatus >= 400) return jsonResponse(this.postStatus, { message: 'not allowed' });
      if (this.promotion === 'ok') this.attempt += 1;
      this.status = this.afterPostStatus;
      return jsonResponse(this.postStatus, {});
    }
    if (method === 'GET' && url.endsWith('/jobs?per_page=100')) {
      return jsonResponse(200, { jobs: this.jobsByAttempt[this.attempt] ?? [] });
    }
    if (method === 'GET' && /\/actions\/runs\/\d+$/.test(url)) {
      return jsonResponse(200, {
        status: this.status,
        run_attempt: this.attempt,
        conclusion: 'failure',
      });
    }
    return jsonResponse(404, { message: `unknown url ${url}` });
  };
}

const TOKEN = 'ghp_fake_value';
const REPO_SLUG = 'mmclqx/concertoai';
const RUN_ID = 50339751584;

/**
 * 假时钟：每次 `sleep` 都让 `now()` 前进 `step` ms。
 * 为什么不能直接传 `now: () => 0`：watch 的超时判据是 `now()-t0 > maxWaitMs`，常数时钟 ⇒
 * **永不超时** ⇒ 某条用例写歪就死循环（本文件第一版就是这么把 worker 撑到 4GB OOM 的）。
 */
function fakeClock(step = 1): {
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  advance: () => number;
} {
  let t = 0;
  return {
    now: () => t,
    sleep: async () => {
      t += step;
    },
    advance: () => t,
  };
}

// ── D：判据（纯函数）─────────────────────────────────────────────

describe('D 判据：按真因判（只认容量 cancelled；真红永不重跑）', () => {
  it('D1 容量 cancelled（+ ubuntu/windows 绿）⇒ rerun，且点名是哪一个 job', () => {
    const d = decideRerun({ jobs: jobsCapacity(), runAttempt: 1 });
    expect(d.action).toBe('rerun');
    expect(d.reason).toBe('capacity-cancelled');
    expect(d.capacityJobs).toEqual(['verify (macos-latest, 22)']);
    expect(d.reranSoFar).toBe(0);
    expect(d.maxReruns).toBe(DEFAULT_MAX_RERUNS);
  });

  it('D2 真红（windows failure + macOS 容量 cancelled）⇒ skip/real-failure（**绝不重跑**）', () => {
    const d = decideRerun({ jobs: jobsRealRed(), runAttempt: 1 });
    expect(d.action).toBe('skip');
    expect(d.reason).toBe('real-failure');
    expect(d.failedJobs).toEqual(['verify (windows-latest, 22)']);
    // 否定面：即使另一条是容量 cancelled 也不许重跑（重跑会把真红一起洗掉）
    expect(d.action).not.toBe('rerun');
  });

  it('D2b 阶梯：failure / timed_out / startup_failure 三种真红都判 skip', () => {
    for (const conclusion of ['failure', 'timed_out', 'startup_failure']) {
      const jobs = [OK_UBUNTU(), { ...OK_WINDOWS(), conclusion }, CAPACITY_MAC()];
      const d = decideRerun({ jobs, runAttempt: 1 });
      expect(d.action, `conclusion=${conclusion} 必须 skip`).toBe('skip');
      expect(d.reason).toBe('real-failure');
    }
  });

  it('D3 三平台全绿 ⇒ skip/all-green（不是 rerun）', () => {
    const d = decideRerun({ jobs: jobsGreen(), runAttempt: 1 });
    expect(d.action).toBe('skip');
    expect(d.reason).toBe('all-green');
  });

  it('D4 cancelled 但有 runner_name ⇒ skip/not-capacity（真因不是容量）', () => {
    const jobs = [
      OK_UBUNTU(),
      OK_WINDOWS(),
      { ...CAPACITY_MAC(), runner_name: 'GitHub Actions 1000000406' },
    ];
    const d = decideRerun({ jobs, runAttempt: 1 });
    expect(d.action).toBe('skip');
    expect(d.reason).toBe('not-capacity');
    expect(d.otherJobs).toEqual(['verify (macos-latest, 22)']);
  });

  it('D4b cancelled + runner_name 空但 steps 非空（跑了几步再被取消）⇒ skip/not-capacity', () => {
    const jobs = [OK_UBUNTU(), OK_WINDOWS(), { ...CAPACITY_MAC(), steps: [{}, {}] }];
    const d = decideRerun({ jobs, runAttempt: 1 });
    expect(d.action).toBe('skip');
    expect(d.reason).toBe('not-capacity');
    expect(isCapacityCancelled({ ...CAPACITY_MAC(), steps: [{}, {}] })).toBe(false);
  });

  it('D5 没有 verify job ⇒ invalid（fail-closed，不许当成「不需要重跑」）', () => {
    const d = decideRerun({ jobs: [SMOKE_SKIPPED()], runAttempt: 1 });
    expect(d.action).toBe('invalid');
    expect(d.reason).toBe('no-verify-jobs');
  });

  it('D5b run_attempt 缺失 / 0 ⇒ invalid（不许当成第 1 次放行）', () => {
    for (const bad of [0, -1, Number.NaN] as number[]) {
      const d = decideRerun({ jobs: jobsCapacity(), runAttempt: bad });
      expect(d.action).toBe('invalid');
      expect(d.reason).toBe('bad-run-attempt');
    }
    const missing = decideRerun({
      jobs: jobsCapacity(),
      runAttempt: undefined as unknown as number,
    });
    expect(missing.action).toBe('invalid');
  });

  it('D6 上限阶梯：attempt 1 → rerun；2 → rerun；3 → skip/max-attempts（上限 2 次）', () => {
    expect(decideRerun({ jobs: jobsCapacity(), runAttempt: 1 }).action).toBe('rerun');
    expect(decideRerun({ jobs: jobsCapacity(), runAttempt: 2 }).action).toBe('rerun');
    const third = decideRerun({ jobs: jobsCapacity(), runAttempt: 3 });
    expect(third.action).toBe('skip');
    expect(third.reason).toBe('max-attempts');
    expect(third.reranSoFar).toBe(2);
  });

  it('D6b 上限常数有效：maxReruns=0 ⇒ attempt 1 就 skip/max-attempts', () => {
    const d = decideRerun({ jobs: jobsCapacity(), runAttempt: 1, maxReruns: 0 });
    expect(d.action).toBe('skip');
    expect(d.reason).toBe('max-attempts');
  });

  it('D7 非 verify job（smoke skipped、runner_name 空、steps 0）不参与判定 —— 仍判 rerun', () => {
    // 这条挡的是「把 smoke 的 skipped 当成非绿 ⇒ 判成 not-capacity ⇒ 永不重跑」
    const withoutSmoke = decideRerun({
      jobs: [OK_UBUNTU(), OK_WINDOWS(), CAPACITY_MAC()],
      runAttempt: 1,
    });
    const withSmoke = decideRerun({ jobs: jobsCapacity(), runAttempt: 1 });
    expect(withSmoke.action).toBe(withoutSmoke.action);
    expect(withSmoke.action).toBe('rerun');
    expect(isVerifyJob(SMOKE_SKIPPED())).toBe(false);
    expect(isVerifyJob(OK_UBUNTU())).toBe(true);
  });

  it('D8 判定必须带人读 message（含读数：哪些 job / attempt / 上限）', () => {
    const rerun = decideRerun({ jobs: jobsCapacity(), runAttempt: 1 });
    expect(rerun.message).toContain('verify (macos-latest, 22)');
    expect(rerun.message).toContain('1');
    const stop = decideRerun({ jobs: jobsCapacity(), runAttempt: 3 });
    expect(stop.message).toContain('上限');
    expect(stop.message).toContain('2');
  });
});

// ── E：驱动（fetch 注入）──────────────────────────────────────────

describe('E 驱动：只读/动作分离 + watch 阶梯 + 上限', () => {
  it('E1 apply=false（默认）⇒ 判定为 rerun 但**一次 POST 都不发**（只读）', async () => {
    const gh = new FakeGitHub({ 1: jobsCapacity() });
    const res = await driveReruns({
      fetchImpl: gh.fetch,
      token: TOKEN,
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: false,
    });
    expect(res.outcome).toBe('dry-run');
    expect(res.reruns).toBe(0);
    expect(gh.postCount).toBe(0);
    // 探针通电：它确实去读了 jobs（否则「没 POST」可能只是什么都没做）
    expect(gh.calls.some((c) => c.method === 'GET' && c.url.includes('/jobs'))).toBe(true);
  });

  it('E2 apply=true（无 watch）⇒ POST 一次；URL / 方法 / Bearer 头都对', async () => {
    const gh = new FakeGitHub({ 1: jobsCapacity() });
    const res = await driveReruns({
      fetchImpl: gh.fetch,
      token: TOKEN,
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: true,
    });
    expect(res.outcome).toBe('done');
    expect(res.reruns).toBe(1);
    expect(gh.postCount).toBe(1);
    const post = gh.calls.find((c) => c.method === 'POST');
    expect(post?.url).toBe(
      `https://api.github.com/repos/${REPO_SLUG}/actions/runs/${RUN_ID}/rerun-failed-jobs`,
    );
    expect(post?.headers?.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(post?.headers?.Accept).toBe('application/vnd.github+json');
  });

  it('E3 watch 阶梯：attempt1 容量→重跑→attempt2 容量→重跑→attempt3 容量→**停**（POST 恰好 2 次）', async () => {
    const gh = new FakeGitHub({ 1: jobsCapacity(), 2: jobsCapacity(), 3: jobsCapacity() });
    const clock = fakeClock();
    const res = await driveReruns({
      fetchImpl: gh.fetch,
      token: TOKEN,
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: true,
      watch: true,
      sleep: clock.sleep,
      now: clock.now,
    });
    expect(gh.postCount).toBe(2); // 上限 2 —— 不是 3、不是 0
    expect(res.reruns).toBe(2);
    expect(
      res.records.map((r) => `${r.attempt}:${r.decision.action}/${r.decision.reason}`),
    ).toEqual(['1:rerun/capacity-cancelled', '2:rerun/capacity-cancelled', '3:skip/max-attempts']);
    expect(res.outcome).toBe('done');
  });

  it('E4 watch 收敛：重跑后转绿 ⇒ 立刻停（POST 1 次，records 到 attempt 2）', async () => {
    const gh = new FakeGitHub({ 1: jobsCapacity(), 2: jobsGreen() });
    const clock = fakeClock();
    const res = await driveReruns({
      fetchImpl: gh.fetch,
      token: TOKEN,
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: true,
      watch: true,
      sleep: clock.sleep,
      now: clock.now,
    });
    expect(gh.postCount).toBe(1);
    expect(res.records.map((r) => `${r.attempt}:${r.decision.reason}`)).toEqual([
      '1:capacity-cancelled',
      '2:all-green',
    ]);
  });

  it('E5 真红 ⇒ 即使 apply=true 也 **0 次 POST**（动作层对照组）', async () => {
    const gh = new FakeGitHub({ 1: jobsRealRed() });
    const clock = fakeClock();
    const res = await driveReruns({
      fetchImpl: gh.fetch,
      token: TOKEN,
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: true,
      watch: true,
      sleep: clock.sleep,
      now: clock.now,
    });
    expect(gh.postCount).toBe(0);
    expect(res.records[0]?.decision.reason).toBe('real-failure');
  });

  it('E6 POST 403 ⇒ 出错停手（不重试、不再循环）', async () => {
    const gh = new FakeGitHub({ 1: jobsCapacity(), 2: jobsCapacity() });
    gh.postStatus = 403;
    const clock = fakeClock();
    const res = await driveReruns({
      fetchImpl: gh.fetch,
      token: TOKEN,
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: true,
      watch: true,
      sleep: clock.sleep,
      now: clock.now,
    });
    expect(gh.postCount).toBe(1); // 一次失败即停，不许重试
    expect(res.outcome).toBe('error');
    expect(res.error).toContain('403');
  });

  it('E7 重跑后 run_attempt 未推进 ⇒ fail-closed 停（不陷入死循环）', async () => {
    const gh = new FakeGitHub({ 1: jobsCapacity(), 2: jobsCapacity() });
    gh.promotion = 'stall';
    const clock = fakeClock();
    const res = await driveReruns({
      fetchImpl: gh.fetch,
      token: TOKEN,
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: true,
      watch: true,
      pollMs: 100,
      maxWaitMs: 500,
      sleep: clock.sleep,
      now: clock.now,
    });
    expect(gh.postCount).toBe(1);
    expect(res.outcome).toBe('error');
    // 未推进 = 走超时那条路出去，报错文本带「未推进」（fail-closed，不再重试）
    expect(res.error).toContain('未推进');
    expect(res.error).toContain('超时');
  });

  it('E8 watch 超时 ⇒ 出错停（不无限等）', async () => {
    const gh = new FakeGitHub({ 1: jobsCapacity(), 2: jobsCapacity() });
    gh.afterPostStatus = 'in_progress'; // 永远不 completed
    let clock = 0;
    const res = await driveReruns({
      fetchImpl: gh.fetch,
      token: TOKEN,
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: true,
      watch: true,
      pollMs: 250,
      maxWaitMs: 1000,
      sleep: async (ms) => {
        clock += ms;
      },
      now: () => clock,
    });
    expect(res.outcome).toBe('error');
    expect(res.error).toContain('超时');
    expect(gh.postCount).toBe(1); // 只发了一次，没继续重跑
  });

  it('E9 读 jobs 失败（401）⇒ error，不发 POST', async () => {
    const calls: string[] = [];
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push(`${init?.method ?? 'GET'} ${url}`);
      return jsonResponse(401, { message: 'Bad credentials' });
    };
    const res = await driveReruns({
      fetchImpl,
      token: 'bad',
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: true,
    });
    expect(res.outcome).toBe('error');
    expect(res.error).toContain('401');
    expect(calls.every((c) => c.startsWith('GET'))).toBe(true);
  });

  it('E10 摘要带 attempt / 判定 / 重跑次数（可追）', async () => {
    const gh = new FakeGitHub({ 1: jobsCapacity(), 2: jobsCapacity(), 3: jobsCapacity() });
    const clock = fakeClock();
    const res = await driveReruns({
      fetchImpl: gh.fetch,
      token: TOKEN,
      repo: REPO_SLUG,
      runId: RUN_ID,
      runAttempt: 1,
      apply: true,
      watch: true,
      sleep: clock.sleep,
      now: clock.now,
    });
    const md = renderStepSummary({
      repo: REPO_SLUG,
      runId: RUN_ID,
      outcome: res.outcome,
      records: res.records,
      reruns: res.reruns,
      maxReruns: 2,
      error: res.error,
    });
    expect(md).toContain('本次实际重跑：**2** 次（上限 2 次）');
    expect(md).toContain('| 1 | rerun | capacity-cancelled |');
    expect(md).toContain('| 3 | skip | max-attempts |');
  });
});

// ── F：workflow 结构护栏（YAML 改了没接上 / 用了禁招 ⇒ 必须红）──────────

const WF_MACOS = path.join(REPO, '.github', 'workflows', 'macos-rerun.yml');
const WF_CI = path.join(REPO, '.github', 'workflows', 'ci.yml');

/**
 * 剥掉 YAML 的整行注释（行首 `#`）——否定面断言必须先剥，否则**理由文字**会被当成违规。
 * 实测（本文件第一版）：头注释里写了「不加 continue-on-error」⇒ `not.toContain` 立刻假红，
 * 而那份 workflow 根本没有 continue-on-error 键。与 AGENTS「正例探针必须打在载体真实形态上」同源。
 */
function stripYamlComments(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((l) => !l.trimStart().startsWith('#'))
    .join('\n');
}

describe('F workflow 结构护栏（接线 + 否定面）', () => {
  const wf = readFileSync(WF_MACOS, 'utf8');
  const ci = readFileSync(WF_CI, 'utf8');

  it('F1 触发与接线：workflow_run + workflows: ["CI"] + types: [completed]', () => {
    expect(wf).toContain('workflow_run:');
    expect(wf).toContain('workflows: ["CI"]');
    expect(wf).toContain('types: [completed]');
  });

  it('F1b 只处理 push→main 且 run_attempt==1 的 failure 事件', () => {
    expect(wf).toContain("github.event.workflow_run.event == 'push'");
    expect(wf).toContain("github.event.workflow_run.head_branch == 'main'");
    expect(wf).toContain("github.event.workflow_run.conclusion == 'failure'");
    expect(wf).toContain('github.event.workflow_run.run_attempt == 1');
  });

  it('F1c 调用判据脚本（--apply --watch --max-reruns 2）+ 用 PAT secret（不是 GITHUB_TOKEN）', () => {
    expect(wf).toContain('node scripts/macos-rerun.mjs --apply --watch --max-reruns 2');
    // 拼接而不是整串字面量：biome 的 noTemplateCurlyInString 会嫌 `${{` 像模板占位符
    expect(wf).toContain(`MACOS_RERUN_PAT: $` + `{{ secrets.MACOS_RERUN_PAT }}`);
    expect(wf).not.toContain('GITHUB_TOKEN:');
  });

  it('F1d workflow 需要的两个脚本文件都在盘上（接线不是打错路径）', () => {
    expect(() => readFileSync(path.join(REPO, 'scripts', 'macos-rerun.mjs'), 'utf8')).not.toThrow();
    expect(() =>
      readFileSync(path.join(REPO, 'scripts', 'lib', 'macos-rerun.mjs'), 'utf8'),
    ).not.toThrow();
  });

  it('F0 探针通电：否定面断言必须**先剥注释**（否则注释里的原话会假红）', () => {
    // 第一版直接 `expect(wf).not.toContain('continue-on-error')` 就红了 —— 红在**头注释**那句
    // 「不加 continue-on-error（那等于 abandon 掉 macOS 这道门）」里。注释是历史/理由，合法。
    // 这条正例自证：全文**确实**含这个词（证明剥注释不是「反正没有」），剥完才不含。
    expect(wf).toContain('continue-on-error');
    expect(stripYamlComments(wf)).not.toContain('continue-on-error');
    expect(ci).not.toContain('continue-on-error');
  });

  it('F2 否定面：**不得**用 continue-on-error 假绿（剥注释后的 workflow 与 ci.yml 都不许有）', () => {
    expect(stripYamlComments(wf)).not.toContain('continue-on-error');
    expect(ci).not.toContain('continue-on-error');
  });

  it('F2b macOS 覆盖没被砍：ci.yml 矩阵仍含 macos-latest（三平台）', () => {
    expect(ci).toContain('os: [ubuntu-latest, windows-latest, macos-latest]');
    expect(ci).toContain(`runs-on: $` + `{{ matrix.os }}`);
  });

  it('F3 权限最小：workflow 只给 contents: read；没给 actions: write', () => {
    expect(wf).toContain('permissions:\n  contents: read');
    // 剥注释：头注释里解释了「GITHUB_TOKEN 没有 actions: write」——那是理由，不是权限声明。
    expect(stripYamlComments(wf)).not.toContain('actions: write');
  });

  it('F4 超时与并发：timeout-minutes 兜底 + 按 run id 串行（防两个驱动源打架）', () => {
    expect(wf).toContain('timeout-minutes: 60');
    expect(wf).toContain(`group: macos-rerun-$` + `{{ github.event.workflow_run.id }}`);
    expect(wf).toContain('cancel-in-progress: false');
  });
});

// ── G：CLI 入口（离线回放，不发网络请求）────────────────────────

function runCli(args: string[], env: Record<string, string> = {}) {
  const base: Record<string, string | undefined> = { ...process.env };
  // 显式清掉可能从父进程漏进来的 token / event（否则「没给 token」的用例会假绿）
  delete base.MACOS_RERUN_PAT;
  delete base.GH_TOKEN;
  delete base.GITHUB_TOKEN;
  delete base.GITHUB_EVENT_PATH;
  delete base.GITHUB_STEP_SUMMARY;
  delete base.GITHUB_REPOSITORY;
  const r = spawnSync(process.execPath, ['scripts/macos-rerun.mjs', ...args], {
    cwd: REPO,
    encoding: 'utf8',
    env: { ...base, ...env },
    timeout: 60_000,
  });
  return { code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

describe('G CLI 入口（--jobs-file 离线回放）', () => {
  it('G1 真 run 形状回放（容量 cancelled）⇒ dry-run / exit 0 / 打印「会重跑」但不发请求', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'ccai-macos-rerun-'));
    try {
      const jobsFile = path.join(dir, 'jobs.json');
      writeFileSync(jobsFile, JSON.stringify({ jobs: jobsCapacity() }), 'utf8');
      const r = runCli(['--run-id', '50339751584', '--run-attempt', '1', '--jobs-file', jobsFile]);
      expect(r.code, r.out).toBe(0);
      expect(r.out).toContain('attempt 1 ⇒ rerun（capacity-cancelled）');
      expect(r.out).toContain('outcome=dry-run reruns=0');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('G2 真红回放 ⇒ exit 0 但判定 skip/real-failure（不是 rerun）', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'ccai-macos-rerun-'));
    try {
      const jobsFile = path.join(dir, 'jobs.json');
      writeFileSync(jobsFile, JSON.stringify(jobsRealRed()), 'utf8');
      const r = runCli(['--run-id', '50140198849', '--run-attempt', '1', '--jobs-file', jobsFile]);
      expect(r.code, r.out).toBe(0);
      expect(r.out).toContain('skip（real-failure）');
      expect(r.out).not.toContain('⇒ rerun');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('G3 上限：attempt 3 回放 ⇒ skip（max-attempts）', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'ccai-macos-rerun-'));
    try {
      const jobsFile = path.join(dir, 'jobs.json');
      writeFileSync(jobsFile, JSON.stringify({ jobs: jobsCapacity() }), 'utf8');
      const r = runCli(['--run-id', '50109165017', '--run-attempt', '3', '--jobs-file', jobsFile]);
      expect(r.code, r.out).toBe(0);
      expect(r.out).toContain('skip（max-attempts）');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('G4 用法错误分档：--watch 不带 --apply ⇒ exit 2；--jobs-file 带 --apply ⇒ exit 2', () => {
    expect(runCli(['--watch']).code).toBe(2);
    expect(
      runCli(['--apply', '--jobs-file', 'x.json', '--run-id', '1', '--run-attempt', '1']).code,
    ).toBe(2);
  });

  it('G5 读数无效 ⇒ exit 3：没有 run_attempt 也不许当成第 1 次', () => {
    const r = runCli(['--run-id', '50339751584']);
    expect(r.code).toBe(3);
    expect(r.out).toContain('run_attempt');
  });

  it('G6 缺 PAT ⇒ exit 1 且点名 secret 名（fail-closed，不静默跳过）', () => {
    const r = runCli([
      '--apply',
      '--run-id',
      '50339751584',
      '--run-attempt',
      '1',
      '--repo',
      REPO_SLUG,
    ]);
    expect(r.code).toBe(1);
    expect(r.out).toContain('MACOS_RERUN_PAT');
  });

  it('G7 帮助：--help 列全选项且 exit 0', () => {
    const r = runCli(['--help']);
    expect(r.code).toBe(0);
    for (const flag of ['--apply', '--watch', '--max-reruns', '--jobs-file', '--summary']) {
      expect(r.out).toContain(flag);
    }
  });
});
