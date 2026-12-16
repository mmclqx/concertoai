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

/** (b) 类「磁盘格式契约」字面量清单（`docs/14` §四 的 15 个不同字面量）。 */
export declare const DISK_FORMAT_LITERALS: readonly string[];

/** 批次表优先级档（`docs/14` §九）：P0=`tests/ui/*`+`tests/cli/doctor*`、P1=其余 `tests/cli/*`、P2=其他。 */
export declare function priorityForTestFile(file: string): 'P0' | 'P1' | 'P2';

/** 一个测试文件的模块级事实（被测模块是否走 i18n —— `docs/14` §三 (a) 判据）。 */
export interface TestModuleFacts {
  hasI18n: boolean;
  hasNonI18n: boolean;
  modules: string[];
}
export declare function inspectTestModule(
  root: string,
  rel: string,
  readFile?: (abs: string, encoding: string) => string,
): TestModuleFacts;

/** `scripts/**\/*.{mjs,js,mts,ts}` 的全部字面量文本（(c3) 的比对源）。 */
export declare function collectScriptLiteralTexts(
  root: string,
  readFile?: (abs: string, encoding: string) => string,
): Set<string>;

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

export type TestOccurrenceClass = 'a' | 'b' | 'c1' | 'c2' | 'c3';

/** 分类器输出 items 的一条（扫描 item + `class`）。 */
export interface ClassifiedScanItem extends I18nScanItem {
  class: TestOccurrenceClass;
}

/** 每文件分类计数；`exact/loose/neither` 仅统计 `class === 'a'` 条目的 verdict。 */
export interface TestPerFileClassCounts {
  file: string;
  total: number;
  a: number;
  b: number;
  c1: number;
  c2: number;
  c3: number;
  exact: number;
  loose: number;
  neither: number;
}

/** 批次表一行（`a > 0` 的文件；按优先级 → 处数降序 → 路径字典序）。 */
export interface BatchRow {
  priority: 'P0' | 'P1' | 'P2';
  file: string;
  a: number;
  exact: number;
  loose: number;
  neither: number;
}

export interface TestClassification {
  items: ClassifiedScanItem[];
  classes: { a: number; b: number; c1: number; c2: number; c3: number };
  perFile: TestPerFileClassCounts[];
  batch: BatchRow[];
}

/** 纯函数：把 tests items 分成五类（不读盘）。 */
export declare function classifyTestOccurrences(
  items: I18nScanItem[],
  options?: {
    moduleFacts?: Map<string, TestModuleFacts>;
    scriptTexts?: Set<string>;
    diskFormatLiterals?: readonly string[];
  },
): TestClassification;

export interface ProjectClassificationResult {
  kind: 'checked' | 'invalid';
  reason?: string;
  scan: I18nScanResult;
  items: ClassifiedScanItem[];
  classification: {
    classes: { a: number; b: number; c1: number; c2: number; c3: number };
    diskFormatLiterals: string[];
    perFile: TestPerFileClassCounts[];
    batch: BatchRow[];
  } | null;
}

/** 项目级分类（`--scope=tests` + 模块级事实 + `scripts/` 字面量）。 */
export declare function classifyProject(options?: {
  root?: string;
  readFile?: (abs: string, encoding: string) => string;
}): ProjectClassificationResult;

export interface SelfCheckResult {
  passed: number;
  total: number;
  failures: string[];
}

/** 正例自证探针（19 条；S19 = TSX 自闭合 `/>` 回归）。 */
export declare function selfCheck(): SelfCheckResult;
