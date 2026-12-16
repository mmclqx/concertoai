/**
 * 本地化覆盖扫描的**唯一口径实现**（v5.7 T2.1，C-3 分拣的尺子）。
 *
 * 2026-11-16 的 `docs/14` 读数（104 / 1079 / 80 / 846）是 `.tmp-*` 里的临时脚本扫的，
 * 读者按文档复跑时脚本早不在了。本文件把口径落成可复跑、只读、确定性的实现：
 * 入口 `scripts/scan-i18n-coverage.mjs` 只是参数解析 + 退出码 + 输出（不实现第二套解析）。
 *
 * ## 口径（与 `docs/execution-log-20261216-0355.md` §2.2 逐条对应）
 *
 * 1. **范围**：`--scope=src` ⇒ `src/**\/*.{ts,tsx}`（**排除 `src/i18n/**`**：`zh.ts` 是词典本体、
 *    `en.ts` 英文、`index.ts` 只有注释）；`--scope=tests` ⇒ `tests/**\/*.test.{ts,tsx}`。
 * 2. **注释行**：`//…`、`/*…*\/`（含 JSDoc）、首行 `#!…` 不计。**字符串先于注释**：
 *    `'http://例'` 里的 `//` 不是注释；注释里的引号不是字符串。
 * 3. **转义**：解码后再判 —— `\\ \' \" \` \n \r \t \b \f \v \0 \xHH \uHHHH \u{H…}`、`\<换行>`。
 *    `'\u4e2d\u6587'` 命中；`'\\u4e2d'` 不命中。
 * 4. **模板**：静态片段与 `${…}` 分开扫；**整个模板算 1 处**（静态片段拼接后判），`${}` 里的
 *    字符串各自计（`` `共 ${'中文'} 项` `` ⇒ 2 处）。
 * 5. **正则字面量**：按「前一个非空白字符」启发式识别并整段跳过（`/^option\s+'(.*)'$/` 里的
 *    `'` 不是字符串的起点）。实测 `src/` 有 128 行含引号的正则 ⇒ **必须解析**，不留作边界。
 * 6. **JSX 文本节点（仅 `.tsx`）**：`>`（前一个非空白字符不是 `=` 也不是 `>`，且下一个字符不是 `=`）
 *    之后到下一个 `<` 或 `{` 的文本段；含 Han ⇒ 1 处 `kind=jsx-text`（计入主读数，kind 单列）。
 * 7. **CJK 判据**：`/\p{Script=Han}/u`（至少 1 个汉字）；纯全角标点 / 全角字母数字 / emoji 不算。
 * 8. **已引 i18n**：非 `import type` 的静态 import，说明符含 `i18n` 段，且绑定含 `t` 或 `fmt`。
 * 9. **两口径（仅 `--scope=tests`）**：`src/**\/*.{ts,tsx}`（**含字典**）的全部字面量文本收成集合 `S`；
 *    **严格** = 测试字面量 `===` 某个 `s ∈ S`；**宽松** = 非严格且某个 `s.includes(测)`；
 *    其余 `neither`。三数互斥、和 === `occurrences`。
 * 10. **tests 的「处」** = 落在断言谓词实参里的含 Han 字面量；谓词沿用 `docs/14` §二 的 5 个：
 *     `toContain` / `includes` / `toBe` / `toEqual` / `toMatch`（词法实时带括号帧，取最内层「有名字的」
 *     调用帧）。
 *
 * ## 已知边界（不假装覆盖）
 *
 * - 正则字面量按「前一个非空白字符」启发式识别（`a / b` 是除、`= /re/` 是正则）；`=>` 之后的 `/`
 *   会被当除法（`<` / `>` 不进正则触发集，否则 `</Text>` 会被误当正则）。
 * - JSX 文本的 `>` 判据是启发式：`a > b ? ...` 这类比较在 `.tsx` 里也可能触发文本段
 *   （文本段到下一个 `<` 或 `{` 为止）。样本实测：见 `docs/15` 的抽样复核。
 * - 多行字符串（`\` 续行）按 JS 语义还原；未闭合字符串遇到换行即止（不吞下一行）。
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** 「含中文」判据：至少 1 个汉字（纯全角标点 / emoji 不算）。 */
export const HAN_RE = /\p{Script=Han}/u;

