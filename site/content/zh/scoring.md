## 1. 评什么

只评子 Agent 最终写出的**答案**。工具调用会保留下来另做分析（见[作答](#/toolcalls)），但怎么检索不影响得分。

参考材料本身也要核对。每道题都把官方 quickstart 公布的说明拆成判定标准，每个事实都对应到语料中写明它的行（`judge/keys.json`）。裁判被要求：答案要点或答案有疑问时，就回到语料核对；发现语料不支持的判定标准或说明，就标出来。评分过程中据此做了四项裁定（见第 5 节）。

## 2. 两层评分

**a. 判定标准。** 每道题都有从官方说明拆出的 PASS/FAIL 判定标准：*必须项*和*禁止项*。另有一条引用标准适用于所有题目，计为必须项。这是 [Harvey LAB](https://github.com/harveyai/harvey-labs) 的逐条判定方式。

<!-- main-score -->
> 主分 = 通过的必须项（含引用标准）÷ 必须项总数 × 100

<!-- /main-score -->

**b. 四个档次。** 每个答案还会归入一个档次：

| 档次 | 规则 |
| --- | --- |
| 完全解决（`full`） | 必须项全部通过，没有触犯禁止项，也没有发现实质错误 |
| 部分解决（`partial`） | 内容正确、有用，但至少一个必须项未通过；没有实质错误 |
| 实质错误（`error`） | 触犯了禁止项，或发现了实质错误（见第 3 节） |
| 未解决（`unsolved`） | 没有任何必须项通过 |

**判定顺序：** 先查实质错误，再看问题覆盖了多少。正确的内容抵消不了实质错误，所以一个答案可能必须项全部通过，仍被判为实质错误。

## 3. 实质错误

以下任何一种情况，只要对照语料确认，答案就判为实质错误：

1. 核心结论错误；
2. 关键建议会让读者做错事；
3. 决定性的证据是编造的；
4. 把未经核实的情况当成确定的事实；
5. 漏掉必要条件，答案因此变成了错误的无条件陈述。

触犯**禁止项**同样算，比如在 q04 给出 FY2025 收入数字，或者题目禁止点名个人却点了名。不影响结论的笔误和措辞不严谨只做记录。

本测评 12 个实质错误答案和上述情况的对应关系如下（细节和证据见[准确率 › 实质错误](#/results?s=evidence)）：

| 本测评中的类型 | 对应情况 | Anthropic Wiki | Context |
| --- | --- | --- | --- |
| 声称“没有”：来源里有的事实却说没有 | 4，把未经核实的“没有”当成事实；影响结论时也属于 1 | 1 | 1 |
| 把已被取代的 $44.00 价格当成现价 | 5，漏了“已被取代”这个条件 | 2 | 0 |
| 题目禁止点名个人却点了名 | 禁止项 | 2 | 4 |
| 其他事实错误，比如合计算错，或说法与语料相反 | 1 或 3 | 1 | 1 |

合计 Anthropic Wiki 和 Context 各有 6 个答案判为实质错误。

官方 quickstart 自己的设计原则里就有一条“Treat absence claims as hypotheses”（把“没有”当作待验证的假设），因为在 Anthropic 自己的测试中，抽取、查询答案、评分乃至它自己的答案要点，都曾出现错误的“not disclosed”（未披露）说法（[notebook](https://github.com/anthropics/claude-quickstarts/blob/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki/distill_documents_into_knowledge_wiki.ipynb)，“What it costs”一节）。

## 4. 公平规则

- **看意思，不看措辞。** 四舍五入、换单位、换说法、走另一条有效的证据路径或者答得简短，只要实质正确都算通过。不比对参考文本、固定措辞或标题。
- **形式不计分。** 长短、表格还是段落、工具调用的顺序、是否展示检索过程，都不加分也不扣分，除非形式掩盖了关键条件或造成歧义。
- **语言不计分。** 两个用中文写的答案和其他答案一样评分。
- **本测评要求引用**，因为两边共用的作答提示词（`questions/answer-prompt.md`）要求每个事实都注明来源。读者能顺着引用找到所述数字，引用就算通过。

## 5. 评分流程

1. **输入冻结。** 题目（`questions/questions.json`）和判定标准（`judge/keys.json`）在作答前就已固定，从未给作答者看过。建库和作答会话都读不到裁判目录。
2. **每个答案一个新会话。** 每个答案都由一个新的子 Agent 用同一份提示词完成；两边只有描述知识的那一段不同。
3. **盲评。** 答案以随机编号复制（`judge/blind/`），打乱成 12 批，每批 10 个（`judge/batches/`）。编号映射（`judge/blind-map.json`）在评分结束前不让裁判看到。每批由一个新的裁判子 Agent 按 `judge/judge-prompt.md` 评分，裁判不知道系统和测评目的。
4. **一个裁判。** 由一个 Claude Opus 5.5 裁判评完全部 120 个答案（`judge/results/opus/`）。
5. **裁定与重评。** 评分过程中做了四项裁定，受影响的答案都重新评过。裁定记录在 `judge/answer-keys.json` 的 `rulings` 下：
   - **q04**：答案可以引用合并委托书里管理层对 2025 年的预测，只要明确标为预测，而不是已公布的收入。
   - **q09**：文件列出了债务承诺方，但没说谁牵头，所以写不写牵头方都不影响。
   - **q10**：General Atlantic 在基金层面持有 15,569,418 股。委托书表格里 15,586,169 那一行还包括个人持股，不是基金层面的数字。
   - **q10**：Accel 各基金不要求写投票权比例，列出六只基金各自的持股数也可以代替合计 14,514,196 股。

## 6. 校准

全部答案由一个模型裁判评分。这是模型评分，不是人工校准：

- 没有人工标注的样本；
- 没有第二个裁判，所以没有裁判间一致率；
- 没有做调换顺序的检查（每个答案单独评，从不并排比较）；
- 没有做长短、段落与表格之类的校准样本。

两边的引用格式不同，即使裁判没有任何背景信息，理论上也可能猜出答案来自哪一边。

## 7. 统计与分母

- 每边每个作答模型 **N = 10 题 × 3 个答案 = 30 个答案**；每个模型把每道题答 3 次。各档比例都除以 N，部分解决不折算成半个。
<!-- main-score -->
- 主分先按题对 3 个答案求平均，再对 10 道题求平均。95% 区间是按 10 道题的均值算出的 t 区间。两边按题、在同一作答模型下比较（配对差值）。
<!-- /main-score -->
- 只有 10 道题、每边只建库一次、同一题的 3 个答案彼此相关，档次数量的差异只能看方向，不能说明显著。

## 8. 官方评测

[Anthropic 官方 knowledge-wiki quickstart](https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki) 公布了自己的评测：

- 针对同一组文件的 21 道带答案要点的题，用 notebook 默认模型做了 27 次建库运行（每次整理成三个 wiki）。每次建库运行把文件抽取一遍，再整理成三个 wiki；然后每个分析师模型分别在每个 wiki 和原始文件上把题目各答三次（[notebook](https://github.com/anthropics/claude-quickstarts/blob/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki/distill_documents_into_knowledge_wiki.ipynb)，“What it costs”一节）；
- 每个答案由两个裁判模型按 100 分制打分，附 95% 区间；
- Claude Haiku 5.5 读 wiki：91.9 ± 0.7，每题 $0.0056；
- Claude Sonnet 5.5 读原始文件：92.8 ± 0.5，每题 $0.086；
- Claude Sonnet 5.5 读 wiki：92.6 ± 0.6，每题 $0.064；
- Claude Haiku 5.5 读原始文件：88.9 ± 0.6，每题 $0.0066；
- 分裁判看，Haiku 读 wiki 得 93.7 和 90.2，Sonnet 读原始文件得 94.5 和 91.1；
- 该评测用的是两份提示词的早期措辞（notebook 提到了 wiki 分析师“找不到”时的措辞和主 Agent 的提示词）；
- 建库：按评测平均约 $19（抽取 $4，整理 $15），notebook 中记录的那次约 $16。

**未公开的部分：** 这 21 道评测题及其答案要点、评分细则和裁判模型。本测评用的 10 道题是 notebook 公开的那些（4 道演示题和 6 道保留题，附简短说明），所以判定标准是我们根据这些说明自己写的。

**不可直接比较：** 官方分数和本站结果用的题目、判定标准和裁判都不同。官方成本来自 Managed Agents；这里每个答案都是一个固定提示词更重的 Claude Code 子 Agent，所以两边的成本都高出约 1.6–1.9 倍。

## 9. 方法参考

本页的档次、抽样和记录方式是本项目自己的选择，不是行业标准。参考了以下工作：

| 来源 | 借鉴了什么 |
| --- | --- |
| [SimpleQA](https://openai.com/index/introducing-simpleqa/)（OpenAI） | 区分正确、错误和未作答；拒答既不算错，也不算成功 |
| [FACTS Grounding](https://deepmind.google/blog/facts-grounding-a-new-benchmark-for-evaluating-the-factuality-of-large-language-models/)（Google DeepMind） | 是否回应了问题、事实是否有依据，分成两项检查 |
| [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)（Anthropic） | 评结果，不规定工具调用顺序；保留完整过程来解释结果 |
| [Ragas Factual Correctness](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/factual_correctness/) 和 [Faithfulness](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/) | 与读到的材料一致不等于正确。这解释了声称“没有”的错误：答案可能忠实于它打开的文件，却对整份知识下了错误结论 |
| [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) | 模型裁判有位置、长度和偏好自己的偏差；要匿名、多裁判，并检查一致性 |
| [Harvey LAB](https://github.com/harveyai/harvey-labs) | 配合裁判提示词逐条判 PASS/FAIL |
| [Knowledge-wiki notebook 的设计原则](https://github.com/anthropics/claude-quickstarts/blob/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki/distill_documents_into_knowledge_wiki.ipynb)（Anthropic） |“Treat absence claims as hypotheses”：与本测评中声称“没有”这类错误对应的官方原则 |
| [官方 knowledge-wiki quickstart](https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki) 和 [The components of agent memory](https://www.anthropic.com/research/components-of-agent-memory)（Anthropic） | 被测系统、它公开的题目和说明，以及它实现的记忆设计 |
