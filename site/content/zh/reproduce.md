## 仓库

| 目录 | 内容 |
| --- | --- |
| `corpus/` | 10 份 Markdown 格式的文件，附 SHA-256 校验清单 |
| `builds/anthropic-wiki/` | Anthropic Wiki 建库：建库记录、用量（耗时、token、成本、子 Agent）、按角色的用量、产物校验值、最终报告和 wiki 本身（`wiki/`） |
| `builds/context/` | Context 建库：建库记录、用量、按角色的用量、产物校验值，以及包含已批准知识（`workspace/knowledge/`）和知识包的工作区 |
| `questions/` | 10 道公开题，原文照录 |
| `answers/anthropic-wiki/`、`answers/context/` | 全部 120 个答案，路径为 `<model>/run-<n>/<qid>.md`（n = 1–3，即每题每个模型的 3 个答案），附每个答案的用量 |
| `judge/` | 给裁判的答案要点、裁判提示词、盲评答案、每个答案一个评分文件（`judge/results/opus/`）、盲评映射和汇总（`judge/summary-opus.json`） |
| `analysis/` | 错误证据（`analysis/error-evidence.json`）、报告（`analysis/report-opus.md`）、工具调用分类、按角色的建库用量和建库阶段 |
| `transcripts/` | 建库会话、作答调度会话及其子 Agent 的会话记录 |
| `reproduction/` | `reproduction/REPRODUCE.md`（每一步和每份启动提示词）、脚本和 `pricing.json` |
| `site/` | 本网站的源码 |
| `site/public/kb/` | [构建的网站](kb/)：Context 根据 14 个已批准知识页生成的网站，原样复制（构建方式见 `site/public/kb/README.md`） |

知识网站由 `builds/context/workspace/` 的一份副本生成：在其知识包配置里加上 `site/kb-site/` 里的网站设置（标题、首页、主题）和 `base: "/kb/"`，再用该工作区自带的 Context CLI 构建（`site/scripts/build-kb.mjs`）。本站部署在子路径下时，设置 `SITE_BASE`，知识网站就会按 `SITE_BASE` + `kb/` 构建。

从仓库重新生成网站数据：`python3 site/scripts/generate_data.py`（或在 `site/` 中运行 `bun run build`）。裁判结果读自 `judge/results/opus/`，实质错误答案的类型和证据读自 `analysis/error-evidence.json`。

## 许可

- **SEC 文件**：在美国证券交易委员会（SEC）公开提交的文件，用官方 quickstart 自带的脚本下载。
- **合成笔记和 knowledge-wiki quickstart**：来自 Anthropic 的 [`claude-quickstarts`](https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki) 仓库（本测评用的是 commit [4a4224b](https://github.com/anthropics/claude-quickstarts/tree/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki)），MIT 许可。
- **Context**：社区版 [context4ai/context](https://github.com/context4ai/context)，以 [`@c4a/context`](https://www.npmjs.com/package/@c4a/context) 发布（本测评用 0.7.109），MIT 许可。
- 仓库中的模型产出（wiki、知识页、答案、评分）都是为本测评生成的。

## 局限

- **每边只建库一次，只有一个领域。** 两个系统都只针对一个数据室建了一次知识，再建一次结果可能不同。
- **只有 10 道题，且有天花板。** 官方只公开了这 10 道题。测评方可以自己再出题，但为了公平，本次只用官方题目。10 道题里有 9 道两边几乎都答满分，95% 区间很宽。同一道题的多个答案彼此相关，实质错误数（两边各 6 个）的差异只能看方向，不能说明显著差别。
- **评分的局限。** 判定标准由我们自己拆出，而非 Anthropic 未公开的评分细则；评分中做过几项裁定；盲评有限；没有人工校准。详见[评分与方法](#/scoring)。
- **不是 Managed Agents。** 两边都以 Claude Code 子 Agent 运行。Anthropic Wiki 建库用 5 个滚动窗口代替 25 个并行线程，用本地目录代替 memory store。绝对耗时和成本不能套用到官方环境：耗时还受网络、API 负载和机器影响，官方测试的环境可能更好。这里两边是在同一台机器、同一网络下同时跑的，所以两边之间的比较仍然成立。
- **没有原始文件基线。** 没有直接读语料作答的结果，就算不出建库后答多少题能回本。
