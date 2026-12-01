## 比较的对象

| | [Anthropic Wiki](https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki) | [Context](https://github.com/context4ai/context) |
| --- | --- | --- |
| 系统 | Anthropic 官方 Managed Agents 的 knowledge-wiki quickstart（[`managed-agents/knowledge-wiki`，commit 4a4224b](https://github.com/anthropics/claude-quickstarts/tree/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki)），在本地复现 | [Context](https://github.com/context4ai/context) 社区版，来自 registry.npmjs.org 的 [`@c4a/context` 0.7.109](https://www.npmjs.com/package/@c4a/context) |
| 建库 | 官方提示词（`builds/anthropic-wiki/official-prompts/`）和官方的 25 批切分；启动提示词 `builds/anthropic-wiki/instructions.md`。Sonnet 主会话调度 Haiku 子 Agent：25 个抽取、1 个补缺、25 个分析、1 个整理 | Sonnet 主会话运行 Context 工作流，调度 Haiku 子 Agent：9 个笔记子 Agent、14 个起草子 Agent；规划和审核关卡委托给建库会话审批；启动提示词 `builds/context/instructions.md`，读者目标 `builds/context/background.md` |
| 产出 | 179 个 Markdown 文件组成的 wiki（1.07 MB）：实体、关系、指标和待解问题文件，外加索引和风险摘要：`builds/anthropic-wiki/wiki/` | 4 个分类下的 14 个已批准知识页，打包成 26 个文件的知识包（450 KB）：`builds/context/workspace/knowledge/` |
| 作答 | 官方分析师规则：从 `_index.md` 开始，打开题目需要的节点，引用 `[source \| as-of]` 来源标注 | Context 的查询流程（`context-inspect-search`），精简为只走本地知识和来源；可以回查已登记的来源文件 |

两边的建库在同一天、同一个 Claude Code 环境中并行运行。用子 Agent 代替 Managed Agents 线程，用本地目录代替 memory store。因此 Anthropic Wiki 的抽取和分析不是 25 个并行，而是 5 个一组滚动执行；它们同时写共享文件时偶尔冲突，需要重试。

## 语料

官方 quickstart 数据室的 **core** 档：与官方记录的那次建库是同一组 10 份文件。其中 8 份是关于一笔私有化交易的公开 SEC 文件（两份 10-K、一份 10-Q、年度委托书、合并委托书和三份 8-K）。另外两份是一份分析师笔记和一份数据商摘录，属于合成材料，文件中也已标明。文件转成 Markdown 时正文保持不变（`reproduction/build_raw_md.py`），存放在 `corpus/`；`corpus/MANIFEST.json` 记录了每个文件的 SHA-256。

## 题目

官方 quickstart 的 notebook 里公开的 10 道题，原文照录（`questions/questions.json`）：4 道演示题（q01–q04）和 6 道保留题（q05–q10）。见[题目](#/questions)；评分方法见[评分与方法](#/scoring)。

## 作答方式

- **每个答案一个新的子 Agent。** 每边一个 Sonnet 调度会话，为每个提示词文件启动一个新的子 Agent，除此之外不做别的（`answers/anthropic-wiki/launch-prompt.md`、`answers/context/launch-prompt.md`）。答案在 `answers/anthropic-wiki/` 和 `answers/context/`，会话记录在 `transcripts/answer-anthropic-wiki/` 和 `transcripts/answer-context/`。
- **两个作答模型，每题答 3 次。** Claude Haiku 5.5 和 Claude Sonnet 5.5 各把每道题答 3 次：10 题 × 3 个答案 = 每个模型 30 个答案，每边 60 个，共 120 个。
- **同一份提示词。** 两边用同一份分析师提示词（`questions/answer-prompt.md`），只有描述知识的那一段不同（`questions/knowledge-anthropic.md`、`questions/knowledge-context.md`）。120 个提示词文件由 `reproduction/generate_answer_prompts.py` 生成。提示词要求：只在知识范围内阅读，不联网、不启动子 Agent；每个事实都注明来源；来源之间有冲突时把两边都列出；找不到时写“Not in the knowledge base”，不要猜。
- **Context 一侧。** 作答者按 Context 的查询流程作答，使用默认的仓库优先模式，只读本地文件。为本测评，流程只做了删减：`questions/inspect-search/original.md` 是原版，`questions/inspect-search/benchmark.md` 是精简版。知识有缺口时可以回查已登记的来源文件；120 个答案都没有用到。
- **Anthropic Wiki 一侧。** 作答者按官方分析师规则读 wiki：先看索引地图，再打开题目需要的节点，引用每个事实自带的来源标注。

## 隔离与审计

- 建库和作答会话都没有读过裁判目录或答案要点；作答者只能读自己一侧的知识。
- 建库审计只标记了临时文件和对上级目录的列表操作；两边的建库都没有碰过题目或裁判目录。
- 建库和作答会话记录中的每次工具调用，都按访问的路径做了审计（`reproduction/audit.py`；结果见 `builds/anthropic-wiki/audit.json`、`builds/context/audit.json`、`answers/anthropic-wiki/audit.json`、`answers/context/audit.json`）。每边作答各有一次被标记的调用：Anthropic Wiki 一侧是一个写错的 wiki 文件绝对路径，Context 一侧是列出了工作区的上级目录。两边都没有读过对方的知识、语料或答案要点。
- 成本按记录的 token 数逐请求计算，价格取自官方 quickstart 的 `utilities.py`（复制到 `reproduction/pricing.json`），不是账单金额。

## 计量口径

| 指标 | 定义 |
| --- | --- |
| 每题耗时 | 作答子 Agent 会话记录中第一个到最后一个带时间戳事件之间的时间（`reproduction/answer_usage.py`） |
| 请求数 | 作答子 Agent 发出的模型请求数 |
| 工具调用 | 作答子 Agent 的工具调用次数，分类见[作答](#/toolcalls) |
| 输入 token | 输入 + 缓存写入 + 缓存读取，按一个答案的所有请求求和 |
| 成本 | 按请求、以官方价格计算：输入、缓存写入（5 分钟写入按输入价的 1.25 倍，1 小时写入按 2 倍）、缓存读取和输出 |
| 建库耗时 | 从启动提示词到最后一条建库消息的实际耗时（`reproduction/session_usage.py`） |

**关于耗时。** 耗时会受网络延迟、API 负载和测试机器影响。两边是在同一台机器、同一网络下同时跑的：两次建库相隔 11 秒启动，两轮作答也一样。所以两边之间的比较成立，但绝对耗时不能和官方数字比，官方数据在 Managed Agents 上测得，运行环境可能更好。
