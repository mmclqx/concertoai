# 16 · CI 容量补跑（macOS）—— 方案 / PAT 设置 / 判据 / 上限

> 落地版本：**5.6.3**（2026-12-19）· 来源：CI 候选 #7（2026-12-19 用户裁决：选 B「`workflow_run` 触发的补跑 workflow」，
> 「要专业的、彻底的」）
> 相关：`.github/workflows/macos-rerun.yml` · `scripts/macos-rerun.mjs` · `scripts/lib/macos-rerun.mjs` ·
> `tests/scripts/macos-rerun.test.ts` · 看板 [`03-开发计划与任务/TASKS.md`](03-开发计划与任务/TASKS.md) CI 候选队列 #7

---

## 一、真因（先确认「要治的是什么」）

**不是代码**。GitHub hosted **macOS arm64** runner 的资源池容量不足：CI run 的 macOS job 排队 **15:00** 后
conclusion = `cancelled`，此时

- `runner_name` **为空**（从未分配过 runner）
- `steps` **为 0**（`Set up job` 都还没开始）
- annotation 原文两条：
  - `The job was not acquired by Runner of type hosted even after multiple attempts`
  - `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times.`

**实测读数（2026-12-17→19，最近 15 个 run 的 macOS job）**：`success 7 / cancelled 8 / failure 0`。
⇒ **拿到 runner 就 100% 一次通过**。所以要做的是「**只在这一种真因下自动补跑**」，不是放宽阈值、
不是跳过 macOS、不是 `continue-on-error`（那等于把 macOS 这道门永久关掉）。

判据出处：`.tmp-c62-mac-tally.out`（一次性脚本，读数抄在 `docs/execution-log-*.md` 里）。

---

## 二、判据（按真因判，三步）

| 步 | 条件 | 动作 | 为什么 |
|---|---|---|---|
| 1 | 任一 `verify` job 的 conclusion ∈ `{failure, timed_out, startup_failure}` | **skip / `real-failure`** | **真红永不重跑**——重跑会掩盖缺陷（核心否定面） |
| 2 | 有非绿 job，但**不是**「`cancelled` + `runner_name` 空 + `steps` 空」三件套 | **skip / `not-capacity`** | 跑了一半被取消 / 有 runner 但非绿 / conclusion 缺失 ⇒ 原因不是容量 |
| 3 | 非绿全部是容量 cancelled，且 `run_attempt ≤ maxReruns(2)` | **rerun** | 这才叫按真因判 |
| 3' | 同上但 `run_attempt > maxReruns` | **skip / `max-attempts`** | 上限，防循环 |

**第三种结果 fail-closed**（不当成 skip）：`jobs` 里没有一条 `verify` 开头 / `run_attempt` 缺失或 < 1
⇒ `invalid`（退出码 3）。**「读不到读数」绝不能当成「不需要重跑」**。

`verify` 是以 job 名前缀判的（`verify (ubuntu-latest, 22)` / `(windows-latest, 22)` / `(macos-latest, 22)`）——
`smoke` 是 `skipped` 且 `runner_name` 空、`steps` 0 ⇒ **必须被排除**，否则它会把「容量 cancelled」判成
`not-capacity`、于是永远不重跑（用例 D7 钉这条）。

判据唯一实现在 `scripts/lib/macos-rerun.mjs`（纯函数 `decideRerun`）；入口 `scripts/macos-rerun.mjs`
**不复制任何判定逻辑**（第二个真相源 = 判据会漂）。

---

## 三、上限（重试次数）与「重跑了几次」怎么看

**按 `run_attempt` 节流，不自己记账**：

```
run_attempt = 1 + 已重跑次数（含人工重跑）
已重跑次数 = run_attempt - 1
```

- `--max-reruns 2` ⇒ `run_attempt` 1 允许重跑（→2）、2 允许重跑（→3）、**3 起停**。
- 为什么不用自己的计数器：计数器会丢（脚本崩、人工重跑、换机器跑）；`run_attempt` 由 GitHub 单调递增。
- 为什么 `--watch` 在**本 job 内**等新 attempt 出结论：不依赖「rerun 之后 GitHub 会不会再发上一次
  `workflow_run`」这个未定行为。即使它也发，`if: … workflow_run.run_attempt == 1`（见 §四）会让它 skip，
  避免两个驱动源同时去 rerun（打架 + 突破上限）。