/** 断言谓词（`docs/14` §二 的 5 个，`--scope=tests` 的「处」只算落在这些调用实参里的）。 */
export const ASSERT_PREDICATES = Object.freeze(['toContain', 'includes', 'toBe', 'toEqual', 'toMatch']);
const PREDICATE_SET = new Set(ASSERT_PREDICATES);

/** 作用域下限（用户 2026-12-16 确认）：低于即 exit 3（fail-closed，防正则/遍历半失效假绿）。 */
export const MIN_FILES = 120;
export const MIN_OCCURRENCES = 100;

/** 排除的路径前缀（词典本体）。 */
export const EXCLUDED_SRC_PREFIX = 'src/i18n/';

/** 解码 JS 字符串转义（`\u4e2d` 等）后再判 Han —— 转义感知。 */
export function decodeEscapes(raw) {
  const str = String(raw ?? '');
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = str[i + 1];
    if (next === undefined) {
      out += '\\';
      break;
    }
    i++;
    switch (next) {
      case 'n':
        out += '\n';
        break;
      case 'r':
        out += '\r';
        break;
      case 't':
        out += '\t';
        break;
      case 'b':
        out += '\b';
        break;
      case 'f':
        out += '\f';
        break;
      case 'v':
        out += '\v';
        break;
      case '0':
        out += '\0';
        break;
      case 'x': {
        const hex = str.slice(i + 1, i + 3);
        if (/^[0-9a-fA-F]{2}$/.test(hex)) {
          out += String.fromCharCode(Number.parseInt(hex, 16));
          i += 2;
        } else {
          out += 'x';
        }
        break;
      }
      case 'u': {
        if (str[i + 1] === '{') {
          const close = str.indexOf('}', i + 2);
          const hex = close > 0 ? str.slice(i + 2, close) : '';
          if (/^[0-9a-fA-F]+$/.test(hex)) {
            out += String.fromCodePoint(Number.parseInt(hex, 16));
            i = close;
          } else {
            out += 'u';
          }
        } else {
          const hex = str.slice(i + 1, i + 5);
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            out += String.fromCharCode(Number.parseInt(hex, 16));
            i += 4;
          } else {
            out += 'u';
          }
        }
        break;
      }
      case '\n':
        break; // 行尾续行
      case '\r':
        if (str[i + 1] === '\n') i++;
        break;
      default:
        out += next; // 未知转义：JS 语义是丢掉反斜杠
    }
  }
  return out;
}

/** 行起点索引（二分求 line/col，避免递归里维护计数）。 */
function makeLineIndex(src) {
  const starts = [0];
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '\n') starts.push(i + 1);
  }
  return starts;
}

function lineColAt(starts, index) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= index) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo + 1, col: index - starts[lo] + 1 };
}

const IDENT_START = /[A-Za-z_$]/;
const IDENT_PART = /[A-Za-z0-9_$]/;
/** 正则字面量可以出现的「前一个非空白字符」（不含 `<` / `>`：否则 `</Text>` 会被误当正则）。 */
const REGEX_PREV = new Set([
  '',
  '(',
  ',',
  '=',
  ':',
  '[',
  '!',
  '&',
  '|',
  '?',
  '{',
  '}',
  ';',
  '+',
  '-',
  '*',
  '%',
  '~',
  '^',
  '.',
]);

/** 前面可以是 JSX（而不是泛型）的关键字：`return <Text>` / `await <X>`。 */
const JSX_KEYWORDS = new Set([
  'return',
  'yield',
  'await',
  'case',
  'default',
  'else',
  'throw',
  'do',
  'in',
  'typeof',
  'void',
  'delete',
]);

