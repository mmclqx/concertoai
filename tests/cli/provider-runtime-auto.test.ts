/**
 * v5.6 候选 2 层 1：`auto` 预设必须在 `resolveRuntimeProvider` 展开。
 *
 * ## 缺陷形态（实测，不是推断）
 *
 * `auto` 不是模型 id，是「起始档 + 手动一键切」的预设。把它当 id 用会炸：
 * `priceFor('auto')` 抛「未知模型: auto」，而 `App.tsx` 的成本计算在 Ink 渲染路径上、
 * **没有 try/catch** ⇒ 抛在 React 组件体里 = 整棵 TUI 被打挂。
 * 实测三格：`costFor('auto',…)` 抛错 / `cacheHitCostFor('auto',…)` 抛错 /
 * `costProfileFor('deepseek','auto')` 反而有保护（返 0/0）——**只有两条路会炸**。
 *
 * ## 为什么断言落在「函数返回什么」而不是「屏幕上说了什么」
 *
 * 崩溃的**直接原因**是上层拿到 `'auto'` 这个字符串。断言「返回的是具体模型 id」
 * 才是那条因果链的源头；断言文案只能证明「我们说了什么」，证明不了「拿到什么」。
 *
 * ## 与 M1 / M2 两条探针的分工（用户明确要求：红要精确到具体断言）
 *
 * 「删了展开」与「把展开挪进装配层」必须能区分，否则等于没测出「放在底层」这个设计。
 * 靠的是**红条数模式**（实测见 `.tmp-cont-mutation.mjs` 输出）：
 *
 * | 变异 | T1 返回 'auto' 没展开 | G1 装配层不许调 | G2 底层恰好 1 处 |
 * |---|---|---|---|
 * | M1 删掉展开            | 红 | **绿**（装配层确实干净） | 红（0 处） |
 * | M2 把展开移进 chat.tsx | 红 | **红**（装配层出现调用） | 红（0 处） |
 *
 * 两条探针**都红在 T1 那句 `expected 'auto' to be 'deepseek-v4-flash'`**（用户要求的精度），
 * 区分它们的是 G1：M1 之后装配层仍然干净，M2 之后不干净。
 * 只红 T1 而不看 G1，就会把「移了」误读成「删了」。
 */

import fs from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  resolveRuntimeProvider,
  resolveVerbClient,
  resolveVerbRuntime,
} from '../../src/cli/provider-runtime';
import type { ModelClient } from '../../src/model/client';
import type { ConcertoAIConfig } from '../../src/store/config';

function configOf(patch: Record<string, unknown>): ConcertoAIConfig {
  return { schemaVersion: 2, ...patch } as unknown as ConcertoAIConfig;
}

let accountsRoot: string;

beforeEach(async () => {
  accountsRoot = await mkdtemp(path.join(os.tmpdir(), 'v56c2-accounts-'));
  // 钉死：开发机上的真 Key 会让「Key 从哪来」随机器漂
  vi.stubEnv('DEEPSEEK_API_KEY', '');
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await rm(accountsRoot, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 });
});

/** 去掉注释：否则「注释里写着 resolveModel(」会被护栏当成调用点（本项目踩过的坑）。 */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1');
}

