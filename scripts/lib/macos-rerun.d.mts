/**
 * `macos-rerun.mjs` 的类型声明（供 `tests/scripts/macos-rerun.test.ts` 直接 import 做单测）。
 *
 * 为什么分开写：脚本是 `.mjs`（不带类型标注），而 `npm run typecheck` 走 strict TS。
 * 声明文件让「同一份判定逻辑」既能被 node 直接跑（`scripts/macos-rerun.mjs`），
 * 也能被 vitest 断言，**不复制第二份实现**。先例：`doc-links.d.mts` / `cost-gate.d.mts`。
 */

export declare const VERIFY_JOB_PREFIX: string;
export declare const DEFAULT_MAX_RERUNS: number;
export declare const REAL_RED_CONCLUSIONS: readonly string[];
export declare const DEFAULT_POLL_MS: number;
export declare const DEFAULT_MAX_WAIT_MS: number;
export declare const API_VERSION: string;

/** GitHub `GET /actions/runs/{id}/jobs` 里一条 job 的**被测字段**（其余字段不关心）。 */
export interface WorkflowJob {
  id?: number;
  name: string;
  status?: string | null;
  conclusion?: string | null;
  runner_name?: string | null;
  steps?: readonly unknown[];
}

export type DecisionAction = 'rerun' | 'skip' | 'invalid';
export type DecisionReason =
  | 'capacity-cancelled'
  | 'all-green'
  | 'real-failure'
  | 'not-capacity'
  | 'max-attempts'
  | 'no-verify-jobs'
  | 'bad-run-attempt';

export interface RerunDecision {
  action: DecisionAction;
  reason: DecisionReason;
  /** 人读的一句话（含读数：哪些 job、attempt、上限）。 */
  message: string;
  runAttempt: number | null;
  maxReruns: number;
  /** 已重跑次数（= runAttempt - 1，含人工重跑）。 */
  reranSoFar: number | null;
  capacityJobs: string[];
  failedJobs: string[];
  otherJobs: string[];
}

export interface DecideInput {
  jobs: readonly WorkflowJob[] | null | undefined;
  runAttempt: number;
  maxReruns?: number;
}

export declare function isVerifyJob(job: WorkflowJob | null | undefined): boolean;
export declare function isCapacityCancelled(job: WorkflowJob | null | undefined): boolean;
export declare function decideRerun(input: DecideInput): RerunDecision;

/** 假 fetch 的最小形状（`tests/scripts/macos-rerun.test.ts` 的注入点）。 */
export interface FetchResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  text(): Promise<string>;
}

export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string> },
) => Promise<FetchResponseLike>;

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  body?: T;
  message?: string;
}

export interface RunBody {
  status?: string | null;
  conclusion?: string | null;
  run_attempt?: number;
}

export declare function apiHeaders(token: string): Record<string, string>;
export declare function fetchRun(args: {
  fetchImpl: FetchLike;
  token: string;
  repo: string;
  runId: number;
}): Promise<ApiResult<RunBody>>;
export declare function fetchJobs(args: {
  fetchImpl: FetchLike;
  token: string;
  repo: string;
  runId: number;
}): Promise<ApiResult<unknown> & { jobs: WorkflowJob[] }>;
export declare function postRerunFailed(args: {
  fetchImpl: FetchLike;
  token: string;
  repo: string;
  runId: number;
}): Promise<ApiResult<never>>;

export declare function waitForAttemptComplete(args: {
  fetchImpl: FetchLike;
  token: string;
  repo: string;
  runId: number;
  expectAttempt: number;
  pollMs?: number;
  maxWaitMs?: number;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
}): Promise<{ ok: true; run: RunBody } | { ok: false; error: string; stalled?: boolean }>;

export interface DriveOptions {
  fetchImpl?: FetchLike;
  token?: string;
  repo?: string;
  runId?: number;
  runAttempt?: number;
  jobsFile?: (() => Promise<{ ok: boolean; jobs: WorkflowJob[]; error?: string }>) | null;
  maxReruns?: number;
  apply?: boolean;
  watch?: boolean;
  pollMs?: number;
  maxWaitMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

export interface DecisionRecord {
  attempt: number;
  decision: RerunDecision;
}

export type DriveOutcome = 'done' | 'dry-run' | 'invalid' | 'error';

export interface DriveResult {
  outcome: DriveOutcome;
  records: DecisionRecord[];
  /** 本次实际发出的 rerun 次数。 */
  reruns: number;
  error: string | null;
  /** 结束时看到的 attempt。 */
  attempt: number | null | undefined;
}

export declare function driveReruns(options?: DriveOptions): Promise<DriveResult>;

export declare function renderStepSummary(args: {
  repo?: string;
  runId?: number;
  outcome: string;
  records: DecisionRecord[];
  reruns: number;
  maxReruns: number;
  error?: string | null;
}): string;
