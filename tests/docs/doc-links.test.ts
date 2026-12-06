/**
 * 文档死链判据（v5.6 候选 11，2026-12-07）—— 给「链接指向不存在的文件」装上唯一一道闸门。
 *
 * ## 这条为什么必须存在
 *
 * 2026-12-06 修文档时踩到「链接指向未入库的文件」，顺手全仓扫了一遍：366 个 `.md`、
 * 330 条本地链接、**死链 177 条**，而**没有任何东西会红**——`verify` 全绿、
 * `biome` 不覆盖 `*.md`（`files.includes = ["src/**","tests/**"]`）、`release-consistency`
 * 只核版本号。读者点进去 404，作者却以为「我给过出处了」：**它把「有出处」这件事变成了假话**，
 * 比没写链接更坏。
 *
 * 活看板那条就是活标本：`../../09-踩坑记录/…` 比正确路径**多退了一级**，而那个文件真实存在
 * ——链接文本读起来完全正常，只有真的按文件位置解析才露。与
 * `2026-11-07-search_content 传单文件路径静默零命中` 同族。
 *
 * ## 判据编号（与看板候选 11 逐条对应，改这里请同步改看板）
 *
 * | 编号 | 判据 | 挡住的废实现 |
 * |---|---|---|
 * | D1 | 清单每个文件都读得到 + 清单不许缩水 | 清单文件被删/改名 ⇒ 作用域静默缩小 |
 * | D2 | 活文档 `dead === 0` | 主判据 |
 * | D3 | `local >= MIN_LOCAL_LIVE_DOCS` | 正则坏掉 ⇒ `local=0 ⇒ dead=0` ⇒ **假绿** |
 * | D4 | 否定面 fixture：只有死链被抓 | `exists` 恒 true / 把 http 判死 / 把 anchor 判死 / 不剥代码块 / 不剥行号 |
 * | D5 | 空清单 / 清单文件读不到 ⇒ `invalid` | 作用域空集（`biome check docs` 查 0 个文件仍 exit 0 同族） |
 *
 * ## ⚠️ M5：真实数据里 `stripFences` **没有样本**，删掉它 D2 也不会红
 *
 * 实测（活文档 19 个）：带 anchor / 带 `:行号` / 带 title / 尖括号 `<path>` / 引用式
 * `[ref]: path` / `%20` 编码 / **代码块内链接** —— 样本**全部为 0**。所以：
 *
 * - 删掉 `stripFences` ⇒ **D2 仍然全绿**（真实数据里没有一条链接藏在代码块里）；
 * - 但 **D4 会红**（它的第 ⑦ 行是代码块里的假链接，预期「不该被抓」）。
 *
 * ⇒ **不许因为「D2 绿」就得出「stripFences 没用、可以删」**：那说明的只是「今天的数据没用到它」。
 * 这条注释是给下一个看 M5 读数为绿的人留的（2026-12-07 用户明确要求写下来）。
 *
 * ## 已知边界（不假装覆盖）
 *
 * 1. **纯文本路径引用不判**：活文档里有 915 处形如 `src/ui/App.ts` 的纯文本路径，其中 81 处
 *    文件已不存在——但绝大多数是**历史陈述**（`App.ts` 后来改名 `App.tsx`，当时的说法是真的）。
 *    判红就是改历史。更直接的证据：本文件自己的名字就曾出现在候选 11 的方案文本里，
 *    判据若覆盖纯文本路径，**方案文本会被自己的判据判死**。
 * 2. **只判「文件存在」，不判 anchor 是否存在**（`foo.md#某节` 只看 `foo.md` 在不在）。
 * 3. **新增活文档忘了加清单抓不到**（显式清单的固有代价；D1 只挡「清单里列了但文件消失」）。
 * 4. **`decodeURI` 在剥 `#` 之前**：文件名里真带 `%23`（`#`）的会被误剥。实测 0 处，
 *    改它会动到已通过的实现，故登记不改。
 * 5. **未闭合的围栏代码块**：`stripFences` 的 `[\s\S]*?` 要求成对，奇数个 ` ``` ` 时最后一段不剥。
 * 6. **生成物** `THIRD_PARTY_NOTICES.md` 红了要先重跑 `npm run notices` 再判断。
 * 7. ⚠️ **在活文档里「举例说明一条死链」会被这条判据判死**——若示例写成 markdown 链接形态
 *    （`[说明](../../坏路径.md)`），它就是一条真死链，判据会红。
 *    2026-12-07 记录这件事时我用了反引号包住 `](../../09-踩坑记录/…)`（**不含 `[`**），
 *    所以没触发——**那是运气，不是设计保证**。
 *    要举例就学这个形状：要么用行内反引号包住 target 部分（不带 `[`），要么用围栏代码块（`stripFences` 会剥）。
 *    **不要**把「本判据没红」当成「这样写没问题」。
 */

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  checkDocLinks,
  DEFAULT_LIVE_DOCS,
  isExternalTarget,
  MIN_LOCAL_LIVE_DOCS,
  normalizeTarget,
  stripFences,
} from '../../scripts/lib/doc-links.mjs';

