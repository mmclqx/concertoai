/**
 * 风险规则文案（`riskRules` 词典组）双语护栏 —— v5.8 M3 T3.3。
 *
 * ## 为什么单开一个文件
 *
 * T3.2 把 `nature` / `why` / `suggestion` 45 条从 `src/core/risk-rules.ts` 迁进
 * `src/i18n/{zh,en}.ts` 的 `riskRules` 组。既有 `approval-text.test.ts` 那条「英文环境下
 * 无中文残留」用的是**手写英文 fixture**（`why: 'timeout change alters failure behaviour'`）
 * ⇒ 它证明的是「渲染层文案已本地化」，**证明不了**「规则文案真的跟着 locale 走」——
 * 迁移前那条用例照样绿，而真机 en 卡却是半中半英（教训：fixture 自己带的英文把病遮住了）。
 * 本文件走**真链路**（`analyzeDiff` → `hit.why` / `hit.suggestion` → `changeNaturesFrom`
 * → `renderApprovalText`），断言来自该模块的文案随 locale 变。
 *
 * ## 断言同源
 *
 * 期望值一律 `t()` / `DICTS.*` / `RISK_RULES` 拼出来，**不抄产品词**（v5.4 候选 3 的 A 类纪律）。
 * 以字面量出现的只有两类：`CJK` 正则（否定面「零中文」的针）与 fixture（diff 原文 / summary）。
 *
 * ## 状态隔离（AGENTS「进程级全局状态隔离」）
 *
 * `setLocale` 是模块级可变状态：`beforeEach` 显式 `setLocale('en')`（**承重点**）+
 * `afterEach` 复位 `setLocale('zh')`（纵深防御，**非承重**）。
 * 成对变异探针：M5a 只删 `afterEach` ⇒ 仍绿；M5b 再删 `beforeEach` ⇒「en 正向（承重）」那条
 * 会读到上一条「zh 正向」用例留下的 `zh` ⇒ 必红（读数见执行日志 §二十九）。
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  analyzeApproval,
  analyzeDiff,
  changeNaturesFrom,
  riskRuleText,
} from '../../src/core/approval-insight';
import { RISK_RULES } from '../../src/core/risk-rules';
import { DICTS, setLocale, t } from '../../src/i18n';
import { renderApprovalText } from '../../src/ui/approval-text';

/** CJK 断言范围（与 `tests/i18n/en.test.ts` 的 `assertEnglishLeaf` 同一口径）。 */
const CJK = /[\u4e00-\u9fff]/;

/** 一条会命中 `dangerous-delete` 的纯 ASCII diff（fixture：只取 diff 原文，不含中文）。 */
const DIFF_DELETE = '@@ -1,1 +1,1 @@\n+await fs.rm(dir, { recursive: true });';

beforeEach(() => {
  // 承重：显式钉成 en ——「en 正向（承重）」那条用例**自己不再调 setLocale**
  setLocale('en');
});

afterEach(() => {
  // 纵深防御（非承重）：不指望用例执行顺序，有效性由 beforeEach 承担（AGENTS ⑤）
  setLocale('zh');
});

