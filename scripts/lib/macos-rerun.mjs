/**
 * CI 容量补跑（macOS）—— **判据唯一实现**（5.6.3 / CI 候选 #7）。
 *
 * ## 为什么存在
 *
 * 真因是 GitHub hosted macOS arm64 runner 的容量（不是代码）：CI run 的 macOS job 排队
 * 15:00 后 conclusion=`cancelled`、**`runner_name` 为空**、**`steps` 为 0**（一步都没跑）。annotation 原文：
 *   - `The job was not acquired by Runner of type hosted even after multiple attempts`
 *   - `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times.`
 * 观测（2026-12-17→18 最近 15 个 run）：macOS job success 7 / cancelled 8，**failure 0**
 * —— 拿到 runner 就 100% 一次通过。所以正确的自动化不是「放宽/跳过 macOS」，而是
 * 「**只在这一种真因下自动重跑，最多 2 次**」。
 *
 * ## 判据（三步，按顺序）
 *
 * | 步 | 条件 | 动作 | 理由 |
 * |---|---|---|---|
 * | 1 | 任一 `verify` job 的 conclusion ∈ {failure, timed_out, startup_failure} | **skip（real-failure）** | **真红永不重跑**——重跑会掩盖缺陷（也是本判据的核心否定面） |
 * | 2 | 有非绿 job，但**不是**「cancelled 且 runner_name 空且 steps 为空」 | skip（not-capacity） | 跑了一半被取消 / 有 runner 但失败 / conclusion 缺失 ⇒ 原因不是容量 |
 * | 3 | 非绿全部是容量 cancelled，且 `run_attempt <= maxReruns` | **rerun** | 这才叫「按真因判」 |
 * | 3' | 同上但 `run_attempt > maxReruns` | skip（max-attempts） | **上限**：`maxReruns=2` ⇒ attempt 1/2 允许重跑，attempt 3 起停 |
 *
 * 「读数无效」是第三种结果（**fail-closed**，不许当成 skip）：拿不到 verify job / `run_attempt` 缺失或 < 1。
 *
 * ## 为什么 `rerun-failed-jobs` 能重跑「cancelled」的 job（本仓库实测，不是推断）
 *
 * run `50109165017` 三平台 attempt 数据（`/actions/runs/{id}/attempts/{n}/jobs`）：
 *   - attempt 1：ubuntu ✅（17:05:16）/ windows ✅（17:05:16）/ **macOS cancelled runner=(none)**
 *   - attempt 2：ubuntu / windows 的 `started_at` **仍是 17:05:16（没被重跑）**，只有 macOS 重排
 *   - attempt 3：macOS 拿到 runner（17:58:59）⇒ success
 * ⇒ `rerun-failed-jobs` 把「cancelled（runner 未分配）」算进 failed 并**只重跑它**。
 *
 * ## 上限为什么用 `run_attempt` 而不是自己记计数
 *
 * `run_attempt` 由 GitHub 单调递增，**不依赖本脚本的记账**（记账会丢：脚本崩了、重跑被人工触发、
 * 换机器跑）。`run_attempt = 1 + 已重跑次数`（含人工），所以 `reranSoFar = runAttempt - 1` 就是「重跑了几次」。
 *
 * ## 本文件只放纯函数 + 可注入 IO 的驱动
 *
 * `decideRerun` 纯函数（好测）；`driveReruns` 的 fetch / sleep / now 全部可注入（测试用假实现跑
 * 「attempt 1 容量 → 重跑 → attempt 2 容量 → 重跑 → attempt 3 仍容量 → 停」的阶梯）。
 * 入口在 `scripts/macos-rerun.mjs`（参数解析 + 退出码），它**不复制任何判定逻辑**。
 */

/** verify job 的 name 前缀（CI workflow 的 job 名是 `verify (<os>, 22)`）。 */
export const VERIFY_JOB_PREFIX = 'verify';

/** 默认最多重跑 2 次 ⇒ `run_attempt` 1/2 允许重跑，3 起停（含人工重跑）。 */
export const DEFAULT_MAX_RERUNS = 2;

/** 「真红」结论：任何一条 ⇒ 永不重跑。 */
export const REAL_RED_CONCLUSIONS = Object.freeze(['failure', 'timed_out', 'startup_failure']);

/** 轮询间隔（watch 模式）。 */
export const DEFAULT_POLL_MS = 30_000;

/** watch 总超时：单次 macOS 排队上限实测 15:00，2 次重跑 + 跑测余量 ⇒ 40 分钟。 */
export const DEFAULT_MAX_WAIT_MS = 40 * 60 * 1000;

