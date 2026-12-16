/**
 * `i18n-scan.mjs` 的类型声明（供 `tests/scripts/i18n-scan.test.ts` 直接 import 做单测）。
 *
 * 为什么分开写：脚本是 `.mjs`（不带类型标注），而 `npm run typecheck` 走 strict TS。
 * 先例：`scripts/lib/doc-links.d.mts`、`scripts/lib/cost-gate.d.mts`。
 */

/** 「含中文」判据：至少 1 个汉字。 */
export declare const HAN_RE: RegExp;

/** 断言谓词（`docs/14` §二 的 5 个）。 */
export declare const ASSERT_PREDICATES: readonly string[];

/** 作用域下限（用户 2026-12-16 确认）：低于即 exit 3。 */
export declare const MIN_FILES: number;
export declare const MIN_OCCURRENCES: number;

/** 排除的路径前缀（词典本体）。 */
export declare const EXCLUDED_SRC_PREFIX: string;

/** 解码 JS 字符串转义。 */
export declare function decodeEscapes(raw: string): string;

export type I18nLiteralKind = 'literal' | 'jsx-text';

/** 一个词法节点（`scanSource` 的产物）。 */
export interface I18nLiteral {
  line: number;
  col: number;
  kind: I18nLiteralKind;
  text: string;
  inAssert: boolean;
}

export interface ScanSourceResult {
  literals: I18nLiteral[];
}

/** 扫描一份源码，返回全部字面量节点。 */
export declare function scanSource(
  source: string,
  options?: { file?: string; isTsx?: boolean },
): ScanSourceResult;

/** 已引 i18n 判定（模块级事实）。 */
export declare function hasI18nImport(source: string): boolean;

export type LiteralVerdict = 'exact' | 'loose' | 'neither';

/** 严格 / 宽松判定。 */
export declare function classifyLiteral(text: string, sourceTexts: ReadonlySet<string>): LiteralVerdict;

/** 递归列出某作用域的文件（相对 root 的 posix 路径，已排序）。 */
export declare function listScopeFiles(root: string, scope: 'src' | 'tests'): string[];

/** 收集 `src/**\/*.{ts,tsx}`（含字典）的全部字面量文本。 */
export declare function collectSourceLiteralTexts(
  root: string,
  readFile?: (abs: string, encoding: string) => string,
): Set<string>;

export interface I18nScanItem {
  file: string;
  line: number;
  col: number;
  kind: I18nLiteralKind;
  text: string;
  hasI18n: boolean;
  /** 仅 `--scope=tests` 有。 */
  verdict?: LiteralVerdict;
}

export interface I18nScanResult {
  kind: 'checked' | 'invalid';
  reason?: string;
  scope?: 'src' | 'tests';
  files: number;
  modules: number;
  occurrences: number;
  items: I18nScanItem[];
  kinds: { literal: number; jsxText: number };
  noI18n: { modules: number; occurrences: number };
  totals: { exact: number; loose: number; neither: number };
}

/** 扫一个作用域（fail-closed：0 文件 ⇒ `kind: 'invalid'`）。 */
export declare function scanProject(options?: {
  root?: string;
  scope?: 'src' | 'tests';
  readFile?: (abs: string, encoding: string) => string;
}): I18nScanResult;

export interface SelfCheckResult {
  passed: number;
  total: number;
  failures: string[];
}

/** 正例自证探针（18 条）。 */
export declare function selfCheck(): SelfCheckResult;