- **怎么看「重跑了几次」**：`--apply --watch` 的 job 会把一张表写进 GitHub Step Summary（`$GITHUB_STEP_SUMMARY`）：
  `| 第几个 attempt | 判定 | 原因 | 容量 cancelled | 真红 / 其它 |` + `本次实际重跑：**N** 次（上限 2 次）`。
  那一行 `本次实际重跑` 就是「脚本这次重跑了几次」，`reranSoFar = run_attempt - 1` 是「含人工一共重跑了几次」。

---

## 四、workflow 接线（`.github/workflows/macos-rerun.yml`）

```yaml
on:
  workflow_run:
    workflows: ["CI"]
    types: [completed]
permissions:
  contents: read
concurrency:
  group: macos-rerun-${{ github.event.workflow_run.id }}
  cancel-in-progress: false
jobs:
  rerun:
    if: >-
      github.event.workflow_run.event == 'push' &&
      github.event.workflow_run.head_branch == 'main' &&
      github.event.workflow_run.conclusion == 'failure' &&
      github.event.workflow_run.run_attempt == 1
    runs-on: ubuntu-latest
    timeout-minutes: 60
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.workflow_run.head_sha }}
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: node scripts/macos-rerun.mjs --apply --watch --max-reruns 2
        env:
          MACOS_RERUN_PAT: ${{ secrets.MACOS_RERUN_PAT }}
```

四条要点（都有用例钉住，`tests/scripts/macos-rerun.test.ts` F 组）：

1. **只跑 push 到 main 且以 failure 收场的初始 attempt**（`run_attempt == 1`）——PR 不触发、成功的 run 不触发。
2. **`GITHUB_TOKEN` 不当凭据**（只给 `contents: read`）；`workflow_run` 触发的 workflow 的 `GITHUB_TOKEN`
   调不动 `rerun-failed-jobs`。
3. **不 `npm ci`**：脚本只用 Node 内置 `fetch`（零依赖）⇒ 省时间、少失败面。
4. `timeout-minutes: 60`：`--watch` 最坏 = 2 次 × 15 分钟排队 + 跑测，超时兜底。

### 为什么 `rerun-failed-jobs` 能重跑「cancelled」的 job（实测，不是推断）

run `50109165017` 的 per-attempt job 数据（`/actions/runs/{id}/attempts/{n}/jobs`）：

| attempt | ubuntu | windows | macOS |
|---|---|---|---|
| 1 | ✅ 17:05:16 | ✅ 17:05:16 | **cancelled** `runner=(none)` |
| 2 | ✅ **started_at 仍 17:05:16（没被重跑）** | ✅ 同 | cancelled `runner=(none)`（重排了一次） |
| 3 | ✅ 同 | ✅ 同 | ✅ 17:58:59 拿到 runner ⇒ success |

⇒ `rerun-failed-jobs` 把「cancelled（runner 未分配）」算进 failed、**只重跑它**，已成功的 job 不动。

---

## 五、PAT：存哪、怎么配、权限给到多少

**要一个 repo secret，名字固定 `MACOS_RERUN_PAT`**（workflow 里写死这个名字；改了要同步改 YAML + 用例 F1c）。

1. GitHub → 头像 → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**；
2. **Repository access**：`Only select repositories` ⇒ 选本仓库（`mmclqx/concertoai`）——不要给 All repositories；
3. **Permissions**（最小集，别的都留 No access）：
   - **Actions: Read and write**（调 `rerun-failed-jobs` 与读 jobs 都要它）
   - **Metadata: Read**（细粒度 PAT 的必选）
   - Contents：不需要（`checkout` 走 `GITHUB_TOKEN`）
4. 有效期：**建议 90 天**（GitHub 上限有限；过期就换 —— 过期后本 job 会红，见 §六的报错说明）；
5. 生成后把 token 贴进：仓库 → **Settings → Secrets and variables → Actions → New repository secret**：
   - Name：`MACOS_RERUN_PAT`
   - Secret：粘贴 token 值；
