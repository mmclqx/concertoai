/**
 * v5.6 候选 3 ①：成本金额的**货币单位只能出现一次**。
 *
 * ## 抓的 bug（真机 PTY 实测过）
 *
 * en 屏上读到 `Cost: ¥0.0000¥（off-peak hours）` —— `¥` 出现了两次。
 * 成因**不是重复渲染**，而是「模板本来就带一个 + 代码又拼一个」：
 * `StatusBar.tsx:61` 写成 `` `¥${cost.toFixed(4)}${t().status.yuan}` ``，
 * 而 `yuan` 本身也是货币单位（zh=`'元'` ⇒ `¥0.0000元`、en=`'¥'` ⇒ `¥0.0000¥`）。
 *
 * ## 判据为什么是「数 ¥ 的个数」，而不是比对文案
 *
 * 这是**结构断言**：「单位说了两遍」就红，不关心用的是 `元` 还是 `¥`、措辞怎么改。
 * 期望值侧一律用 `t().status.costValue` + `fmt()` **同源拼**（v5.4 候选 3 的 A 类纪律：
 * 不把产品文案抄成字面量），因此产品改文案时这里不假红，而**多拼一个单位会真红**。
 *
 * ## 变异探针（AGENTS「度量/判定类必须有否定面」）
 *
 * 把 `StatusBar` 改回 `` `¥${cost.toFixed(4)}${t().status.yuan}` `` 并把 `yuan` 键加回：
 * 本文件 en / zh 两条用例都必须红（`¥` 计数 1 → 2）。已实测。
 *
 * ## 隔离（AGENTS「进程级全局状态隔离」）
 *
 * `setLocale` 是模块级可变状态 ⇒ 每条用例**自己**先 `setLocale`，`beforeEach` 再兜一层。
 * 承重的是**用例内那次显式设置 + beforeEach**；`afterEach` 只是纵深防御
 * （AGENTS ⑤ 已记：`afterEach` 非承重，不许拿「加了它且全绿」当复位已验证）。
 * 本文件不碰真实 home（纯渲染，无磁盘写入）。
 */
import { render } from 'ink-testing-library';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { fmt, setLocale, t } from '../../src/i18n';
import { StatusBar } from '../../src/ui/StatusBar';

/** 子串出现次数（结构判据用，不依赖正则转义）。 */
const countOf = (haystack: string, needle: string): number => haystack.split(needle).length - 1;

beforeEach(() => {
  setLocale('zh');
});

afterEach(() => {
  setLocale('zh');
});

describe('StatusBar 成本金额：货币单位只出现一次（v5.6 候选 3 ①）', () => {
  it('★ en：屏上 ¥ 恰好 1 个（回归 `¥0.0000¥`）', () => {
    setLocale('en');
    const app = render(
      <StatusBar model="deepseek-v4-flash" inputTokens={100} outputTokens={50} cost={0.0012} />,
    );
    const frame = app.lastFrame() ?? '';
    app.unmount();

    // 关键回归：旧写法在这里是 2（`¥0.0012¥`）
    expect(countOf(frame, '¥')).toBe(1);
    // 同源整段：屏幕上的金额就是模板渲染出来的那一段
    expect(frame).toContain(fmt(t().status.costValue, { cost: '0.0012' }));
  });

  it('★ zh：屏上 ¥ 恰好 1 个，且不再追加「元」后缀（回归 `¥0.0000元`）', () => {
    setLocale('zh');
    const app = render(
      <StatusBar model="deepseek-v4-flash" inputTokens={100} outputTokens={50} cost={0.0012} />,
    );
    const frame = app.lastFrame() ?? '';
    app.unmount();

    expect(countOf(frame, '¥')).toBe(1);
    expect(frame).toContain(fmt(t().status.costValue, { cost: '0.0012' }));
    // `元` 在状态条里只可能来自那个被删掉的 `yuan` 键
    expect(frame).not.toContain('元');
  });

  it('模板契约：给定 cost，渲染结果恰好是 ¥<cost>（不多不少）', () => {
    for (const locale of ['zh', 'en'] as const) {
      setLocale(locale);
      expect(fmt(t().status.costValue, { cost: '1.2345' })).toBe('¥1.2345');
    }
  });

  it('探针通电：这把「数 ¥」的尺子能抓到旧写法（否则上面的 1 可能就是恒 1 假绿）', () => {
    // 旧实现的等价物：模板/硬编码前缀 + `yuan` 后缀
    const legacyZh = `¥${(0.0012).toFixed(4)}元`;
    const legacyEn = `¥${(0.0012).toFixed(4)}¥`;
    expect(countOf(legacyZh, '¥')).toBe(1); // zh 旧写法 ¥ 也只有一个，所以 zh 侧靠「元」判
    expect(legacyZh).toContain('元');
    expect(countOf(legacyEn, '¥')).toBe(2); // en 旧写法才是 ¥ 计数判据真正咬的地方
    // 新写法的两个 locale 都必须是 1
    for (const locale of ['zh', 'en'] as const) {
      setLocale(locale);
      expect(countOf(fmt(t().status.costValue, { cost: '0.0012' }), '¥')).toBe(1);
    }
  });
});