/**
 * `<` 是不是一个 JSX 标签的开始（只在 `.tsx` 用）。
 *
 * 规则：`</`（闭标签）/ `<>`（fragment）直接算；`<Ident` 则要排除泛型
 * （`ReadonlySet<string>` / `useState<string[]>` / `Array<…>` 前面紧邻标识符、`)`、`]`）。
 * 实测踩到的误判（2026-12-16）：`new Set<string>`、`useState<string[]>`、
 * `ReadonlySet<string>` —— 都被 `>` 简单判据当成 JSX 文本起点，吞掉后面整段代码。
 */
function isJsxTagStart(src, i, lastNonWs, lastIdent) {
  const next = src[i + 1];
  if (next === undefined) return false;
  if (next === '/' || next === '>') return true;
  if (!IDENT_START.test(next)) return false;
  if (lastIdent && !JSX_KEYWORDS.has(lastIdent)) return false; // Array<…> / useState<…>
  if (lastIdent === null) {
    if (lastNonWs === ')' || lastNonWs === ']') return false;
    // `=> <Text>`：lastNonWs 是 `>`，允许；其余标点（`(` `,` `=` `&` `?` `:` `{` …）也允许
    return true;
  }
  return true;
}

/**
 * 扫描一份源码，返回**全部字面量节点**（含不含 Han 的；调用方按需过滤）。
 *
 * 返回 `{ literals: [{ line, col, kind, text, inAssert }] }`：
 * - `kind`: `'literal'`（字符串 / 模板）| `'jsx-text'`（仅 `.tsx`）
 * - `text`: 解码后的文本（模板 = 静态片段拼接）
 * - `inAssert`: 该节点落在断言谓词调用实参里（`--scope=tests` 的「处」只算这些）
 */
