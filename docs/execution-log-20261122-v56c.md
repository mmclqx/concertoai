# 执行日志 2026-11-22 —— v5.6 候选 2：`chat --model auto` 真机崩溃（四层拆分落地）

> 口径（用户 2026-11-19 裁决，原文见 `.git/concertoai-current-instruction.json`）：
> **① 与 ② 都做，先 2 后 3，每层独立提交。**
> ① 根因层：`resolveRuntimeProvider` 补 `auto` 展开（唯一展开点），删掉 `resolveVerbRuntime` 的重复；
> ② 放大器层：让「算不出来」变成可读状态，而不是把 Ink 树打挂。
> 承接：`docs/execution-log-20261117-v56.md` §8.1（该条一直挂账未动）。

---

## 一、先取证：改前的真机形态（这条决定后面所有判据）

`.tmp-v56-min.mjs`（独立脚本、边收边写盘、不调 `term.kill()`）+ `.tmp-v56-head-en.log`
（`git worktree add` 出的 `961a327` 单独构建，证「不是本轮引入」）：

```
🎉 欢迎使用 ConcertoAI！
 ERROR  未知模型: auto
 - priceFor (…/chunk-UEQUVZWP.js:84:11)
 - costFor  (…/chunk-UEQUVZWP.js:89:17)
 - App      (…/chat-6GI55WAT.js:5654:65)
[onExit] exitCode=0
```

**三条同时成立**：状态条从未出现（TUI 死了）、屏幕上有 `ERROR` + React 栈、**退出码 0**。
第三条是本轮最贵的读数——它意味着任何「只看退出码」的检查在真机上全是绿的。

---

## 二、四层落地（每层一个提交，可单独 revert）

| 层 | 提交 | 关键决定 |
|---|---|---|
| 层 1（根因） | `0e770b2` | 展开上移到 `resolveRuntimeProvider`（chat/run/三动词共用），删掉 `resolveVerbRuntime` 那份重复并留墓碑。顺带修掉用例抓出的**另外两处漏点**：`resolveVerbClient` 的 `options.model ?? resolveModel(undefined)`（`??` 只兜 undefined ⇒ `-m auto` 原样漏进成本回执） |
| 层 2 | `fce6217` | `maybeSwitchModel` 在 `applyPeakStrategy` **之前**展开：`currentModel` 同时是决策输入与「保持主模型 X」文案取值。文案只定义一处（`auto.ts` 的 `autoPresetNotice()`，`resolveModel` 与它共用） |
| ②a | `0de1f83` | `AutoNotExpandedError`（`code='AUTO_NOT_EXPANDED'`）。理由：`未知模型: gpt-9` 该怪用户、`auto` 走到计价该怪我们 —— **同一句话把责任指错了人**。`code` 与语言无关，`models.ts` 保持零 i18n 依赖；不 import `AUTO_MODEL`（`auto.ts` 已 import `models.ts`，反向成环）改为内联同值 + 同值护栏用例 |
| ②b | `716b72a` | `App.tsx` 成本计算包 try/catch ⇒ `costUnavailableNote`；`StatusBar` 传了它就**不显示金额、不标档位、缓存行也不带金额**；`costCompareNote` 一并抑制（它的 `actual` 会变 0.00，同样是把没算出来说成 0） |

用例：`tests/cli/provider-runtime-auto.test.ts`（8）· `tests/core/model-switcher-auto.test.ts`（8）·
`tests/model/models-auto-error.test.ts`（5）· `tests/ui/cost-unavailable.test.tsx`（6）。

---

## 三、真 TTY 三层读数（`.tmp-v56c-pty-auto.mjs`）

同一把尺子换期望，三个角色：

| 角色 | 变异 | zh / en 读数 |
|---|---|---|
| `base` | 无（当前 HEAD） | **16/16**：`模型: deepseek-v4-flash`、有 `成本: ¥`、无「成本不可用」、无 ERROR |
| `m6a` | 撤掉层 1 **与**层 2 的展开，留 ②b | **14/14**：`模型: auto` + 「成本不可用（模型 auto 未能计价）」+ 无 ERROR + **成本这一栏没有金额** |
| `m6b` | m6a + 撤掉 ②b 的 catch | **9/9**：状态条**没出现** + 有 `ERROR` + 崩在「auto 预设未展开」+ 无「成本不可用」（=`exitCode=0`，与改前读数同形） |

