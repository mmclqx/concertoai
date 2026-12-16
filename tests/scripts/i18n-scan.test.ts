/**
 * i18n 覆盖扫描口径（v5.7 T2.1，C-3 分拣的尺子）—— 纯函数 + CLI 退出码 + 否定面 + 阶梯自证。
 *
 * ## 为什么必须有否定面（AGENTS「度量类实现必须有否定面用例 + 变异自证」）
 *
 * 扫描器是「先算一个数、再与阈值比」的实现：正例测试对「恒命中 / 恒不命中」的废实现
 * 等价于没有测试。所以每个口径维度都配一条**否定面**（该漏的必漏），并用
 * **变异探针**证明这些用例有牙：
 *
 * | 探针 | 改坏哪里 | 实测（2026-12-16，`npx vitest run tests/scripts/i18n-scan.test.ts`） | 还原 |
 * |---|---|---|---|
 * | **M1** | 删掉注释排除（`scripts/lib/i18n-scan.mjs` 的 `//` 与 `/* *\/` 两个分支整段删） | **2 failed / 41 passed**：两条「注释里的引号不开启字符串」用例红。**如实记**：S4/S5/S6 仍绿——`//` 失去注释分支后会落进「正则分支」被顺手跳过；所以另加一条「调用结尾之后的 `//`」把咬点钉住（`)` 之后 `lastNonWs` 不在 `REGEX_PREV` 里，正则分支不接 ⇒ 引号真的开启字符串） | sha 一致 `acc03a650a22f491` |
 * | **M2** | `HAN_RE` 改成永不匹配（`/^$/`） | **22 failed / 21 passed**：全部「该命中」用例 + `selfCheck 18/18` + CLI 正常 fixture 变 exit 2 | sha 一致 `acc03a650a22f491` |
 * | **M3** | 下限判定恒 false（`scan-i18n-coverage.mjs` 的 `belowFiles` / `belowOcc`） | **1 failed / 42 passed**：恰好只红「低于下限 ⇒ exit 3」 | sha 一致 `2b4131a9b5b7ab15` |
 *
 * 还原后复跑本文件：**43 passed**（exit 0）。探针脚本 `.tmp-v57-t21-mutation.mjs`（一次性，不入库）。
 *
 * ## T3.1 追加的变异探针（2026-12-17，v5.7 T3.1 分类器；本文件 63 条）
 *
 * | 探针 | 改坏哪里 | 实测（`npx vitest run tests/scripts/i18n-scan.test.ts`） | 还原 |
 * |---|---|---|---|
 * | **M4** | 删 (b) 前置排除：`if (disk.has(it.text))` → `if (false)` | **4 failed / 59 passed**：(b) 前置 / 用户补条 / (b) 清单 / 项目实测自洽 | sha 一致 `8e5f1d1e8496` |
 * | **M5a** | (a) 判据 `hasI18n` 恒真（`else if (true)`） | **5 failed / 58 passed**：(a) 否定面 / 阶梯 / (c3) / (c2) / batch 否定面 | sha 一致 `8e5f1d1e8496` |
 * | **M5b** | (a) 判据 `hasI18n` 恒假（`else if (false)`） | **7 failed / 56 passed**：(b) 前置 / (a) 模块级 / 阶梯 / 用户补条 / batch 否定面 / batch 排序 / CLI 文本模式 | sha 一致 `8e5f1d1e8496` |
 * | **M6** | 撤 JSX 自闭合 `/>` 修复（去掉 `&& !(isTsx && tagState !== null && depth === tagState.braceDepth)`） | **8 failed / 55 passed**：selfCheck 19/19（S19 红）+ S19 用例版 + 若干 CLI 用例（自证不过 ⇒ exit 2） | sha 一致 `8e5f1d1e8496` |
 * | **M7** | batch 排序反向（priority 比反 + 处数比反） | **1 failed / 62 passed**：恰好只红「batch 排序」 | sha 一致 `8e5f1d1e8496` |
 *
 * 还原后复跑：**63 passed**（exit 0）。探针脚本 `.tmp-v57-t31-mutation.mjs`（一次性，不入库）。
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  classifyLiteral,
  classifyProject,
  classifyTestOccurrences,
  DISK_FORMAT_LITERALS,
  decodeEscapes,
  HAN_RE,
  hasI18nImport,
  inspectTestModule,
  listScopeFiles,
  MIN_FILES,
  MIN_OCCURRENCES,
  priorityForTestFile,
  scanProject,
  scanSource,
  selfCheck,
} from '../../scripts/lib/i18n-scan.mjs';

const REPO = process.cwd();

/** 扫一段源码，只取「含 Han」的字面量节点。 */
function hanLiterals(source: string, isTsx = false) {
  const { literals } = scanSource(source, { isTsx });
  return literals.filter((l) => HAN_RE.test(l.text));
}

/** 一个临时 fixture 根（带 `src/` 目录）。 */
function makeFixture(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'i18n-scan-'));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

