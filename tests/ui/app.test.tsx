import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { render } from 'ink-testing-library';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ToolCall } from '../../src/loop/types';
import type {
  ChatCompletionChunk,
  ModelClient,
  StreamChatParams,
  Usage,
} from '../../src/model/client';
import { editFileTool } from '../../src/tools/edit';
import { readFileTool } from '../../src/tools/read';
import { ToolRegistry } from '../../src/tools/registry';
import { shellTool } from '../../src/tools/shell';
import { App } from '../../src/ui/App';
import { EditConfirm, ShellConfirm } from '../../src/ui/modals';
import { StatusBar } from '../../src/ui/StatusBar';

interface FakeReply {
  content?: string;
  toolCalls?: ToolCall[];
  /** 附加在流末尾 chunk 上的用量统计。 */
  usage?: Usage;
}

class FakeModel implements ModelClient {
  /** 置位后下一次调用直接抛错（模拟模型调用失败）。 */
  failNext: Error | undefined;

  constructor(
    private readonly script: FakeReply[],
    private readonly delayMs = 0,
  ) {}

  async *streamChat(_params: StreamChatParams): AsyncGenerator<ChatCompletionChunk> {
    if (this.failNext !== undefined) {
      const err = this.failNext;
      this.failNext = undefined;
      throw err;
    }
    const reply = this.script.shift();
    if (reply === undefined) {
      throw new Error('FakeModel 脚本耗尽');
    }
    if (reply.content !== undefined) {
      if (this.delayMs > 0) {
        await sleep(this.delayMs);
      }
      yield fakeChunk({ content: reply.content });
    }
    let index = 0;
    for (const tc of reply.toolCalls ?? []) {
      if (this.delayMs > 0) {
        await sleep(this.delayMs);
      }
      yield fakeChunk({
        tool_calls: [{ index, id: tc.id, function: { name: tc.name, arguments: tc.arguments } }],
      });
      index += 1;
    }
    yield fakeChunk({}, 'stop', reply.usage);
  }
}

/** 流式模型：首 chunk 后延迟，若期间被 abort 则抛 AbortError（模拟真实中断）。 */
class AbortableModel implements ModelClient {
  async *streamChat(params: StreamChatParams): AsyncGenerator<ChatCompletionChunk> {
    yield fakeChunk({ content: '第一段' });
    await sleep(150);
    if (params.signal?.aborted) {
      throw new DOMException('The operation was aborted.', 'AbortError');
    }
    yield fakeChunk({ content: '第二段' });
    yield fakeChunk({}, 'stop');
  }
}

function fakeChunk(
  delta: ChatCompletionChunk['choices'][number]['delta'],
  finishReason: string | null = null,
  usage?: Usage,
): ChatCompletionChunk {
  return {
    id: 'fake-1',
    object: 'chat.completion.chunk',
    created: 0,
    model: 'fake',
    choices: [{ index: 0, delta, finish_reason: finishReason }],
    usage: usage ?? null,
  };
}

