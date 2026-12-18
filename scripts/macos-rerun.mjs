#!/usr/bin/env node
/**
 * CI 容量补跑（macOS）—— 入口（5.6.3 / CI 候选 #7）。
 *
 * 判据本体与唯一口径在 `scripts/lib/macos-rerun.mjs`；本文件只做 参数解析 / 读事件 / 退出码 / 摘要，
 * **不复制任何判定逻辑**（第二个真相源 = 判据会漂）。
 *
 * ## 用法
 *
 * ```bash
 * # CI 里的用法（workflow: .github/workflows/macos-rerun.yml）
 * node scripts/macos-rerun.mjs --apply --watch --max-reruns 2        # 读 $GITHUB_EVENT_PATH
 *
 * # 本地只读回放（不碰真 run）：拿一次真 jobs JSON 喂进来
 * node scripts/macos-rerun.mjs --run-id 50339751584 --run-attempt 1 --jobs-file jobs.json
 * ```
 *
 * ## 退出码（分档，不许合并成 1）
 *
 * - `0` 判定完成（skip / dry-run 报告 / apply 成功）
 * - `1` 动作失败（POST 失败、watch 出错、缺 PAT）
 * - `2` 用法错误（未知参数、--watch 没配 --apply 等）
 * - `3` 读数无效（fail-closed）：读不到事件 / `run_attempt` 缺失 / 没有 verify job / 读不到 jobs
 *
 * ## 为什么默认是「只读」
 *
 * 副作用必须靠**签名**分开（AGENTS 只读条款的同源取向）：不加 `--apply` 就只打印「会做什么」，
 * 不发 POST。`--jobs-file` 是离线回放，**禁止与 `--apply` 同时用**（回放的假 run 不许动真仓库）。
 */

import fs from 'node:fs';

import {
  DEFAULT_MAX_RERUNS,
  DEFAULT_MAX_WAIT_MS,
  DEFAULT_POLL_MS,
  driveReruns,
  renderStepSummary,
} from './lib/macos-rerun.mjs';

const USAGE = `用法: node scripts/macos-rerun.mjs [选项]

  --apply                真发「rerun failed jobs」请求（默认只读：只打印判定）
  --watch                重跑后轮询到新 attempt 出结论，再判（最多 --max-reruns 次）；需配 --apply
  --max-reruns <n>       最多重跑几次（默认 ${DEFAULT_MAX_RERUNS}；attempt 1..n 允许，n+1 起停）
  --event <file>         事件 payload（默认 $GITHUB_EVENT_PATH）
  --run-id <n>           覆盖事件里的 workflow_run.id
  --run-attempt <n>      覆盖事件里的 workflow_run.run_attempt
  --repo <owner/name>    覆盖 $GITHUB_REPOSITORY
  --jobs-file <file>     离线回放：直接读 jobs JSON（数组或 {jobs:[...]}），不发 GET
  --summary <file>       step summary 落点（默认 $GITHUB_STEP_SUMMARY）
  --poll-ms <n>          watch 轮询间隔（默认 ${DEFAULT_POLL_MS}）
  --max-wait-ms <n>      watch 总超时（默认 ${DEFAULT_MAX_WAIT_MS}）
  --json                 机器可读输出
  -h, --help             本帮助

token：环境变量 MACOS_RERUN_PAT（缺失时回退 GH_TOKEN / GITHUB_TOKEN）。
      注意 GITHUB_TOKEN 在 workflow_run 上下文里**没有** actions: write ⇒ 必须给 PAT。`;

function fail(msg) {
  console.error(`macos-rerun: ${msg}`);
  process.exit(2);
}

function parseArgs(argv) {
  const opts = {
    apply: false,
    watch: false,
    maxReruns: DEFAULT_MAX_RERUNS,
    event: null,
    runId: null,
    runAttempt: null,
    repo: null,
    jobsFile: null,
    summary: null,
    pollMs: DEFAULT_POLL_MS,
    maxWaitMs: DEFAULT_MAX_WAIT_MS,
    json: false,
    help: false,
  };
  const num = (name, raw) => {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) fail(`${name} 需要一个非负整数，收到 ${raw}`);
    return n;
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const v = argv[i + 1];
      if (v === undefined) fail(`${arg} 缺少取值`);
      i += 1;
      return v;
    };
    if (arg === '--apply') opts.apply = true;
    else if (arg === '--watch') opts.watch = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--max-reruns') opts.maxReruns = num('--max-reruns', next());
    else if (arg === '--event') opts.event = next();
    else if (arg === '--run-id') opts.runId = num('--run-id', next());
    else if (arg === '--run-attempt') opts.runAttempt = num('--run-attempt', next());
    else if (arg === '--repo') opts.repo = next();
    else if (arg === '--jobs-file') opts.jobsFile = next();
    else if (arg === '--summary') opts.summary = next();
    else if (arg === '--poll-ms') opts.pollMs = num('--poll-ms', next());
    else if (arg === '--max-wait-ms') opts.maxWaitMs = num('--max-wait-ms', next());
    else fail(`未知参数 ${arg}`);
  }
  if (opts.watch && !opts.apply) fail('--watch 只能与 --apply 一起用（只读模式不轮询）');
  if (opts.jobsFile && opts.apply) fail('--jobs-file 是离线回放，不许与 --apply 同用（会去动真 run）');
  if (opts.jobsFile && opts.watch) fail('--watch 需要 API（--jobs-file 是静态回放）');
  return opts;
}

