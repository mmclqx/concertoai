/**
 * v5.8 M1 T1.3 —— **Ctrl+C 接线**源码护栏（闸门 A 全选 A，2026-12-21）。
 *
 * ## 这条为什么必须存在
 *
 * `ink/` 默认 `exitOnCtrlC: true`：`node_modules/ink/build/components/App.js:151` 在 `emit('input')`
 * **之前**就把 `\x03` 截走并 unmount ⇒ `App.tsx` 里三处 Ctrl+C 分支（审批拒绝 / 流式中止 / 空闲退出）
 * 在真机上**全是死代码**。v5.8 M1 在 `src/cli/chat.tsx` 的**两处** `render(...)` 上加了
 * `{ exitOnCtrlC: false }`，它们才第一次变成可达路径。
 *
 * ⚠️ **假绿口子**：`ink-testing-library` 硬编码 `exitOnCtrlC: false`（与生产默认**相反**）⇒ 单测
 * 里按 Ctrl+C 的用例天然会走「可达」那一支，**单测绿不能证明生产可达**。所以这里用源码护栏钉住
 * 「**生产那两处 render 真的传了**」：
 *
 * | 编号 | 判据 | 挡住的废实现 |
 * |---|---|---|
 * | W1 | `chat.tsx` 的 `render(` 恰好 **2** 处（App + SessionPicker），**每一处**区段里都有 `exitOnCtrlC: false` | 只改一处漏另一处；只写一次 `includes` 掩盖第二处 |
 * | W2 | `PromptInput.tsx` 的 `useInput` 里、在 `key.return` 分支**之前**有 `if (key.ctrl) return` | 关了 exitOnCtrlC 却没加守卫 ⇒ Ctrl+C 变成往输入框塞一个 `c` |
 * | W3 | `App.tsx` 代码行上：`process.exit(130)` **2** 处（空闲 Ctrl+C + SIGINT 兜底）/ 裸 `exit();` **1** 处（Esc） | 空闲 Ctrl+C 保持退出码 0；或把 Esc 也顺手改了（裁决只点了 Ctrl+C） |
 * | W4 | `SessionPicker.tsx` 的 `useInput` 认 `input === 'c' && key.ctrl` ⇒ `onCancel()` | Ctrl+C 落到「无反应」/ `onCancel` 不调 |
 *
 * 判据是纯函数 + 构造样本的**否定面自证**：尺子坏了（正则漂移 / 恒真）时，本文件自己会红。
 * 配变异探针：删掉其中一处 `exitOnCtrlC: false` ⇒ W1 必红（见 T1.3 执行日志）。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (rel: string): string => readFileSync(path.join(REPO, rel), 'utf8');

/** `chat.tsx` 的 `render(` 区段检查结果（纯函数，便于喂构造样本）。 */
interface RenderWiring {
  /** `render(` 出现次数。 */
  count: number;
  /** 每一段（从该 `render(` 到下一个 `render(` 或文末）是否带 `exitOnCtrlC: false`。 */
  wired: boolean[];
  /** 至少 1 处且**全部**带 —— 0 处是 fail-closed（作用域空集不算通过）。 */
  allWired: boolean;
}

/**
 * 纯函数：按 `render(` **切段**，逐段判断有没有 `exitOnCtrlC: false`。
 * 不能只用 `src.includes('exitOnCtrlC: false')` —— 那会被「只改了一处」骗过去。
 */
function inspectRenderWiring(src: string): RenderWiring {
  const segments = src.split('render(').slice(1);
  const wired = segments.map((seg) => seg.includes('exitOnCtrlC: false'));
  return { count: segments.length, wired, allWired: wired.length > 0 && wired.every(Boolean) };
}

/**
 * 纯函数：`PromptInput.tsx` 的 `useInput` 回调里、在 `key.return` 分支**之前**有没有 `key.ctrl` 守卫。
 * 顺序要紧：守卫放在 `key.return` 之后等于没拦（Enter 的 Ctrl+Enter 之类会先被吃掉分支）。
 */