/** GitHub REST API 版本头。 */
export const API_VERSION = '2022-11-28';

/** 是否 verify job（`smoke` 是 skipped、不参与判定）。 */
export function isVerifyJob(job) {
  return typeof job?.name === 'string' && job.name.startsWith(VERIFY_JOB_PREFIX);
}

/**
 * 「容量 cancelled」三件套（缺一不可）：
 *   ① conclusion === 'cancelled'；② `runner_name` 为空（从未分到 runner）；③ `steps` 为空（一步没跑）。
 * ③ 是 ② 的佐证：跑了几步再被取消（超时 / 人工 cancel）不算容量。
 */
export function isCapacityCancelled(job) {
  return (
    job?.conclusion === 'cancelled' &&
    !job.runner_name &&
    Array.isArray(job.steps ?? []) &&
    (job.steps ?? []).length === 0
  );
}

/**
 * 判据本体（纯函数）。输入 GitHub `GET /actions/runs/{id}/jobs` 的 jobs 数组 + 当前 `run_attempt`。
 * 返回 `{ action: 'rerun' | 'skip' | 'invalid', reason, ... }`，`message` 给人读。
 */
export function decideRerun(input) {
  const { jobs, runAttempt, maxReruns = DEFAULT_MAX_RERUNS } = input ?? {};
  const base = {
    runAttempt: Number.isInteger(runAttempt) ? runAttempt : null,
    maxReruns,
    reranSoFar: Number.isInteger(runAttempt) && runAttempt >= 1 ? runAttempt - 1 : null,
    capacityJobs: [],
    failedJobs: [],
    otherJobs: [],
  };

  if (!Array.isArray(jobs)) {
    return {
      ...base,
      action: 'invalid',
      reason: 'no-verify-jobs',
      message: 'jobs 不是数组（拿不到 jobs 列表）⇒ 读数无效',
    };
  }
  if (!Number.isInteger(runAttempt) || runAttempt < 1) {
    return {
      ...base,
      action: 'invalid',
      reason: 'bad-run-attempt',
      message: `run_attempt 不是正整数（收到 ${JSON.stringify(runAttempt)}）⇒ 读数无效，不许当成「第 1 次」放行`,
    };
  }

  const verify = jobs.filter(isVerifyJob);
  if (verify.length === 0) {
    return {
      ...base,
      action: 'invalid',
      reason: 'no-verify-jobs',
      message: `jobs 里没有一条以 "${VERIFY_JOB_PREFIX}" 开头的 job ⇒ 读数无效（不是「不需要重跑」）`,
    };
  }

  const failed = verify.filter((j) => REAL_RED_CONCLUSIONS.includes(j?.conclusion));
  if (failed.length > 0) {
    return {
      ...base,
      action: 'skip',
      reason: 'real-failure',
      failedJobs: failed.map((j) => j.name),
      message: `真红（${failed.map((j) => `${j.name}=${j.conclusion}`).join(' / ')}）⇒ 不重跑（重跑会掩盖缺陷）`,
    };
  }

  const nonGreen = verify.filter((j) => j?.conclusion !== 'success');
  if (nonGreen.length === 0) {
    return { ...base, action: 'skip', reason: 'all-green', message: 'verify job 全绿 ⇒ 无事可做' };
  }

  const capacity = nonGreen.filter(isCapacityCancelled);
  const other = nonGreen.filter((j) => !isCapacityCancelled(j));
  if (other.length > 0) {
    return {
      ...base,
      action: 'skip',
      reason: 'not-capacity',
      otherJobs: other.map((j) => j.name),
      capacityJobs: capacity.map((j) => j.name),
      message: `有非绿 job 但不是「容量 cancelled」三件套（${other
        .map((j) => `${j.name}=${j.conclusion ?? 'null'} runner=${j.runner_name ?? '(空)'} steps=${(j.steps ?? []).length}`)
        .join(' / ')}）⇒ 不重跑（真因不是容量）`,
    };
  }

  // 到这里：非绿的全部是容量 cancelled（至少一条）
  if (runAttempt > maxReruns) {
    return {
      ...base,
      action: 'skip',
      reason: 'max-attempts',
      capacityJobs: capacity.map((j) => j.name),
      message: `容量 cancelled（${capacity.map((j) => j.name).join(' / ')}），但 run_attempt=${runAttempt} 已超过上限 ${maxReruns}（已重跑 ${runAttempt - 1} 次）⇒ 停（防循环）`,
    };
  }

  return {
    ...base,
    action: 'rerun',
    reason: 'capacity-cancelled',
    capacityJobs: capacity.map((j) => j.name),
    message: `容量 cancelled（${capacity.map((j) => j.name).join(' / ')}）；run_attempt=${runAttempt} ≤ 上限 ${maxReruns} ⇒ 重跑（已重跑 ${runAttempt - 1} 次）`,
  };
}