function readEvent(file) {
  if (!file) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.error(`macos-rerun: 读不到事件文件 ${file}：${e instanceof Error ? e.message : String(e)}`);
    process.exit(3);
  }
}

function resolveTarget(opts) {
  const ev = opts.event ?? process.env.GITHUB_EVENT_PATH ?? null;
  const payload = readEvent(ev);
  const wr = payload?.workflow_run ?? {};
  const runId = opts.runId ?? (Number.isInteger(wr.id) ? wr.id : null);
  const runAttempt = opts.runAttempt ?? (Number.isInteger(wr.run_attempt) ? wr.run_attempt : null);
  const repo = opts.repo ?? payload?.repository?.full_name ?? process.env.GITHUB_REPOSITORY ?? null;
  if (!Number.isInteger(runId) || runId <= 0) {
    console.error('macos-rerun: 拿不到 run id（--run-id 或事件里的 workflow_run.id）⇒ 读数无效');
    process.exit(3);
  }
  if (!Number.isInteger(runAttempt) || runAttempt < 1) {
    console.error(
      `macos-rerun: 拿不到正整数 run_attempt（收到 ${JSON.stringify(runAttempt)}）⇒ 读数无效（不许当成第 1 次放行）`,
    );
    process.exit(3);
  }
  if (!opts.jobsFile && !repo) {
    console.error('macos-rerun: 拿不到仓库名（--repo / $GITHUB_REPOSITORY / 事件的 repository.full_name）');
    process.exit(3);
  }
  return { runId, runAttempt, repo };
}

async function loadJobsFile(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    const jobs = Array.isArray(parsed) ? parsed : parsed?.jobs;
    if (!Array.isArray(jobs)) return { ok: false, jobs: [], error: `jobs-file 里没有 jobs 数组：${file}` };
    return { ok: true, jobs, error: null };
  } catch (e) {
    return { ok: false, jobs: [], error: `读不到 jobs-file ${file}：${e instanceof Error ? e.message : String(e)}` };
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    process.exit(0);
  }
  const { runId, runAttempt, repo } = resolveTarget(opts);
  const token = process.env.MACOS_RERUN_PAT || process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '';

  if (opts.apply && !token) {
    const msg =
      '缺 PAT：环境变量 MACOS_RERUN_PAT 为空。从 workflow_run 触发的 workflow 的 GITHUB_TOKEN 没有 actions: write，' +
      '必须配 repo secret MACOS_RERUN_PAT（fine-grained：Actions=Read and write + Metadata=Read），设置步骤见 docs/16。';
    console.error(`::error title=CI 容量补跑（macOS）::${msg}`);
    console.error(`macos-rerun: ${msg}`);
    process.exit(1);
  }

  const result = await driveReruns({
    token,
    repo,
    runId,
    runAttempt,
    jobsFile: opts.jobsFile ? () => loadJobsFile(opts.jobsFile) : null,
    maxReruns: opts.maxReruns,
    apply: opts.apply,
    watch: opts.watch,
    pollMs: opts.pollMs,
    maxWaitMs: opts.maxWaitMs,
  });

  if (opts.json) {
    console.log(JSON.stringify({ repo, runId, runAttempt, ...result }, null, 2));
  } else {
    for (const r of result.records) {
      console.log(`macos-rerun: attempt ${r.attempt} ⇒ ${r.decision.action}（${r.decision.reason}）｜ ${r.decision.message}`);
    }
    console.log(`macos-rerun: outcome=${result.outcome} reruns=${result.reruns}（上限 ${opts.maxReruns}）`);
    if (result.error) console.error(`macos-rerun: ${result.error}`);
  }

  const summary = renderStepSummary({
    repo: repo ?? '(离线)',
    runId,
    outcome: result.outcome,
    records: result.records,
    reruns: result.reruns,
    maxReruns: opts.maxReruns,
    error: result.error,
  });
  const summaryPath = opts.summary ?? process.env.GITHUB_STEP_SUMMARY ?? null;
  if (summaryPath) {
    try {
      fs.appendFileSync(summaryPath, `${summary}\n`, 'utf8');
    } catch (e) {
      console.error(`macos-rerun: 写 summary 失败（不影响判定）：${e instanceof Error ? e.message : String(e)}`);
    }
  } else if (!opts.json) {
    console.log('');
    console.log(summary);
  }

  if (result.outcome === 'invalid') {
    console.error(`::error title=CI 容量补跑（macOS）::读数无效：${result.error ?? '(无说明)'}`);
    process.exit(3);
  }
  if (result.outcome === 'error') {
    const auth = /HTTP 40[13]/.test(result.error ?? '');
    if (auth) {
      console.error(
        '::error title=CI 容量补跑（macOS）::401/403 —— 多半是 secret MACOS_RERUN_PAT 缺失、过期或权限不足（需 Actions=Read and write）。见 docs/16。',
      );
    }
    process.exit(1);
  }
  process.exit(0);
}

await main();
