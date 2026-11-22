#!/usr/bin/env node
/**
 * v5.4–v5.6 迭代记录的**三项对账自检**（只读：不写任何文件，不改 git 状态）。
 *
 * 由来：`docs/03-开发计划与任务/v5.4-v5.6-iteration-log.md` §八 写着「三件事，跑完才允许提交」，
 * 但初版把脚本写成 `.tmp-v547-*.mjs`——而 `.gitignore` 第 18 行是 `.tmp-*`
 * ⇒ **脚本不入库，读者按 §八 复跑时文件根本不存在**。「可复跑」写成了做不到的样子，
 * 比不写更糟（照它做的人会以为自己跑错了）。故上移为正式脚本。
 *
 * ## 三项判据
 *
 * ① **28 笔对账**：`git log --format=%h --no-merges a85c823..HEAD` 是真值；
 *    · 「真值有、文档全篇没有」⇒ 漏写，**必须 0**；
 *    · 「文档有、真值没有」⇒ 范围外引用，**允许**，但逐条列出（git 里的 subject 佐证其语境）；
 *    · §一 总表逐笔恰好 1 次（防「正文写了、总表漏了」）。
 * ② **U+FFFD = 0**：先对 4 个已知样本自证计数器通电，再数目标文件
 *    （同屏方框有两种——显示问题 / 真损坏，外观一模一样，只有计数能定性）。
 * ③ **行尾 = LF，判据钉在仓库 blob 层**：`git ls-files --eol` 的目标文件必须是 `i/lf`
 *    （索引层），另报工作区层 `w/`。**为什么不在工作区数 CRLF**：本仓库是
 *    `core.autocrlf=true` + `.gitattributes: * text=auto` ⇒ 入库一律 LF、checkout 一律 CRLF，
 *    于是**同一个完好的文件到了工作区就显示 CRLF**（实测 `TASKS.md` = `i/lf w/crlf`）。
 *    把判据写在工作区层，等于「按规范 checkout 一次，判据自己就红了」——按规范做事反而
 *    假红，比不做事更糟。故工作区层只列出、不判红，`i/` 层非 `lf` 才算真坏。
 *
 * ## 为什么每段都有「探针」
 *
 * 「差集为空」「计数为 0」这类判据有一个共同的失效模式：**尺子坏了也报 0**。
 * 所以每段先在内存里构造一个**必定该红**的样本，断言它真的红了；
 * 探针不咬 ⇒ 该段读数作废（不是「通过」）。这与 AGENTS.md「度量类实现必须有否定面用例
 * + 变异自证」同一条纪律。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const DOC = 'docs/03-开发计划与任务/v5.4-v5.6-iteration-log.md';
/**
 * 对账范围：**右端是固定的 sha，不是 `HEAD`**。
 *
 * 这不是随手写的常量，是踩出来的：初版写 `a85c823..HEAD`，于是**本文档自己的提交
 * 一落地，HEAD 就前进一笔 ⇒ 真值变 29、文档只记 28 ⇒ 刚提交完就红**。
 * 「记录」无法把自己记进「被记录的内容」里——判据写成 `..HEAD` 就是自指，
 * 它保证「永远差一笔」，且这一笔的解释权还在写文档的人手上（最容易顺手放宽）。
 * 钉成 `e2b1a56`（本记录覆盖的最后一笔，§一 第 28 行）之后判据与 HEAD 解耦，
 * 将来任何新提交都不会让它假红。
 */
const RANGE_END = 'e2b1a56';
const RANGE = `a85c823..${RANGE_END}`;
const HEX7 = /\b[0-9a-f]{7}\b/g;

const hexes = (s) => (s.match(HEX7) ?? []).map((h) => h.toLowerCase());
const git = (args) => execFileSync('git', args, { encoding: 'utf8' });
const ok = (b) => (b ? '✅' : '❌');

// ───────────────────────── ① 对账 ─────────────────────────

/**
 * 纯函数：真值 × 文档文本 ⇒ 差集。抽成函数是为了能用**假样本**做探针（不碰磁盘）。
 *
 * 锚点纪律：§一 只数**表格行**（`|` 开头）。第一版数「这一段里所有像提交号的东西」
 * 读数 29 ≠ 28，多出来的那个是 §一 末尾口径说明里的范围起点 `a85c823`
 * ——与 2026-11-14「看板状态行按行首锚点」同族：判据要钉形态，不要钉「看起来像」。
 */
