**Anthropic Wiki 把整份语料读了两遍。** 25 个抽取子 Agent 读完 25 个批次，写出实体、关系、指标和待解问题文件；随后 25 个分析子 Agent 把同样的 25 个批次再读一遍，核对事实、补充指标并给风险点排序。两轮都同时写入共享文件（实体节点、`_index.md`、`escalations.md`），编辑经常因哈希不一致而重试，有些 Agent 整个重写了文件，又不得不重建。每个 Haiku 子 Agent 在每次请求时还要重读越来越长的对话：52 个子 Agent 合计缓存读取 117.8 M token。

**Context 只读一遍语料。** 9 个笔记子 Agent 把文件整理成带行号引用的结构化事实笔记。Sonnet 主会话根据笔记规划 14 篇文章，14 个起草子 Agent 依据笔记写作，并核对所引用的来源。主会话逐批审核并构建知识包。Haiku 子 Agent 合计缓存读取 91.2 M token，比 Anthropic Wiki 少 23%。

**Context 这边的 Sonnet 会话花费更高。** 它要规划、修改计划、审核四个批次并构建知识包：$4.00，而 Anthropic Wiki 的主会话只负责分发批次，花费 $2.28。这缩小了总差距：Context 合计 $12.72，Anthropic Wiki 为 $13.26。

**Context 建库并不更快。** 它的步骤依次执行：写笔记、规划、四个起草批次（每批后接一次审核），然后是知识审核、知识包地图和构建。Anthropic Wiki 几乎一直让 5 个子 Agent 同时工作。Context 用了 62.2 分钟，Anthropic Wiki 用了 48.8 分钟。官方记录的那次建库用 25 个 Managed Agents 线程并行，耗时 23 分钟，花费 $16.02。

多出的时间花在哪里、换来了什么（来源快照、校验过的引用、分关卡的批次、版本和知识包），详见[为什么 Context 建库更慢](#/build?s=slower)。