/** 生成 REST 头（用 PAT，不用 GITHUB_TOKEN —— workflow_run 的 token 没有 actions: write）。 */
export function apiHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': API_VERSION,
    'User-Agent': 'concertoai-macos-rerun',
  };
}

/** GET 一个 run（拿 `run_attempt` / `status`）。 */
export async function fetchRun({ fetchImpl, token, repo, runId }) {
  const url = `https://api.github.com/repos/${repo}/actions/runs/${runId}`;
  const res = await fetchImpl(url, { method: 'GET', headers: apiHeaders(token) });
  if (!res.ok) return { ok: false, status: res.status, message: await safeText(res) };
  return { ok: true, status: res.status, body: await res.json() };
}

/** GET 一个 run 的 jobs（当前 attempt）。 */
export async function fetchJobs({ fetchImpl, token, repo, runId }) {
  const url = `https://api.github.com/repos/${repo}/actions/runs/${runId}/jobs?per_page=100`;
  const res = await fetchImpl(url, { method: 'GET', headers: apiHeaders(token) });
  if (!res.ok) return { ok: false, status: res.status, message: await safeText(res), jobs: [] };
  const body = await res.json();
  return { ok: true, status: res.status, jobs: Array.isArray(body?.jobs) ? body.jobs : [] };
}

/** POST rerun-failed-jobs（只重跑 failed，不重跑成功的 job —— 见文件头实测）。 */
export async function postRerunFailed({ fetchImpl, token, repo, runId }) {
  const url = `https://api.github.com/repos/${repo}/actions/runs/${runId}/rerun-failed-jobs`;
  const res = await fetchImpl(url, { method: 'POST', headers: apiHeaders(token) });
  if (!res.ok) return { ok: false, status: res.status, message: await safeText(res) };
  return { ok: true, status: res.status };
}

async function safeText(res) {
  try {
    return ((await res.text()) ?? '').slice(0, 300);
  } catch {
    return '';
  }
}

/**
 * watch：轮询 run 直到「新 attempt 已出现 + 结论 completed」。超时返回 ok:false（**不无限等**）。
 */
export async function waitForAttemptComplete({
  fetchImpl,
  token,
  repo,
  runId,
  expectAttempt,
  pollMs = DEFAULT_POLL_MS,
  maxWaitMs = DEFAULT_MAX_WAIT_MS,
  sleep,
  now,
}) {
  const t0 = now();
  for (;;) {
    const run = await fetchRun({ fetchImpl, token, repo, runId });
    if (!run.ok) return { ok: false, error: `watch 读 run 失败（HTTP ${run.status}）${run.message ? `：${run.message}` : ''}` };
    const body = run.body ?? {};
    if (body.run_attempt >= expectAttempt && body.status === 'completed') {
      return { ok: true, run: body };
    }
    if (now() - t0 > maxWaitMs) {
      // 区分两种超时：新 attempt 根本没出现（rerun 没生效 / 被拒）vs 出现了但跑不完。
      // 前者是「未推进」—— fail-closed 停手，**不许**继续重试（否则就是死循环）。
      const stalled = !(Number.isInteger(body.run_attempt) && body.run_attempt >= expectAttempt);
      return {
        ok: false,
        stalled,
        error:
          `watch 超时（等了 ${Math.round((now() - t0) / 1000)}s，run_attempt=${body.run_attempt} status=${body.status}，期望 attempt>=${expectAttempt} 且 completed）` +
          (stalled ? ' —— 重跑后 run_attempt 未推进（fail-closed，不再重试）' : ''),
      };
    }
    await sleep(pollMs);
  }
}

/**
 * 驱动：判定 →（必要时）重跑 →（watch）等下一个 attempt → 再判…… 直到不收手或到上限。
 *
 * 副作用全部经注入（`fetchImpl` / `sleep` / `now`）；`apply=false` 时**只读**（不 POST）。
 */