6. 本地没法验证（secret 不回读）——**验证方式**：把下一次真实触发跑一遍，看「CI 容量补跑（macOS）」这个
   workflow 的 run 是否变成 `success`（或 Step Summary 里出现那张表）。

> 为什么不用 GitHub App / OIDC：本项目 `publish.yml` 用的是 Trusted Publishing，但补跑需要的是
> 「在 workflow_run 里对**另一个 run** 发 `POST`」——最小可用方案就是 fine-grained PAT。将来若要换 App，
> 换的是 `MACOS_RERUN_PAT` 这个 secret 的取值，脚本与 YAML 不用动。

---

## 六、失败面（每种都是「可归因」，不静默）

| 现象 | 脚本行为 | 屏幕 / Step Summary |
|---|---|---|
| secret 缺失 / 为空 | **exit 1**（fail-closed） | `::error title=CI 容量补跑（macOS）::缺 PAT：… MACOS_RERUN_PAT 为空 …` |
| PAT 过期 / 权限不足（HTTP 401/403） | exit 1，**不重试** | `::error … 401/403 —— 多半是 secret MACOS_RERUN_PAT 缺失、过期或权限不足（需 Actions=Read and write）` |
| 读 jobs 401 | exit 1 | 同上（`error` 里带 `401`） |
| 读不到事件 / 没有 `run_attempt` / 没有 `verify` job | **exit 3**（fail-closed） | `::error … 读数无效：…` |
| 重跑后 `run_attempt` 未推进 | exit 1（报错文本带「未推进」） | fail-closed，不再重试（不死循环） |
| `--watch` 超时 | exit 1 | `watch 超时（等了 Ns …）` |
| 用法错误（`--watch` 没配 `--apply` 等） | **exit 2** | `macos-rerun: …` |

退出码分档：`0` 判定完成 · `1` 动作失败 · `2` 用法错 · `3` 读数无效。

---

## 七、本地怎么复跑（只读，不碰真 run）

```bat
:: 取一个真 run 的 jobs JSON（一次性脚本，或自己用 gh api 存成文件）
node .tmp-c63-fetch-jobs.mjs

:: 离线回放（默认只读：只打印判定，不发请求）
node scripts/macos-rerun.mjs --run-id 50339751584 --run-attempt 1 --jobs-file .tmp-c63-jobs-50339751584-a1.json
::   run 50339751584（macOS 容量 cancelled）⇒ attempt 1 ⇒ rerun（capacity-cancelled）/ outcome=dry-run
::   run 50140198849（windows 真红）        ⇒ attempt 1 ⇒ skip（real-failure）
::   run 50341425568（三平台全绿）           ⇒ attempt 1 ⇒ skip（all-green）
::   同一条再加 --run-attempt 3（人工 rerun 到 3）⇒ skip（max-attempts）

:: 用例（38 条）+ 变异探针
npx vitest run tests/scripts/macos-rerun.test.ts
node .tmp-c63-mutations.mjs
```

**`--jobs-file` 与 `--apply` 互斥**（exit 2）：回放的是假/旧的 jobs，拿它去 POST 会动真 run。

---

## 八、已知边界（如实记）

1. **只有 `verify` 这一组 job 参与判定**（按名字前缀）。将来 ci.yml 改名 / 新增 job（例如 `lint`）要同步改
   `VERIFY_JOB_PREFIX` 或用例 D7——否则新 job 的 cancelled 不被视为容量。
2. **只治 `push → main`**（PR 的 run 仍会偶发 macOS cancelled，人工重跑）。理由：PR 的 run 不能代表 main 的可发布状态。
3. **上限按 `run_attempt` 计**：人工重跑也会占用上限额度（`run_attempt = 1 + 全部重跑`）——这是刻意的
   （「含人工一共重跑几次」才是真相），但意味着「人工重跑两次后，自动化不再补跑」。
4. **不判 `steps` 以外的「半途」证据**（例如 `started_at` 与 `completed_at` 差 15:00）——三件套够用；
   若有一天 GitHub 的 cancelled 形状变了（例如 `runner_name` 有值），会落进 `not-capacity` ⇒ **不重跑**（保守方向）。
5. 本 workflow 自己失败（例如 PAT 过期）**不会**自动重跑自己（它不看 `workflow_run` of itself）。


---

## 九、第一次真触发读数（2026-12-19 02:52 复核）

