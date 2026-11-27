# 执行日志 — v5.6 候选 7（判据失败时可归因）

> 日期：2026-11-27
> 用户裁决：**两件全确认** —— ① C4a/b/c 换新 guard 走 supersede（授权 `--approved-by user`）；
> ② B 层 digest 尾部**做**（「屏上直接看到原因」胜过「去打开一个文件」）。
> **补一条硬要求**：M2「信号行在尾部窗口之外（300 行里的第 20 行）仍必须出现」——
> 要**造一个真实的 300 行输出、信号行在第 20 行**，不是「假设信号行在第 20 行」，
> 否则 M2 测的就成了「信号行在尾部窗口内」的假绿。
> 顺序：A → B → 升级判据 → 全量 verify，每步配探针。

---

## 一、先分清责任方（改代码之前）

上一轮把病根判成「执行器把输出吞了」，**这个判断是错的**，本轮先纠正：

| 谁 | 事实 | 证据 |
|---|---|---|
| 执行器 `writeEvidenceLog()` | **一直是全量写的**（`:324-347`，`stdout+stderr` 原样落盘） | 失败日志确实有 `# cmd:` / `# exitCode:` / `# --- 以下为 stdout+stderr 全文 ---` 头 |
| 判据脚本（C4a/b/c 内联 `node -e`） | 捕获了 `const out = (r.stdout||'')+(r.stderr||'')`，**失败时只 `console.error('…退出码='+r.status)`，`out` 从未输出** | 证据日志「全文」段真的只有那一行 |

所以**执行器再改也救不回一段没被打印过的输出** ⇒ 修必须落在判据侧（A 层）；
执行器层（B 层）只是「以后别人写的判据」的通用兜底。

读数（不是推断）：`.git/concertoai-instruction-evidence/` 476 份日志里 **65 失败**，
`C4a` 3/14、`C4b` 3/13、`C4c` 5/13 ⇒ verify 类判据失败率 **≈ 1/3**；
失败形态全是 `exitCode=1`、**没有 124** ⇒ 不是判据超时，是 vitest 内部某条用例超时（候选 6 同源）。

---

## 二、A 层：`scripts/verify-guard.mjs`（`a8e1a11`）

新增两个文件：

- `scripts/lib/signal-lines.mjs` —— 信号行口径的**唯一真相**
  （`stripAnsi` / `splitLines` / `isSignalLine` / `collectSignalLines` / `tailWindow`）；
- `scripts/verify-guard.mjs` —— verify 类判据的**唯一执行形状**。

输出契约：

| 情况 | 输出 |
|---|---|
| 通过 | **只一行**：`C4a OK 202 文件 / 2924 用例` |
| 失败 | 首行保持旧文案 `C4a FAIL verify 退出码=1`（既有 grep/摘要依赖），其后：`✗ 信号行（≤8 条）` + `⋯ 尾部 40 行（共 N 行，已省略 M 行）` |

三个设计决定，各自都有理由：

1. **信号行与尾部是两个独立窗口**——失败点常在中段（vitest 先打 200 行进度再打
   `AssertionError`），只看尾部 40 行会漏掉最该看的那一行。这正是用户补的 M2。
2. **三种「不是 0」分开说**：无法启动（ENOENT）/ 超时 / 非 0 退出。混成一句「失败」
   正是候选 7 的病根 —— 下一个人得重新猜「是依赖没装还是用例红」。
3. **全文不另存**：guard 的 stdout/stderr 被 `writeEvidenceLog()` 原样收走。
   一处存储，不制造第二个真相源。

---

## 三、B 层：`scripts/instruction-state.mjs`（`a5496cc`）

| 改动 | 说明 |
|---|---|
| `digestOf` 失败时补信号行 | 只在 `!pass` 时补（绿路径不加一个字）；≤2 条；**先给信号行留预算再截首行**；省略号只在真截断时加 |
| 四处失败打印各多一行 `证据全文：<logPath>` | `check` / `dedup` / 步进 `--status done` / 终态 `--set-status done`；路径挂在 `run` 上（`recordEvidence()` 一处真相） |
| 删本地 `stripAnsi`，改 `import` A 层实现 | 两处各写一份「什么算失败信号」，迟早出现「guard 说有、摘要说没有」 |

三条不能破的既有约束（都有用例钉着）：≤300 字 / 剥 ANSI / 三个前缀
（`未入库`、`expectContains 缺`、`超时/被杀`）一字不动。

---

## 四、升级判据（`--approved-by user`）

```
update --followup "…" --kind criteria --check "node scripts/verify-guard.mjs --id C4a" --id C4a-g1 --step 4   （C4b/C4c 同，各带 --env）
update --supersede-criterion C4a --by C4a-g1 --reason "…" --approved-by user
```

结果：`C4a/C4b/C4c` → `🔁 SUPERSEDED`（原判据留在 `doneCriteria` 作历史），
新三条 `C4a-g1 / C4b-g1 / C4c-g1` 生效。**断言口径一字未变**（verify exit 0 + README 同数），
变的只是「失败时说什么」。

---

## 五、读数