const REPO = process.cwd();

// ── D1：清单完整性 ────────────────────────────────────────────

describe('D1 清单完整性：活文档清单不许缩水，列出的文件必须都读得到', () => {
  it('D1a：清单长度不许低于 19（缩水 = 判据作用域静默变小）', () => {
    // 用 `>=` 而不是 `===`：**新增活文档是正常用法**，不该因为「加得多」而红；
    // 但「悄悄少一个」必须红（那正是作用域缩小的形态）。
    expect(
      DEFAULT_LIVE_DOCS.length,
      `活文档清单只剩 ${DEFAULT_LIVE_DOCS.length} 个（基线 19）。` +
        '若确实删了某份活文档，请同步调 `scripts/lib/doc-links.mjs` 的 DEFAULT_LIVE_DOCS、' +
        '本用例的下限、以及 D3 的 MIN_LOCAL_LIVE_DOCS；否则说明清单正在静默失效。',
    ).toBeGreaterThanOrEqual(19);
  });

  it('D1b：两份重量级活文档必须在清单里（2026-12-06 我第一次列清单时**漏了它们**）', () => {
    // 这条是「实测出来的漏」固化：ARCHITECTURE.md（199KB / 10 条本地链接）与
    // DECISIONS.md（127KB）都是「今天还在被引用的当前口径」。
    // 当时是「把清单怎么定当成真问题去列目录」才发现的，不是复查出来的 ⇒ 值得钉住。
    const list = [...DEFAULT_LIVE_DOCS];
    for (const rel of ['docs/02-架构设计/ARCHITECTURE.md', 'docs/06-会议与决策记录/DECISIONS.md']) {
      expect(list, `${rel} 不在活文档清单里（它 2026-12-06 就被漏过一次）`).toContain(rel);
    }
  });

  it('D1c：清单里每个文件都读得到（读不到 ⇒ 点名，不许当成「没有死链」）', () => {
    const r = checkDocLinks({ root: REPO });
    expect(
      r.missing,
      `清单里这些文件读不到：${r.missing.join(', ') || '(无)'}——判据的作用域正在悄悄缩小，先修清单`,
    ).toEqual([]);
  });
});

// ── D2：主判据 ────────────────────────────────────────────────

describe('D2 主判据：活文档死链必须为 0', () => {
  it('D2：活文档里没有任何一条本地链接指向不存在的文件', () => {
    const r = checkDocLinks({ root: REPO });
    // 先钉「读数有效」：`invalid` 时 `dead` 也是空数组，直接断言 `dead` 会假绿。
    expect(r.kind, `读数无效：${r.reason ?? '(无原因)'}`).toBe('checked');
    // 报错格式：文件 + target + 解析出的绝对路径。**故意不打「第几行」当主键**——
    // 2026-12-06 那条死链因插入一行登记就从 L125 漂到 L127，行号会动，路径不会。
    const bad = r.dead.map((d) => `${d.rel} -> ${d.target}（解析为 ${d.resolved}，不存在）`);
    expect(
      bad,
      `活文档有 ${r.dead.length} 条死链：\n${bad.join('\n')}\n` +
        '修法：把 target 改成相对**本文件所在目录**的路径（多数情况是多/少退了一级 `../`）。',
    ).toEqual([]);
  });
});