- CI run `50355609221`（`bc6e0a2`）：ubuntu ✅ / windows ✅ / **macOS `cancelled`（attempt 1，`runner=(none)`、`steps 0`）**。
- 随之 `workflow_run` run **`50358419090`** 被创建、`if:` 放行、跑到 step 4 时 **`MACOS_RERUN_PAT` 为空** ⇒
  `::error … 缺 PAT …` + `exit 1`（**§六 那条 fail-closed 实测生效**；当时 secret 尚未配置）。
- 到此实测过的段：`workflow_run` 触发（3 次）、`if:` 在「全绿」时 skip（2 次）、`if:` 在「failure + `run_attempt==1`」放行 + 缺 PAT fail-closed（1 次）。
- **唯一未验**：`--apply` 真发 `POST …/rerun-failed-jobs` + `--watch` 到 attempt 2 出结论（等 secret 配置后的下一次真触发）。（这条已在 §十 验过）


---

## 十、重跑验证读数（2026-12-19 03:20 复核）—— `--apply` 真发 POST 已通

- **怎么触发**：用户指示本机 `gh run rerun 50358419090 --failed`（驱动 run attempt 1 → 2）。**人手点重跑**，不是 GitHub 再发 `workflow_run`。
- **驱动 run `50358419090`**：attempt 2 的 job `155382085679` `rerun` **success**（19:00:24Z→19:18:48Z，step 4 `success`）⇒ run `conclusion=success`。
- **CI run `50355609221`（`bc6e0a2`）**：`run_attempt` **1 → 2 → 3**；attempt 2 的 macOS 19:00:31Z 重新排队（19:15:32Z 又 `cancelled`，runner 空 / steps 0），**ubuntu / windows 的 `started_at` 仍是 attempt 1 的 18:00:3x**（⇒ `rerun-failed-jobs` 只重跑 failed 那一个 job，真机证据）；attempt 3 macOS 19:15:47Z→19:18:42Z **success** ⇒ run 结论 **success**。
- 脚本日志三行：`attempt 1 ⇒ rerun（capacity-cancelled）` / `attempt 2 ⇒ rerun（capacity-cancelled）` / `attempt 3 ⇒ skip（all-green）`，末行 `outcome=done reruns=2（上限 2）`；`env:` 段 `MACOS_RERUN_PAT: ***`（掩码 ⇒ secret 真读到了）。
- **§九 那条「唯一未验」到这里已验完**。仍**未取证**的一格：「Step Summary 出现表格」——GitHub 的 run/job 页面对 PAT 只回 logged-out 页、API 无 summary 字段（`check-runs/{job}` 的 `output.summary` 为 `null`）。间接证据：日志里没有 `写 summary 失败`（只在 `appendFileSync` 抛错时打）+ 本地用真 jobs JSON 复现的输出与日志逐字一致。**要看那一格得在网页上扫一眼。**

### 新答案：重跑之后 GitHub 还会再发 `workflow_run`

会（此前 §四 写的是「未定行为」）。本轮多出 3 个 `workflow_run` run：

| run | 创建时间 | 被谁触发 | 结论 | 读法 |
|---|---|---|---|---|
| `50366299791` | 18:58:53Z | CI push run `50365695217`（`ccb4bfc`）全绿 | job **skipped** | 第 4 次「全绿即拦」 |
| `50369358781` | 19:15:35Z | CI `50355609221` attempt 2 / **failure** | run **cancelled**，`jobs` 空 | 与在跑的 driver 同 `concurrency` 组（`macos-rerun-50355609221`，CI run id 各 attempt 不变）⇒ 它 pending 时被后来者顶掉，**不是判据出错** |
| `50369934953` | 19:18:45Z | CI `50355609221` attempt 3 / **success** | job **skipped** | `conclusion == failure` 不成立 |

⇒ **`run_attempt == 1` 那条闸仍未端到端验过**（attempt 2 那次 run 被 concurrency 顶掉、没 job ⇒ 闸没被求值；attempt 3 那次是 all-green）。**但它的必要性已有实测支撑**：GitHub 确实为每个 rerun attempt 各发一次 `workflow_run`（本轮 2 次）⇒ **这道闸不能删**。