`m6a` / `m6b` 是本轮「探针有牙」的自证：**没有 m6b 的红，`base` 的绿说明不了尺子看得见崩溃。**

隔离自证（AGENTS「注入类验证先自证探针通电」）：真实 `~/.concertoai/handoffs` 目录数
**增量 0**（1 → 1），且每个临时 home 里都落了 `.concertoai`（子进程确实在写，只是写在临时目录）。

---

## 四、三环境 verify

| 环境 | 文件 | 用例 | failed |
|---|---|---|---|
| 默认 | 198 | 2894 | 0 |
| `CONCERTOAI_AGENT=concertoai-loop` | 198 | 2894 | 0 |
| `LUMEN_LOCALE=en` | 198 | 2894 | 0 |

日志：`.tmp-v56c-verify-default.log` / `.tmp-v56c-verify-agent.log` / `.tmp-v56c-verify-en.log`。
`lint` 409 文件 «No fixes applied»、`tsc --noEmit` 零错误、`check:tests` 通过。

---

## 五、尺子坏了四次（如实记，一个都不删）

1. **PTY 探针全绿时永不退出**：pty 句柄吊着事件循环，而脚本只在失败分支 `process.exit(1)`
   ⇒ 全绿那一轮把外层 180s 超时跑满，读数看起来像「卡死」。修：末尾显式
   `process.exit(failed.length > 0 ? 1 : 0)`。**「绿」被读成「挂」与「红」被读成「绿」同族。**
2. **隔离自证第一版判据写错**：写成「临时目录不在 `os.homedir()` 之下」⇒ Windows 上临时目录
   就在 `C:\Users\<name>\AppData\Local\Temp`，**天生**在 homedir 之下 ⇒ 判据恒红。
   要证的不是「路径前缀不同」，而是「没写到用户真实配置根」⇒ 改成
   「落在 `os.tmpdir()` 内」+「不在 `~/.concertoai` 之下」两条。
3. **M6a 第一版只撤了层 1，读数却是「屏上仍是 deepseek-v4-flash」**——因为 `chat` 走的是
   `resolveStartupModel` → `maybeSwitchModel`（层 2），它先把 `auto` 展开了。
   **结论（重要）：两层是纵深，不是同一条链上的重复；层 1 缺不缺，在 chat 这条路上看不出来。**
   要复现原缺陷必须两层都撤。
4. **m6a 的否定面第一版写成「屏上没有 `¥0.0000`」——那是假判据**：`base` 里 0 token 时
   本来就会合法显示 `成本: ¥0.0000元（空闲价）`。真正要钉的是「成本这一栏没有金额」，
   改成断言不含 `成本: ¥`。另：变异体第一版把 `normalizeModelValue` 变成未使用
   ⇒ tsup dts 阶段 `TS6133` ⇒ **build 退出码 1**（JS 已落盘、PTY 行为也对，但
   「构建红着跑出来的读数」不该留着）⇒ 变异体改成 `rawModel ?? normalizeModelValue(rawModel)`
   让 import 仍被读、语义仍等于「不展开」。

---

## 六、如实记录的边界

- **`m6a` 只是「②b 之牙」的证据，不是「层 1 之牙」**：层 1 的牙由用例
  `tests/cli/provider-runtime-auto.test.ts` 的函数级断言 + 变异探针 M1/M2 提供（见 `0e770b2` 提交说明）。
  本轮没有为「层 1 单独缺失」再造一条 PTY 角色，因为 chat 这条路被层 2 兜住、**造出来也不会红**。
- **状态条 `Cost: ¥0.0000¥（…）` 重复 `¥` + en 下全角括号**（看板 v5.6 候选 3）本轮**未动**：
  它在本轮所有 PTY 读数里都出现了，属另一条候选，**发现就登记、不夹带**。
- **消息标签 `你` / `助手` 未本地化**（同候选 3）同样未动。
- **非 deepseek provider 的 `auto` 仍原样透传**（K14 纪律：只 deepseek 展开）。
  此时 `priceFor` 会抛「未展开」，由 ②b 兜成「成本不可用」——这是**有意的**：
  非 DeepSeek 用户的 `auto` 本就等于配错，但不能因此把界面打挂。

---

## 七、替换符体检

本轮新增/修改的文件逐个计数 **U+FFFD = 0**（计数器先自证：对已知 2 个替换符的样本读数 = 2）。
终端回显里偶见方块属显示问题——**同屏方框外观一模一样，只有计数能定性**。