// ── D3：下限（作用域不许半失效）──────────────────────────────

describe('D3 下限：local 不得低于下限（否则 dead 恒为 0 是假绿）', () => {
  it('D3：活文档切出的本地链接数不低于 MIN_LOCAL_LIVE_DOCS', () => {
    const r = checkDocLinks({ root: REPO });
    const { local, docs } = r.totals;
    expect(
      local,
      `local=${local}，下限 ${MIN_LOCAL_LIVE_DOCS}。` +
        '若正常删了文档导致 local 下降，**请同步调 D3 下限**' +
        '（`scripts/lib/doc-links.mjs` 的 MIN_LOCAL_LIVE_DOCS）；' +
        '若不是，说明链接正则或清单半失效——此时 dead 恒为 0，是假绿。',
    ).toBeGreaterThanOrEqual(MIN_LOCAL_LIVE_DOCS);
    // 探针通电：清单里的文档数必须等于 totals.docs（防「清单 19 个、实际只读了 1 个」）。
    expect(docs, `totals.docs=${docs}，清单声明 ${DEFAULT_LIVE_DOCS.length} 个`).toBe(
      DEFAULT_LIVE_DOCS.length,
    );
  });
});

// ── D4：否定面 fixture ────────────────────────────────────────

describe('D4 否定面：8 行 fixture 里只有那一条死链该被抓', () => {
  /**
   * fixture 逐行设计（行号是断言的一部分：顺带钉住 `line` 的计算）：
   *
   * ```text
   * 1  # fixture                     （标题）
   * 2                                （空行）
   * 3  - [存在](exists.md)            ⇒ 本地 · 存在
   * 4  - [死链](missing.md)           ⇒ 本地 · **不存在 ⇒ 必须被抓**
   * 5  - [外链](https://example.com/x.md)   ⇒ 外链，不判
   * 6  - [纯锚点](#section)           ⇒ 纯锚点，不判
   * 7  - [带锚点的本地](exists.md#section)  ⇒ 本地 · 只判文件存在（anchor 不判）
   * 8  - [带行号](exists.md:22-40)    ⇒ 本地 · 剥掉 `:22-40` 后存在
   * 9  ```md                        （围栏开始）
   * 10 - [代码块里的假链接](nope-in-fence.md)  ⇒ **不该被抓**（stripFences）
   * 11 ```                          （围栏结束）
   * 12 - [尖括号](<exists.md>)        ⇒ 本地 · 存在
   * ```
   *
   * 期望读数：`local = 5`（行 3/4/7/8/12），`external = 2`（行 5/6），`dead = 1`（行 4）。
   *
   * **`local=5` 这条断言是「探针通电」**：若解析器坏成「一条链接都没抓到」，
   * `dead` 也会是 0，只看 `dead` 会假绿；`local` 把「真的在扫东西」钉住。
   */
  it('D4：死链被抓，其余 4 类（外链 / 纯锚点 / 带锚点 / 带行号）+ 代码块内 + 尖括号都不误判', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'ccai-doclinks-'));
    try {
      writeFileSync(path.join(dir, 'exists.md'), '# 存在的文件\n', 'utf8');
      writeFileSync(
        path.join(dir, 'fixture.md'),
        [
          '# fixture',
          '',
          '- [存在](exists.md)',
          '- [死链](missing.md)',
          '- [外链](https://example.com/x.md)',
          '- [纯锚点](#section)',
          '- [带锚点的本地](exists.md#section)',
          '- [带行号](exists.md:22-40)',
          '```md',
          '- [代码块里的假链接](nope-in-fence.md)',
          '```',
          '- [尖括号](<exists.md>)',
          '',
        ].join('\n'),
        'utf8',
      );

      const r = checkDocLinks({ root: dir, docs: ['fixture.md'] });
      expect(r.kind, `读数无效：${r.reason ?? '(无原因)'}`).toBe('checked');

      // ① 只有一条死链，且就是 `missing.md`，行号也对得上
      const targets = r.dead.map((d) => d.target);
      expect(targets, '死链名单不对：多抓或少抓').toEqual(['missing.md']);
      expect(
        r.dead.map((d) => d.line),
        '死链行号算错（应为第 4 行）',
      ).toEqual([4]);

      // ② 探针通电：确实切出了 5 条本地链接（否则「只有 1 条死链」可能只是「什么都没扫」）
      expect(r.totals.local, `local=${r.totals.local}，期望 5（行 3/4/7/8/12）`).toBe(5);

      // ③ 逐条否定面：四类误判各自钉一下（合并成一句的话，红了看不出是哪一类）
      expect(targets, '把外链当本地判了').not.toContain('https://example.com/x.md');
      expect(targets, '把纯锚点当本地判了').not.toContain('#section');
      expect(targets, '把「带锚点的本地链接」判死了（anchor 不该参与存在性判定）').not.toContain(
        'exists.md#section',
      );
      expect(targets, '把「带行号的源码引用」判死了（`:22-40` 该被剥掉）').not.toContain(
        'exists.md:22-40',
      );
      expect(targets, '把代码块里的示例链接判死了（stripFences 没生效）').not.toContain(
        'nope-in-fence.md',
      );
      expect(targets, '把尖括号形态判死了').not.toContain('<exists.md>');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ── D5：fail-closed ─────────────────────────────────────────

describe('D5 fail-closed：空清单 / 清单文件读不到，都不许当成「0 死链」', () => {
  it('D5a：空清单 ⇒ invalid（空清单下 dead 恒为 0，会把「一条都没查」伪装成全绿）', () => {
    const r = checkDocLinks({ root: REPO, docs: [] });
    expect(r.kind).toBe('invalid');
    expect(r.reason ?? '').toContain('空');
    // 关键：**即使 invalid，dead 也是空数组** —— 这就是为什么调用方必须先看 kind。
    expect(r.dead).toEqual([]);
  });

  it('D5b：清单里有一个读不到的文件 ⇒ invalid 且点名（不是「其余的都查过了所以算通过」）', () => {
    const r = checkDocLinks({ root: REPO, docs: ['README.md', 'docs/__no_such_file__.md'] });
    expect(r.kind).toBe('invalid');
    expect(r.missing, '读不到的文件没被点名').toEqual(['docs/__no_such_file__.md']);
    expect(r.reason ?? '').toContain('docs/__no_such_file__.md');
  });
});

// ── 解析层单测（纯函数，为 D4 的 5 种废实现各留一条精确红点）────────

describe('解析层：normalizeTarget / isExternalTarget / stripFences 的边界', () => {
  it('normalizeTarget 剥 #anchor 与 :行号，并解码 %20', () => {
    expect(normalizeTarget('a.md#x')).toBe('a.md');
    expect(normalizeTarget('a.md:22')).toBe('a.md');
    expect(normalizeTarget('a.md:22-40')).toBe('a.md');
    expect(normalizeTarget('a%20b.md')).toBe('a b.md');
    // 否定面：纯 anchor 剥完是空串 ⇒ 调用方按「外链」跳过，不许当成「当前目录存在」
    expect(normalizeTarget('#x')).toBe('');
  });

  it('isExternalTarget 只认 scheme / 协议相对 / 纯锚点，普通相对路径必须为 false', () => {
    for (const t of ['https://a/b.md', 'http://a', 'mailto:x@y', '#sec', '//host/path']) {
      expect(isExternalTarget(t), `${t} 应判为外链`).toBe(true);
    }
    // 否定面（关键）：相对路径若被判成外链，D2 就永远不会红
    for (const t of ['./a.md', '../a.md', 'a.md', 'docs/a.md']) {
      expect(isExternalTarget(t), `${t} 被误判为外链（这会让判据整条失效）`).toBe(false);
    }
  });

  it('stripFences 剥掉代码块里的链接，且**行号不变**（否则报错定位不到行）', () => {
    const text = `${'# t'}\n\`\`\`md\n- [假](nope.md)\n\`\`\`\n- [真](yes.md)\n`;
    const stripped = stripFences(text);
    expect(stripped, '代码块里的链接没被剥掉').not.toContain('nope.md');
    expect(stripped, '真链接被误剥').toContain('yes.md');
    // 行数一致 ⇒ 行号计算不会被 stripFences 带偏（M5 的「行号对得上」那半条）
    expect(stripped.split('\n').length).toBe(text.split('\n').length);
  });
});