export async function driveReruns(options) {
  const {
    fetchImpl = globalThis.fetch,
    token,
    repo,
    runId,
    runAttempt,
    jobsFile = null,
    maxReruns = DEFAULT_MAX_RERUNS,
    apply = false,
    watch = false,
    pollMs = DEFAULT_POLL_MS,
    maxWaitMs = DEFAULT_MAX_WAIT_MS,
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
    now = () => Date.now(),
  } = options ?? {};

  const records = [];
  let attempt = runAttempt;
  let reruns = 0;
  let outcome = 'done';
  let error = null;
  const maxIterations = Math.max(1, maxReruns + 1);

  for (let iter = 0; iter < maxIterations; iter++) {
    let jobs;
    if (jobsFile) {
      const loaded = await jobsFile();
      if (!loaded.ok) {
        return { outcome: 'error', records, reruns, error: loaded.error, attempt };
      }
      jobs = loaded.jobs;
    } else {
      const res = await fetchJobs({ fetchImpl, token, repo, runId });
      if (!res.ok) {
        return {
          outcome: 'error',
          records,
          reruns,
          error: `读 jobs 失败（HTTP ${res.status}）${res.message ? `：${res.message}` : ''}`,
          attempt,
        };
      }
      jobs = res.jobs;
    }

    const decision = decideRerun({ jobs, runAttempt: attempt, maxReruns });
    records.push({ attempt, decision });

    if (decision.action === 'invalid') {
      outcome = 'invalid';
      error = decision.message;
      break;
    }
    if (decision.action !== 'rerun') {
      break; // 全绿 / 真红 / 非容量 / 到上限
    }
    if (!apply) {
      outcome = 'dry-run';
      break; // 只读：只报告「会重跑」
    }
    if (jobsFile) {
      // jobs-file 是离线回放，不允许真动作（否则会把「回放的假 run」当真的去重跑）
      return { outcome: 'error', records, reruns, error: 'jobs-file 模式不支持 --apply（离线回放不许动真 run）', attempt };
    }

    const post = await postRerunFailed({ fetchImpl, token, repo, runId });
    if (!post.ok) {
      error = `rerun-failed-jobs 失败（HTTP ${post.status}）${post.message ? `：${post.message}` : ''}`;
      outcome = 'error';
      break;
    }
    reruns += 1;
    if (!watch) break;

    const waited = await waitForAttemptComplete({
      fetchImpl,
      token,
      repo,
      runId,
      expectAttempt: attempt + 1,
      pollMs,
      maxWaitMs,
      sleep,
      now,
    });
    if (!waited.ok) {
      error = waited.error;
      outcome = 'error';
      break;
    }
    // waitForAttemptComplete 只在 `run_attempt >= expectAttempt(= attempt + 1) && completed` 时返回 ok，
    // 所以这里不另做「未推进」判断（那是一条永远走不到的死分支 —— 未推进会从超时那条路出去，
    // 报错文本带「未推进」字样，E7 就断这个）。
    attempt = waited.run.run_attempt;
  }

  return { outcome, records, reruns, error, attempt };
}

/** 给 GitHub Step Summary 的 markdown（不带时间戳 —— 让读数可复算）。 */
export function renderStepSummary({ repo, runId, outcome, records, reruns, maxReruns, error }) {
  const label = {
    done: '已收手（无需/不可再重跑）',
    'dry-run': '只读（未发重跑请求）',
    invalid: '读数无效（fail-closed）',
    error: '出错',
  }[outcome] ?? String(outcome);

  const lines = [];
  lines.push('## CI 容量补跑（macOS）');
  lines.push('');
  lines.push(`- 仓库：\`${repo ?? '(未知)'}\` ｜ run：\`${runId ?? '(未知)'}\``);
  lines.push(`- 结论：**${outcome}** — ${label}`);
  lines.push(`- 本次实际重跑：**${reruns}** 次（上限 ${maxReruns} 次）`);
  if (error) lines.push(`- 说明：${error}`);
  lines.push('');
  lines.push('| 第几个 attempt | 判定 | 原因 | 容量 cancelled | 真红 / 其它 |');
  lines.push('|---|---|---|---|---|');
  for (const r of records ?? []) {
    const d = r.decision;
    const evidence = [...(d.failedJobs ?? []), ...(d.otherJobs ?? [])].join(' / ') || '—';
    lines.push(
      `| ${r.attempt} | ${d.action} | ${d.reason} | ${(d.capacityJobs ?? []).join(' / ') || '—'} | ${evidence} |`,
    );
  }
  if ((records ?? []).length === 0) lines.push('| — | — | — | — | — |');
  lines.push('');
  lines.push('> 判据：`scripts/lib/macos-rerun.mjs`（只对「cancelled + runner_name 空 + steps 空」重跑；真红永不重跑；上限按 `run_attempt` 节流）。');
  return lines.join('\n');
}
