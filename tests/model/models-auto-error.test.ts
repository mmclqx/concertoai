/**
 * v5.6 候选 2 ②a：`auto` 走到计价时必须报**「未展开」**，不是「未知模型」。
 *
 * ## 为什么这句文案值得单独一组用例
 *
 * 两种错在屏幕上一模一样，责任方却相反：
 *   · `未知模型: gpt-9`  ⇒ 用户把模型名写错了，该让他改配置；
 *   · `未知模型: auto`   ⇒ **我们的入口漏了展开**，用户什么都没做错。
 * 实测改前 `costFor('auto',…)` / `cacheHitCostFor('auto',…)` 报的就是
 * `未知模型: auto` —— 它把人引向「我是不是配错了」，而真相是产品缺陷。
 *
 * ## 为什么用 `code` 而不是只比文案
 *
 * `code = 'AUTO_NOT_EXPANDED'` 与语言无关：UI 层（②b）据此显示**本地化**的
 * 「成本不可用」，不必去匹配中文/英文句子。断言 `code` 也让这条用例不会
 * 因为改文案而假红（本项目已栽过「断言绑字面量」的坑）。
 *
 * ## 阶梯自证（AGENTS「度量类实现必须有否定面」同精神）
 *
 * 已知模型 ⇒ 不抛；`auto` ⇒ 抛 **AutoNotExpandedError**；未知模型 ⇒ 抛**普通 Error**
 * 且文案含「未知模型」。三种输入三种结果，任何「恒抛」「永不抛」「一律同上」的
 * 废实现都过不了。
 */

import { describe, expect, it } from 'vitest';

import { AUTO_MODEL } from '../../src/model/auto';
import {
  AutoNotExpandedError,
  cacheHitCostFor,
  costFor,
  getDefaultModel,
  priceFor,
} from '../../src/model/models';

describe('②a：auto 走到计价 ⇒ 报「未展开」（内部错误），不报「未知模型」', () => {
  it('priceFor(auto) 抛 AutoNotExpandedError，code = AUTO_NOT_EXPANDED', () => {
    expect(() => priceFor(AUTO_MODEL, 'peak')).toThrow(AutoNotExpandedError);
    try {
      priceFor(AUTO_MODEL, 'peak');
    } catch (err) {
      const e = err as AutoNotExpandedError;
      expect(e.code).toBe('AUTO_NOT_EXPANDED');
      expect(e.name).toBe('AutoNotExpandedError');
    }
  });

  it('文案说清「未展开 / 不是配置问题」，且**不再**出现「未知模型」', () => {
    let message = '';
    try {
      priceFor(AUTO_MODEL, 'offpeak');
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toContain('未展开');
    // 这两条是 ②a 的全部价值：不把责任推给用户
    expect(message).toContain('不是配置问题');
    expect(message).not.toContain('未知模型');
    // 不许甩堆栈（AGENTS「失败提示三问」：错在哪 / 正确的东西长什么样 / 下一步做什么）
    expect(message).not.toContain('at async');
  });

  it('★ 同值护栏：models.ts 里内联比较的字符串必须与 `AUTO_MODEL` 一致', () => {
    // `models.ts` 不能 import `AUTO_MODEL`（auto.ts 已 import 它，反向会成环），
    // 所以那边内联写了 'auto'。这条用例就是那条内联比较的**同值保险**：
    // 谁把 AUTO_MODEL 改成别的值，这里立刻红，逼着同步。
    expect(AUTO_MODEL).toBe('auto');
    expect(() => priceFor(AUTO_MODEL.toUpperCase(), 'peak')).toThrow(AutoNotExpandedError);
    expect(() => priceFor(` ${AUTO_MODEL} `, 'peak')).toThrow(AutoNotExpandedError);
  });

  it('costFor / cacheHitCostFor 也抛同一类型（它们内部都走 priceFor）', () => {
    expect(() => costFor(AUTO_MODEL, 100, 100)).toThrow(AutoNotExpandedError);
    expect(() => cacheHitCostFor(AUTO_MODEL, 100)).toThrow(AutoNotExpandedError);
  });

  it('**否定面（阶梯）**：已知模型不抛；未知模型抛普通 Error 且文案含「未知模型」', () => {
    const known = getDefaultModel().id;
    expect(() => priceFor(known, 'peak')).not.toThrow();

    let err: Error | undefined;
    try {
      priceFor('gpt-9-not-exist', 'peak');
    } catch (e) {
      err = e as Error;
    }
    expect(err).toBeDefined();
    // 关键区分：用户写错模型名时**不许**被说成「未展开」（反向误导同样有害）
    expect(err?.message).toContain('未知模型');
    expect(err?.message).not.toContain('未展开');
    expect(err instanceof AutoNotExpandedError).toBe(false);
  });
});
