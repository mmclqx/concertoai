/**
 * v5.6 候选 3 ③：消息角色标签（你 / 助手 / 工具）必须跟随语言。
 *
 * ## 抓的 bug（真机同屏可见的形态）
 *
 * `App.tsx` 的 `MessageLine` 在渲染路径里写死三个中文字面量
 * （v5.6 之前是 `:275` 一行三目 + `:330` 的 `?? '工具'` 兜底）。
 * 于是 `LUMEN_LOCALE=en` 的用户看到的是「英文正文 + 中文标签」——
 * 与 v5.6 候选 1（`/model` 半英半中）、候选 3 ①（`¥0.0000¥`）、②（en 下全角括号）
 * 同一个形状：**呈现层事实没进词典**。
 *
 * ## 为什么必须真渲染 App（而不是只断言字典里有键）
 *
 * 「`zh.ts` 里有 `roleUser: '你'`」证明不了组件**用了**它 —— 改前字典里也可以有键而
 * 组件照样写死（AGENTS 第 35 条：护栏要钉可达性，不只钉形状）。
 * 所以本文件把三段历史真的交给 `<App initialHistory>` 渲染一帧，从**屏上原文**读标签。
 *
 * ## 断言为什么同源取 `t().ui.*`
 *
 * 期望值侧一律 `t().ui.roleUser` 等（v5.4 候选 3 的 A 类纪律：不把产品文案抄成字面量）：
 * 产品改措辞（`你` → `我`）不假红；而 **en 模板抄回中文**必真红（第 3 条用例专门钉这一面）。
 * 唯一的例外是「en 屏上不得出现中文标签」那条否定面 —— 那里**必须**写中文字面量，
 * 因为要抓的就是「产品里还留着中文」。
 *
 * ## 变异探针（AGENTS「度量/判定类必须有否定面」）
 *
 * 把 `App.tsx` 的 `prefix` 改回 `'你' / '助手' / '工具'` 硬编码：
 * 第 2 条（en 否定面）必须红；还原后全绿。已实测（读数见提交说明）。
 *
 * ## 隔离（AGENTS「进程级全局状态隔离」+ v5.3 A 的教训）
 *
 * 真 `App` 会碰交接单 / 提示冷却等真实 home 的东西 ⇒ `cwd` 与 `USERPROFILE`/`HOME`
 * 全部钉到一次性临时目录，`afterEach` 复位；`setLocale` 也复位（模块级可变状态）。
 * 承重的是**用例内显式 `setLocale` + `beforeEach`**；`afterEach` 是纵深防御
 * （AGENTS ⑤：`afterEach` 非承重，不许拿「加了它且全绿」当复位已验证）。
 */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { render } from 'ink-testing-library';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { resetHandoffState } from '../../src/cli/handoff';
import { setLocale, t } from '../../src/i18n';
import type { ChatMessage } from '../../src/loop/types';
import type { ChatCompletionChunk, ModelClient, StreamChatParams } from '../../src/model/client';
import { ToolRegistry } from '../../src/tools/registry';
import { App } from '../../src/ui/App';

const REAL_HOME_ENV = { USERPROFILE: process.env.USERPROFILE, HOME: process.env.HOME };
let tmpHome = '';
let tmpCwd = '';

/** 三段历史：用户 / 助手 / 工具（工具消息故意**没有**对应 tool_call ⇒ 走兜底标签那一支）。 */
const HISTORY: ChatMessage[] = [
  { role: 'user', content: '帮我看看 README' },
  { role: 'assistant', content: '好的' },
  { role: 'tool', content: '', toolCallId: 'call-missing' },
];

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

/** 不产生任何回包的假模型：本组只关心首帧渲染，不发请求。 */
class IdleModel implements ModelClient {
  // biome-ignore lint/correctness/useYield: 本组不需要产出，仅满足接口
  async *streamChat(_params: StreamChatParams): AsyncGenerator<ChatCompletionChunk> {
    return;
  }
}

/** 渲染一帧真实 `App`（历史由 `initialHistory` 灌入），返回屏幕原文。 */
function renderAppFrame(): string {
  const app = render(
    <App
      client={new IdleModel()}
      registry={new ToolRegistry()}
      ctx={{ cwd: tmpCwd }}
      model="deepseek-v4-flash"
      initialHistory={HISTORY}
    />,
  );
  const frame = app.lastFrame() ?? '';
  app.unmount();
  return frame;
}

beforeEach(() => {
  setLocale('zh');
  tmpHome = mkdtempSync(path.join(os.tmpdir(), 'concertoai-role-labels-'));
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

describe('消息角色标签跟随语言（v5.6 候选 3 ③）', () => {
  it('★ zh：屏上三个标签取自词典（你 / 助手 / 工具）', () => {
    setLocale('zh');
    const frame = renderAppFrame();

    expect(frame).toContain(t().ui.roleUser);
    expect(frame).toContain(t().ui.roleAssistant);
    expect(frame).toContain(t().ui.roleTool);
    // 同源之外再钉一次「zh 本来就该是中文」——否则 zh 侧改坏了中文也是绿
    expect(frame).toContain('你');
    expect(frame).toContain('助手');
    expect(frame).toContain('工具');
  });

  it('★ en：屏上是英文标签，且**不再出现**任何中文标签（否定面）', () => {
    setLocale('en');
    const frame = renderAppFrame();

    expect(frame).toContain(t().ui.roleUser);
    expect(frame).toContain(t().ui.roleAssistant);
    expect(frame).toContain(t().ui.roleTool);

    // 这三行才是真正咬住旧实现的判据：改前 en 屏上是「英文正文 + 你/助手/工具」
    expect(frame).not.toContain('你');
    expect(frame).not.toContain('助手');
    expect(frame).not.toContain('工具');
  });

  it('词典契约：三个标签 zh/en 都非空、且两种语言**不同**（防 en 抄回中文）', () => {
    const zh = t().ui;
    setLocale('en');
    const en = t().ui;

    for (const key of ['roleUser', 'roleAssistant', 'roleTool'] as const) {
      expect(zh[key].length).toBeGreaterThan(0);
      expect(en[key].length).toBeGreaterThan(0);
      expect(en[key]).not.toBe(zh[key]);
    }
  });

  it('探针通电：这套尺子能抓到「写死中文」的旧写法（否则上面的 not.toContain 可能恒绿）', () => {
    // 旧实现的等价物：英文正文 + 硬编码中文标签（就是改前 en 屏上的样子）
    const legacyFrame = ['你', 'You see README', '助手', 'OK', '工具'].join('\n');
    expect(legacyFrame).toContain('你');
    expect(legacyFrame).toContain('助手');
    expect(legacyFrame).toContain('工具');
    // 新实现下这三处断言必须落空（同一把尺子、同一批 needle）
    setLocale('en');
    const frame = renderAppFrame();
    expect(frame).not.toContain('你');
    expect(frame).not.toContain('助手');
    expect(frame).not.toContain('工具');
  });
});
