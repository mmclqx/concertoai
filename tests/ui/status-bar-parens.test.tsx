/**
 * v5.6 候选 3 ②：状态条括号的**形态由语言决定**，不再硬编码全角。
 *
 * ## 抓的 bug（真机 PTY 实测过）
 *
 * en 屏上读到 `Cost: ¥0.0000（off-peak hours）` —— 英文句子里夹一对**全角**括号。
 * 三处全角（:60 真实标记 / :63 档位 / :71 缓存金额）都是组件里直接写死的 `（…）`。
 *
 * ## 修法与判据
 *
 * 三处统一走 `t().status.paren`（zh 全角 / en 半角）⇒ 组件代码里**一个全角括号都不剩**。
 * 判据是结构断言 + 同源拼：
 *   · en：屏上一个全角括号都没有（`（`/`）` 计数 = 0），三处内文都套在半角括号里；
 *   · zh：三处仍是全角（中文本该全角），且同样走同一条模板。
 * 期望值一律 `fmt(t().status.paren, { inner: … })` 拼 —— 不抄字面量，
 * 产品改措辞不假红，而「哪一处漏走模板」会真红。
 *
 * ## 变异探针（已实测）
 *
 * 把任一处改回 `` `（${…}）` `` ⇒ en 用例的全角计数从 0 变 1、同源整段对不上 ⇒ 红。
 *
 * ## 隔离
 *
 * `setLocale` 是模块级可变状态：每条用例自己先设，`beforeEach` 再兜一层（承重的是这两处，
 * `afterEach` 只是纵深防御——AGENTS ⑤）。纯渲染，不碰真实 home。
 */
import { render } from 'ink-testing-library';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { fmt, setLocale, t } from '../../src/i18n';
import { tierLabel } from '../../src/i18n';
import { StatusBar } from '../../src/ui/StatusBar';

const countOf = (haystack: string, needle: string): number => haystack.split(needle).length - 1;

/**
 * 把 Ink 的**折行**还原成单行（`\n` → 空格）。
 *
 * ⚠️ 这条是踩出来的，不是预防性写法：`ink-testing-library` 的 `stdout.columns` **写死 100**，
 * en 状态条超过 100 列 ⇒ `(off-peak hours)` 被折成 `(off-peak\nhours)`，
 * 「整段同源」断言于是红在**尺子**上而不是产品上（实现其实是对的：全角计数确实是 0）。
 * Ink 在空格处折行时把那个空格换成了 `\n`，所以 `\n` → 空格能精确还原。
 *
 * 为什么保留「整段同源」而不是只数括号：只数括号证明不了**哪一处**走了模板
 * ——三处都漏走、改成全角也行，只要计数一致；整段同源才钉住「这一处用的是这条模板」。
 */
const flat = (frame: string): string => frame.replace(/\r?\n/g, ' ');

/** 三处括号全开：真实标记 + 档位 + 缓存命中行，一屏覆盖所有拼接点。 */
const renderAllParenSites = () =>
  render(
    <StatusBar
      model="deepseek-v4-flash"
      inputTokens={100}
      outputTokens={50}
      cost={0.0012}
      isReal
      priceTier="offpeak"
      cacheHitTokens={500}
      cacheHitCost={0.0001}
    />,
  );

beforeEach(() => {
  setLocale('zh');
});

afterEach(() => {
  setLocale('zh');
});

describe('StatusBar 括号形态随语言（v5.6 候选 3 ②）', () => {
  it('★ en：屏上一个全角括号都没有（回归 `Cost: ¥0.0000（off-peak hours）`）', () => {
    setLocale('en');
    const app = renderAllParenSites();
    const frame = app.lastFrame() ?? '';
    app.unmount();

    expect(countOf(frame, '（')).toBe(0);
    expect(countOf(frame, '）')).toBe(0);
    // 半角括号必须**正好 3 对**（三处拼接点各一），折行不影响单字符计数
    expect(countOf(frame, '(')).toBe(3);
    expect(countOf(frame, ')')).toBe(3);
    // 三处内文必须都套在（en 的）模板括号里 —— 少走一处的实现会在这里红
    const one = flat(frame);
    expect(one).toContain(fmt(t().status.paren, { inner: t().status.real }));
    expect(one).toContain(fmt(t().status.paren, { inner: tierLabel('offpeak') }));
    expect(one).toContain(
      fmt(t().status.paren, {
        inner: fmt(t().status.cacheHitApprox, { cost: '0.0001' }),
      }),
    );
  });

  it('zh：三处仍是全角（中文本该全角），且同样走同一条模板', () => {
    setLocale('zh');
    const app = renderAllParenSites();
    const frame = app.lastFrame() ?? '';
    app.unmount();

    expect(countOf(frame, '（')).toBe(3);
    expect(countOf(frame, '）')).toBe(3);
    expect(frame).toContain(fmt(t().status.paren, { inner: t().status.real }));
    expect(frame).toContain(fmt(t().status.paren, { inner: tierLabel('offpeak') }));
    expect(frame).toContain(
      fmt(t().status.paren, {
        inner: fmt(t().status.cacheHitApprox, { cost: '0.0001' }),
      }),
    );
  });

  it('模板契约：同一 inner，zh 全角 / en 半角（形态来自词典而非组件）', () => {
    setLocale('zh');
    expect(fmt(t().status.paren, { inner: 'X' })).toBe('（X）');
    setLocale('en');
    expect(fmt(t().status.paren, { inner: 'X' })).toBe(' (X)');
  });

  it('探针通电：这把「数全角括号」的尺子能抓到硬编码写法（防恒 0 假绿）', () => {
    // 旧实现的等价物：组件里直接拼全角
    const legacy = `（${'off-peak hours'}）`;
    expect(countOf(legacy, '（')).toBe(1);
    expect(countOf(legacy, '）')).toBe(1);
    // 新实现两个 locale 各是 0 / 1（en / zh），不会是恒 0
    setLocale('en');
    expect(countOf(fmt(t().status.paren, { inner: 'X' }), '（')).toBe(0);
    setLocale('zh');
    expect(countOf(fmt(t().status.paren, { inner: 'X' }), '（')).toBe(1);
  });
});