function hasCtrlGuardBeforeReturnBranch(src: string): boolean {
  const useInputAt = src.indexOf('useInput(');
  if (useInputAt === -1) {
    return false;
  }
  const returnBranchAt = src.indexOf('if (key.return && !key.shift)', useInputAt);
  if (returnBranchAt === -1) {
    return false;
  }
  const before = src.slice(useInputAt, returnBranchAt);
  return /if \(key\.ctrl\)\s*\{\s*return;\s*\}/.test(before);
}

/** 纯函数：`App.tsx` 的**代码行**退出形态（注释里的 `exit()` 字样不算）。 */
function exitForms(src: string): { exit130: number; bareExit: number } {
  const lines = src
    .split('\n')
    .filter((l) => /^\s*(?:process\.)?exit\(/.test(l))
    .map((l) => l.trim());
  return {
    exit130: lines.filter((l) => l.includes('process.exit(130)')).length,
    bareExit: lines.filter((l) => l === 'exit();').length,
  };
}

/** 纯函数：`App.tsx` 里「空闲 Ctrl+C」那一支（从 `if (input === 'c' && key.ctrl) {` 到 `if (key.escape)`）。 */
function idleCtrlCBlock(src: string): string | null {
  const start = src.indexOf("if (input === 'c' && key.ctrl) {");
  if (start === -1) {
    return null;
  }
  const end = src.indexOf('if (key.escape)', start);
  return src.slice(start, end === -1 ? start + 800 : end);
}

describe('W1 chat.tsx：两处 render( 各自都带 exitOnCtrlC: false', () => {
  it('真源码：render( 恰好 2 处，两段都 wired', () => {
    const src = read('src/cli/chat.tsx');
    const w = inspectRenderWiring(src);
    expect(
      w.count,
      'chat.tsx 应有且仅有两处 render(（App 与 SessionPicker）；多一处没接线就漏了',
    ).toBe(2);
    expect(w.wired, `两处 render 都要带 exitOnCtrlC: false（按 render( 切段各自校验）`).toEqual([
      true,
      true,
    ]);
    expect(w.allWired).toBe(true);
  });

  it('判据阶梯自证（否定面）：只改一处 ⇒ allWired=false；0 处 ⇒ fail-closed', () => {
    const both = 'render(<A />, { exitOnCtrlC: false });\nrender(<B />, { exitOnCtrlC: false });';
    const onlyFirst = 'render(<A />, { exitOnCtrlC: false });\nrender(<B />);';
    const onlySecond = 'render(<A />);\nrender(<B />, { exitOnCtrlC: false });';
    const none = 'render(<A />);\nrender(<B />);';
    const noRender = 'const x = 1;';

    expect(inspectRenderWiring(both)).toEqual({ count: 2, wired: [true, true], allWired: true });
    expect(inspectRenderWiring(onlyFirst)).toEqual({
      count: 2,
      wired: [true, false],
      allWired: false,
    });
    expect(inspectRenderWiring(onlySecond)).toEqual({
      count: 2,
      wired: [false, true],
      allWired: false,
    });
    expect(inspectRenderWiring(none).allWired).toBe(false);
    // 作用域空集 fail-closed：「一处都没找到」不是「全部接线」
    expect(inspectRenderWiring(noRender)).toEqual({ count: 0, wired: [], allWired: false });
  });
});

describe('W2 PromptInput.tsx：useInput 里 key.ctrl 守卫在 key.return 分支之前', () => {
  it('真源码：守卫在', () => {
    const src = read('src/ui/PromptInput.tsx');
    expect(hasCtrlGuardBeforeReturnBranch(src), 'PromptInput.tsx 缺 key.ctrl 守卫').toBe(true);
  });

  it('判据阶梯自证（否定面）：删掉守卫 / 守卫放到 return 分支之后 ⇒ false', () => {
    const good = `useInput((input, key) => {\n  if (!active) { return; }\n  if (key.ctrl) { return; }\n  if (key.return && !key.shift) { onSubmit(value); }\n});`;
    const noGuard = `useInput((input, key) => {\n  if (!active) { return; }\n  if (key.return && !key.shift) { onSubmit(value); }\n});`;
    const guardAfter = `useInput((input, key) => {\n  if (key.return && !key.shift) { onSubmit(value); }\n  if (key.ctrl) { return; }\n});`;
    const guardOutside = `if (key.ctrl) { return; }\nuseInput((input, key) => {\n  if (key.return && !key.shift) { onSubmit(value); }\n});`;

    expect(hasCtrlGuardBeforeReturnBranch(good)).toBe(true);
    expect(hasCtrlGuardBeforeReturnBranch(noGuard)).toBe(false);
    expect(hasCtrlGuardBeforeReturnBranch(guardAfter)).toBe(false);
    expect(hasCtrlGuardBeforeReturnBranch(guardOutside)).toBe(false);
  });
});

describe('W3 App.tsx：空闲 Ctrl+C = process.exit(130)；Esc 仍是 exit()（退出码 0，裁决未动它）', () => {
  it('真源码：代码行上 process.exit(130) ×2（Ctrl+C + SIGINT 兜底）/ 裸 exit(); ×1（Esc）', () => {
    const src = read('src/ui/App.tsx');
    const f = exitForms(src);
    expect(f.exit130, 'process.exit(130) 应恰好 2 处（空闲 Ctrl+C + SIGINT 兜底）').toBe(2);
    expect(f.bareExit, '裸 exit(); 应只剩 1 处（Esc 空闲支）').toBe(1);
  });

  it('真源码：Ctrl+C 那一支写的是 process.exit(130)；Esc 那一支没有 130', () => {
    const src = read('src/ui/App.tsx');
    const cc = idleCtrlCBlock(src);
    expect(cc, "找不到 if (input === 'c' && key.ctrl) { 分支").not.toBeNull();
    expect(cc ?? '', 'Ctrl+C 分支应含 writeHandoffOnExit() 与 process.exit(130)').toContain(
      'writeHandoffOnExit()',
    );
    expect(cc ?? '').toContain('process.exit(130)');

    const escAt = src.indexOf('if (key.escape)');
    expect(escAt).toBeGreaterThan(-1);
    const escBlock = src.slice(escAt, escAt + 600);
    expect(escBlock, 'Esc 空闲支应仍是 exit();').toContain('exit();');
    expect(escBlock, 'Esc 支不该出现 process.exit(130)（裁决只点了 Ctrl+C）').not.toContain(
      'process.exit(130)',
    );
  });

  it('判据阶梯自证（否定面）：130 被改回 exit() ⇒ exit130=1；注释里的 exit() 不算退出点', () => {
    const scrolledBack = `if (input === 'c' && key.ctrl) {\n  writeHandoffOnExit();\n  exit();\n}\nif (key.escape) {\n  writeHandoffOnExit();\n  exit();\n}\n`;
    const f = exitForms(scrolledBack);
    expect(f.exit130).toBe(0);
    expect(f.bareExit).toBe(2);

    const withComment = `// 原来走 exit()\nprocess.exit(130);\nexit();\n`;
    expect(exitForms(withComment)).toEqual({ exit130: 1, bareExit: 1 });
  });
});

describe('W4 SessionPicker.tsx：Ctrl+C ⇒ onCancel()', () => {
  it('真源码：useInput 用 input（不是 _input）且认 c + ctrl ⇒ onCancel()', () => {
    const src = read('src/ui/SessionPicker.tsx');
    expect(src).toMatch(/useInput\(\(input, key\)/);
    const at = src.indexOf("input === 'c' && key.ctrl");
    expect(at, 'SessionPicker 缺 Ctrl+C 分支').toBeGreaterThan(-1);
    const block = src.slice(at, at + 200);
    expect(block, 'Ctrl+C 分支里应调 onCancel()').toContain('onCancel()');
  });

  it('判据阶梯自证（否定面）：只认 key.escape（原状）⇒ 找不到 c + ctrl 分支', () => {
    const oldSrc = `useInput((_input, key) => {\n  if (key.escape) { onCancel(); }\n});`;
    expect(oldSrc.includes("input === 'c' && key.ctrl")).toBe(false);
    expect(/useInput\(\(input, key\)/.test(oldSrc)).toBe(false);
  });
});
