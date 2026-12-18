/**
 * 可观测性面板测试（v3.0 M5 / T5.3）。
 *
 * 覆盖验收标准：
 * - open=false 时不渲染（不阻塞主对话流）；
 * - open=true 渲染流程树：节点含任务/Agent/状态/耗时，父子缩进；
 * - 空数据时显示占位提示；
 * - 渲染健壮性冒烟（§6.1）：50 个节点的渲染耗时不超过 5 个节点的 8 倍
 *   （ink-testing-library 断言，**相对比值**判据）。
 *   ⚠️ 这**不是 benchmark**：不设绝对毫秒门槛——机器整体慢 ⇒ 分子分母一起慢 ⇒ 比值不变
 *   （见 `RENDER_SCALE_BUDGET` 的注释）。
 */
import { render } from 'ink-testing-library';
import { describe, expect, it, vi } from 'vitest';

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
 * 50 节点渲染健壮性冒烟（**不是 benchmark**）——判据是**相对比值**，不是绝对毫秒。
 *
 * 守的是「50 个节点不会让渲染比 5 个节点超线性退化 / 卡死」，**不是**「这台机器渲染多快」。
 *
 * 为什么不是绝对毫秒（两轮 CI 实测）：
 *   - 原判据 `< 100ms`：CI windows-latest 读数 115.39 / 128.72 / 135.93ms 全超（run 115 / 116），
 *     而 run 117 同一份代码通过 ⇒ **flake 实锤（4 次 3 红 1 绿）**。
 *   - 放宽到 `< 250ms`（候选 #3 取向 ①，2026-12-18）后：run 50140198849 仍读到 **252.118ms**
 *     （3 次取最小仍超 2.118ms）；同一 runner 上该文件的整文件耗时在 704ms ↔ 2484ms 之间摆（3.5×）。
 *   - ⇒ 绝对毫秒只是把线抬到分布中间：**机器整体慢 ⇒ 分子分母一起慢 ⇒ 比值不变**（本判据的理由）。
 *   注：v5.0 T1 的「3 次取最小」治的是**并行负载尖峰**，治不了 runner 本身的绝对速度差，故保留。
 *
 * 判据怎么算（2026-12-18 用户裁决：改相对比值）：
 *   ① 5 节点与 50 节点**交错**各量 3 次（5,50,5,50,5,50），各取最小 ⇒ T5 / T50；
 *   ② `T50 < T5 × RENDER_SCALE_BUDGET`（8）；另留 `T50 < RENDER_DISASTER_MS`（5000）灾难上限；
 *   ③ 不再有绝对毫秒门槛（`RENDER_BUDGET_MS = 250` 已删）。
 *
 * 本机读数（2026-12-18，`.tmp-obs-measure.mts` 每组 5 次）：
 *   T5 min 5.75ms（中位 7.21）/ T50 min 11.39ms（中位 12.08）⇒ 比值 **1.98**，对上限 8 有 ~4× 余量。
 * 参考上限：节点数比 50/5 = 10 —— 「固定开销趋近 0 的纯线性实现」比值趋近 10；本判据假定渲染
 *   固定开销仍占主导（本机实测 T5 里约 5.1ms 是固定开销、每节点 ~0.125ms）。真退化到 O(n²) 量级
 *   比值会跳到数十倍，这条仍会红（见 09-踩坑记录 / 当次执行日志的变异探针读数）。
 *
 * 不取「移出 verify 门禁」或「CI 上跳过」：那会让 windows 上不再有人守这条。
 */
const RENDER_SCALE_BUDGET = 8;
const RENDER_DISASTER_MS = 5_000;
const SMALL_NODES = 5;
const LARGE_NODES = 50;
const RENDER_ROUNDS = 3;

// 判据要做 6 次 render（3 小 + 3 大）：CI windows-latest 单次 50 节点实测 ~250ms ⇒ 默认 5s 超时余量太薄。
vi.setConfig({ testTimeout: 30_000 });

/** 造 n 个链式节点（parentTaskId 串成一条树，覆盖递归缩进路径）。 */
function makeSpans(n: number): TraceSpan[] {
  const spans: TraceSpan[] = [];
  for (let i = 0; i < n; i++) {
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
  return spans;
}

/** 量一次 render 的 wall time（顺带断言渲染内容真的出来了——计时不许空转）。 */
function measureRender(spans: TraceSpan[]): number {
  const start = performance.now();
  const { lastFrame, unmount } = render(<ObservabilityPanel spans={spans} open={true} />);
  const elapsed = performance.now() - start;
  expect(lastFrame() ?? '').toContain(`${spans.length} 条记录`);
  unmount();
  return elapsed;
}

/** 相对判据本体：大 / 小耗时之比达到上限即判红（抽成纯函数，配「判据阶梯自证」用例）。 */
function exceedsScaleBudget(smallMs: number, largeMs: number): boolean {
  return largeMs >= smallMs * RENDER_SCALE_BUDGET;
}

describe('ObservabilityPanel 渲染健壮性冒烟（§6.1，相对判据）', () => {
  it('50 节点渲染耗时 < 5 节点的 8 倍（相对比值，不是 benchmark）', () => {
    const small = makeSpans(SMALL_NODES);
    const large = makeSpans(LARGE_NODES);
    // 交错测量：避免「机器慢的那一段」只砸中一组（只砸中一组会把比值推向任一端）。
    const tSmall: number[] = [];
    const tLarge: number[] = [];
    for (let round = 0; round < RENDER_ROUNDS; round++) {
      tSmall.push(measureRender(small));
      tLarge.push(measureRender(large));
    }
    // v5.0 T1：取最小值（过滤并行负载尖峰）。
    const minSmall = Math.min(...tSmall);
    const minLarge = Math.min(...tLarge);
    expect(minSmall).toBeGreaterThan(0);
    expect(
      minLarge,
      `50 节点单次渲染 ${minLarge.toFixed(2)}ms 超过灾难上限 ${RENDER_DISASTER_MS}ms`,
    ).toBeLessThan(RENDER_DISASTER_MS);
    const ratio = minLarge / minSmall;
    expect(
      exceedsScaleBudget(minSmall, minLarge),
      `5 节点 ${minSmall.toFixed(2)}ms / 50 节点 ${minLarge.toFixed(2)}ms ⇒ 比值 ${ratio.toFixed(2)}（上限 ${RENDER_SCALE_BUDGET}）`,
    ).toBe(false);
  });

  it('判据阶梯自证：1.98 倍过、恰好 8 倍起判红（恒绿 / 恒空两种废实现都过不去）', () => {
    // 本机实测读数（.tmp-obs-measure.mts）：5 节点 5.75ms / 50 节点 11.39ms ⇒ 1.98
    expect(exceedsScaleBudget(5.75, 11.39)).toBe(false);
    // 整体慢 17 倍、比值不变 ⇒ 仍过（run 50140198849 的 windows 252ms 就是这一格）
    expect(exceedsScaleBudget(100, 199)).toBe(false);
    // 边界：7.99 倍过、恰好 8 倍判红（把常数改大 / 改小都红在这两条）
    expect(exceedsScaleBudget(10, 79.9)).toBe(false);
    expect(exceedsScaleBudget(10, 80)).toBe(true);
    // 否定面：超线性退化（节点 10 倍、耗时 25 倍）必判红
    expect(exceedsScaleBudget(10, 250)).toBe(true);
  });
});