export function scanSource(source, { file = '', isTsx = false } = {}) {
  const src = String(source ?? '');
  const starts = makeLineIndex(src);
  const literals = [];
  /** 括号帧：`{ name: string | null }`（`(` 的帧带「紧邻的标识符」名）。 */
  const frames = [];

  const innermostCallName = () => {
    for (let k = frames.length - 1; k >= 0; k--) {
      if (frames[k].name !== null) return frames[k].name;
    }
    return null;
  };
  const inAssert = () => PREDICATE_SET.has(innermostCallName());

  const emit = (index, kind, text, assert) => {
    const { line, col } = lineColAt(starts, index);
    literals.push({ line, col, kind, text, inAssert: assert });
  };

  const scanQuoted = (i) => {
    const quote = src[i];
    let j = i + 1;
    let raw = '';
    while (j < src.length) {
      const ch = src[j];
      if (ch === '\\') {
        raw += ch;
        if (j + 1 < src.length) raw += src[j + 1];
        j += 2;
        continue;
      }
      if (ch === quote) {
        j++;
        break;
      }
      if (ch === '\n') break; // 未闭合：不吞下一行
      raw += ch;
      j++;
    }
    emit(i, 'literal', decodeEscapes(raw), inAssert());
    return j;
  };

  const scanRegex = (i) => {
    let j = i + 1;
    let inClass = false;
    while (j < src.length) {
      const ch = src[j];
      if (ch === '\\') {
        j += 2;
        continue;
      }
      if (ch === '\n') break; // 正则不跨行
      if (ch === '[') inClass = true;
      else if (ch === ']') inClass = false;
      else if (ch === '/' && !inClass) {
        j++;
        while (j < src.length && /[a-z]/i.test(src[j])) j++; // flags
        break;
      }
      j++;
    }
    return j;
  };

  function scanTemplate(i) {
    let j = i + 1;
    let raw = '';
    while (j < src.length) {
      const ch = src[j];
      if (ch === '\\') {
        raw += ch;
        if (j + 1 < src.length) raw += src[j + 1];
        j += 2;
        continue;
      }
      if (ch === '`') {
        j++;
        break;
      }
      if (ch === '$' && src[j + 1] === '{') {
        j = scanCode(j + 2, true);
        continue;
      }
      raw += ch;
      j++;
    }
    emit(i, 'literal', decodeEscapes(raw), inAssert());
    return j;
  }

  /** JSX 文本段：从 `start` 读到下一个 `<` 或 `{`（或 EOF），含 Han 则记 1 处 `kind=jsx-text`。 */
  function scanJsxText(start) {
    let j = start;
    while (j < src.length && src[j] !== '<' && src[j] !== '{') j++;
    const rawText = src.slice(start, j);
    const trimmed = rawText.trim();
    if (trimmed && HAN_RE.test(trimmed)) {
      const lead = rawText.length - rawText.trimStart().length;
      emit(start + lead, 'jsx-text', trimmed, false);
    }
    return j;
  }

  function scanCode(start, stopOnClosingBrace) {
    let i = start;
    let depth = 0;
    let lastIdent = null;
    let lastNonWs = '';
    /** JSX 元素嵌套深度（只在 `.tsx` 用）：开标签 +1、闭标签 -1。 */
    let jsxDepth = 0;
    /** 正在扫的标签：`{ closing, braceDepth }`（`>` 只有在 `braceDepth` 那一层才关标签）。 */
    let tagState = null;
    /** JSX 子节点里的 `{…}` 表达式：`}` 回到这个 depth 时重新扫 JSX 文本。 */
    let jsxBraceReturn = null;

    while (i < src.length) {
      const ch = src[i];
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
        i++;
        continue;
      }
      // 注释（字符串 / 模板 / 正则都已先被各自的分支吃掉，故这里「先于注释」成立）
      if (ch === '/' && src[i + 1] === '/') {
        while (i < src.length && src[i] !== '\n') i++;
        continue;
      }
      if (ch === '/' && src[i + 1] === '*') {
        i += 2;
        while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++;
        i += 2;
        continue;
      }
      if (ch === '/' && REGEX_PREV.has(lastNonWs)) {
        i = scanRegex(i);
        lastIdent = null;
        lastNonWs = '/';
        continue;
      }
      if (ch === "'" || ch === '"') {
        i = scanQuoted(i);
        lastIdent = null;
        lastNonWs = ch;
        continue;
      }
      if (ch === '`') {
        i = scanTemplate(i);
        lastIdent = null;
        lastNonWs = '`';
        continue;
      }
      if (ch === '{') {
        depth++;
        frames.push({ name: null });
        i++;
        lastIdent = null;
        lastNonWs = ch;
        continue;
      }
      if (ch === '}') {
        if (depth > 0) {
          depth--;
          frames.pop();
          i++;
          lastIdent = null;
          lastNonWs = ch;
          if (isTsx && jsxBraceReturn !== null && depth === jsxBraceReturn) {
            jsxBraceReturn = null;
            i = scanJsxText(i);
            if (src[i] === '{') jsxBraceReturn = depth;
          }
          continue;
        }
        if (stopOnClosingBrace) return i + 1;
        frames.pop();
        i++;
        lastIdent = null;
        lastNonWs = ch;
        continue;
      }
      if (isTsx && ch === '<' && tagState === null && isJsxTagStart(src, i, lastNonWs, lastIdent)) {
        tagState = { closing: src[i + 1] === '/', braceDepth: depth };
        i++;
        lastIdent = null;
        lastNonWs = '<';
        continue;
      }
      if (ch === '(') {
        frames.push({ name: lastIdent });
        i++;
        lastIdent = null;
        lastNonWs = ch;
        continue;
      }
      if (ch === ')') {
        frames.pop();
        i++;
        lastIdent = null;
        lastNonWs = ch;
        continue;
      }
      if (ch === '[') {
        frames.push({ name: null });
        i++;
        lastIdent = null;
        lastNonWs = ch;
        continue;
      }
      if (ch === ']') {
        frames.pop();
        i++;
        lastIdent = null;
        lastNonWs = ch;
        continue;
      }
      if (IDENT_START.test(ch)) {
        let j = i + 1;
        while (j < src.length && IDENT_PART.test(src[j])) j++;
        lastIdent = src.slice(i, j);
        lastNonWs = src[j - 1];
        i = j;
        continue;
      }
      if (ch >= '0' && ch <= '9') {
        let j = i + 1;
        while (j < src.length && /[0-9a-zA-Z_.]/.test(src[j])) j++;
        lastIdent = null;
        lastNonWs = src[j - 1];
        i = j;
        continue;
      }
      if (isTsx && ch === '>' && tagState !== null && depth === tagState.braceDepth) {
        // 关标签（`}` / 字符串 / 正则里的 `>` 不会被走到这里：它们在各自的 depth 或分支里）
        const closing = tagState.closing;
        const selfClosing = lastNonWs === '/';
        tagState = null;
        if (closing) jsxDepth = Math.max(0, jsxDepth - 1);
        else if (!selfClosing) jsxDepth++;
        i++;
        lastIdent = null;
        lastNonWs = '>';
        const inChildren = (!closing && !selfClosing) || (closing && jsxDepth > 0);
        if (inChildren) {
          i = scanJsxText(i);
          if (src[i] === '{') jsxBraceReturn = depth;
        }
        continue;
      }
      lastIdent = null;
      lastNonWs = ch;
      i++;
    }
    return i;
  }

  // 首行 shebang
  let start = 0;
  if (src.startsWith('#!')) {
    const nl = src.indexOf('\n');
    start = nl < 0 ? src.length : nl + 1;
  }
  scanCode(start, false);
  return { literals };
}

