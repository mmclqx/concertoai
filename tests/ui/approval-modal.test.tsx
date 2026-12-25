/**
 * 审批框 Ink 渲染测试（v5.0 T9.2；v5.7 T3.2 改同源断言 + 双语护栏）。
 *
 * 分工：**文案分支全部在 `approval-text.test.ts` 用纯函数覆盖**（不需要 Ink）；
 * 本文件只验「Ink 把字符串正确摆上去」——七区块可见、三档着色、`[v]`/`[?]` 切换、
 * 以及 7 个场景端到端不崩（对应验收：high / medium / low / 无命中 / 超时 / 跳过 / 空洞察）。
 *
 * ## v5.7 T3.2：断言同源（`t()` / `fmt()`）+ 双语护栏
 *
 * 期望值一律 `t().approval.*` + `fmt()` 拼出**整行**（不再把产品文案抄进断言，v5.4 候选 3 的 A 类纪律）；
 * 长句会被卡片宽度截断（`focusLabel` 等）⇒ 用模板前缀 `tplHead()` 当针，仍不抄产品词。
 * 双语护栏（文件末尾 describe）**真渲染 `<ApprovalModal>`**、断言 en 屏上整行 === `DICTS.en.approval.*`。
 * 仍以字面量出现的只有两类，在此写明：
 * - **fixture**（diff 原文、summary、样本命中里的 `why`/`category`）；
 * - **文案纪律否定面**（`危险` / `0 个引用` / `无影响` / `approvalInsight`——这些是「不许出现在屏上 / 配置键名」的针，
 *   不是产品文案；先例 `tests/ui/role-labels-i18n.test.tsx`）。
 *
 * 状态隔离（AGENTS「进程级全局状态隔离」）：`setLocale` 是模块级可变状态 ⇒
 * `beforeEach` 显式 `setLocale('zh')`（**承重点**）+ `afterEach` 复位（纵深防御，非承重）。
 * 成对变异探针：M5a 只删 `afterEach` ⇒ 仍绿；M5b 再删 `beforeEach` ⇒ 上一条 en 用例把
 * locale 留在 en ⇒「zh 正向」用例必红。
 */

import { render } from 'ink-testing-library';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { ApprovalInsight } from '../../src/core/approval-insight';
import { emptyImpact } from '../../src/core/approval-insight';
import { IMPACT_LIMITS } from '../../src/core/impact-scan';
import type { RiskHit } from '../../src/core/risk-rules';
import { RISK_RULES } from '../../src/core/risk-rules';
import { DICTS, fmt, setLocale, t } from '../../src/i18n';
import type { ApprovalModalProps } from '../../src/ui/modals';
import { ApprovalModal, EditConfirm, ShellConfirm } from '../../src/ui/modals';

/** 当前语言的 `approval` 字典组（断言同源：期望值不抄产品文案）。 */
const A = () => t().approval;

/** 模板里第一个 `{占位符}` 之前的固定前缀（被宽度截断的长行 / 否定面针用，不抄产品词）。 */
function tplHead(tpl: string): string {
  const i = tpl.indexOf('{');
  return i < 0 ? tpl : tpl.slice(0, i).trim();
}

beforeEach(() => {
  // 承重：显式把全局 locale 钉成 zh（M5b 探针删掉这一行 ⇒「zh 正向」用例必红）
  setLocale('zh');
});

afterEach(() => {
  // 纵深防御（非承重）：不指望用例执行顺序，但有效性由 beforeEach 承担（AGENTS ⑤）
  setLocale('zh');
});

/**
 * 某条规则的 zh 文案（v5.8 M3 T3.3 同源：fixture 读词典，不抄产品词）。
 * `category` 不在词典里（B1：入盘的中文稳定值）。
 */
const zhRule = (id: keyof typeof DICTS.zh.riskRules) => DICTS.zh.riskRules[id];

/** 某条规则的 `category`（不在词典里 —— B1：入盘的中文稳定值，读规则表本身）。 */
const ruleCategory = (id: string): string =>
  RISK_RULES.find((rule) => rule.id === id)?.category ?? '';

/** 一条命中。 */
function hit(overrides: Partial<RiskHit> = {}): RiskHit {
  return {
    ruleId: 'network-timeout',
    category: '网络请求/超时', // B1：category 不进词典
    level: 'medium',
    side: 'added',
    line: '+  setTimeout(() => ctrl.abort(), 10000);',
    diffLineIndex: 3,
    why: zhRule('network-timeout').why,
    suggestion: zhRule('network-timeout').suggestion,
    ...overrides,
  };
}

