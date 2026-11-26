/**
 * 「信号行」提取 —— 判据诊断的**唯一真相**（候选 7：红时不可归因）。
 *
 * ## 这个模块存在的理由
 *
 * v5.6 候选 3 收尾时，`instruction-state` 的三条 verify 判据失败过 65 次，落盘的证据
 * 全文只有两行：`# cmd: …` + `C4c FAIL verify 退出码=1`。**不是执行器没存全文**
 * （`writeEvidenceLog()` 一直是全量写的），而是**判据脚本自己把 verify 的输出吞了**：
 * 它捕获了 stdout/stderr，失败时却只打一句退出码。
 *
 * 所以「可归因」必须做在**两层**，两层的判据口径得是同一套（否则 A 层打出来的信号行
 * 与 B 层写进摘要的信号行会各说各话）：
 *
 * - A 层 `scripts/verify-guard.mjs`：失败时把「信号行 + 尾部 + 行数」打到 stdout/stderr，
 *   由证据日志原样收走（一处存储，不产生第二个真相源）；
 * - B 层 `scripts/instruction-state.mjs`：任何判据失败时把信号行塞进 digest，
 *   让 JSON / 屏幕直接能看出「哪条红了」，不必去翻 evidence/*.log。
 *
 * ## 为什么信号行要独立于「尾部窗口」
 *
 * 失败点常在中段：vitest 先打 200 行进度、再打 ` FAIL …` 与 `AssertionError: …`，
 * 末尾 40 行反而可能全是收尾行。只看尾部 = 把最该看的那一行漏掉。
 *
 * ## 判据口径（改这里必须同步两层的用例）
 *
 * 只认「一条能定位失败的行」，不认普通业务输出——否则每条噪声都成了信号，
 * 摘要会被垃圾塞满（`DIGEST_MAX=300` 的既有约束）。
 */

/** ANSI 颜色转义：摘要给人读，`\u001b[36m` 这类字节只会让日志变成乱码。 */
export const ANSI_RE = /\u001b\[[0-9;]*m/g;

/** 剥掉 ANSI 颜色码（不剥别的控制字符——那属于「原样保留证据」的范围）。 */
export const stripAnsi = (text) => String(text ?? '').replace(ANSI_RE, '');

/**
 * 信号行的形状。逐条都来自实测见过的失败输出，不做「看起来像失败」的猜测：
 *
 * - `FAIL  tests/cli/x.test.ts > …`：vitest 的失败文件行（前面常有一个空格）；
 * - `× suite > case` / `✗ …`：vitest / jest 的失败用例行；
 * - `AssertionError:` / `Error: Test timed out in 5000ms.` / `TypeError:` …：异常首行；
 * - `Failed to load url …`：模块加载失败（配置错，不是断言错）；
 * - `ENOENT:`：文件没找到（常常是 fixture 路径漂了）；
 * - `npm ERR!`：命令本身没起来（脚本名写错 / 依赖缺失）。
 */
const SIGNAL_PATTERNS = [
  /^FAIL\b/,
  /^[×✗]/,
  /^AssertionError\b/,
  /^(?:Unhandled\w*Error|TypeError|ReferenceError|SyntaxError|RangeError|Error)\b/,
  /^Test timed out in \d+\s*ms\b/,
  /^Failed to (?:load|run)\b/,
  /^ENOENT\b/,
  /^npm ERR!/,
];

/** 单行是否算信号行（先 trim 再判，避免缩进影响）。 */
export function isSignalLine(line) {
  const text = String(line ?? '').trim();
  if (text.length === 0) return false;
  return SIGNAL_PATTERNS.some((re) => re.test(text));
}

/** 按行切开并去空行、逐行 trim（剥色后切，避免颜色码把一行劈成两行）。 */
export function splitLines(text) {
  return stripAnsi(text)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * 收集信号行：**去重、保序、限量**。
 *
 * 去重是必要的——vitest 的 `AssertionError` 常在多处重复，8 条上限全被同一句占满，
 * 等于只看了一条。限量是给「刷屏」兜底（AGENTS 边缘路径 ④ 输出超长）。
 */
export function collectSignalLines(text, limit = 8) {
  const max = Math.max(0, Math.floor(Number(limit)) || 0);
  if (max === 0) return [];
  const seen = new Set();
  const picked = [];
  for (const line of splitLines(text)) {
    if (!isSignalLine(line)) continue;
    if (seen.has(line)) continue;
    seen.add(line);
    picked.push(line);
    if (picked.length >= max) break;
  }
  return picked;
}

/**
 * 尾部窗口：返回 `{ lines, tail, total }`。
 *
 * `total` 是**非空行数**（与 `splitLines` 同口径），`omitted = total - tail.length`
 * 要写在输出里——「省略了多少」本身就是可归因的一部分（否则读的人会以为全文就这些）。
 */
export function tailWindow(text, size) {
  const lines = splitLines(text);
  const window = Math.max(0, Math.floor(Number(size)) || 0);
  return {
    lines,
    tail: window === 0 ? [] : lines.slice(-window),
    total: lines.length,
  };
}
