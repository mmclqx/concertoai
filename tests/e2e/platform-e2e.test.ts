/**
 * 跨平台 E2E（v3.2 M6 / T6.1）。
 *
 * 端到端串联真实子进程与项目注册表（覆盖 v3.2 跨平台基线）：
 * - E2E-A：命令兼容层映射的命令真实 spawn 成功——Windows 下 `npx` → `npx.cmd` 且 `shell: true`
 *   （规避 v3.1.1 教训：shell:false 直跑 .cmd → ENOENT）；非 Windows 走 `npx`；
 * - E2E-B：project 注册表 add UNC 网络共享路径 → normalize 规范化 + findByPath 精确匹配
 *   （v3.2 M1 / T1.3 UNC 边界，不真实访问网络共享，仅验证注册表逻辑）。
 *
 * 依赖：M1（getPlatformAdapter / projects.ts UNC 规范化）+ v3.1（ProjectRegistry）。
 */

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProjectRegistry } from '../../src/store/projects';
import { getPlatformAdapter } from '../../src/tools/shell';

/**
 * spawn 类用例的显式超时（**2026-11-27 满载实测咬到**，候选 6 的收尾批次）。
 *
 * E2E-A 要真的 spawn 一个 `npx`（Windows 下经兼容层映射成 `npx.cmd` + `shell: true`），
 * 而 Windows 上 `shell: true` 起进程本身就要几百毫秒、`npx` 还要解析一次。vitest 默认
 * `testTimeout` 是 **5000ms**，在 `npm run verify` 的 201 文件并发满载下会逼近它。
 *
 * 实测读数（2026-11-27，**两个全量并排跑** × 2 轮，4 次读数取最大）：
 *   `npx → npx.cmd（win32）/ npx（其他）映射后真实 spawn 成功` **2407ms（48%）**；
 *   同一台机器上 4 次读数在 1414–2407ms 之间漂（-41%），余量只剩 2 倍——换台更慢的
 *   Windows 机器就会红成 `Error: Test timed out in 5000ms`，而**产品一行代码都没错**。
 *
 * ⚠️ 抬高阈值**不改判据**：本文件的断言是「spawn 出来的 stdout 内容 / 注册表匹配结果」，
 * 超时与它们无关；放宽的只是「机器忙时别把等待读成功能坏了」。
 */
const SPAWN_TIMEOUT_MS = 30_000;

vi.setConfig({ testTimeout: SPAWN_TIMEOUT_MS });

let tmp: string;

beforeEach(() => {
  tmp = mkdtempSync(path.join(os.tmpdir(), 'e2e-platform-'));
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe('E2E：Windows spawn 回归（命令兼容层 + shell:true，v3.2 M6 / T6.1）', () => {
  it('npx → npx.cmd（win32）/ npx（其他）映射后真实 spawn 成功', async () => {
    const adapter = getPlatformAdapter();
    const adapted = adapter.adaptCommand('npx --version');
    // Windows：npx.cmd --version；其他：npx --version
    expect(adapted.startsWith(adapter.isWindows ? 'npx.cmd' : 'npx')).toBe(true);

    // 真实 spawn：必须 shell:true（Windows 下 .cmd 无法被 CreateProcess 直接执行，v3.1.1 教训）
    const [bin, ...args] = adapted.split(' ');
    const stdout = await new Promise<string>((resolve, reject) => {
      const child = spawn(bin ?? 'npx', args, { shell: true, cwd: tmp, windowsHide: true });
      let out = '';
      child.stdout?.on('data', (d) => {
        out += String(d);
      });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) {
          resolve(out);
        } else {
          reject(new Error(`spawn 退出码 ${code}：${bin} ${args.join(' ')}`));
        }
      });
    });
    // npx --version 输出形如 "10.x.x"
    expect(stdout.trim()).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('shell:false 直跑 npx.cmd（Windows 旧问题）→ 在 Windows 上会 ENOENT（回归说明）', () => {
    if (!getPlatformAdapter().isWindows) {
      // 非 Windows 无 .cmd 语义，跳过
      return;
    }
    // 仅验证事实：不真正触发 ENOENT（避免跨平台误报），断言适配器确实翻译了命令
    expect(getPlatformAdapter().adaptCommand('npx --version')).toBe('npx.cmd --version');
  });
});

describe('E2E：UNC 路径规范化（project 注册表，v3.2 M6 / T6.1）', () => {
  it('add UNC 网络共享路径 → normalize 规范化 + findByPath 精确匹配（分隔符边界）', async () => {
    const regFile = path.join(tmp, 'projects.json');
    const reg = await ProjectRegistry.load(regFile);
    const uncRaw = '\\\\server\\share\\demo';
    reg.add('share', uncRaw);
    await reg.save();

    // 磁盘持久化 + 重新加载：路径已规范化为 //server/share/demo
    const onDisk = await ProjectRegistry.load(regFile);
    expect(onDisk.get('share')?.path).toBe('//server/share/demo');
    // findByPath 精确匹配项目根（cwd 探测语义：-p 先 chdir 到项目根）
    expect(onDisk.findByPath('//server/share/demo')?.name).toBe('share');
    // 反斜杠原始形态同样命中（normalize 统一分隔符）——仅 win32 断言：
    // 落盘后的 `//server/share/demo` 再规范化时走不到 UNC 分支（已是正斜杠），
    // 会落到 `path.resolve`；POSIX 的 path.posix.resolve 把前导 `//` 压成 `/`，
    // 与原始形态重新规范化得到的 `//server/share/demo` 不相等 ⇒ ubuntu / macOS 必红。
    // 本轮裁决：只改测试、限平台，不改 src/。
    if (process.platform === 'win32') {
      expect(onDisk.findByPath('\\\\server\\share\\demo')?.name).toBe('share');
    }
    // 子目录不命中（精确匹配；子目录探测由 isNested 单元覆盖）
    expect(onDisk.findByPath('//server/share/demo/src')?.name).toBeUndefined();
    // 同前缀非子目录不命中（分隔符边界，非前缀误判）
    expect(onDisk.findByPath('//server/share/demo2')?.name).toBeUndefined();
  });
});
