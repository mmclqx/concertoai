/**
 * v5.6 候选 2 层 2：`maybeSwitchModel` 必须**先展开 `auto`，再决策**。
 *
 * ## 为什么不是「顺手加一句」
 *
 * `currentModel` 一旦是字符串 `'auto'`，它会同时污染两件事：决策输入，以及
 * 「保持主模型 X」这句**用户可见文案**的取值。实测原文（未修时）：
 *
 *   [高峰 strategy=ask]    model=auto  提示「…保持主模型 auto」
 *   [高峰 strategy=ignore] model=auto  提示「…保持主模型 auto」
 *
 * 而**不存在叫 auto 的模型**。这违反 `common.ts` 的前提「模型值不能静默替换，
 * 否则用户不知道自己在为谁付费」——不展开是同一个错的镜像：用户以为自己在用一个
 * 不存在的东西。
 *
 * ## 与「绝不无监督自动升级」正交（用户要求把这条写进方案）
 *
 * `auto → flash` 是**静态预设展开**（每次一样、无花钱放大）；高峰切换是**用户显式配置
 * 的策略**；真正的升级仍只由 `/model <id>` 确认。三件事互不替代，故展开在前不破坏
 * 「不自动升级」的承诺。`strategy=switch` 仍照原样切到 ollama（本文件有用例钉住）。
 */

import { describe, expect, it } from 'vitest';

import { maybeSwitchModel } from '../../src/core/model-switcher';
import { getDefaultModel, getModel } from '../../src/model/models';

/** 默认档 id 从产品同源取（不写死 `deepseek-v4-flash`：换默认档时用例不该假红）。 */
const AUTO_START = getDefaultModel().id;

/** 周一 10:00 = 工作日高峰；周一 20:00 = 工作日非高峰（与既有用例同口径）。 */
const PEAK = new Date(2026, 7, 3, 10, 0);
const OFF_PEAK = new Date(2026, 7, 3, 20, 0);
const OLLAMA = 'qwen3.6:27b-q4_K_M';

function configOf(patch: Record<string, unknown>) {
  return {
    schemaVersion: 2,
    defaultModel: 'auto',
    ollamaModel: OLLAMA,
    ollamaBaseUrl: 'http://localhost:11434/v1',
    ...patch,
  } as never;
}

function capture() {
  const logs: string[] = [];
  return { logs, log: (m: string) => logs.push(m) };
}

describe('层 2：maybeSwitchModel 先展开 auto 再决策', () => {
  it('★ 高峰 + ask（非交互）⇒ 生效模型是具体 id，文案**不含** auto', async () => {
    const { logs, log } = capture();
    const r = await maybeSwitchModel({
      cliModel: 'auto',
      config: configOf({ peakTimeStrategy: 'ask' }),
      now: PEAK,
      interactive: false,
      log,
    });
    expect(r.model).toBe(AUTO_START);
    expect(r.model).not.toBe('auto');
    const text = logs.join('\n');
    // 「保持主模型 auto」是把不存在的模型名告诉用户 —— M3 探针就红在这两条上
    expect(text).toContain(AUTO_START);
    expect(text).not.toMatch(/保持主模型\s*auto/);
    expect(text).not.toMatch(/主模型 auto/);
  });

  it('★ 高峰 + ignore ⇒ 同上（这条覆盖面最容易被漏，因为它不提问也不切换）', async () => {
    const { logs, log } = capture();
    const r = await maybeSwitchModel({
      cliModel: 'auto',
      config: configOf({ peakTimeStrategy: 'ignore' }),
      now: PEAK,
      log,
    });
    expect(r.model).toBe(AUTO_START);
    expect(logs.join('\n')).not.toMatch(/主模型 auto/);
  });

  it('高峰 + switch ⇒ 仍切到 ollama 模型（展开不许让策略失效）', async () => {
    const { log } = capture();
    const r = await maybeSwitchModel({
      cliModel: 'auto',
      config: configOf({ peakTimeStrategy: 'switch' }),
      now: PEAK,
      log,
    });
    expect(r.switched).toBe(true);
    expect(r.model).toBe(OLLAMA);
  });

  it('非高峰 ⇒ 不切换，且生效模型已是具体 id', async () => {
    const { log } = capture();
    const r = await maybeSwitchModel({
      cliModel: 'auto',
      config: configOf({ peakTimeStrategy: 'ask' }),
      now: OFF_PEAK,
      log,
    });
    expect(r.switched).toBe(false);
    expect(r.model).toBe(AUTO_START);
  });

  it('配置里 defaultModel=auto（不是 CLI -m）也展开 —— 两条来源都覆盖', async () => {
    const { log } = capture();
    const r = await maybeSwitchModel({ config: configOf({}), now: OFF_PEAK, log });
    expect(r.model).toBe(AUTO_START);
  });

  it('展开时打印的提示与 `resolveModel` 同源（含「不会自动升级」）', async () => {
    const { logs, log } = capture();
    await maybeSwitchModel({ cliModel: 'auto', config: configOf({}), now: OFF_PEAK, log });
    const text = logs.join('\n');
    expect(text).toContain('不会自动升级');
    // 提示里报的是**用户可读的 label**（「DeepSeek V4 Flash」）而不是 id ——
    // 第一版断言写成 toContain(默认档 id) 当场红，因为产品报 label。按产品同源取。
    expect(text).toContain(getModel(AUTO_START)?.label ?? AUTO_START);
  });

  it('**否定面 1**：已知模型不展开、也不打印 auto 提示（否则「配了 pro 却提示 auto」）', async () => {
    const { logs, log } = capture();
    const r = await maybeSwitchModel({
      cliModel: 'deepseek-v4-pro',
      config: configOf({ defaultModel: 'deepseek-v4-pro' }),
      now: OFF_PEAK,
      log,
    });
    expect(r.model).toBe('deepseek-v4-pro');
    expect(logs.join('\n')).not.toContain('auto');
  });

  it('**否定面 2**：未知模型原样透传（不在这里静默改成默认档，留给下游报错）', async () => {
    const { log } = capture();
    const r = await maybeSwitchModel({
      cliModel: 'no-such-model-xyz',
      config: configOf({}),
      now: OFF_PEAK,
      log,
    });
    // 静默兜底成默认档比崩更糟：用户会以为「我配的模型生效了」
    expect(r.model).toBe('no-such-model-xyz');
  });
});