const runCli = (args: string) =>
  spawnSync(`node scripts/scan-i18n-coverage.mjs ${args}`, {
    cwd: REPO,
    encoding: 'utf8',
    shell: true,
    maxBuffer: 64 * 1024 * 1024,
  });

// ── 词法：该命中的必命中（S1–S3、S8、S10–S12、S14）──────────────────────

describe('词法：该命中的必命中', () => {
  it('S1：单引号字符串里的中文命中 1 处，kind=literal', () => {
    const got = hanLiterals("const a = '中文';");
    expect(got.length, `实测 ${got.length} 处`).toBe(1);
    expect(got[0]?.kind).toBe('literal');
  });

  it('S2：双引号字符串里的中文命中 1 处', () => {
    expect(hanLiterals('const a = "中文";').length).toBe(1);
  });

  it('S3：模板字面量的静态片段里含中文 ⇒ 整个模板算 1 处', () => {
    expect(hanLiterals(`const a = \`共 \${n} 项\`;`).length).toBe(1);
  });

  it('S8：转义感知 —— \\u4e2d\\u6587 解码后是「中文」，必须命中', () => {
    expect(hanLiterals("const a = '\\u4e2d\\u6587';").length).toBe(1);
    // 阶梯：同一个用例里带上「相反面」，证明差别确实来自转义解码
    expect(hanLiterals("const a = '\\u4e2d';").length).toBe(1);
  });

  it('S10：字符串里的 // 不是注释；正则字面量里的引号不是字符串起点', () => {
    const got = hanLiterals("const re = /'x'/; const a = 'http://例';");
    expect(got.length, `实测 ${got.length} 处`).toBe(1);
    expect(got[0]?.text).toBe('http://例');
  });

  it("S11：转义引号 —— text 还原为 它说'好'", () => {
    const got = hanLiterals("const a = '它说\\'好\\'';");
    expect(got.length).toBe(1);
    expect(got[0]?.text).toBe("它说'好'");
  });

  it('S12：模板嵌套 —— 模板 1 处 + 插值表达式内的字符串 1 处 = 2 处', () => {
    expect(hanLiterals(`const a = \`共 \${"'中文'"} 项\`;`).length).toBe(2);
  });

  it('S14：JSX 文本节点（.tsx）命中 1 处且 kind=jsx-text；.ts 下不启用', () => {
    const tsx = hanLiterals('<Text>中文</Text>', true);
    const ts = hanLiterals('<Text>中文</Text>', false);
    expect(tsx.length, `tsx 实测 ${tsx.length} 处`).toBe(1);
    expect(tsx[0]?.kind).toBe('jsx-text');
    expect(ts.length, '.ts 下 JSX 文本不启用').toBe(0);
  });

  it('S14 阶梯：标签属性里的中文算 literal、标签外文本不重复计（jsx-text 只 1 处）', () => {
    const got = hanLiterals('<Text dimColor>审查范围：{report.scope}</Text>', true);
    expect(got.length, `实测 ${got.length} 处`).toBe(1);
    expect(got[0]?.kind).toBe('jsx-text');
    expect(got[0]?.text).toBe('审查范围：');
  });
});

// ── 词法：该漏的必漏（否定面：S4–S7、S9、S13、S16）──────────────────────

describe('词法：该漏的必漏（否定面）', () => {
  it('S4：行注释里的中文不命中', () => {
    expect(hanLiterals('// 中文注释').length).toBe(0);
  });

  it('S5：行尾注释里的中文不命中（字符串照常命中，阶梯）', () => {
    expect(hanLiterals("const a = 'ok'; // 中文行尾注释").length).toBe(0);
    expect(hanLiterals("const a = '好'; // 中文行尾注释").length).toBe(1);
  });

  it('S6：块注释 / JSDoc 里的中文不命中', () => {
    expect(hanLiterals('/* 中文 */\n/** 中文 */').length).toBe(0);
  });

  it('S7：英文串不命中', () => {
    expect(hanLiterals("const a = 'hello';").length).toBe(0);
  });

  it('S9：转义的反斜杠 —— \\\\u4e2d 不是中文（否定转义解码过度）', () => {
    expect(hanLiterals("const a = '\\\\u4e2d';").length).toBe(0);
  });

  it('S13：纯全角标点不算「含中文」', () => {
    expect(hanLiterals("const a = '：';").length).toBe(0);
    // 阶梯：标点 + 一个汉字 ⇒ 命中
    expect(hanLiterals("const a = '：好';").length).toBe(1);
  });

  it('S16：空文件 / 只有注释的文件 ⇒ 0 命中', () => {
    expect(hanLiterals('').length).toBe(0);
    expect(hanLiterals('// 中文\n/* 中文 */').length).toBe(0);
  });

  it('否定面：泛型 <string> / <string[]> 不被当成 JSX 文本起点（会吞掉后面代码）', () => {
    const src = [
      "const S: ReadonlySet<string> = new Set(['x']);",
      'const [t, setT] = useState<string[]>([]);',
      "const q = '中文';",
    ].join('\n');
    const got = hanLiterals(src, true);
    expect(got.length, `实测 ${got.length} 处（应为 1，只算最后那句）`).toBe(1);
    expect(got[0]?.text).toBe('中文');
  });

  it('否定面：正则字面量里的中文不当字符串（正则整段跳过）', () => {
    // 正则里的汉字是模式，不是给用户看的文字
    expect(hanLiterals('const re = /^中文字$/;').length).toBe(0);
  });

  it('否定面：调用结尾之后的 // 注释里的引号不开启字符串（M1 的咬点，别删）', () => {
    // 为什么单独来一条：删掉注释排除后，`; //` 这种形态会掉进「正则分支」被顺手跳过
    // ⇒ S4/S5/S6 仍绿；只有 `)` 之后的 `//` 才暴露「注释没排除」。
    const src = ["const v = foo(); // 它说'好'", 'const w = 1;'].join('\n');
    expect(hanLiterals(src).length).toBe(0);
  });

  it('否定面：注释里的引号不开启字符串（不会把后面整段吞进来）', () => {
    const src = ["// 它说'好'", "const a = 'ok';"].join('\n');
    expect(hanLiterals(src).length).toBe(0);
  });
});