function reconcile(docText, real) {
  const secStart = docText.indexOf('## 一、');
  const secEnd = docText.indexOf('## 二、');
  if (secStart < 0 || secEnd < 0 || secEnd <= secStart) {
    throw new Error('找不到 §一 / §二 的边界标记，无法做「总表逐笔」对账（文档结构变了？）');
  }

  const mentioned = new Set(hexes(docText));
  const outside = [...mentioned].filter((h) => !real.includes(h));

  const tableLines = docText
    .slice(secStart, secEnd)
    .split(/\r?\n/)
    .filter((l) => l.trimStart().startsWith('|'));
  const inTable = tableLines.flatMap(hexes);

  return {
    missing: real.filter((h) => !mentioned.has(h)),
    outside,
    notInTable: real.filter((h) => !inTable.includes(h)),
    dupInTable: real.filter((h) => inTable.filter((x) => x === h).length !== 1),
    inTableCount: inTable.length,
  };
}

console.log('=== ① 28 笔对账 ===');
// 自证：范围右端必须是**固定 sha**。若有人把 `..HEAD` 改回来，这一条会红——
// 否则「刚记录完就红」的 bug 会以「哦，差一笔，顺手放宽吧」的形式复发。
const rangeEndFixed = !/\.\.HEAD$/.test(RANGE) && /^[0-9a-f]{7,40}$/.test(RANGE_END);
console.log(`  范围 = \`${RANGE}\`（右端固定 sha，非 HEAD）${ok(rangeEndFixed)}`);
if (rangeEndFixed) {
  const ahead = git(['rev-list', '--count', `${RANGE_END}..HEAD`]).trim();
  console.log(`  HEAD 已领先该点 ${ahead} 笔 ⇒ 本文档自身及其后的提交**不在**记录范围内（自指在结构上被排除）`);
}
const real = git(['log', '--format=%h', '--no-merges', RANGE])
  .split(/\r?\n/)
  .map((s) => s.trim())
  .filter(Boolean);
const text = fs.readFileSync(DOC, 'utf8');
const lines = text.split(/\r?\n/);
const r = reconcile(text, real);

console.log(`  真值（git log ${RANGE}）= ${real.length} 笔`);
console.log(`  漏写（真值有、文档全篇没有）= ${r.missing.length} ${ok(r.missing.length === 0)}`);
if (r.missing.length) console.log(`      ⇒ ${r.missing.join(', ')}`);
console.log(`  §一 总表缺的 = ${r.notInTable.length} ${ok(r.notInTable.length === 0)}`);
console.log(`  §一 总表重复的 = ${r.dupInTable.length} ${ok(r.dupInTable.length === 0)}`);
console.log(`  §一 总表次数合计 = ${r.inTableCount}（应为 ${real.length}）${ok(r.inTableCount === real.length)}`);
console.log(`  范围外引用 = ${r.outside.length}（允许，逐条列出语境）`);
for (const h of r.outside) {
  // 查不到就当「文档引用了一个 git 里不存在的对象」如实标注，**不要抛堆栈**：
  // amend / rebase / squash 都会让旧 sha 消失，文档里留一个已消失的锚是本项目
  // 反复踩到的坑（「写出去了却永远读不到」同族）。这里只报告，不判红
  // ——范围外引用本来就被允许，但读的人必须能看见「这一条查无此对象」。
  let subject;
  try {
    subject = git(['log', '-1', '--format=%ad %s', '--date=short', h]).trim();
  } catch {
    subject = '⚠️ git 中查无此对象（amend / rebase / squash 后旧 sha 已消失）';
  }
  console.log(`      - ${h} | ${subject}`);
}

// 探针 A：抹掉某笔所在整行 ⇒ 「漏写」必须恰好 = 1 且就是那一笔
const victimA = real[real.length - 2];
const probeA = reconcile(lines.filter((l) => !l.includes(victimA)).join('\n'), real);
const probeAOk = probeA.missing.length === 1 && probeA.missing[0] === victimA;

