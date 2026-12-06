/**
 * `doc-links.mjs` 的类型声明（供 `tests/docs/doc-links.test.ts` 直接 import 做单测）。
 *
 * 为什么分开写：脚本是 `.mjs`（不带类型标注），而 `npm run typecheck` 走 strict TS。
 * 声明文件让「同一份判定逻辑」既能被 node 直接跑（`scripts/check-doc-links.mjs`），
 * 也能被 vitest 断言，**不复制第二份实现**（副本会漂移，而判据漂移 = 闸门静默失效）。
 * 先例：同目录的 `cost-gate.d.mts`（K15 成本闸门）。
 */

/** 活文档清单（19 个）。只读，改它要同步改本文件与用例的 D1/D2 读数。 */
export declare const DEFAULT_LIVE_DOCS: readonly string[];

/**
 * 活文档 `local` 的下限（D3）。实测 73（2026-12-07），留约 18% 余量 → 60。
 * 低于它说明「链接正则或清单半失效」——此时 `dead` 恒为 0，是假绿。
 */
export declare const MIN_LOCAL_LIVE_DOCS: number;

/** 剥围栏代码块（保持字符数，行号与原文一致）。 */
export declare function stripFences(text: string): string;

/** 是否外链 / 纯锚点（不判存在性）。 */
export declare function isExternalTarget(target: string): boolean;

/** 把 markdown target 还原成文件系统相对路径（去 `#anchor`、去 `:行号`、`decodeURI`）。 */
export declare function normalizeTarget(target: string): string;

/** 抽出所有链接 target 及其行号。 */
export declare function extractLinkTargets(text: string): Array<{ target: string; line: number }>;

/** 一条死链。 */
export interface DocLinkDead {
  /** 文档相对路径（如 `docs/03-开发计划与任务/TASKS.md`）。 */
  rel: string;
  /** 行号（1 起）—— 只作提示，**判据与报错都以 `rel + target` 为准**（行号会漂）。 */
  line: number;
  /** markdown 里原样的 target。 */
  target: string;
  /** 解析出的绝对路径（用于「到底差在哪一级」）。 */
  resolved: string;
}

/** 单个文档的读数。 */
export interface DocLinkFileStat {
  rel: string;
  local: number;
  dead: DocLinkDead[];
}

/** 汇总读数。 */
export interface DocLinkTotals {
  docs: number;
  local: number;
  dead: number;
}

/** 检查结果。`invalid` 是 fail-closed：**不许**当成「0 死链」。 */
export interface DocLinkResult {
  kind: 'checked' | 'invalid';
  /** `invalid` 时的可归因说明。 */
  reason?: string;
  /** 读不到的清单文件（相对路径）。 */
  missing: string[];
  files: DocLinkFileStat[];
  totals: DocLinkTotals;
  dead: DocLinkDead[];
}

export interface CheckDocLinksOptions {
  /** 仓库根，默认 `process.cwd()`。 */
  root?: string;
  /** 文档清单，默认 `DEFAULT_LIVE_DOCS`。 */
  docs?: readonly string[];
  /** 存在性判定，默认真 fs（fixture 可注入）。 */
  exists?: (abs: string) => boolean;
  /** 读文件，默认真 fs。 */
  readFile?: (abs: string, encoding: string) => string;
}

/** 核验一组文档里的本地链接。 */
export declare function checkDocLinks(options?: CheckDocLinksOptions): DocLinkResult;

/** 递归收集 `*.md`（跳过 node_modules/.git/dist/coverage 与 `.tmp-*`），按路径排序。 */
export declare function listMarkdownFiles(root?: string): string[];