// ── 已引 i18n（S15）─────────────────────────────────────────────────────

describe('已引 i18n 判定（模块级事实）', () => {
  it('S15：import { t } from ../i18n ⇒ true；import type { Dict } from ../i18n ⇒ false', () => {
    expect(hasI18nImport("import { t } from '../i18n';")).toBe(true);
    expect(hasI18nImport("import type { Dict } from '../i18n';")).toBe(false);
  });

  it('否定面：只引 fmt 也算（fmt 是本地化拼装入口）', () => {
    expect(hasI18nImport("import { fmt } from '../i18n';")).toBe(true);
  });

  it('否定面：说明符不是 i18n（如 ../i18n-helper 不算？—— 规则是 i18n 段）', () => {
    // 现状：`i18n-helper` 不含 `/i18n/` 段、也不以 i18n 结尾 ⇒ 不算
    expect(hasI18nImport("import { t } from '../i18n-helper';")).toBe(false);
    // 对照：真正的 i18n 路径算
    expect(hasI18nImport("import { t } from '../../i18n';")).toBe(true);
  });

  it('否定面：只引 tierLabel / Dict 不算「已引 t/fmt」吗？—— 实测：zh.ts 引 fmt 算 true', () => {
    // 说明：现行规则「绑定含 t 或 fmt」；只有 tierLabel 的不算
    expect(hasI18nImport("import { tierLabel } from '../i18n';")).toBe(false);
    expect(hasI18nImport("import { fmt, zh } from '../i18n/zh';")).toBe(true);
  });
});

// ── 严格 / 宽松两口径（S17、S18）───────────────────────────────────────

describe('严格 / 宽松判定（docs/14 §三 两口径）', () => {
  const S = new Set(['项目 {name} 已注册', '另一个模板']);

  it('S17：严格命中 —— 测试字面量与 src 某串精确相等', () => {
    expect(classifyLiteral('项目 {name} 已注册', S)).toBe('exact');
  });

  it('S18：宽松命中 —— 非严格，但某个 src 串 includes 它', () => {
    expect(classifyLiteral('项目', S)).toBe('loose');
  });

  it('否定面：明显不相似的输入 ⇒ neither（不是「恒命中」）', () => {
    expect(classifyLiteral('完全不相干的一句话', S)).toBe('neither');
  });

  it('阶梯自证：exact / loose / neither 三档分明，且互斥', () => {
    const v1 = classifyLiteral('项目 {name} 已注册', S);
    const v2 = classifyLiteral('项目', S);
    const v3 = classifyLiteral('zzz', S);
    expect([v1, v2, v3]).toEqual(['exact', 'loose', 'neither']);
    // 空串不吃宽松（否则任何 S 都会 includes('') ⇒ 恒 loose）
    expect(classifyLiteral('', S)).toBe('neither');
  });
});

// ── 自证探针 + 转义解码单测 ─────────────────────────────────────────────

describe('自证探针（探针通电）与解码单测', () => {
  it('selfCheck 19/19 且无失败项（S19 = T3.1 的 TSX 自闭合回归）', () => {
    const r = selfCheck();
    expect(r.total, `自证条数变了：${r.total}`).toBe(19);
    expect(r.passed, `未过：${r.failures.join(', ')}`).toBe(19);
    expect(r.failures).toEqual([]);
  });

  it('decodeEscapes：\\n / \\t / \\u4e2d / \\x41 / \\u{4e2d}', () => {
    expect(decodeEscapes('a\\nb')).toBe('a\nb');
    expect(decodeEscapes('\\u4e2d')).toBe('中');
    expect(decodeEscapes('\\x41')).toBe('A');
    expect(decodeEscapes('\\u{4e2d}')).toBe('中');
  });

  it('阶梯自证：0 处 / 1 处 / 多处', () => {
    expect(hanLiterals("const a = 'x';").length).toBe(0);
    expect(hanLiterals("const a = '中';").length).toBe(1);
    expect(hanLiterals(`const a = '中'; const b = '文'; const c = \`共 \${n} 项\`;`).length).toBe(
      3,
    );
  });
});