/** 一份洞察。 */
function insight(overrides: Partial<ApprovalInsight> = {}): ApprovalInsight {
  const hits = overrides.hits ?? [hit()];
  return {
    level: hits.some((h) => h.level === 'high') ? 'high' : hits.length > 0 ? 'medium' : 'low',
    changeNatures: hits.length > 0 ? [hits[0]?.category ?? '改动'] : [],
    hits,
    focusLines: hits.length > 0 ? [hits[0]?.diffLineIndex ?? 0] : [],
    impact: {
      ...emptyImpact('ok'),
      referenceCount: 4,
      topPaths: ['src/auth/login.ts', 'src/pay/p.ts'],
      scannedCount: 100,
    },
    degraded: false,
    elapsedMs: 6,
    ...overrides,
  };
}

const DETAIL = [
  '@@ -40,4 +40,5 @@',
  ' const ctrl = new AbortController();',
  '-  setTimeout(() => ctrl.abort(), 5000);',
  '+  setTimeout(() => ctrl.abort(), 10000);',
  ' });',
].join('\n');

/** 渲染并返回首帧文本。 */
function frame(element: React.ReactElement): string {
  const { lastFrame, unmount } = render(element);
  const text = lastFrame() ?? '';
  unmount();
  return text;
}

describe('ApprovalModal 七区块（rich）', () => {
  it('high：标题/改动性质/影响面/风险点/关注行/diff/按键全部可见', () => {
    const text = frame(
      <ApprovalModal
        kind="edit"
        summary="编辑 src/api/fetch.ts"
        detail={DETAIL}
        intent="modify"
        insight={insight({
          hits: [
            hit({
              ruleId: 'dangerous-delete',
              category: ruleCategory('dangerous-delete'),
              level: 'high',
              // 同源（T3.3）：why 读词典 zh
              why: zhRule('dangerous-delete').why,
            }),
          ],
        })}
        ruleCount={RISK_RULES.length}
      />,
    );
    expect(text).toContain(A().levelTitle.high);
    expect(text).toContain(A().intentLabel);
    expect(text).toContain(A().natureLabel);
    expect(text).toContain(A().impactLabel);
    expect(text).toContain(A().riskLabel);
    // 关注行是长句、会被卡片宽度截断 ⇒ 用模板前缀当针（仍不抄产品词）
    expect(text).toContain(tplHead(A().focusLabel));
    expect(text).toContain('+  setTimeout(() => ctrl.abort(), 10000);'); // fixture：diff 原文
    expect(text).toContain(A().keyApprove);
    expect(text).toContain(A().keyReject);
  });

  it('medium：标题为「中风险审批」，全文无「危险」', () => {
    const text = frame(
      <ApprovalModal kind="edit" summary="编辑 t.test.ts" detail={DETAIL} insight={insight()} />,
    );
    expect(text).toContain(A().levelTitle.medium);
    // 文案纪律否定面：`危险` 是不许出现在屏上的话（不是产品文案，保留字面量）
    expect(text).not.toContain('危险');
    expect(text).toContain(A().attentionLabel);
  });

  it('low：绿色 ✅ 低风险 + 「未检测到已知风险模式」，不出现高风险字样', () => {
    const text = frame(
      <ApprovalModal
        kind="edit"
        summary="编辑 src/a.ts"
        detail={DETAIL}
        insight={insight({ hits: [], level: 'low', changeNatures: [], focusLines: [] })}
      />,
    );
    expect(text).toContain(A().levelTitle.low);
    // 未命中提示带 {count} 占位符：缺省取内置规则表规模 ⇒ 用 RISK_RULES.length 拼整行
    expect(text).toContain(fmt(A().noRiskPattern, { count: RISK_RULES.length }));
    expect(text).not.toContain(A().levelTitle.high);
  });

  it('影响面超时：显示「影响面未分析（超时 300ms）」，不显示 0 引用', () => {
    const text = frame(
      <ApprovalModal
        kind="edit"
        summary="编辑 src/a.ts"
        detail={DETAIL}
        insight={insight({ impact: { ...emptyImpact('timeout'), elapsedMs: 300 } })}
      />,
    );
    // 超时文案的毫秒数来自 IMPACT_LIMITS（不是 fixture 里那个 elapsedMs）⇒ 同源取值拼整行
    expect(text).toContain(fmt(A().impactTimeout, { ms: IMPACT_LIMITS.timeoutMs }));
    // 文案纪律否定面：`0 个引用` / `无影响` 是不许在未分析时出现的话（不是产品文案，保留字面量）
    expect(text).not.toContain('0 个引用');
    expect(text).not.toContain('无影响');
  });

  it('影响面跳过（项目过大）：如实说明，不冒充「无影响」', () => {
    const text = frame(
      <ApprovalModal
        kind="edit"
        summary="编辑 src/a.ts"
        detail={DETAIL}
        insight={insight({ impact: emptyImpact('skipped') })}
      />,
    );
    expect(text).toContain(fmt(A().impactSkipped, { maxFiles: IMPACT_LIMITS.maxFiles }));
    // 文案纪律否定面（同上）
    expect(text).not.toContain('无影响');
  });

  it('空洞察（分析失败/shell）：自动 plain，仍可审批（G2）', () => {
    const summary = '编辑 src/a.ts';
    const text = frame(
      <ApprovalModal kind="edit" summary={summary} detail={DETAIL} insight={null} />,
    );
    // plain = 「标题: 摘要」原文（v4.1.1 形态）——标题与按键都取字典模板
    expect(text).toContain(`${A().editTitle}: ${summary}`);
    expect(text).toContain(`${A().confirm} / ${A().reject}`);
    // plain 不出现 rich 区块
    expect(text).not.toContain(A().impactLabel);
    expect(text).not.toContain(A().attentionLabel);
  });

  it('降级原因 error 等同空洞察（plain）', () => {
    const text = frame(
      <ApprovalModal
        kind="edit"
        summary="编辑 src/a.ts"
        detail={DETAIL}
        insight={insight({ degraded: true, degradeReason: 'error' })}
      />,
    );
    expect(text).toContain(A().confirm);
    expect(text).not.toContain(A().levelTitle.medium);
  });

  it('shell 命令：显示命令文本，影响面显示「不适用」', () => {
    const text = frame(
      <ApprovalModal
        kind="shell"
        summary="执行命令: rm -rf build"
        detail={'rm -rf build'}
        impactApplies={false}
        insight={insight({
          hits: [
            hit({
              ruleId: 'dangerous-delete',
              category: ruleCategory('dangerous-delete'),
              level: 'high',
              // 同源（T3.3）：why 读词典 zh
              why: zhRule('dangerous-delete').why,
            }),
          ],
          impact: emptyImpact('skipped'),
        })}
      />,
    );
    expect(text).toContain('rm -rf build'); // fixture：命令原文
    expect(text).toContain(A().impactNotApplicable);
    expect(text).not.toContain(fmt(A().impactSkipped, { maxFiles: IMPACT_LIMITS.maxFiles }));
  });
});