### 十、补记：push `bf28bf9` 那次 macOS 拿到 runner（2026-12-19 03:41 复核）

- CI run `50372548280`（`bf28bf9`，attempt 1）：ubuntu ✅ 19:33:24→19:35:08 / windows ✅ 19:33:19→19:36:21 / **macOS ✅ 19:38:20→19:41:16**（排队约 5 分钟就拿到 runner `1000000478`，步 8 全绿）⇒ run `completed/success`。
- 随之 `workflow_run` run `50373978349`（19:41:19Z）：job `rerun` **skipped**（`steps=0`、`runner=(none)`）⇒ **第 5 次「全绿即拦」**。
- ⇒ **「完整无人自动化端到端」仍未验到**（需要「同一个 CI run 的 macOS 容量 cancelled」这个条件；这次条件未出现，不是失败）。`run_attempt == 1` 那道闸也只在那种场合才会被真正求值。

### 十、补记之二：`b5a697f` 那轮走的是 real-failure 支（2026-12-19 04:00 复核）

- CI run `50374248679`（`b5a697f`，attempt 1）：ubuntu ❌ **failure**（`tests/orchestrator/scheduler.test.ts` 指数退避计时 flake，`expected 19 to be >= 20`）/ windows ✅ / **macOS cancelled**（容量：runner 空、steps 0、等了 15:00）⇒ run `completed/failure`。
- `workflow_run` run `50376845610`（19:57:55Z）：**`if:` 放行**（`conclusion == failure` + **`run_attempt == 1` 第一次真被求值**）⇒ job `155417978896` 跑完、**success**；日志 `attempt 1 ⇒ skip（real-failure）｜ 真红（verify (ubuntu-latest, 22)=failure）⇒ 不重跑（重跑会掩盖缺陷）`、`outcome=done reruns=0`。
- ⇒ **「真红永不重跑」的现场证据**，且**它优先于「macOS 也 cancelled」**（同一 run 两条都在，先判 real-failure ⇒ 不重跑 ⇒ CI run 仍 attempt 1）。
- ⏳ 仍未验：**有 PAT + 无人手点 + 只有容量 cancelled** 那一支（自动发 POST 并 rerun）。

### 十、补记之三：`785d1e8` / `12c3814` 那两轮（2026-12-19 09:40–09:50 复核，匿名 REST API）

> 本机 `gh` 未登录 ⇒ 走 `api.github.com`（仓库公开）；**job 日志 API 匿名 403**（`Must have admin rights to Repository.`）⇒ 这两轮的「step 4 日志原文」取不到，判读只能靠 jobs/run JSON + check-run annotations。

| 事件 | run | 结论 | 读法 |
|---|---|---|---|
| CI（`785d1e8`） | `50377307002` | **success** | 三平台全绿（macOS 排队 ~5 分钟、runner `1000000488`） |
| `workflow_run` | `50378623562` | job `155424657426` **skipped** | **第 6 次「全绿即拦」**（`conclusion == failure` 不成立） |
| CI（`12c3814`） | `50378530372` | **failure** | ubuntu / windows 的 **`actions/checkout@v4` 失败**、`verify` 根本没跑；macOS success ⇒ 见下 |
| `workflow_run` | `50378941493` | job `155425799309` **success**（step 4 = 1 秒） | **real-failure 支第 2 次**：CI run 仍 **attempt 1**（没被重跑 ⇒ 判据走的是「真红不重跑」，`failure` 优先于同 run 的其它形态） |

- **`12c3814` 那轮不是 macOS 容量**：ubuntu `155424217644` 的 annotation 是 `The process '/usr/bin/git' failed with exit code 128` + 3 次 `unable to access 'https://github.com/mmclqx/concertoai/': Failed to connect to github.com port 443 after 38 / 42 / 45 ms`（windows `155424217138` 同形，`2313 / 2312 / 2295 ms`）；**step 3/4/5 全 skipped**。⇒ GitHub 侧网络、`verify` 没跑。已另登记 **TASKS.md CI 候选 #9**（⏳ 待裁决）。
- ⇒ 「有 PAT + 无人手点 + **只有**容量 cancelled」那一支**仍然未验**（这两轮一次是全绿、一次是 real-failure）——条件仍未出现，不是失败。