// ── 作用域（scanProject + listScopeFiles）──────────────────────────────

describe('作用域：范围 / 排除 src/i18n/** / 确定性', () => {
  it('src 范围排除 src/i18n/**（词典本体不进读数）', () => {
    const dir = makeFixture({
      'src/a.ts': "export const a = '中文';\n",
      'src/i18n/zh.ts': "export const zh = { x: '中文' };\n",
      'src/i18n/en.ts': "export const en = { x: 'English' };\n",
    });
    try {
      const files = listScopeFiles(dir, 'src');
      expect(files).toEqual(['src/a.ts']);
      const r = scanProject({ root: dir, scope: 'src' });
      expect(r.kind).toBe('checked');
      expect(r.occurrences).toBe(1);
      expect(r.items.every((i) => !i.file.startsWith('src/i18n/'))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('tests 范围只收 *.test.ts(x)，且「处」只算断言谓词实参里的', () => {
    const dir = makeFixture({
      'src/a.ts': "export const a = '项目 {name} 已注册';\n",
      'tests/x.test.ts': [
        "const fixture = '中文样本';",
        "it('t', () => { expect(out).toContain('项目 {name} 已注册'); });",
      ].join('\n'),
    });
    try {
      const files = listScopeFiles(dir, 'tests');
      expect(files).toEqual(['tests/x.test.ts']);
      const r = scanProject({ root: dir, scope: 'tests' });
      expect(r.kind).toBe('checked');
      // fixture 里的 '中文样本' 不算（不在断言谓词实参里）；toContain 的那条算 exact
      expect(r.occurrences).toBe(1);
      expect(r.totals).toEqual({ exact: 1, loose: 0, neither: 0 });
      expect(r.items[0]?.verdict).toBe('exact');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('空作用域 ⇒ kind=invalid（fail-closed，不是「0 处待办」）', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'i18n-scan-empty-'));
    try {
      const r = scanProject({ root: dir, scope: 'src' });
      expect(r.kind).toBe('invalid');
      expect(r.reason ?? '').toContain('0 个文件');
      expect(r.occurrences).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('确定性：同一输入两次 scanProject 结果逐字段相等', () => {
    const dir = makeFixture({
      'src/b.ts': "export const b = '乙';\n",
      'src/a.ts': "export const a = '甲';\n",
    });
    try {
      const r1 = scanProject({ root: dir, scope: 'src' });
      const r2 = scanProject({ root: dir, scope: 'src' });
      expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
      expect(r1.items.map((i) => i.file)).toEqual(['src/a.ts', 'src/b.ts']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('项目实测读数：src files=202 occurrences=1094（下限 120 / 100 有真实余量）', () => {
    const r = scanProject({ root: REPO, scope: 'src' });
    expect(r.kind).toBe('checked');
    expect(r.files).toBeGreaterThanOrEqual(MIN_FILES);
    expect(r.occurrences).toBeGreaterThanOrEqual(MIN_OCCURRENCES);
    // 只断言下限与自洽，不硬编码具体数（数会随代码变而变）
    expect(r.kinds.literal + r.kinds.jsxText).toBe(r.occurrences);
    expect(r.items.length).toBe(r.occurrences);
    expect(r.kinds.jsxText).toBeGreaterThan(0);
  });
});

// ── CLI 退出码分档（0 / 2 / 3）与 --json 结构 ───────────────────────────

describe('CLI 入口：退出码分档 + --json', () => {
  it('--scope=bogus ⇒ exit 2（非法参数不许当 0）', () => {
    const r = runCli('--scope=bogus');
    expect(r.status, `stderr: ${r.stderr}`).toBe(2);
  });

  it('未知参数 ⇒ exit 2', () => {
    const r = runCli('--bad-flag');
    expect(r.status).toBe(2);
  });

  it('--root 指向没有 src 的目录 ⇒ exit 2（空作用域 fail-closed）', () => {
    const r = runCli('--scope=src --root=docs');
    expect(r.status, `stderr: ${r.stderr}`).toBe(2);
  });

  it('低于下限 ⇒ exit 3（防「正则坏掉 ⇒ 0 命中 ⇒ 假绿」）', () => {
    const r = runCli('--scope=src --min-files=999');
    expect(r.status, `stderr: ${r.stderr}`).toBe(3);
  });

  it('正常 fixture（--min-files=1 --min-occurrences=1）⇒ exit 0 且打印自证 19/19', () => {
    const dir = makeFixture({ 'src/a.ts': "export const a = '中文';\n" });
    try {
      const r = runCli(`--scope=src --root=${dir} --min-files=1 --min-occurrences=1`);
      expect(r.status, `stderr: ${r.stderr}`).toBe(0);
      expect(r.stdout).toContain('自证 19/19');
      expect(r.stdout).toContain('scope=src');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('--json：src 结构 / items 长度 / kinds 和 / 排除 src/i18n / 两次逐字节一致', () => {
    const a = runCli('--scope=src --json');
    const b = runCli('--scope=src --json');
    expect(a.status).toBe(0);
    expect(a.stdout, '两次 --json 输出不一致（非确定性）').toBe(b.stdout);
    const j = JSON.parse(a.stdout);
    expect(j.ok).toBe(true);
    expect(j.scope).toBe('src');
    expect(j.items.length).toBe(j.occurrences);
    expect(j.kinds.literal + j.kinds.jsxText).toBe(j.occurrences);
    expect(j.items.some((i: { file: string }) => i.file.startsWith('src/i18n/'))).toBe(false);
    expect(j.selfCheck).toEqual({ passed: 19, total: 19 });
  });

  it('--json：tests 的 totals 三数互斥且和 === occurrences；item 带 verdict', () => {
    const r = runCli('--scope=tests --json');
    expect(r.status, `stderr: ${r.stderr}`).toBe(0);
    const j = JSON.parse(r.stdout);
    expect(j.scope).toBe('tests');
    expect(j.totals.exact + j.totals.loose + j.totals.neither).toBe(j.occurrences);
    expect(j.items.length).toBe(j.occurrences);
    for (const it of j.items) {
      expect(['exact', 'loose', 'neither']).toContain(it.verdict);
    }
  });
});

// ── v5.7 T3.1：TSX 自闭合 `/>` 词法回归（S19 的用例版）──────────────────

describe('T3.1 词法回归：TSX 自闭合 `/>` 不吞后续断言', () => {
  it('S19：`<App ctx={{ cwd: tmp }} />` 之后的断言字面量必须命中 2 处（修前被吞成 1 段 jsx-text）', () => {
    const src = [
      'const el = <App ctx={{ cwd: tmp }} />;',
      'await waitFor(() => {',
      "  expect(f).toContain('批准');",
      '});',
      "expect(f).not.toContain('好的');",
    ].join('\n');
    const got = hanLiterals(src, true).filter((l) => l.inAssert);
    expect(got.map((l) => l.text)).toEqual(['批准', '好的']);
    expect(
      hanLiterals(src, true).some((l) => l.kind === 'jsx-text' && l.text.includes('expect')),
    ).toBe(false);
  });

  it('否定面：真正的 JSX 文本 `<Text dimColor>中文</Text>` 仍记 jsx-text（修复没把 JSX 文本吞掉）', () => {
    const got = hanLiterals('<Text dimColor>中文</Text>', true);
    expect(got.length).toBe(1);
    expect(got[0]?.kind).toBe('jsx-text');
    expect(got[0]?.text).toBe('中文');
  });

  it('否定面（对照）：标签属性里的字符串字面量仍算 literal —— 修复只关「标签内的正则分支」', () => {
    const got = hanLiterals('const el = <App title="批准" />;', true);
    expect(got.length).toBe(1);
    expect(got[0]?.kind).toBe('literal');
    expect(got[0]?.text).toBe('批准');
  });
});

// ── v5.7 T3.1：五类分类器（docs/14 模块级 (a) 判据）────────────────────

/** 构造一条 tests item（classifyTestOccurrences 是纯函数，不读盘）。 */
function oc(
  file: string,
  text: string,
  verdict: 'exact' | 'loose' | 'neither' = 'neither',
  line = 1,
) {
  return { file, line, col: 1, kind: 'literal' as const, text, hasI18n: false, verdict };
}

/** 构造模块级事实。 */
function facts(hasI18n: boolean, hasNonI18n = false) {
  return { hasI18n, hasNonI18n, modules: [] as string[] };
}

describe('T3.1 五类分类器（模块级 (a) 判据 + (b) 前置排除）', () => {
  it('(b) 前置：命中 DISK_FORMAT_LITERALS ⇒ class=b，即使被测模块 hasI18n 也不进 a（先判 b 再判 a）', () => {
    const diskLit = String(DISK_FORMAT_LITERALS[0]);
    const items = [oc('tests/cli/x.test.ts', diskLit), oc('tests/cli/x.test.ts', '已登录')];
    const res = classifyTestOccurrences(items, {
      moduleFacts: new Map([['tests/cli/x.test.ts', facts(true)]]),
    });
    expect(res.items.map((i) => i.class)).toEqual(['b', 'a']);
    expect(res.classes).toEqual({ a: 1, b: 1, c1: 0, c2: 0, c3: 0 });
  });

  it('(a) 模块级判据 + verdict 只作辅助列：hasI18n ⇒ 非 b 项归 a，verdict 不改 a 总数', () => {
    const items = [
      oc('tests/ui/x.test.tsx', '东西', 'exact'),
      oc('tests/ui/x.test.tsx', '东西', 'neither'),
    ];
    const res = classifyTestOccurrences(items, {
      moduleFacts: new Map([['tests/ui/x.test.tsx', facts(true)]]),
    });
    expect(res.classes.a).toBe(2);
    const pf = res.perFile.find((p) => p.file === 'tests/ui/x.test.tsx');
    expect(pf?.a).toBe(2);
    expect(pf?.exact).toBe(1);
    expect(pf?.neither).toBe(1);
  });

  it('(a) 否定面：无 src import（hasI18n=false, hasNonI18n=false）⇒ 绝不归 a（verdict exact 也不）', () => {
    const items = [oc('tests/foo/x.test.ts', '东西', 'exact')];
    const res = classifyTestOccurrences(items, {
      moduleFacts: new Map([['tests/foo/x.test.ts', facts(false, false)]]),
    });
    expect(res.classes.a).toBe(0);
    expect(res.items[0]?.class).toBe('c2');
  });

  it('阶梯自证：同一字面量 + 同一 verdict（exact），a 与 c1 的差别只来自模块级 hasI18n（恒真/恒假两种废实现都过不去）', () => {
    const items = [
      oc('tests/ui/a.test.ts', '已登出', 'exact'),
      oc('tests/cli/b.test.ts', '已登出', 'exact'),
    ];
    const moduleFacts = new Map([
      ['tests/ui/a.test.ts', facts(true, true)],
      ['tests/cli/b.test.ts', facts(false, true)],
    ]);
    const res = classifyTestOccurrences(items, { moduleFacts });
    expect(res.items.map((i) => i.class)).toEqual(['a', 'c1']);
  });

  it('(c3)：tests/scripts/* 且命中 scripts 字面量（宽松命中）⇒ c3；阶梯：同一字面量放到 tests/cli/* ⇒ c1（不是 c3）', () => {
    const items = [
      oc('tests/scripts/s.test.ts', '读数', 'loose'),
      oc('tests/cli/x.test.ts', '读数', 'loose'),
    ];
    const moduleFacts = new Map([
      ['tests/scripts/s.test.ts', facts(false, true)],
      ['tests/cli/x.test.ts', facts(false, true)],
    ]);
    const res = classifyTestOccurrences(items, {
      moduleFacts,
      scriptTexts: new Set(['扫描器读数完整']),
    });
    expect(res.items.map((i) => i.class)).toEqual(['c3', 'c1']);
  });

  it('(c2)：其余（未命中 src 字面量 / 无模块事实）⇒ c2', () => {
    const items = [oc('tests/cli/x.test.ts', '完全不相干', 'neither')];
    const res = classifyTestOccurrences(items);
    expect(res.items[0]?.class).toBe('c2');
    expect(res.classes.c2).toBe(1);
  });

  it('用户补条（逐文件重算）：(a) 处数不含任何 (b) 字面量 —— 逐文件从 items 重算 a === perFile.a，且 a 文本与 (b) 清单不相交', () => {
    const diskLit = String(DISK_FORMAT_LITERALS[0]);
    const items = [
      oc('tests/cli/mix.test.ts', diskLit, 'loose', 1),
      oc('tests/cli/mix.test.ts', diskLit, 'exact', 2),
      oc('tests/cli/mix.test.ts', '已登录', 'exact', 3),
      oc('tests/cli/mix.test.ts', '已登出', 'loose', 4),
      oc('tests/cli/mix.test.ts', '未知项', 'neither', 5),
    ];
    const moduleFacts = new Map([['tests/cli/mix.test.ts', facts(true)]]);
    const res = classifyTestOccurrences(items, { moduleFacts });
    const pf = res.perFile.find((p) => p.file === 'tests/cli/mix.test.ts');
    expect(pf?.a).toBe(3);
    expect(pf?.b).toBe(2);
    expect(pf?.total).toBe(5);
    const aItems = res.items.filter((i) => i.file === 'tests/cli/mix.test.ts' && i.class === 'a');
    expect(aItems.length, '逐文件重算 a 必须 === 表里的 a 处数').toBe(pf?.a);
    const disk = new Set<string>(DISK_FORMAT_LITERALS);
    expect(
      aItems.some((i) => disk.has(i.text)),
      '(b) 类字面量不得出现在 (a) 处数里',
    ).toBe(false);
  });

  it('自洽：五类和 === items.length；sum(perFile.a) === classes.a；每文件 total === 各类和', () => {
    const diskLit = String(DISK_FORMAT_LITERALS[0]);
    const items = [
      oc('tests/ui/a.test.ts', diskLit, 'loose'),
      oc('tests/ui/a.test.ts', '甲', 'exact'),
      oc('tests/cli/b.test.ts', '乙', 'neither'),
      oc('tests/foo/c.test.ts', '丙', 'neither'),
    ];
    const moduleFacts = new Map([
      ['tests/ui/a.test.ts', facts(true)],
      ['tests/cli/b.test.ts', facts(false, true)],
    ]);
    const res = classifyTestOccurrences(items, { moduleFacts });
    const c = res.classes;
    expect(c.a + c.b + c.c1 + c.c2 + c.c3).toBe(items.length);
    expect(res.perFile.reduce((s, p) => s + p.a, 0)).toBe(c.a);
    for (const p of res.perFile) expect(p.a + p.b + p.c1 + p.c2 + p.c3).toBe(p.total);
    expect(res.items.length).toBe(items.length);
  });

  it('否定面：batch 只含 a>0 的文件 —— 只有 (b) 的文件 / 只有 (c) 的文件不进批次表', () => {
    const diskLit = String(DISK_FORMAT_LITERALS[0]);
    const items = [
      oc('tests/cli/onlyb.test.ts', diskLit),
      oc('tests/cli/onlyc.test.ts', '杂项', 'neither'),
      oc('tests/ui/yes.test.tsx', '已登录', 'exact'),
    ];
    const res = classifyTestOccurrences(items, {
      moduleFacts: new Map([['tests/ui/yes.test.tsx', facts(true)]]),
    });
    expect(res.batch.map((b) => b.file)).toEqual(['tests/ui/yes.test.tsx']);
    expect(res.batch.every((b) => b.a > 0)).toBe(true);
  });

  it('(b) 清单：DISK_FORMAT_LITERALS 15 个且无重复；每个字面量在 items 里命中 ⇒ 全 class=b（清单可被逐条验证）', () => {
    expect(DISK_FORMAT_LITERALS.length).toBe(15);
    expect(new Set(DISK_FORMAT_LITERALS).size).toBe(15);
    const items = DISK_FORMAT_LITERALS.map((t, i) => oc('tests/cli/x.test.ts', t, 'loose', i + 1));
    const res = classifyTestOccurrences(items, {
      moduleFacts: new Map([['tests/cli/x.test.ts', facts(true)]]),
    });
    expect(res.classes.b).toBe(15);
    expect(res.classes.a).toBe(0);
    expect(res.items.every((i) => i.class === 'b')).toBe(true);
  });

  it('inspectTestModule（模块级事实）：非 type import 的 src 模块 hasI18n ⇒ true；import type 不算；目录 import 落 index.ts', () => {
    const dir = makeFixture({
      'src/ui/ok.tsx': "import { t } from '../i18n';\nexport const label = t('x');\n",
      'src/ui/index.ts': "import { fmt } from '../i18n';\nexport const a = fmt('y');\n",
      'src/core/plain.ts': "export const plain = '中文';\n",
      'tests/ui/ok.test.tsx': "import { label } from '../../src/ui/ok';\n",
      'tests/cli/plain.test.ts':
        "import type { label } from '../../src/ui/ok';\nimport { plain } from '../../src/core/plain';\n",
      'tests/cli/dir.test.ts': "import { a } from '../../src/ui';\n",
    });
    try {
      const ok = inspectTestModule(dir, 'tests/ui/ok.test.tsx');
      expect(ok.hasI18n).toBe(true);
      expect(ok.hasNonI18n).toBe(false);
      expect(ok.modules).toEqual(['src/ui/ok.tsx']);
      const plain = inspectTestModule(dir, 'tests/cli/plain.test.ts');
      expect(plain.hasI18n, 'import type 不算已引 i18n').toBe(false);
      expect(plain.hasNonI18n).toBe(true);
      const dirImport = inspectTestModule(dir, 'tests/cli/dir.test.ts');
      expect(dirImport.modules, '目录 import 必须落 index.ts').toEqual(['src/ui/index.ts']);
      expect(dirImport.hasI18n).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ── v5.7 T3.1：优先级与排序（docs/14 §九，用户确认）────────────────────

describe('T3.1 优先级与排序', () => {
  it('priorityForTestFile：tests/ui/* 与 tests/cli/doctor* ⇒ P0；其余 tests/cli/* ⇒ P1；其他目录 ⇒ P2', () => {
    expect(priorityForTestFile('tests/ui/app.test.tsx')).toBe('P0');
    expect(priorityForTestFile('tests/cli/doctor.test.ts')).toBe('P0');
    expect(priorityForTestFile('tests/cli/doctor-metrics.test.ts')).toBe('P0');
    expect(priorityForTestFile('tests/cli/review.test.ts')).toBe('P1');
    expect(priorityForTestFile('tests/reviewer/engine.test.ts')).toBe('P2');
    expect(priorityForTestFile('tests/e2e/team-cli.test.ts')).toBe('P2');
  });

  it('batch 排序：P0 → P1 → P2；档内处数降序；同数按路径字典序', () => {
    const items = [
      oc('tests/cli/z.test.ts', '一', 'exact'),
      oc('tests/cli/a.test.ts', '一', 'exact'),
      oc('tests/cli/a.test.ts', '二', 'exact'),
      oc('tests/reviewer/r.test.ts', '一', 'exact'),
      oc('tests/ui/b.test.tsx', '一', 'exact'),
      oc('tests/ui/c.test.tsx', '一', 'exact'),
      oc('tests/ui/c.test.tsx', '二', 'exact'),
      oc('tests/ui/c.test.tsx', '三', 'exact'),
    ];
    const moduleFacts = new Map([
      ['tests/cli/z.test.ts', facts(true)],
      ['tests/cli/a.test.ts', facts(true)],
      ['tests/reviewer/r.test.ts', facts(true)],
      ['tests/ui/b.test.tsx', facts(true)],
      ['tests/ui/c.test.tsx', facts(true)],
    ]);
    const res = classifyTestOccurrences(items, { moduleFacts });
    expect(res.batch.map((b) => `${b.priority}:${b.file}:${b.a}`)).toEqual([
      'P0:tests/ui/c.test.tsx:3',
      'P0:tests/ui/b.test.tsx:1',
      'P1:tests/cli/a.test.ts:2',
      'P1:tests/cli/z.test.ts:1',
      'P2:tests/reviewer/r.test.ts:1',
    ]);
  });

  it('项目实测自洽（classifyProject）：五类和 === occurrences；b === 22 且全在清单；sum(batch.a) === classes.a；每行 verdict 和 === a', () => {
    const res = classifyProject({ root: REPO });
    expect(res.kind).toBe('checked');
    const c = res.classification;
    expect(c).not.toBeNull();
    if (!c) return;
    const cs = c.classes;
    expect(cs.a + cs.b + cs.c1 + cs.c2 + cs.c3).toBe(res.scan.occurrences);
    expect(cs.b).toBe(22);
    expect(c.diskFormatLiterals.length).toBe(15);
    const disk = new Set(c.diskFormatLiterals);
    expect(res.items.filter((i) => i.class === 'b').every((i) => disk.has(i.text))).toBe(true);
    expect(c.batch.reduce((s, b) => s + b.a, 0)).toBe(cs.a);
    expect(c.batch.length).toBe(c.perFile.filter((p) => p.a > 0).length);
    for (const b of c.batch) expect(b.exact + b.loose + b.neither).toBe(b.a);
    expect(c.batch.every((b) => b.a > 0)).toBe(true);
  });
});

// ── v5.7 T3.1：CLI `--classify`（仅 --scope=tests）─────────────────────

describe('T3.1 CLI --classify（仅 --scope=tests）', () => {
  it('--scope=tests --classify --json：exit 0、classify 结构齐全、items 全带 class、两次逐字节一致、五类和 === occurrences', () => {
    const a = runCli('--scope=tests --classify --json');
    const b = runCli('--scope=tests --classify --json');
    expect(a.status, `stderr: ${a.stderr}`).toBe(0);
    expect(a.stdout, '两次输出不一致（非确定性）').toBe(b.stdout);
    const j = JSON.parse(a.stdout);
    expect(j.ok).toBe(true);
    const cls = j.classify.classes;
    expect(cls.a + cls.b + cls.c1 + cls.c2 + cls.c3).toBe(j.occurrences);
    expect(j.classify.diskFormatLiterals.length).toBe(15);
    expect(j.classify.perFile.reduce((s: number, p: { a: number }) => s + p.a, 0)).toBe(cls.a);
    expect(j.classify.batch.reduce((s: number, p: { a: number }) => s + p.a, 0)).toBe(cls.a);
    for (const it of j.items) expect(['a', 'b', 'c1', 'c2', 'c3']).toContain(it.class);
    for (const row of j.classify.batch) expect(row.priority).toMatch(/^P[012]$/);
  });

  it('--classify 只配 --scope=tests：--scope=src --classify ⇒ exit 2（不许静默忽略 --classify）', () => {
    const r = runCli('--scope=src --classify');
    expect(r.status, `stderr: ${r.stderr}`).toBe(2);
    expect(r.stderr).toContain('--classify');
  });

  it('文本模式：--scope=tests --classify exit 0 且打印 classify a= 与批次表行；空作用域（--root=docs）⇒ exit 2', () => {
    const r = runCli('--scope=tests --classify');
    expect(r.status, `stderr: ${r.stderr}`).toBe(0);
    expect(r.stdout).toContain('classify a=');
    expect(r.stdout).toContain('batch P0=');
    expect(r.stdout).toMatch(/i18n-scan: \| P0 \| tests\/ui\//);
    const bad = runCli('--scope=tests --classify --root=docs');
    expect(bad.status).toBe(2);
  });
});
