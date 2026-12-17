/**
 * 可观测性面板测试（v3.0 M5 / T5.3）。
 *
 * 覆盖验收标准：
 * - open=false 时不渲染（不阻塞主对话流）；
 * - open=true 渲染流程树：节点含任务/Agent/状态/耗时，父子缩进；
 * - 空数据时显示占位提示；
 * - 渲染健壮性冒烟（§6.1）：50 个节点渲染 < 250ms（ink-testing-library 断言）。
 *   ⚠️ 这**不是 benchmark**：阈值是绝对毫秒、对共享 CI runner 速度敏感
 *   （windows-latest 实测 115–136ms；见 `RENDER_BUDGET_MS` 的注释）。
 */
import { render } from 'ink-testing-library';
import { describe, expect, it } from 'vitest';

import type { TraceSpan } from '../../src/observable';
import { ObservabilityPanel } from '../../src/ui/ObservabilityPanel';

function makeSpan(overrides: Partial<TraceSpan> = {}): TraceSpan {
  return {
    id: 'span-1',
    taskId: 't1',
    agentName: 'architect',
    messageType: 'result',
    input: { data: 'input' },
    output: { data: 'output' },
    startedAt: 1_000,
    durationMs: 42,
    ...overrides,
  };
}

describe('ObservabilityPanel 渲染', () => {
  it('open=false 不渲染任何内容（不阻塞主对话流）', () => {
    const { lastFrame } = render(<ObservabilityPanel spans={[makeSpan()]} open={false} />);
    expect(lastFrame()).toBe('');
  });

  it('open=true 渲染流程树：任务/Agent/状态/耗时', () => {
    const spans = [
      makeSpan({
        id: 'root',
        taskId: 't0',
        agentName: 'orchestrator',
        messageType: 'task',
        durationMs: 10,
        decision: 'completed',
      }),
      makeSpan({
        id: 'child',
        taskId: 't1',
        parentTaskId: 't0',
        agentName: 'architect',
        messageType: 'result',
        durationMs: 42,
      }),
    ];
    const { lastFrame } = render(<ObservabilityPanel spans={spans} open={true} />);
    const frame = lastFrame() ?? '';
    expect(frame).toContain('📡');
    expect(frame).toContain('t0');
    expect(frame).toContain('orchestrator');
    expect(frame).toContain('architect');
    expect(frame).toContain('42ms');
    expect(frame).toContain('completed');
  });

  it('空数据时显示占位提示', () => {
    const { lastFrame } = render(<ObservabilityPanel spans={[]} open={true} />);
    expect(lastFrame()).toContain('暂无追踪数据');
  });
});

/**
 * 50 节点渲染预算（**健壮性冒烟，不是 benchmark**）。
 *
 * 守的是「50 个节点不会让渲染超线性退化 / 卡死」，**不是**「这台机器渲染多快」。
 *
 * 为什么从 100 放宽到 250（候选 #3 取向 ①，2026-12-18 用户裁决）：
 *   CI 的 windows-latest 共享 runner 就是这个量级，三次 `Math.min(3 次)` 仍超 100ms——
 *   run 115 attempt 1 = 115.39ms / attempt 2 = 128.72ms / run 116 = 135.93ms，
 *   而 run 117 同一份代码通过 ⇒ **flake 实锤（4 次 3 红 1 绿）**，不是功能坏了。
 *   注：v5.0 T1 已把「单次测量」改成「3 次取最小」（09-踩坑记录/2026-10-27-性能断言无余量导致flaky.md），
 *   那一招治的是**并行负载尖峰**，治不了 runner 本身的绝对速度差。
 * 本机（Windows，`.tmp-i-measure.mts` 3 次）：69.15（冷）/ 15.96 / 15 ms ⇒ min 15ms。
 * 250ms 对 15ms 是 ~16x 余量；真的退化到数量级（卡死 / O(n²) 爆掉）这条仍会红。
 *
 * 不取「移出 verify 门禁」（②）或「CI 上跳过」（③）：那会让 windows 上不再有人守这条。
 */
const RENDER_BUDGET_MS = 250;

describe('ObservabilityPanel 渲染健壮性冒烟（§6.1）', () => {
  it('50 个节点流程树渲染 < 250ms（健壮性冒烟，不是 benchmark）', () => {
    const spans: TraceSpan[] = [];
    for (let i = 0; i < 50; i++) {
      spans.push(
        makeSpan({
          id: `span-${i}`,
          taskId: `task-${i}`,
          parentTaskId: i > 0 ? `task-${i - 1}` : undefined,
          agentName: i % 2 === 0 ? 'architect' : 'coder',
          durationMs: i,
        }),
      );
    }
    // v5.0 T1：3 次取最小值（过滤并行负载尖峰；单次测量在负载高时会偶发失败）。
    const measure = (): number => {
      const start = performance.now();
      const { lastFrame, unmount } = render(<ObservabilityPanel spans={spans} open={true} />);
      const elapsed = performance.now() - start;
      expect(lastFrame()).toContain('50 条记录');
      unmount();
      return elapsed;
    };
    const elapsed = Math.min(measure(), measure(), measure());
    expect(elapsed).toBeLessThan(RENDER_BUDGET_MS);
  });
});