// 探针 B：把 §一 里某笔的表格行复制一份 ⇒ 「总表重复」必须恰好咬到它
//
// ⚠️ 锚点必须限定在 **§一 区间内**。初版写的是「文档里第一条含该 sha 的表格行」，
//    而 §〇.3 的数据来源表里也写了 `e2b1a56`（范围右端）⇒ 复制到的是 §〇.3 那行，
//    不在 §一 里，探针读数 0 ⇒ **探针自己空转，还被读成「重复判据没牙」**。
//    与 reconcile 内部「只数 §一 表格行」是同一条纪律的两处落地。
const victimB = real[0];
const sec1From = lines.findIndex((l) => l.startsWith('## 一、'));
const sec1To = lines.findIndex((l) => l.startsWith('## 二、'));
const dupAt = lines.findIndex(
  (l, i) => i > sec1From && i < sec1To && l.trimStart().startsWith('|') && hexes(l).includes(victimB),
);
const probeBDoc = dupAt < 0 ? '' : [...lines.slice(0, dupAt + 1), lines[dupAt], ...lines.slice(dupAt + 1)].join('\n');
const probeB = reconcile(probeBDoc, real);
const probeBOk = probeB.dupInTable.length === 1 && probeB.dupInTable[0] === victimB;

console.log(`  探针A（抹掉 ${victimA} 整行 ⇒ 漏写应恰好 1 笔）: 实测 ${probeA.missing.length} 笔 ${ok(probeAOk)}`);
console.log(`  探针B（复制 ${victimB} 的总表行 ⇒ 重复应恰好 1 笔）: 实测 ${probeB.dupInTable.length} 笔 ${ok(probeBOk)}`);
const pass1 =
  rangeEndFixed &&
  r.missing.length === 0 &&
  r.notInTable.length === 0 &&
  r.dupInTable.length === 0 &&
  r.inTableCount === real.length &&
  probeAOk &&
  probeBOk;

// ───────────────────────── ② U+FFFD ─────────────────────────

console.log('\n=== ② U+FFFD 替换符 ===');
const FFFD = /\uFFFD/g;
const countFFFD = (s) => (s.match(FFFD) ?? []).length;

const fffdProbes = [
  ['空串', '', 0],
  ['干净文本', 'abcd 中文 ¥0.0000', 0],
  ['1 个替换符', 'a\uFFFDb', 1],
  ['3 个（含首尾）', '\uFFFDx\uFFFDy\uFFFD', 3],
];
let pass2 = true;
for (const [name, s, want] of fffdProbes) {
  const got = countFFFD(s);
  if (got !== want) pass2 = false;
  console.log(`  自证·${name}: 期望 ${want} / 实测 ${got} ${ok(got === want)}`);
}
const fffdN = countFFFD(text);
const pass2Target = fffdN === 0;
console.log(`  目标文件 U+FFFD = ${fffdN} ${ok(pass2Target)}`);

// 对照：docs 下全部 md（只列，不判红——其中含**有意保留**的假乱码证据样本）
const walk = (d, out = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = `${d}/${e.name}`;
    if (e.isDirectory()) walk(p, out);
    else if (/\.md$/.test(e.name)) out.push(p);
  }
  return out;
};
const docFiles = walk('docs');
const dirty = docFiles.map((f) => [f, countFFFD(fs.readFileSync(f, 'utf8'))]).filter(([, c]) => c > 0);
console.log(`  对照·docs 下 md = ${docFiles.length} 个，含替换符的 = ${dirty.length} 个（**不判红**，见脚本头注释）`);
for (const [f, c] of dirty) console.log(`      - ${f}: ${c}`);
pass2 = pass2 && pass2Target;

// ───────────────────────── ③ 行尾 ─────────────────────────

console.log('\n=== ③ 行尾 = LF（判据在仓库 blob 层；工作区层只列不判）===');

// 解析 `git ls-files --eol` 的一行：`i/<index> w/<work> attr/<attrs>\t<path>`
const parseEolLine = (line) => {
  const m = line.match(/^i\/(\S+)\s+w\/(\S+)/);
  return m ? { index: m[1], work: m[2] } : null;
};
const lsEol = (pathspec) =>
  git(['ls-files', '--eol', '--', ...pathspec])
    .split(/\r?\n/)
    .filter(Boolean);

let pass3 = true;

// 探针：解析器必须能把「仓库坏」与「仓库好、工作区 CRLF」区分开
const eolParseProbes = [
  ['仓库 LF + 工作区 CRLF（autocrlf 的正常态）', 'i/lf    w/crlf  attr/                 \tdocs/x.md', 'lf'],
  ['仓库 CRLF（真坏）', 'i/crlf  w/crlf  attr/                 \tdocs/x.md', 'crlf'],
  ['仓库 mixed（真坏）', 'i/mixed w/mixed attr/                 \tdocs/x.md', 'mixed'],
];
for (const [name, line, want] of eolParseProbes) {
  const got = parseEolLine(line)?.index;
  if (got !== want) pass3 = false;
  console.log(`  自证·解析「${name}」⇒ i/ = ${got} ${ok(got === want)}`);
}

