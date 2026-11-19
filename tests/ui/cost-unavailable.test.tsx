/**
 * v5.6 候选 2 ②b：成本算不出来时，**TUI 不许被打挂**，且要如实说「成本不可用」。
 *
 * ## 守的两个失败形态（都是实测过的）
 *
 * 1. **崩溃**：`costFor('auto',…)` 抛错，而成本计算在 Ink 渲染路径上、没有 try/catch
 *    ⇒ 抛在 React 组件体里 = 整棵树被打挂。用户敲一次 `chat --model auto` 界面就**没了**。
 * 2. **假话**：若为「不崩」而把异常吞成 `cost = 0`，状态条会显示 `¥0.0000`——
 *    用户以为「本次没花钱」，真相是「我们没能算出花了多少」。
 *    用户裁决原话：「¥0.0000 是看起来正常实际是假话、成本不可用是看起来不正常但说的是真话」。
 *
 * 所以本文件两条腿都要有：**不崩**（App 级）+ **不说假话**（StatusBar 级）。
 *
 * ## 为什么 App 级必须真渲染
 *
 * 「try/catch 写了」证明不了「渲染路径上不会崩」（AGENTS 第 35 条：护栏要钉可达性）。
 * 只有把 `model="auto"` 真的交给 App 渲染一帧，才能证明这条路径走得到、且走得通。
 *
 * ## 隔离（AGENTS 测试要求 + v5.3 A 的教训）
 *
 * 真 App 会碰交接单 / 提示冷却等「真实 home」的东西 ⇒ `cwd` 与 `USERPROFILE`/`HOME`
 * 全部钉到一次性临时目录，`afterEach` 复位；`setLocale` 也复位（进程级状态）。
 */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { render } from 'ink-testing-library';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { resetHandoffState } from '../../src/cli/handoff';
import { setLocale } from '../../src/i18n';
import type { ChatCompletionChunk, ModelClient, StreamChatParams } from '../../src/model/client';
import { ToolRegistry } from '../../src/tools/registry';
import { App } from '../../src/ui/App';
import { StatusBar } from '../../src/ui/StatusBar';

const REAL_HOME_ENV = { USERPROFILE: process.env.USERPROFILE, HOME: process.env.HOME };
let tmpHome = '';
let tmpCwd = '';

function pinHome(dir: string): void {
  process.env.USERPROFILE = dir;
  process.env.HOME = dir;
}

function restoreHome(): void {
  if (REAL_HOME_ENV.USERPROFILE === undefined) delete process.env.USERPROFILE;
  else process.env.USERPROFILE = REAL_HOME_ENV.USERPROFILE;
  if (REAL_HOME_ENV.HOME === undefined) delete process.env.HOME;
  else process.env.HOME = REAL_HOME_ENV.HOME;
}

beforeEach(() => {
  setLocale('zh');
  tmpHome = mkdtempSync(path.join(os.tmpdir(), 'concertoai-cost-unavailable-'));
  tmpCwd = path.join(tmpHome, 'proj');
  mkdirSync(tmpCwd, { recursive: true });
  pinHome(tmpHome);
  resetHandoffState();
});

afterEach(() => {
  setLocale('zh');
  restoreHome();
  rmSync(tmpHome, { recursive: true, force: true });
  resetHandoffState();
});

/** 不产生任何回包的假模型：本组只关心**首帧渲染**，不发请求。 */
class IdleModel implements ModelClient {
  // biome-ignore lint/correctness/useYield: 本组不需要产出，仅满足接口
  async *streamChat(_params: StreamChatParams): AsyncGenerator<ChatCompletionChunk> {
    return;
  }
}

describe('②b StatusBar：算不出成本时说「不可用」，不显示 ¥0.0000', () => {
  it('★ 传了 costUnavailableNote ⇒ 屏上是「成本不可用」，且**没有**任何金额', () => {
    const app = render(
      <StatusBar
        model="auto"
        inputTokens={100}
        outputTokens={50}
        cost={0}
        costUnavailableNote="成本不可用（模型 auto 未能计价）"
      />,
    );
    const frame = app.lastFrame() ?? '';
    expect(frame).toContain('成本不可用');
    expect(frame).toContain('auto');
    // 假话的关键形态：¥0.0000
    expect(frame).not.toContain('¥0.0000');
    expect(frame).not.toContain('¥');
  });

  it('★ 算不出成本时**不标价格档位**（标「高峰价」等于假装知道价）', () => {
    const app = render(
      <StatusBar
        model="auto"
        inputTokens={100}
        outputTokens={50}
        cost={0}
        costUnavailableNote="成本不可用（模型 auto 未能计价）"
        priceTier="peak"
      />,
    );
    const frame = app.lastFrame() ?? '';
    expect(frame).not.toContain('高峰价');
  });

  it('**否定面**：正常情况（不传 note）仍显示金额 + 档位 —— 证明上面两条不是「恒不显示」', () => {
    const app = render(
      <StatusBar model="deepseek-v4-flash" inputTokens={100} outputTokens={50} cost={0.0012} />,
    );
    const frame = app.lastFrame() ?? '';
    expect(frame).toContain('¥0.0012');
    expect(frame).not.toContain('成本不可用');

    const withTier = render(
      <StatusBar
        model="deepseek-v4-flash"
        inputTokens={100}
        outputTokens={50}
        cost={0.0012}
        priceTier="peak"
      />,
    );
    expect(withTier.lastFrame() ?? '').toContain('高峰价');
  });

  it('**英文**：en 下是英文文案（i18n 同源，不写死中文）', () => {
    setLocale('en');
    const app = render(
      <StatusBar
        model="auto"
        inputTokens={0}
        outputTokens={0}
        cost={0}
        costUnavailableNote="Cost unavailable (could not price model auto)"
      />,
    );
    const frame = app.lastFrame() ?? '';
    expect(frame).toContain('Cost unavailable');
    expect(frame).not.toContain('成本不可用');
  });
});

describe('②b App：model="auto" 时 TUI 不被计价异常打挂', () => {
  it('★ 渲染一帧不抛 + 状态条出现「成本不可用」（不是 ¥0.0000）', () => {
    // 「不抛」本身是主要断言：改前这里会抛 `未知模型: auto`，整棵 Ink 树被打挂。
    // 但只有「不抛」还不够——如果实现把异常吞成 0，屏幕会显示 ¥0.0000（假话），
    // 所以必须同时断言文案。
    const app = render(
      <App
        client={new IdleModel()}
        registry={new ToolRegistry()}
        ctx={{ cwd: tmpCwd }}
        model="auto"
      />,
    );
    const frame = app.lastFrame() ?? '';
    expect(frame).toContain('成本不可用');
    expect(frame).not.toContain('¥0.0000');
  });

  it('**否定面**：正常模型仍显示金额（证明上一帧不是「状态条整体消失」）', () => {
    const app = render(
      <App
        client={new IdleModel()}
        registry={new ToolRegistry()}
        ctx={{ cwd: tmpCwd }}
        model="deepseek-v4-flash"
      />,
    );
    const frame = app.lastFrame() ?? '';
    expect(frame).toContain('¥');
    expect(frame).not.toContain('成本不可用');
  });
});