/**
 * 已引 i18n 判定（模块级事实）：非 `import type` 的静态 import，说明符含 `i18n` 段，
 * 且绑定里含 `t` 或 `fmt`。
 */
export function hasI18nImport(source) {
  const src = String(source ?? '');
  const re = /import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g;
  for (const m of src.matchAll(re)) {
    const clause = m[1].trim();
    const spec = m[2];
    if (/^type\b/.test(clause)) continue; // import type ...
    if (!/(^|\/)i18n(\/|$)/.test(spec)) continue;
    // 绑定里的标识符：`{ t, fmt }` / `{ type Dict, fmt }` / 默认绑定
    const names = new Set();
    const braces = clause.match(/\{([\s\S]*?)\}/);
    if (braces) {
      for (const part of braces[1].split(',')) {
        const clean = part.trim().replace(/^type\s+/, '');
        const name = clean.split(/\s+as\s+/)[0]?.trim();
        if (name) names.add(name);
      }
    }
    const beforeBraces = clause.replace(/\{[\s\S]*?\}/, '').replace(/,/g, ' ').trim();
    if (beforeBraces && !/^type\b/.test(beforeBraces)) names.add(beforeBraces);
    if (names.has('t') || names.has('fmt')) return true;
  }
  return false;
}

/** 严格 / 宽松判定：`exact` | `loose` | `neither`（`docs/14` §三 的两口径）。 */
export function classifyLiteral(text, sourceTexts) {
  const needle = String(text ?? '');
  if (needle === '') return 'neither';
  if (sourceTexts.has(needle)) return 'exact';
  for (const s of sourceTexts) {
    if (s.length >= needle.length && s.includes(needle)) return 'loose';
  }
  return 'neither';
}

/** 递归列出某作用域的文件（相对 root 的 posix 路径，已排序 ⇒ 确定性）。 */
export function listScopeFiles(root, scope) {
  const base = path.resolve(root ?? process.cwd());
  const dirRel = scope === 'tests' ? 'tests' : 'src';
  const skipDirs = new Set(['node_modules', '.git', 'dist', 'coverage']);
  const out = [];
  const walk = (dirAbs, rel) => {
    let entries;
    try {
      entries = readdirSync(dirAbs, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const childAbs = path.join(dirAbs, e.name);
      const childRel = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (skipDirs.has(e.name)) continue;
        walk(childAbs, childRel);
        continue;
      }
      if (scope === 'tests') {
        if (!/\.test\.tsx?$/.test(e.name)) continue;
      } else {
        if (!/\.tsx?$/.test(e.name)) continue;
        if (childRel.startsWith(EXCLUDED_SRC_PREFIX)) continue;
      }
      out.push(childRel);
    }
  };
  walk(path.join(base, dirRel), dirRel);
  return out.sort();
}