describe('riskRules 词典组双语护栏（行为层）', () => {
  it('★ en 正向（承重：beforeEach 显式 setLocale("en")）：真链路 why/suggestion/nature 零中文', () => {
    // ⚠️ 这里**故意不调 setLocale** —— 它靠 beforeEach。M5b（删 beforeEach）⇒ 必红。
    const hits = analyzeDiff(DIFF_DELETE, RISK_RULES);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.ruleId).toBe('dangerous-delete');
    // 整句同源：=== 词典 en 里那条
    expect(hits[0]?.why).toBe(DICTS.en.riskRules['dangerous-delete'].why);
    expect(hits[0]?.suggestion).toBe(DICTS.en.riskRules['dangerous-delete'].suggestion);
    expect(hits[0]?.why).not.toMatch(CJK);
    expect(hits[0]?.suggestion).not.toMatch(CJK);
    // 「改动性质」（nature）同源、零中文
    const natures = changeNaturesFrom(hits, RISK_RULES);
    expect(natures).toEqual([DICTS.en.riskRules['dangerous-delete'].nature]);
    expect(natures[0]).not.toMatch(CJK);
    // 全表：15 条 × 3 字段在 en 下都零中文（防「只改了上测试那一条」）
    for (const rule of RISK_RULES) {
      const text = riskRuleText(rule.id);
      expect(text?.nature, `${rule.id} nature`).not.toMatch(CJK);
      expect(text?.why, `${rule.id} why`).not.toMatch(CJK);
      expect(text?.suggestion, `${rule.id} suggestion`).not.toMatch(CJK);
    }
  });

  it('zh 正向（反向自证：同一输入在 zh 下有中文，且 === 词典 zh）', () => {
    setLocale('zh'); // 本用例自己切（M5a：删 afterEach 它仍绿 —— 所以 afterEach 非承重）
    const hits = analyzeDiff(DIFF_DELETE, RISK_RULES);
    expect(hits[0]?.why).toBe(DICTS.zh.riskRules['dangerous-delete'].why);
    expect(hits[0]?.why).toMatch(CJK);
    expect(hits[0]?.suggestion).toMatch(CJK);
    const natures = changeNaturesFrom(hits, RISK_RULES);
    expect(natures).toEqual([DICTS.zh.riskRules['dangerous-delete'].nature]);
    expect(natures[0]).toMatch(CJK);
    // 全表：zh 侧每条三字段都有中文（正向自证，不给「两边都空」的废实现留门）
    for (const rule of RISK_RULES) {
      const text = riskRuleText(rule.id);
      expect(text?.nature, `${rule.id} nature`).toMatch(CJK);
      expect(text?.why, `${rule.id} why`).toMatch(CJK);
      expect(text?.suggestion, `${rule.id} suggestion`).toMatch(CJK);
    }
  });

  it('★ 行为层：en 下真渲染审批卡（analyzeApproval → renderApprovalText）零中文', async () => {
    // 走真分析链路（skipImpact: 不碰文件系统），而不是手写英文 fixture
    const insight = await analyzeApproval(DIFF_DELETE, {
      isTTY: true,
      isCI: false,
      skipImpact: true,
    });
    expect(insight.degraded).toBe(false);
    expect(insight.hits).toHaveLength(1);
    const renderOptions = {
      kind: 'edit' as const,
      summary: 'Edit src/a.ts',
      detail: DIFF_DELETE,
      insight,
      intent: 'modify' as const,
      ruleCount: RISK_RULES.length,
      // 卡片宽度调大：`why` 行走 `clip()`（**截断**不是折行），默认 76 会把整句砍成 `…`
      // ⇒ 整句断言必然假红。这里只要「整句来自词典 en」，截断/折行归既有宽度用例。
      width: 200,
    };
    const text = renderApprovalText(renderOptions);
    expect(text).not.toMatch(CJK);
    // 正向自证：这几行确实来自词典 en 的 why / suggestion / nature（不是「屏幕空了也算零中文」）
    expect(text).toContain(DICTS.en.riskRules['dangerous-delete'].why);
    expect(text).toContain(DICTS.en.riskRules['dangerous-delete'].suggestion);
    expect(text).toContain(DICTS.en.riskRules['dangerous-delete'].nature);
    // 否定面：zh 的规则文案不许出现
    expect(text).not.toContain(DICTS.zh.riskRules['dangerous-delete'].why);
    expect(text).not.toContain(DICTS.zh.riskRules['dangerous-delete'].nature);

    // 反向自证（同一链路、同一输入，只换 locale）：zh 下整卡**有**中文且来自词典 zh
    // —— 否则「en 零中文」可能只是「两边都空」，那是另一个缺陷。
    // ⚠️ 必须**重新 analyze**（不能复用上面那份 insight）：`hits` 的 why/suggestion 是
    // **分析时**取的快照（T3.2 的消费处取值），切 locale 不会回改已生成的 hit ——
    // 复用旧 insight 会渲染出「中文标签 + 英文正文」，那是快照语义（本轮实测踩到）。
    setLocale('zh');
    const zhInsight = await analyzeApproval(DIFF_DELETE, {
      isTTY: true,
      isCI: false,
      skipImpact: true,
    });
    const zhText = renderApprovalText({ ...renderOptions, insight: zhInsight });
    expect(zhText).toMatch(CJK);
    expect(zhText).toContain(DICTS.zh.riskRules['dangerous-delete'].why);
    expect(zhText).toContain(DICTS.zh.riskRules['dangerous-delete'].nature);
  });
});

