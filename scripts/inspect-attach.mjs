#!/usr/bin/env node
/**
 * 候选 #11 现场取证 · attach 到 `npm run dev:inspect` 起的进程，读现场读数（只读）。
 *
 * ## 为什么要有这个脚本
 * 候选 #11（审批框按键全无响应，六次真机复现、每次内存 332 MB → 1.2 GB）**六次都没带 `--inspect`**，
 * 所以 `process._debugProcess` attach 不上、现场一次没抓到。v5.9 开工前已在 `package.json` 加了
 * `dev:inspect`（= `tsx --inspect src/cli/index.ts`，不改运行时行为）；本脚本是**照着做**的那一步：
 * 第七次复现时在**另一个终端**里跑它，把读数抄进 `docs/03-开发计划与任务/TASKS.md` 候选 #11 行。
 *
 * ## 用法
 *   # 1) 主终端：用带 inspector 的入口起（stderr 会打 `Debugger listening on ws://127.0.0.1:9229/<uuid>`）
 *   npm run dev:inspect
 *   # 2) 复现（审批框弹出、按键无响应、内存涨）后，**先别杀进程**，另开一个终端：
 *   node scripts/inspect-attach.mjs
 *   # 可选：只打印自定表达式（默认表达式见 DEFAULT_EXPR）
 *   node scripts/inspect-attach.mjs --expr "performance.getEntriesByType('measure').length"
 *   # 可选：直接给 ws 地址（默认自动从 http://127.0.0.1:9229/json/list 取第一个 target）
 *   node scripts/inspect-attach.mjs --ws ws://127.0.0.1:9229/<uuid>
 *
 * ## 它读什么（默认表达式）
 *   measures  = performance.getEntriesByType('measure').length   —— React dev reconciler 的条目数（#11 静态排查一）
 *   mem       = process.memoryUsage()                            —— 堆 / RSS（对照真机读数 1.2 GB）
 *   handles   = process._getActiveHandles().length               —— stdin / stdout / 定时器还有几个
 *   requests  = process._getActiveRequests().length
 *   nodeEnv   = process.env.NODE_ENV                             —— 应是 null（未设 ⇒ React 走 development 版）
 *   uptimeS   = 进程活了多久
 *
 * ## 端口口径（2026-12-27 实测）
 *   - `tsx --inspect` 的 inspector 端口**恒 9229**（连跑 4 次都是 `ws://127.0.0.1:9229/<uuid>`，uuid 每次不同）；
 *   - **9229 被占时不会报错退出**：stderr 打一行 `Starting inspector on 127.0.0.1:9229 failed: address already in use`，
 *     程序照常跑（exit 0）⇒ 这时 attach 会 `ECONNREFUSED`。**看到 attach 失败先看主终端 stderr 有没有这行**；
 *   - 想换端口：`node --inspect=9230` 之类不能直接写进 npm script 参数，需改脚本或设 `NODE_OPTIONS`。
 *
 * ## 它不能测什么（别越界）
 *   - **不能证明按键可达 / 不能修 #11**：它只读内存与计数器（#11 本体是「审批框收不到按键」）；
 *   - 不 pause、不改状态；`Runtime.evaluate` 在事件循环被卡死时也会无响应（5s 超时退出码 2 本身就是读数：
 *     「事件循环卡住了」）；
 *   - 进程已被强杀 ⇒ 无 target 可 attach（`/json/list` 空数组）。
 */
const PORT = 9229;

function parseArgs(argv) {
  const out = { ws: null, expr: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--ws') out.ws = argv[++i] ?? null;
    else if (a === '--expr') out.expr = argv[++i] ?? null;
  }
  return out;
}

const DEFAULT_EXPR = `JSON.stringify({
  measures: performance.getEntriesByType('measure').length,
  mem: process.memoryUsage(),
  handles: process._getActiveHandles().length,
  requests: process._getActiveRequests().length,
  nodeEnv: process.env.NODE_ENV ?? null,
  uptimeS: Math.round(process.uptime()),
})`;

const args = parseArgs(process.argv.slice(2));
let wsUrl = args.ws;

if (!wsUrl) {
  let targets;
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
    targets = await res.json();
  } catch (error) {
    console.error(`无法访问 http://127.0.0.1:${PORT}/json/list ——`, error?.cause?.code ?? error?.message ?? error);
    console.error('检查：① 主终端是不是用 `npm run dev:inspect` 起的；② 主终端 stderr 有没有 "address already in use"；③ 进程是不是已经被杀了。');
    process.exit(1);
  }
  const pick = targets.find((t) => t.webSocketDebuggerUrl);
  if (!pick) {
    console.error('端口在，但没有可 attach 的 target：', JSON.stringify(targets).slice(0, 400));
    process.exit(1);
  }
  console.log(`target: ${pick.title ?? ''} | ${pick.url ?? ''} | ${pick.webSocketDebuggerUrl}`);
  wsUrl = pick.webSocketDebuggerUrl;
}

const ws = new WebSocket(wsUrl);
const timer = setTimeout(() => {
  console.error('timeout：5 秒内没有响应 —— 若此时主终端确实卡着，这本身就是读数（事件循环被卡住）');
  process.exit(2);
}, 5000);

ws.addEventListener('open', () => {
  ws.send(
    JSON.stringify({
      id: 1,
      method: 'Runtime.evaluate',
      params: { expression: args.expr ?? DEFAULT_EXPR, returnByValue: true },
    }),
  );
});

ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(String(ev.data));
  if (msg.id !== 1) return;
  clearTimeout(timer);
  if (msg.error) {
    console.error('error:', JSON.stringify(msg.error));
    process.exit(1);
  }
  const r = msg.result?.result;
  if (r?.value !== undefined) {
    // 默认表达式是 JSON.stringify(...) ⇒ 这里再解一次，方便肉眼
    try {
      console.log('value:', JSON.stringify(JSON.parse(r.value), null, 1));
    } catch {
      console.log('value:', r.value);
    }
  } else {
    console.log('result:', r?.description ?? JSON.stringify(msg.result));
  }
  ws.close();
  process.exit(0);
});

ws.addEventListener('error', (ev) => {
  clearTimeout(timer);
  console.error('ws error:', ev?.message ?? ev);
  process.exit(1);
});