| 项 | 读数 |
|---|---|
| A 层用例 | 11 条（`tests/scripts/verify-guard.test.ts`） |
| B 层用例 | 7 条（`tests/scripts/instruction-state.test.ts` 新增 describe） |
| 全量 | **202 文件 / 2924 用例**（+1 文件 / +18 用例，逐笔对得上） |
| 三环境 verify | 默认 / `CONCERTOAI_AGENT=concertoai-loop` / `LUMEN_LOCALE=en` **同数 202/2924 全绿** |
| 变异探针 | **14/14 命中**，还原 sha 一致（A 层 M1–M5 + P1/P2；B 层 M6/M6b/M6c/M7/M7b/M7c/M8） |
| 端到端探针 | 8/8（临时状态目录，不碰真记录） |

端到端真实屏上读数（改前 / 改后）：

```
改前：FAIL C4c exit=1 ｜ C4c FAIL verify 退出码=1            ← 什么都不知道
改后：FAIL C9-probe ｜ exit=1 ｜ line-1 ｜ 信号行：Error: Test timed out in 5000ms.
        证据全文：…/concertoai-instruction-evidence/instruction-C9-probe-…log
```

**新判据上线第一天就抓到真红**：`C4a FAIL verify 退出码=1` + 信号行
`× Formatter would have printed the following content` —— 我自己 `--write` 之后
又改了一处用例（`instruction-state.test.ts` 的 `passing.check` 引号形态）。
改前这种红只给「退出码=1」，得重跑一遍才知道是 lint 还是断言。

---

## 六、尺子坏了四次（都留痕，不美化）

1. **`spawnSync('npx.cmd', …)` 在 Node 22 直接 EINVAL** ⇒ 第一轮 7 个探针全部报
   「仍绿」。差点写成「用例没有牙」，实际是**探针根本没跑起来**。改成
   `node node_modules/vitest/vitest.mjs`，并给探针加**第三态**「0 用例跑起来 ⇒ 探针空转（无效）」
   ——「红/绿」之外必须有第三态，否则尺子坏了会被读成结论。
2. **M5 锚点不唯一**：`if (!cases || !files) {` 在 `readExpected()`（README 分支）里
   也出现一次 ⇒ 只改它等于改到另一处 ⇒ 用例照样绿。锚点改带上下文注释才唯一。
3. **预算漏算 1 个字**：`room` 没减省略号 `…` 本身 ⇒ 末尾被
   `slice(0, DIGEST_MAX)` 切掉半句，摘要出现 `信号行：AssertionError: expected 1 to be`
   这种断头话。B 层用例「首行是长噪声时」第一次跑就红在这里。
4. **M6b 第一版没牙**：负例原本只有一行 `Error: …`（exit 0）⇒ 该信号行同时是首行 ⇒
   被去重掉 ⇒ 无论补不补摘要都不含「信号行」。改成「首行 `OK-FIRST`、第二行才是
   `Error: …`」后 M6b 才红。**负例的输入必须让废实现真的走岔路**。

5. **`--testNamePattern` 是正则**：用例标题里的 `**` 会让它 Startup Error ⇒
   两个探针一度报「0 用例跑起来」，脚本已加转义。

### 6.1 附带的正面读数：进程被 Ctrl+C 杀掉，现在也看得出来了

终态 `--set-status done` 第一次跑时，我自己后台起进程的方式不对，C4b-g1 / C4c-g1
收到 `^C`。证据日志（232 字节）现在是：

```
# checkId: C4b-g1
# cmd: node scripts/verify-guard.mjs --id C4b --env CONCERTOAI_AGENT=concertoai-loop
# exitCode: 3221225786          ← 0xC000013A = STATUS_CONTROL_C_EXIT
# pass: false
# --- 以下为 stdout+stderr 全文 ---
^C
```

**改前这一格只会写「退出码=1」**，读的人分不清「用例红了 / 依赖没装 / 我自己把它杀了」。
现在 `exitCode=3221225786` + 全文 `^C` 一眼可判 —— 这是候选 7 想要的第三种可归因。
换到新控制台（`start /min cmd /c`）重跑后：`整条指令 → done（7 条判据全部 exit 0，head=e75d583）`。

---

## 七、未做 / 边界

1. **不抬 `DEFAULT_TIMEOUT_MS`**：本次失败是 `exitCode=1` 而非 `124`，与判据超时无关；
   抬了会掩盖真问题。
2. **不做全局 `testTimeout`、不改 vitest 并发** —— 候选 6 的范围，用户已裁定「逐文件治」。
3. **不动既有 65 份失败历史日志**：它们本身就是「当时不可归因」的证据。
4. guard 只覆盖 verify 类判据的**形状**；其他判据仍各自为政，B 层才是它们的通用兜底。
5. **流程偏差（如实记）**：候选 7 没有先 `instruction-state write` 一条独立指令记录——
   会话是从交接单续上的，接着改的是候选 3 那条已 `done` 的记录（用户批准的 supersede 就落在它上面）。
   为了不破坏该记录里 102KB 证据与 supersede 留痕，**没有覆盖它**；候选 7 的完成状态
   落在看板 + 本日志 + 三笔提交上。下次同类任务应在开工前写独立记录。

Agent: concertoai-loop