describe('riskRules 字典契约（键集合 / 非空 / zh≠en）', () => {
  it('15 条规则与词典键一一对应（zh / en 同键集合，多一条少一条都红）', () => {
    const ids = RISK_RULES.map((rule) => rule.id).sort();
    expect(Object.keys(DICTS.zh.riskRules).sort()).toEqual(ids);
    expect(Object.keys(DICTS.en.riskRules).sort()).toEqual(ids);
    // id 不得重复（重复时 keys 比 ids 少 ⇒ 上面 toEqual 已红，这里把口径写明：
    // 判据钉的是「键集合 === 规则 id 集合」，不是条数下限 —— `>= 14` 那样的下限
    // 对 15 条真实数据恒真，等于没钉。）
    expect(new Set(ids).size, 'RISK_RULES 的 id 不得重复').toBe(ids.length);
    expect(ids.length, 'T8 验收基线 ≥14 条').toBeGreaterThanOrEqual(14);
  });

  it('每条三字段非空、zh 与 en 不同（防「en 抄了 zh」或「两边都空」）', () => {
    for (const rule of RISK_RULES) {
      const zh = DICTS.zh.riskRules[rule.id as keyof typeof DICTS.zh.riskRules];
      const en = DICTS.en.riskRules[rule.id as keyof typeof DICTS.en.riskRules];
      expect(zh, `${rule.id} zh 缺条目`).toBeDefined();
      expect(en, `${rule.id} en 缺条目`).toBeDefined();
      for (const field of ['nature', 'why', 'suggestion'] as const) {
        expect(zh[field].trim(), `${rule.id}.${field} zh 为空`).not.toBe('');
        expect(en[field].trim(), `${rule.id}.${field} en 为空`).not.toBe('');
        expect(zh[field], `${rule.id}.${field} zh === en（疑似没翻译）`).not.toBe(en[field]);
      }
    }
  });
});

describe('B1 钉住：category 不进词典（入盘契约，不吃 locale）', () => {
  it('riskRules 词典条目里没有 category 字段（zh / en 都没有）', () => {
    for (const dict of [DICTS.zh.riskRules, DICTS.en.riskRules]) {
      for (const [id, text] of Object.entries(dict)) {
        expect(Object.keys(text as object).sort(), `${id} 的字段集合`).toEqual([
          'nature',
          'suggestion',
          'why',
        ]);
      }
    }
  });

  it('en 下 rule.category / hit.category 仍是中文稳定值（reflections.jsonl 的 categories 来源）', () => {
    // beforeEach 已把 locale 钉成 en：此刻 rule.category 若跟着 locale 走 ⇒ 这里必红
    expect(t().riskRules).toBe(DICTS.en.riskRules);
    for (const rule of RISK_RULES) {
      expect(rule.category, `${rule.id} category 不是中文稳定值`).toMatch(CJK);
    }
    // 写盘链的**上游取值**：App.tsx 的 `categories: hits.map((hit) => hit.category)` 读的是 hit.category，
    // 故这里钉的是 hit 上的那一份（不是「字典里还有一份中文」就算数）
    const hits = analyzeDiff(DIFF_DELETE, RISK_RULES);
    expect(hits[0]?.category).toBe(
      RISK_RULES.find((rule) => rule.id === 'dangerous-delete')?.category,
    );
    expect(hits[0]?.category).toMatch(CJK);
  });

  it('riskRuleText 未知 id ⇒ undefined（调用处兜底：nature 落 category、why/suggestion 落空串）', () => {
    expect(riskRuleText('no-such-rule')).toBeUndefined();
    const hits = analyzeDiff(DIFF_DELETE, RISK_RULES).map((hit) => ({
      ...hit,
      ruleId: 'no-such-rule',
    }));
    expect(changeNaturesFrom(hits, RISK_RULES)).toEqual([hits[0]?.category]);
  });
});