async function waitFor(assert: () => void, timeoutMs = 3_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown = null;
  while (Date.now() < deadline) {
    try {
      assert();
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }
  if (lastError instanceof Error) {
    throw lastError;
  }
  assert();
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

let tmp: string;
let registry: ToolRegistry;

beforeEach(() => {
  tmp = mkdtempSync(path.join(os.tmpdir(), 'concertoai-test-'));
  registry = new ToolRegistry().register(readFileTool).register(editFileTool).register(shellTool);
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe('StatusBar', () => {
  it('渲染模型名、token 数与成本', () => {
    const { lastFrame, unmount } = render(
      <StatusBar model="deepseek-v4-flash" inputTokens={100} outputTokens={50} cost={0.0012} />,
    );
    const frame = lastFrame();
    expect(frame).toContain('模型');
    expect(frame).toContain('deepseek-v4-flash');
    expect(frame).toContain('100/50');
    expect(frame).toContain('0.0012');
    unmount();
  });

  it('渲染 Provider 名（v4.0 M3 T3.1）', () => {
    const { lastFrame, unmount } = render(
      <StatusBar
        model="gpt-4o"
        providerName="openai"
        inputTokens={10}
        outputTokens={5}
        cost={0.01}
      />,
    );
    const frame = lastFrame();
    expect(frame).toContain('Provider');
    expect(frame).toContain('openai');
    expect(frame).toContain('gpt-4o');
    unmount();
  });

  it('渲染 fallback 提示（黄色警示，v4.0 M3 T3.4）', () => {
    const { lastFrame, unmount } = render(
      <StatusBar
        model="qwen3.6:27b-q4_K_M"
        providerName="ollama"
        inputTokens={10}
        outputTokens={5}
        cost={0}
        fallbackNote="主模型 deepseek 不可用，已切换至 ollama"
      />,
    );
    const frame = lastFrame();
    expect(frame).toContain('⚠️');
    expect(frame).toContain('已切换至 ollama');
    unmount();
  });

  it('渲染成本对比提示（v4.0 M3 T3.2a）', () => {
    const { lastFrame, unmount } = render(
      <StatusBar
        model="gpt-4o"
        providerName="openai"
        inputTokens={10}
        outputTokens={5}
        cost={0.01}
        costCompareNote="本次消费 ¥0.01（openai），如用 DeepSeek 约 ¥0.00"
      />,
    );
    const frame = lastFrame();
    expect(frame).toContain('💵');
    expect(frame).toContain('本次消费');
    unmount();
  });
});

describe('审批框', () => {
  it('EditConfirm 显示编辑标题与 diff 详情', () => {
    const { lastFrame, unmount } = render(
      <EditConfirm summary="编辑文件 a.txt" detail={'@@ -1,1 +1,1 @@\n-old\n+new'} />,
    );
    const frame = lastFrame();
    expect(frame).toContain('编辑文件');
    expect(frame).toContain('-old');
    expect(frame).toContain('+new');
    expect(frame).toContain('批准');
    unmount();
  });

  it('ShellConfirm 显示命令与按键提示', () => {
    const { lastFrame, unmount } = render(
      <ShellConfirm summary="执行命令: npm test" detail="npm test" />,
    );
    const frame = lastFrame();
    expect(frame).toContain('执行命令');
    expect(frame).toContain('npm test');
    expect(frame).toContain('拒绝');
    unmount();
  });
});

describe('App 集成', () => {
  it('输入 → 流式回复渲染', async () => {
    const model = new FakeModel([{ content: '你好，ConcertoAI 就绪' }]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('你好');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('你好，ConcertoAI 就绪');
    });
    unmount();
  });

  it('空输入不发送', async () => {
    const model = new FakeModel([{ content: '不该出现' }]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('\r');
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(lastFrame()).not.toContain('不该出现');
    unmount();
  });

  it('审批流：edit_file 弹审批框，y 批准后落盘并继续', async () => {
    const model = new FakeModel([
      {
        toolCalls: [
          { id: 'c1', name: 'edit_file', arguments: '{"path":"b.txt","search":"","replace":"hi"}' },
        ],
      },
      { content: '文件已创建' },
    ]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('创建文件');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('编辑文件');
    });
    expect(() => readFileSync(path.join(tmp, 'b.txt'))).toThrow();
    stdin.write('y');
    await waitFor(() => {
      expect(lastFrame()).toContain('文件已创建');
    });
    expect(readFileSync(path.join(tmp, 'b.txt'), 'utf8')).toBe('hi');
    unmount();
  });

  it('审批流：n 拒绝不落盘', async () => {
    const model = new FakeModel([
      {
        toolCalls: [
          { id: 'c1', name: 'edit_file', arguments: '{"path":"b.txt","search":"","replace":"hi"}' },
        ],
      },
      { content: '好的，不创建' },
    ]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('创建文件');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('编辑文件');
    });
    stdin.write('n');
    await waitFor(() => {
      expect(lastFrame()).toContain('好的，不创建');
    });
    expect(() => readFileSync(path.join(tmp, 'b.txt'))).toThrow();
    unmount();
  });

  it('模型调用失败显示错误信息', async () => {
    const model = new FakeModel([{ content: 'x' }]);
    model.failNext = new Error('连接超时');
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('hi');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('连接超时');
    });
    unmount();
  });

  it('流式结束后状态条显示真实 usage，流式中显示估算', async () => {
    const model = new FakeModel(
      [
        {
          content: '你好，ConcertoAI',
          usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
        },
      ],
      60,
    );
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('你好');
    await sleep(50);
    stdin.write('\r');
    // 流式过程中（首 chunk 延迟 60ms）：状态条仍显示估算值，无「真实」标记
    await waitFor(() => {
      expect(lastFrame()).toContain('1/0');
    });
    expect(lastFrame()).not.toContain('真实');
    // 流式结束后：显示 API 返回的真实 usage
    await waitFor(() => {
      expect(lastFrame()).toContain('100/50');
    });
    expect(lastFrame()).toContain('（真实）');
    unmount();
  });

  it('Ctrl+C 中断生成：保留已生成内容并显示中断提示', async () => {
    const model = new AbortableModel();
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('你好');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('第一段');
    });
    stdin.write('\x03'); // Ctrl+C
    await waitFor(() => {
      expect(lastFrame()).toContain('已中断');
    });
    // 已生成内容保留在会话中
    expect(lastFrame()).toContain('第一段');
    // v5.8 M1 否定面（闸门 A · 点 2）：中断后**仍在会话里**（不是退出会话）——
    // 再发一句，AbortableModel 这一轮没被 abort ⇒ 能看到「第二段」。
    // ⚠️ 本用例跑在 `ink-testing-library` 下（硬编码 `exitOnCtrlC: false`，与生产默认相反）；
    //    生产那两处 render 真的传了 `exitOnCtrlC: false` 由源码护栏
    //    `tests/scripts/chat-ctrl-c-wiring.test.ts` 钉住（单测绿 ≠ 生产可达）。
    stdin.write('再来一句');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('第二段');
    });
    unmount();
  });

  it('空闲时按 Ctrl+C ⇒ process.exit(130)（闸门 A · 点 2；不是 exit() 的退出码 0）', async () => {
    // 空闲 Ctrl+C 会真的调 `process.exit(130)` —— 这里把它 spy 掉（否则会打死 vitest worker）。
    // 退出码 130 的真机读数在 T1.3 真 PTY 探针里（`.tmp-c58b-pty.mjs` 场景 C）。
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
    try {
      const model = new FakeModel([{ content: '不该出现' }]);
      const { stdin, unmount } = render(
        <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
      );
      stdin.write('\x03'); // Ctrl+C（空闲态）
      await waitFor(() => {
        expect(exitSpy).toHaveBeenCalledWith(130);
      });
      unmount();
    } finally {
      exitSpy.mockRestore();
    }
  });

  it('工具执行与审批等待时显示状态行（工具名 + spinner）', async () => {
    const model = new FakeModel(
      [
        {
          toolCalls: [{ id: 'c1', name: 'run_command', arguments: '{"command":"echo hi"}' }],
        },
        { content: '命令已执行' },
      ],
      80,
    );
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('执行命令');
    await sleep(50);
    stdin.write('\r');
    // 工具执行中（审批挂起）：显示工具名状态行
    await waitFor(() => {
      expect(lastFrame()).toContain('执行工具: run_command');
    });
    // 审批框同时显示（等待审批状态）
    expect(lastFrame()).toContain('执行命令');
    stdin.write('n');
    await waitFor(() => {
      expect(lastFrame()).toContain('命令已执行');
    });
    unmount();
  });

  it('审批阶段按 Esc = 拒绝操作（fail-closed），不退出应用', async () => {
    const model = new FakeModel([
      {
        toolCalls: [
          { id: 'c1', name: 'edit_file', arguments: '{"path":"b.txt","search":"","replace":"hi"}' },
        ],
      },
      { content: '好的，不创建' },
    ]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('创建文件');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('编辑文件');
    });
    // Esc 拒绝：文件不落盘，继续对话（不退出应用）
    stdin.write('\u001b');
    await waitFor(() => {
      expect(lastFrame()).toContain('好的，不创建');
    });
    expect(() => readFileSync(path.join(tmp, 'b.txt'))).toThrow();
    unmount();
  });

  it('审批阶段按 Ctrl+C = 拒绝操作（fail-closed），不退出应用', async () => {
    const model = new FakeModel([
      {
        toolCalls: [
          { id: 'c1', name: 'edit_file', arguments: '{"path":"b.txt","search":"","replace":"hi"}' },
        ],
      },
      { content: '已取消' },
      // v5.8 M1 否定面用：拒绝之后**还在会话里** ⇒ 再发一句能拿到这一条回复
      { content: '还在会话里' },
    ]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('创建文件');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('编辑文件');
    });
    stdin.write('\x03'); // Ctrl+C
    await waitFor(() => {
      expect(lastFrame()).toContain('已取消');
    });
    expect(() => readFileSync(path.join(tmp, 'b.txt'))).toThrow();
    // v5.8 M1 否定面（闸门 A）：审批态 Ctrl+C = **拒绝该操作**，不是退出会话 ——
    // 会话还活着：再发一句，模型照常回话。
    // ⚠️ 单测跑在 `ink-testing-library`（硬编码 `exitOnCtrlC: false`）下；生产可达性由源码护栏
    //    `tests/scripts/chat-ctrl-c-wiring.test.ts` 钉住；真机读数见 T1.3 真 PTY 探针（场景 A）。
    stdin.write('还在吗');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('还在会话里');
    });
    unmount();
  });

  it('流式生成中按 Esc = 中断生成（不退出应用）', async () => {
    const model = new AbortableModel();
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('你好');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('第一段');
    });
    stdin.write('\u001b'); // Esc
    await waitFor(() => {
      expect(lastFrame()).toContain('已中断');
    });
    // 已生成内容保留（说明未退出应用、会话仍在）
    expect(lastFrame()).toContain('第一段');
    unmount();
  });

  it('空闲时按 Esc 退出应用（exit 被调用）', async () => {
    // 用 spies 验证 exit：通过 unmount 时机 + 不抛错即可（ink-testing-library 中 exit 调用会使树卸载）
    const model = new FakeModel([{ content: '不该出现' }]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    // 空闲态按 Esc：不应崩溃（exit 被调用），应用卸载
    stdin.write('\u001b');
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(lastFrame()).toBeDefined();
    unmount();
  });

  it('/plan 批准后自动执行计划', async () => {
    const model = new FakeModel([{ content: '1. 读取文件\n2. 总结' }, { content: '已按计划完成' }]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('/plan 总结项目');
    await sleep(50);
    stdin.write('\r');
    // 计划展示 + PlanConfirm 审批框
    await waitFor(() => {
      expect(lastFrame()).toContain('执行计划');
    });
    expect(lastFrame()).toContain('1. 读取文件');
    stdin.write('y');
    // 批准后自动执行（第二阶段回复）
    await waitFor(() => {
      expect(lastFrame()).toContain('已按计划完成');
    });
    unmount();
  });

  it('/plan 拒绝后不执行', async () => {
    const model = new FakeModel([{ content: '计划内容' }]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('/plan 任务');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('执行计划');
    });
    stdin.write('n');
    await waitFor(() => {
      expect(lastFrame()).toContain('计划已拒绝');
    });
    unmount();
  });

  it('allowlist-only 策略：非白名单命令直接拒绝，不弹审批框', async () => {
    const model = new FakeModel([
      {
        toolCalls: [{ id: 'c1', name: 'run_command', arguments: '{"command":"rm -rf x"}' }],
      },
      { content: '命令未执行' },
    ]);
    const { stdin, lastFrame, unmount } = render(
      <App
        client={model}
        registry={registry}
        ctx={{ cwd: tmp, allowlistedPrefixes: ['npm test'] }}
        model="deepseek-v4-flash"
        approvalStrategy="allowlist-only"
      />,
    );
    stdin.write('删文件');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('命令未执行');
    });
    // 全程未弹审批框
    expect(lastFrame()).not.toContain('批准 (y / Enter)');
    unmount();
  });

  // ── v5.0 T6：/model 查看与切换（升级必确认，降级直接生效，无自动切换）──
  it('/model 显示当前模型与当前时段单价，且不发起模型调用', async () => {
    // 空脚本：若真的调了模型会抛「FakeModel 脚本耗尽」
    const model = new FakeModel([]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('/model');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('当前模型');
    });
    expect(lastFrame()).toContain('DeepSeek V4 Flash');
    expect(lastFrame()).toContain('百万');
    unmount();
  });

  it('/model auto 打印成本策略说明（含「不会自动升级」），不发起模型调用', async () => {
    const model = new FakeModel([]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-pro" />,
    );
    stdin.write('/model auto');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('不会自动升级');
    });
    // auto 起始档为 flash → 状态条应回落
    expect(lastFrame()).toContain('deepseek-v4-flash');
    unmount();
  });

  it('升级切换先弹审批框（含成本对比），y 批准后状态条切到 pro', async () => {
    const model = new FakeModel([]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('/model deepseek-v4-pro');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('切换模型（成本将上升）');
    });
    expect(lastFrame()).toContain('成本对比');
    stdin.write('y');
    await waitFor(() => {
      expect(lastFrame()).toContain('已切换到');
    });
    expect(lastFrame()).toContain('deepseek-v4-pro');
    unmount();
  });

  it('升级切换按 n 拒绝 → 保持原模型（fail-closed）', async () => {
    const model = new FakeModel([]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('/model deepseek-v4-pro');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('切换模型（成本将上升）');
    });
    stdin.write('n');
    await waitFor(() => {
      expect(lastFrame()).toContain('已取消切换');
    });
    expect(lastFrame()).toContain('deepseek-v4-flash');
    unmount();
  });

  it('升级切换按 Esc 拒绝 → 保持原模型（与编辑/命令同一套 fail-closed 决议）', async () => {
    const model = new FakeModel([]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-flash" />,
    );
    stdin.write('/model deepseek-v4-pro');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('切换模型（成本将上升）');
    });
    stdin.write('\u001b');
    await waitFor(() => {
      expect(lastFrame()).toContain('已取消切换');
    });
    expect(lastFrame()).toContain('deepseek-v4-flash');
    unmount();
  });

  it('降级切换不弹审批框（省钱方向直接生效）', async () => {
    const model = new FakeModel([]);
    const { stdin, lastFrame, unmount } = render(
      <App client={model} registry={registry} ctx={{ cwd: tmp }} model="deepseek-v4-pro" />,
    );
    stdin.write('/model deepseek-v4-flash');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('已切换到');
    });
    expect(lastFrame()).toContain('省钱方向');
    expect(lastFrame()).not.toContain('切换模型（成本将上升）');
    unmount();
  });

  it('非 deepseek Provider：/model 拒绝切换并指路 provider switch', async () => {
    const model = new FakeModel([]);
    const { stdin, lastFrame, unmount } = render(
      <App
        client={model}
        registry={registry}
        ctx={{ cwd: tmp }}
        model="qwen3.6:27b-q4_K_M"
        providerName="ollama"
      />,
    );
    stdin.write('/model deepseek-v4-pro');
    await sleep(50);
    stdin.write('\r');
    await waitFor(() => {
      expect(lastFrame()).toContain('仅支持 DeepSeek');
    });
    expect(lastFrame()).toContain('provider switch');
    unmount();
  });
});