/** 收集 `src/**\/*.{ts,tsx}`（含字典）的全部字面量文本（严格/宽松比对的 `S`）。 */
export function collectSourceLiteralTexts(root, readFile = readFileSync) {
  const base = path.resolve(root ?? process.cwd());
  const files = [];
  const skipDirs = new Set(['node_modules', '.git', 'dist', 'coverage']);
  const walk = (dirAbs, rel) => {
    let entries;
    try {
      entries = readdirSync(dirAbs, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const childAbs = path.join(dirAbs, e.name);
      const childRel = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (skipDirs.has(e.name)) continue;
        walk(childAbs, childRel);
      } else if (/\.tsx?$/.test(e.name)) {
        files.push(childRel);
      }
    }
  };
  walk(path.join(base, 'src'), 'src');
  files.sort();
  const texts = new Set();
  for (const rel of files) {
    let content;
    try {
      content = String(readFile(path.join(base, rel), 'utf8'));
    } catch {
      continue;
    }
    const { literals } = scanSource(content, { file: rel, isTsx: rel.endsWith('.tsx') });
    for (const lit of literals) {
      if (lit.kind === 'literal') texts.add(lit.text);
    }
  }
  return texts;
}

/**
 * 扫一个作用域。**fail-closed**：作用域 0 文件 ⇒ `kind: 'invalid'`（不许当成「0 处待办」）。
 */
export function scanProject({ root = process.cwd(), scope = 'src', readFile = readFileSync } = {}) {
  const base = path.resolve(root);
  const files = listScopeFiles(base, scope);
  if (files.length === 0) {
    return {
      kind: 'invalid',
      reason: `作用域 ${scope} 在 ${base} 下 0 个文件（空作用域会把「一条都没扫」伪装成「0 处待办」）`,
      files: 0,
      modules: 0,
      occurrences: 0,
      items: [],
      kinds: { literal: 0, jsxText: 0 },
      noI18n: { modules: 0, occurrences: 0 },
      totals: { exact: 0, loose: 0, neither: 0 },
    };
  }

  const sourceTexts = scope === 'tests' ? collectSourceLiteralTexts(base, readFile) : null;
  const items = [];
  let scanned = 0;
  for (const rel of files) {
    let content;
    try {
      content = String(readFile(path.join(base, rel), 'utf8'));
    } catch {
      return {
        kind: 'invalid',
        reason: `读不到文件：${rel}`,
        files: files.length,
        modules: 0,
        occurrences: 0,
        items: [],
        kinds: { literal: 0, jsxText: 0 },
        noI18n: { modules: 0, occurrences: 0 },
        totals: { exact: 0, loose: 0, neither: 0 },
      };
    }
    scanned++;
    const hasI18n = scope === 'src' ? hasI18nImport(content) : false;
    const { literals } = scanSource(content, { file: rel, isTsx: rel.endsWith('.tsx') });
    for (const lit of literals) {
      if (!HAN_RE.test(lit.text)) continue;
      if (scope === 'tests' && !lit.inAssert) continue;
      const item = {
        file: rel,
        line: lit.line,
        col: lit.col,
        kind: lit.kind,
        text: lit.text,
        hasI18n,
      };
      if (scope === 'tests') item.verdict = classifyLiteral(lit.text, sourceTexts);
      items.push(item);
    }
  }

  // 确定性排序：文件 → 行 → 列 → 文本
  items.sort((a, b) => {
    if (a.file !== b.file) return a.file < b.file ? -1 : 1;
    if (a.line !== b.line) return a.line - b.line;
    if (a.col !== b.col) return a.col - b.col;
    return a.text < b.text ? -1 : a.text > b.text ? 1 : 0;
  });

  const kinds = { literal: 0, jsxText: 0 };
  const totals = { exact: 0, loose: 0, neither: 0 };
  const moduleSet = new Set();
  const noI18nModules = new Set();
  let noI18nOccurrences = 0;
  for (const it of items) {
    if (it.kind === 'jsx-text') kinds.jsxText++;
    else kinds.literal++;
    moduleSet.add(it.file);
    if (!it.hasI18n) {
      noI18nModules.add(it.file);
      noI18nOccurrences++;
    }
    if (it.verdict) totals[it.verdict]++;
  }

  return {
    kind: 'checked',
    scope,
    files: scanned,
    modules: moduleSet.size,
    occurrences: items.length,
    items,
    kinds,
    noI18n: { modules: noI18nModules.size, occurrences: noI18nOccurrences },
    totals,
  };
}