describe('层 1：resolveRuntimeProvider 展开 auto（chat / run 共用这一层）', () => {
  it('★ deepseek + `-m auto` ⇒ 返回具体模型 id，不是字符串 "auto"', async () => {
    const runtime = await resolveRuntimeProvider(configOf({}), { model: 'auto' });
    // 这条断言是 M1 / M2 的共同咬点：只要展开不在底层，它就红在
    // 「expected 'auto' to be 'deepseek-v4-flash'」——正是用户要求的那句话。
    expect(runtime.model).toBe('deepseek-v4-flash');
    expect(runtime.model).not.toBe('auto');
  });

  it('★ 配置里 defaultModel=auto（不是 CLI -m）也展开 —— 两条来源都覆盖', async () => {
    const runtime = await resolveRuntimeProvider(configOf({ defaultModel: 'auto' }), {});
    expect(runtime.model).toBe('deepseek-v4-flash');
  });

  it('已知模型原样透传（展开只认 auto，不碰别的）', async () => {
    const runtime = await resolveRuntimeProvider(configOf({}), { model: 'deepseek-v4-pro' });
    expect(runtime.model).toBe('deepseek-v4-pro');
  });

  it('**否定面（K14 原意）**：非 deepseek（ollama）传合法模型名不展开、不被「未知模型」挡死', async () => {
    const runtime = await resolveRuntimeProvider(configOf({ defaultProvider: 'ollama' }), {
      model: 'llama3',
    });
    // 非 deepseek 不做模型表校验，原样透传（K14 纪律 2）。若有人把展开写成无条件的，
    // `llama3` 会被当「未知模型」打住 ⇒ 红。
    expect(runtime.provider).toBe('ollama');
    expect(runtime.model).toBe('llama3');
  });

  it('**v5.6 候选 5 翻面**：非 deepseek（ollama）+ `auto` ⇒ 可读报错 exit 1（不再原样透传）', async () => {
    // 本用例原先写的是「ollama + auto ⇒ runtime.model === 'auto'」（当时当作 K14 有意为之）。
    // 2026-12-14 用户裁决改判：K14 的用意是「**不拦合法模型名**」，不是「允许把一个不存在的
    // id 发出去」——`auto` 是 DeepSeek 专属预设，非 deepseek 收到它必须在启动期说清三问。
    // 原「原样透传」的那条否定面已由上面那条（合法模型名 llama3）接替。
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
      throw new Error(`EXIT:${code}`);
    }) as never);

    await expect(
      resolveRuntimeProvider(configOf({ defaultProvider: 'ollama' }), { model: 'auto' }),
    ).rejects.toThrow('EXIT:1');

    expect(exitSpy).toHaveBeenCalledWith(1);
    const printed = errSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(printed).toContain('ollama');
    // 责任方要对：不是「未知模型」（那是用户写错模型名的说法）
    expect(printed).not.toContain('未知模型');
    errSpy.mockRestore();
    exitSpy.mockRestore();
  });

  it('deepseek 未知模型 ⇒ 可读提示 + exit 1（不再是「崩溃」）', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
      throw new Error(`EXIT:${code}`);
    }) as never);

    await expect(
      resolveRuntimeProvider(configOf({}), { model: 'no-such-model-xyz' }),
    ).rejects.toThrow('EXIT:1');

    expect(exitSpy).toHaveBeenCalledWith(1);
    // 用户可见提示必须点名那个模型、并给出可用列表（AGENTS「失败提示三问」）
    const printed = errSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(printed).toContain('no-such-model-xyz');
    expect(printed).toContain('deepseek-v4-flash');
    // 不许把 Node 堆栈当提示
    expect(printed).not.toContain('at async');
  });

  it('三动词仍拿到展开后的模型（`resolveVerbRuntime` 不再自己写第二份展开）', async () => {
    const runtime = await resolveVerbRuntime({ config: configOf({}), accountsRoot, model: 'auto' });
    expect(runtime.model).toBe('deepseek-v4-flash');
  });
});

describe('层 1 源码护栏：「展开只在底层一处」——M1 与 M2 靠这里区分', () => {
  const read = (p: string) => stripComments(fs.readFileSync(path.resolve(p), 'utf8'));

  it('装配层（chat.tsx / run.ts）**不许**自己调 resolveModel(', () => {
    // M2（把展开移进装配层）必红在这一条：它证明「放在底层」是设计，不是位置偏好。
    // 只查**调用**（`resolveModel(`），不查再导出（`export { … resolveModel } from` 无括号）。
    for (const file of ['src/cli/chat.tsx', 'src/cli/run.ts']) {
      const calls = read(file).match(/resolveModel\s*\(/g) ?? [];
      expect(
        calls.length,
        `${file} 里出现了 ${calls.length} 处 resolveModel( 调用 —— 「auto 展开」只允许在 resolveRuntimeProvider 一处`,
      ).toBe(0);
    }
  });

  it('resolveVerbClient 的三条出口都不许漏出 "auto"（注入 client / 只给 apiKey / runtime）', async () => {
    // 这条替掉了原来那句「provider-runtime.ts 里 resolveModel( 恰好 1 处」——
    // 那个**行数**判据是我写方案时的错误假设：实测该文件还有两处
    // `options.model ?? resolveModel(undefined)`，`??` 只在 undefined 时兜底，
    // 于是 `-m auto` 会原样漏出去。行数判据当场把它抓出来了（这条用例因此从「计数」
    // 改成「行为」）——判据要钉**结果**，不要钉「我以为的代码形状」。
    const injected = await resolveVerbClient({
      client: { chat: async () => ({}) } as unknown as ModelClient,
      model: 'auto',
    });
    expect(injected.model).toBe('deepseek-v4-flash');

    const keyOnly = await resolveVerbClient({ apiKey: 'sk-test-not-real', model: 'auto' });
    expect(keyOnly.model).toBe('deepseek-v4-flash');

    const viaRuntime = await resolveVerbClient({
      config: configOf({}),
      accountsRoot,
      model: 'auto',
    });
    expect(viaRuntime.model).toBe('deepseek-v4-flash');

    // 三条出口的结果两两一致：这条才是「唯一解析点」的证据（同一输入不该有第二种答案）
    expect(new Set([injected.model, keyOnly.model, viaRuntime.model]).size).toBe(1);
  });
});
