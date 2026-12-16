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
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  classifyLiteral,
  decodeEscapes,
  HAN_RE,
  hasI18nImport,
  listScopeFiles,
  MIN_FILES,
  MIN_OCCURRENCES,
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
  it('selfCheck 18/18 且无失败项', () => {
    const r = selfCheck();
    expect(r.total, `自证条数变了：${r.total}`).toBe(18);
    expect(r.passed, `未过：${r.failures.join(', ')}`).toBe(18);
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

  it('正常 fixture（--min-files=1 --min-occurrences=1）⇒ exit 0 且打印自证 18/18', () => {
    const dir = makeFixture({ 'src/a.ts': "export const a = '中文';\n" });
    try {
      const r = runCli(`--scope=src --root=${dir} --min-files=1 --min-occurrences=1`);
      expect(r.status, `stderr: ${r.stderr}`).toBe(0);
      expect(r.stdout).toContain('自证 18/18');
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
    expect(j.selfCheck).toEqual({ passed: 18, total: 18 });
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