describe('ApprovalModal 展示态切换', () => {
  it('[v] 展开后 diff 行数明显增加，按键变为「收起 diff」', () => {
    const long = [
      '@@ -1,30 +1,30 @@',
      ...Array.from({ length: 30 }, (_, i) => `+line ${i + 1}`),
    ].join('\n');
    const collapsed = frame(
      <ApprovalModal kind="edit" summary="编辑 a.ts" detail={long} insight={insight()} />,
    );
    const expanded = frame(
      <ApprovalModal kind="edit" summary="编辑 a.ts" detail={long} insight={insight()} fullDiff />,
    );
    expect(expanded.split('\n').length).toBeGreaterThan(collapsed.split('\n').length);
    expect(collapsed).toContain(A().keyExpand);
    expect(expanded).toContain(A().keyCollapse);
  });

  it('[?] 展开内联说明（含关闭方式，不跳外链）', () => {
    const text = frame(
      <ApprovalModal
        kind="edit"
        summary="编辑 a.ts"
        detail={DETAIL}
        insight={insight()}
        showHelp
      />,
    );
    expect(text).toContain(A().helpTitle);
    // `approvalInsight` 是 config 键名（ASCII，不是产品文案）——说明里必须告诉用户怎么关
    expect(text).toContain('approvalInsight');
    expect(text).toContain(A().keyHelpClose);
    expect(text).not.toMatch(/https?:\/\//);
  });

  it('focusLines 行尾打 ⚠️（Ink 渲染也不丢标记）', () => {
    const text = frame(
      <ApprovalModal kind="edit" summary="编辑 a.ts" detail={DETAIL} insight={insight()} />,
    );
    expect(text).toContain(A().diffFocusMark);
  });
});

describe('兼容旧调用（EditConfirm / ShellConfirm）', () => {
  it('EditConfirm 不带 insight 时渲染 v4.1.1 三行', () => {
    const text = frame(
      <EditConfirm summary="编辑文件 a.txt" detail={'@@ -1,1 +1,1 @@\n-old\n+new'} />,
    );
    expect(text).toContain(A().editTitle);
    expect(text).toContain('-old'); // fixture：diff 原文
    expect(text).toContain('+new');
    expect(text).toContain(A().confirm);
  });

  it('ShellConfirm 显示命令与按键提示', () => {
    const text = frame(<ShellConfirm summary="执行命令: npm test" detail="npm test" />);
    expect(text).toContain(A().shellTitle);
    expect(text).toContain('npm test'); // fixture：命令原文
    expect(text).toContain(A().reject);
  });
});

describe('双语护栏（T3.2）：ApprovalModal 文案同源 + 真渲染 en 整行', () => {
  /** 一份「全英文 fixture」的 en 渲染输入（避免 fixture 中文混进 en 框干扰断言）。 */
  function enProps(): ApprovalModalProps {
    return {
      kind: 'edit',
      summary: 'Edit src/a.ts',
      detail: DETAIL,
      intent: 'modify',
      insight: insight({
        hits: [hit({ category: 'net', why: 'why-text', suggestion: 'check it', level: 'high' })],
      }),
      ruleCount: RISK_RULES.length,
    };
  }

  it('★ en 正向：真渲染 <ApprovalModal>（high rich），屏上整行 === 字典 en 模板', () => {
    setLocale('en');
    const props = enProps();
    const text = frame(<ApprovalModal {...props} />);
    const en = DICTS.en.approval;
    // 逐行同源：整行 === 英文模板拼出来的那一行（不是「含英文字母」）
    expect(text).toContain(`${en.levelTitle.high} · ${props.summary}`);
    expect(text).toContain(`${en.intentLabel}${en.intent.modify}`);
    expect(text).toContain(`${en.natureLabel}net`);
    // 影响面路径的分隔符（`、`）在 src/ui/approval-text.ts 里仍是硬编码（T3.2 不动 src/）
    expect(text).toContain(
      `${en.impactLabel}${fmt(en.impactOk, { count: 4, paths: 'login.ts、p.ts' })}`,
    );
    expect(text).toContain(en.riskLabel);
    expect(text).toContain(fmt(en.focusLabel, { line: 41, why: 'check it' }));
    expect(text).toContain([en.keyApprove, en.keyReject, en.keyExpand, en.keyHelp].join('  '));
    // 否定面：zh 模板不许再出现（免得「中英都命中」也算绿）
    expect(text).not.toContain(DICTS.zh.approval.levelTitle.high);
    expect(text).not.toContain(DICTS.zh.approval.keyApprove);
    expect(text).not.toContain(DICTS.zh.approval.riskLabel);
  });

  it("zh 正向（承重：beforeEach 显式 setLocale('zh')）：同输入整行 === 字典 zh 模板", () => {
    // ⚠️ 这里**故意不自己调 setLocale('zh')**——它靠 beforeEach 复位。
    // 成对探针：M5a（只删 afterEach）⇒ 本用例仍绿（afterEach 非承重）；
    // M5b（再删 beforeEach）⇒ 上一条 en 用例把 locale 留在 en ⇒ 本用例必红。
    const props = enProps();
    const text = frame(<ApprovalModal {...props} />);
    const zh = DICTS.zh.approval;
    expect(text).toContain(`${zh.levelTitle.high} · ${props.summary}`);
    expect(text).toContain(`${zh.intentLabel}${zh.intent.modify}`);
    expect(text).toContain(`${zh.natureLabel}net`);
    expect(text).toContain(zh.riskLabel);
    expect(text).toContain(fmt(zh.focusLabel, { line: 41, why: 'check it' }));
    expect(text).toContain([zh.keyApprove, zh.keyReject, zh.keyExpand, zh.keyHelp].join('  '));
  });

  it('字典契约：approval 组（含嵌套 levelTitle/action/intent）zh/en 同键、非空、不同（豁免 diffFocusMark）、占位符一致', () => {
    const flat = (o: unknown, prefix = ''): Record<string, string> =>
      Object.entries(o as Record<string, unknown>).reduce<Record<string, string>>((acc, [k, v]) => {
        if (typeof v === 'string') {
          acc[`${prefix}${k}`] = v;
        } else {
          Object.assign(acc, flat(v, `${prefix}${k}.`));
        }
        return acc;
      }, {});
    const zh = flat(DICTS.zh.approval);
    const en = flat(DICTS.en.approval);
    const keys = Object.keys(zh);
    // 先钉键集合一致（含嵌套）：少一个键在运行时就是 undefined 文案
    expect(Object.keys(en).sort()).toEqual(keys.slice().sort());
    expect(keys.length).toBeGreaterThanOrEqual(51);
    // 有意同形的键：`⚠️` 标记是符号不是语言（必须写明理由，不许默默放过）
    const INTENTIONALLY_SAME = ['diffFocusMark'];
    expect(keys.filter((k) => (zh[k] ?? '').trim() === '' || (en[k] ?? '').trim() === '')).toEqual(
      [],
    );
    expect(keys.filter((k) => !INTENTIONALLY_SAME.includes(k) && zh[k] === en[k])).toEqual([]);
    const placeholders = (s: string): string[] =>
      [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
    expect(
      keys.filter(
        (k) => placeholders(zh[k] ?? '').join(',') !== placeholders(en[k] ?? '').join(','),
      ),
    ).toEqual([]);
    // 正例自证：占位符抽取真的在工作（否则「没有不一致」恒真）
    expect(placeholders(zh.focusLabel ?? '')).toEqual(['line', 'why']);
  });
});