// 工作区层（只报不判）：字节事实 + BOM + 收尾
const eolOf = (s) => ({
  crlf: (s.match(/\r\n/g) ?? []).length,
  lf: (s.match(/\n/g) ?? []).length,
  bom: s.charCodeAt(0) === 0xfeff,
  endsNL: s.endsWith('\n'),
});
const eol = eolOf(text);
const raw = fs.readFileSync(DOC);
const bomRaw = raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf;
console.log(`  目标文件·工作区 CRLF = ${eol.crlf} / LF 总 = ${eol.lf} / 裸 LF = ${eol.lf - eol.crlf}`);
console.log(`  目标文件·BOM = ${bomRaw} ${ok(!bomRaw)} / 以 \\n 收尾 = ${eol.endsNL} ${ok(eol.endsNL)}`);

// 判据（blob 层）：目标文件在索引里必须 i/lf；未被跟踪时降级为工作区判据并告警
const selfLine = lsEol([DOC])[0];
const selfEol = selfLine ? parseEolLine(selfLine) : null;
if (selfEol) {
  const indexOk = selfEol.index === 'lf';
  if (!indexOk) pass3 = false;
  console.log(`  目标文件·仓库层 i/ = ${selfEol.index} ${ok(indexOk)}（w/ = ${selfEol.work}，仅提示）`);
} else {
  const fallbackOk = eol.crlf === 0;
  if (!fallbackOk) pass3 = false;
  console.log(`  ⚠️ 目标文件尚未被 git 跟踪 ⇒ 判据降级为工作区层：CRLF = ${eol.crlf} ${ok(fallbackOk)}（先 git add 可恢复 blob 层判据）`);
}
if (!eol.endsNL) pass3 = false;

// 对照 A：实测「工作区 CRLF 而仓库 LF」确实存在 → 证明层面差异不是我想象出来的
const contraPath = 'docs/03-开发计划与任务/TASKS.md';
const contra = parseEolLine(lsEol([contraPath])[0] ?? '');
if (contra) {
  const fine = contra.index === 'lf';
  if (!fine) pass3 = false;
  console.log(
    `  对照A·${contraPath}: i/ = ${contra.index} / w/ = ${contra.work} ${ok(fine)}` +
      '（这张「工作区 CRLF 但仓库 LF」的读数，正是判据必须钉 blob 层的证据）',
  );
}

// 对照 B：docs 下全部被跟踪文件，仓库层非 lf 的必须是 0（这才是「真坏」）
const allLines = lsEol(['docs']);
const badIndex = allLines.map((l) => [l.split('\t')[1], parseEolLine(l)]).filter(([, e]) => e && e.index !== 'lf');
if (badIndex.length) pass3 = false;
console.log(`  对照B·docs 下被 git 跟踪 = ${allLines.length} 个，仓库层非 lf 的 = ${badIndex.length} ${ok(badIndex.length === 0)}`);
for (const [p, e] of badIndex) console.log(`      - ${p}: i/ = ${e.index}`);

// 对照 C：工作区层 W 非 lf 的列出来，但**不判红**（autocrlf 的预期结果）
const workNotLf = allLines
  .map((l) => [l.split('\t')[1], parseEolLine(l)])
  .filter(([, e]) => e && e.work !== 'lf');
console.log(`  对照C·docs 下工作区非 lf 的 = ${workNotLf.length} 个（**不判红**：autocrlf=true 的 checkout 结果）`);
for (const [p, e] of workNotLf) console.log(`      - ${p}: w/ = ${e.work}`);

// ───────────────────────── 汇总 ─────────────────────────

console.log('\n=== 汇总 ===');
console.log(`  ① 对账 ${ok(pass1)}   ② U+FFFD ${ok(pass2)}   ③ 行尾 ${ok(pass3)}`);
const allOk = pass1 && pass2 && pass3;
console.log(`  结论：${allOk ? '✅ 三项全绿' : '❌ 自检未通过（不要提交）'}`);
process.exit(allOk ? 0 : 1);