/**
 * 正例自证探针（探针通电；不咬 ⇒ 该段读数作废）。18 条，内联样本，每跑必跑。
 *
 * 返回 `{ passed, total, failures }`；`passed === total` 才算通电。
 */
export function selfCheck() {
  const failures = [];
  let passed = 0;
  let total = 0;
  const check = (id, ok) => {
    total++;
    if (ok) passed++;
    else failures.push(id);
  };
  const hanCount = (source, isTsx = false) => {
    const { literals } = scanSource(source, { isTsx });
    return literals.filter((l) => HAN_RE.test(l.text));
  };

  // S1
  check('S1', hanCount("const a = '中文';").length === 1 && hanCount("const a = '中文';")[0].kind === 'literal');
  // S2
  check('S2', hanCount('const a = "中文";').length === 1);
  // S3
  check('S3', hanCount('const a = `共 ${n} 项`;').length === 1);
  // S4 行注释
  check('S4', hanCount('// 中文注释').length === 0);
  // S5 行尾注释
  check('S5', hanCount("const a = 'ok'; // 中文行尾注释").length === 0);
  // S6 块注释 / JSDoc
  check('S6', hanCount('/* 中文 */\n/** 中文 */').length === 0);
  // S7 英文串
  check('S7', hanCount("const a = 'hello';").length === 0);
  // S8 转义解码后是中文
  check('S8', hanCount("const a = '\\u4e2d\\u6587';").length === 1);
  // S9 转义的反斜杠不是中文
  check('S9', hanCount("const a = '\\\\u4e2d';").length === 0);
  // S10 串内 `//` 不是注释 + 正则内引号不是字符串
  {
    const got = hanCount("const re = /'x'/; const a = 'http://例';");
    check('S10', got.length === 1 && got[0].text === 'http://例');
  }
  // S11 引号转义 + text 还原
  {
    const got = hanCount("const a = '它说\\'好\\'';");
    check('S11', got.length === 1 && got[0].text === "它说'好'");
  }
  // S12 模板嵌套：模板 1 + `${}` 内字符串 1
  check('S12', hanCount("const a = `共 ${'中文'} 项`;").length === 2);
  // S13 纯全角标点不算
  check('S13', hanCount("const a = '：';").length === 0);
  // S14 JSX 文本（tsx 命中 1 且 kind=jsx-text；.ts 不启用）
  {
    const tsx = hanCount('<Text>中文</Text>', true);
    const ts = hanCount('<Text>中文</Text>', false);
    check('S14', tsx.length === 1 && tsx[0].kind === 'jsx-text' && ts.length === 0);
  }
  // S15 已引 i18n 判定
  check(
    'S15',
    hasI18nImport("import { t } from '../i18n';") === true &&
      hasI18nImport("import type { Dict } from '../i18n';") === false,
  );
  // S16 空文件 / 只有注释
  check('S16', hanCount('').length === 0 && hanCount('// 中文\n/* 中文 */').length === 0);
  // S17 严格命中
  check('S17', classifyLiteral('项目 {name} 已注册', new Set(['项目 {name} 已注册'])) === 'exact');
  // S18 宽松命中
  check('S18', classifyLiteral('项目', new Set(['项目 {name} 已注册'])) === 'loose');

  return { passed, total, failures };
}
