---
title: Permira 私有化 Squarespace：冲突、风险点与待解问题
description: Permira 私有化 Squarespace,
  Inc.（SQSP）一案的升级清单：单份文件内部和文件之间的不一致、指标定义冲突、内部人与流程风险点、实体名称问题，以及待解问题。
translation:
  locale: zh-CN
  artifact_ref: 8609b8d7-9552-4dec-808c-182b25a5e2bd
  source_digest: cee999ac59f8d0e53845c7c282e1efd804fd3a255afade4121ac969302bcf55f
  translated_at: 2026-12-01T15:45:07.786Z
---

# Permira 私有化 Squarespace：冲突、风险点与待解问题

<!-- context:section id="within-document-financial-filings" -->
## 1a. 单份文件内部的不一致：FY2023 10-K 与 Q1 2024 10-Q

简称：“10-K FY2023”是 2023 财年年度报告（源文件 10k-fy2023.md）；“10-Q Q1 2024”是截至 2024-03-31 的季度报告（源文件 10q-q1-2024.md）。两者都是公司备案文件。行号为原始源文件的行号。

**股份回购：披露的平均价格与“支付现金 ÷ 回购股数”对不上。**

| 期间（文件，行号） | 回购股数 | 支付现金（按披露） | 加权平均价格（按披露） | 现金 ÷ 股数（推算） |
|---|---|---|---|---|
| FY2023（10-K FY2023，第 992 和 2254 行） | 1,279,256 | $25,989 thousand（约 $26.0 million） | $22.17 | 约 $20.32 |
| FY2022（10-K FY2023，第 2254 行） | 5,531,186 | $120,193 thousand | $21.28 | 约 $21.73 |
| Q1 2024（10-Q Q1 2024，第 682 行） | 320,793 | $12,164 thousand | $33.33 | 约 $37.9 |
| Q1 2023（10-Q Q1 2024，第 682 行） | 1,256,170 | $25,321 thousand | $22.04 | 约 $20.16 |

备案文件称，支付的现金包含佣金：FY2023 为 $26 thousand，Q1 2024 为 $7 thousand。这点佣金远不足以解释差距，两份文件也都没有解释。状态：未解决；现金金额、股数或平均价格中，至少有一项披露有误。FY2023 的 10-K 还称，截至 2023-12-31，$200.0 million 的回购计划还剩约 $53.8 million（第 992 行）。

**同一份 10-K FY2023 中，GMV 有两种定义（未解决）。**

> "GMV represents the total dollar value of orders processed through our platform in the period, net of refunds and fraudulent orders." (10-K FY2023, MD&A overview, line 642; FY2023 GMV stated as about $6,211.8 million)

（中文大意：GMV 指期内通过平台处理的订单的美元总额，扣除退款和欺诈订单。（10-K FY2023，MD&A 概览，第 642 行；FY2023 GMV 约为 $6,211.8 million））

> "GMV represents the value of physical goods, content and time sold, including hospitality services, net of refunds, on our platform over a given period of time." (10-K FY2023, KPI section, line 1080)

（中文大意：GMV 指一段时间内在平台上售出的实物商品、内容和时间的价值，含酒店服务，扣除退款。（10-K FY2023，KPI 部分，第 1080 行））

两句话对应的是同一个披露数字。前一句剔除了欺诈订单，没有提到酒店服务；后一句包含酒店服务，没有提到欺诈。备案文件没有说明两者的口径是否不同。用 GMV 计算增长率或做比较时，必须说明用的是哪一种表述。

**10-Q 把 GMV 改称 GPV，但用了第三种表述（未解决）。** 10-Q Q1 2024 对 GPV 使用 10-K 的第一种表述（第 827 行；Q1 2024 GPV 约 $1,649.5 million）。它自己的定义部分却把 GPV 定义为“physical goods and services, including content, time sold, hospitality and events, net of refunds”（第 1195 行）。一条脚注称 GPV“was previously presented as 'Gross merchandise value' or 'GMV'”，并称“there were no revisions to the calculation”（第 1160 行）。也就是说，10-Q 声称计算方法没有变，但定义文字与 10-K 的 KPI 表述不同。本文没有的内容：Q1 2023 最初披露的数字，以及对两种定义的任何调节说明。
<!-- /context:section -->

<!-- context:section id="within-document-merger-proxy" -->
## 1b. 单份文件内部的不一致：合并委托书（DEFM14A）与 2024 年年会 DEF 14A

“合并委托书”指 2024-08-22 的 DEFM14A（源文件 defm14a-merger-proxy.md）。其中的投票权和持股数据，除非另有说明，均截至 2024-06-30。

**投票权加总与“约 90%”的说法对不上。**

| 持有人 | 投票权，截至 2024-06-30（第 659、739 行） |
|---|---|
| Casalena | 75.7% |
| General Atlantic Rollover Stockholder | 10.6% |
| Accel | 2.6% |
| 合计 | 88.9%（推算） |

第 924 行称，Rollover Stockholders（转投股东） “in the aggregate beneficially owned approximately 90% of the voting power”（合计实益拥有约 90% 的表决权）。三个数字相加是 88.9%。委托书没有说 90% 是 88.9% 的取整，也没有说 90% 由哪几个持有人构成。未解决。

**交割后的“股权转投”比例：42.4% 对 50.8%。**

- 第 66 和 2885 行给出 Parent 母公司层面的持股：Casalena 33.4%，General Atlantic 8.5%，Accel Rollover Stockholders 0.5%。第 2885 行说明 Accel 的数字“does not reflect the Accel Equity Commitment”。合计：42.4%（推算）。
- 第 785 行称，在出资和“the investment pursuant to the Accel Investors Equity Commitment Letter”之后，Rollover Stockholders“will own approximately 50.8%”的 Parent 母公司。这句话重复了“and the investment pursuant”，文字有误。
- 合并后表格（第 2291 行）给出 Accel 为 9.0%。按这个数计算，33.4% + 8.5% + 9.0% = 50.9%，不是 50.8%。委托书没有说明 50.8% 的计算口径。未解决。

**Accel：同一份委托书里既有 0.5%，也有 9.0%。** 0.5%（第 2885 行）不含 Accel Equity Commitment（Accel 股权承诺）。合并后表格（第 2291 行）中的 9.0%，按表格脚注，是假设已包含 Accel Equity Commitment 的口径。在已核查的行中，这两种口径没有对上。

**股权承诺：修订后的数字与披露的总额对不上。**

| 承诺方 | 原承诺（第 778 行） | “正在办理”的修订（第 778 行） |
|---|---|---|
| Permira Investors（Permira 出资方） | $2,426,000,000 | $2,327,091,488.93 |
| Accel Investors（Accel 出资方） | $400,000,000 | $382,643,173.91 |
| 合计 | $2,826,000,000（由两笔原承诺相加推算） | $2,709,734,662.84（推算） |

委托书称，这些修订是“in connection with the increase in the size of the Term Facility”。委托书中 Term Facility 为 $2,300,000,000（第 780 行），但没有说明增加前的规模。修订使股权总额减少 $116,265,337.16（推算）。未解决。

**特别委员会日期笔误。** 第 664 行称特别委员会“at a meeting of the Special Committee held on May 12, 2023”行事。同一节把合并协议的日期写作 2024 年 5 月 13 日（第 739 行）。这很可能是笔误，委托书没有更正。

**2024 年年会 DEF 14A 的持股数据，与合并委托书的 6 月数据不一致。** 年会 DEF 14A 给出截至 2024-04-08 的总投票权：Anthony Casalena 为 76.1%，General Atlantic 关联实体为 11.5%，Accel 关联实体为 2.6%（第 449-458 行）。合并委托书给出截至 2024-06-30 的数字：75.7%、10.6% 和 2.6%（第 659 和 739 行）。两份文件都没有解释这两个日期之间的变化。本文没有的内容：各个日期适用的 B 类投票权权重。
<!-- /context:section -->

<!-- context:section id="between-document-conflicts" -->
## 2. 文件之间的冲突：交易条款、金额和日期

四份交易文件是：2024-05-13 提交的 8-K（“May 8-K”，源文件 8k-merger-announcement.md）；2024-09-09 提交的 8-K（“Sept 8-K”，8k-amended-agreement.md）；2024-10-17 提交的 8-K（“closing 8-K”，8k-closing.md）；以及合并委托书（DEFM14A，封面日期 2024-08-22）。**委托书早于 Sept 8-K。** 它仍然描述 5 月 13 日的协议，没有 $46.50 这个数字。凡委托书与 Sept 8-K 不同之处，委托书中的数值已被 Sept 8-K 取代，但委托书本身没有更正。

**价格与交易结构。** May 8-K 写的是一步式合并，对价“$44.00, without interest thereon”（第 54 行），并附有条件段落（第 68 行）所述的股东投票条件。Sept 8-K 把它改为现金要约收购，价格“$46.50, without interest”（第 64 行）。Sept 8-K 还取消了“originally scheduled to be held on September 20, 2024”的特别会议（第 195 行）。$44.00 已被取代。

**终止费与损害赔偿上限（均未解决）。**

| 项目 | May 8-K（2024-05-13） | Sept 8-K（2024-09-09） | 委托书（DEFM14A，封面 2024-08-22） |
|---|---|---|---|
| 公司终止费（由 Squarespace 支付） | $198,700,000（第 74 行） | $210,493,094.39（第 136 行） | 所引行中未重述 |
| Parent 终止费（由 Buyer Parties 支付，即买方各方） | $231,816,666.67（第 76 行） | $245,575,276.79（第 140 行） | 所引行中未重述 |
| Buyer Parties 金钱损害赔偿上限 | “capped at $198,700,000 plus reasonable costs and expenses and interest”（上限为 $198,700,000 加合理费用、开支和利息；第 79 行） | “capped at $245,575,276.79 plus reasonable costs and expenses and interest”（上限为 $245,575,276.79 加合理费用、开支和利息；第 147 行） | “maximum aggregate liability of the Buyer Parties ... will not exceed $251,816,666.67”（Buyer Parties 的最高责任总额不超过 $251,816,666.67），含 Parent Termination Fee（第 3632 行） |
| Squarespace 的责任上限 | 未披露 | 未披露 | $218,700,000（第 3632 行） |

May 8-K 的 $198.7 million 是公司终止费，不是损害赔偿上限，但 May 8-K 把这个数字用在了 Buyer Parties 的上限上（第 79 行）。委托书中的 $251.8 million，等于原 Parent 终止费 $231.8 million 加 $20 million（推算）。这笔 $20 million 费用和开支的例外安排，见第 6 节待解问题 3。它是否在 9 月修订后仍然有效，Sept 8-K 没有说明。

终止日期（outside date）：两份 8-K 都是 2025 年 5 月 12 日（May 8-K 第 77 行；Sept 8-K 第 142 行）。

**要约到期时间与特别会议。** 收盘 8-K 称要约 “expired as scheduled at one (1) minute after 11:59 p.m., New York City time, on October 11, 2024”（按计划于纽约时间 2024 年 10 月 11 日晚 11:59 后一分钟到期；第 89 行）。按字面理解，这个时点已过 2024-10-12 零点，因此表述有歧义。Sept 8-K 取消了原定 2024-09-20 的特别会议（第 195 行）。本文没有的内容：要约开始到 2024-10-11 之间的任何延期通知。

**定期贷款规模。** 收盘 8-K 写的是“term loan facility in an aggregate principal amount equal to $2,100,000,000”、$300,000,000 的延迟提款贷款和 $250,000,000 的循环信贷，行政代理人为 Blue Owl Capital Corporation（第 76-77 行）。委托书描述的是一份“Second Amended and Restated Commitment Letter”，其中 Term Facility 为“$2,300,000,000”（第 780 行）。委托书没有说 Term Facility 后来被下调，收盘 8-K 也没有说明数字为何不同。

**交割后持股：5 月、9 月与委托书（口径不可比）。**

| 持有人 | May 8-K，“of the Company”（第 89 行） | Sept 8-K，“of the Company”（第 178 行） | 委托书合并后表格，“of parent company”（第 2265、2278、2291 行） |
|---|---|---|---|
| Casalena | 32.7% | 33.3% | 33.4% |
| General Atlantic | 8.3% | 8.4% | 8.5% |
| Accel | 8.8% | 9.0% | 9.0%（表格脚注：假设包含 Accel Equity Commitment） |

5 月的数字已被 9 月的数字取代；Sept 8-K 称它们“based on equity and rollover commitments”（第 178 行）。三份文件都没有说清，9 月的百分比是占公司，还是占 Parent 母公司。未解决。

**新闻稿的发布方（未解决）。** Sept 8-K 称 “the Company issued a press release announcing its entry into the A&R Merger Agreement”（公司发布了新闻稿，宣布签订 A&R 合并协议；第 193 行）。收盘 8-K 称 “Merger Sub issued a press release announcing the completion of the Merger”（Merger Sub 发布了新闻稿，宣布合并完成；第 155 行），而它的附件 99.1 索引却标为 “Press Release of Squarespace, Inc., issued October 17, 2024”（Squarespace, Inc. 于 2024 年 10 月 17 日发布的新闻稿；第 170 行）。也就是说，收盘 8-K 对同一份交割新闻稿给出了两个发布方。

**修订前后的费用资助上限。** 委托书写明，Permira Investors 的费用资助义务有 $252,816,666.67 的总上限（见第 6 节待解问题 2）。Sept 8-K 称 Parent 交付了 “an amendment to that certain fee funding agreement”（该费用资助协议的一项修订），但没有写修订后的上限。
<!-- /context:section -->

<!-- context:section id="metric-definition-conflicts" -->
## 3. 指标定义冲突：EBITDA、自由现金流和股权价值

每个数字都标明了口径。10-K FY2023 中的数字是公司的非 GAAP 指标（调整后 EBITDA、无杠杆自由现金流），自由现金流则是调节表中的一个小计。“Consolidated EBITDA”是第三方的合成估算，不是公司数字，其来源已标注为合成演示文件。

| 指标（除注明外为 FY2023） | 口径 | 数值 | 出处 |
|---|---|---|---|
| 调整后 EBITDA | 公司非 GAAP | $235,404 thousand = $235.4 million（FY2022：$147,499 thousand） | 10-K FY2023，第 1041-1042 行 |
| Consolidated EBITDA（信贷协议定义） | 第三方合成估算，标注为“est.” | “approximately $252M” | 分析师简报（合成演示文件，截至 2024-05-14），第 18 行 |
| 无杠杆自由现金流 | 公司非 GAAP | $241,013 thousand = $241.0 million（FY2022：$165,550 thousand） | 10-K FY2023，第 1070 和 1078 行 |
| 自由现金流 | 无杠杆 FCF 调节表中的小计；没有单独定义 | $214,119 thousand | 10-K FY2023，第 1076 行 |

**记录中有两种 EBITDA 的叫法。** 10-K 对调整后 EBITDA 的定义含有调整项，披露值为 $235.4 million。委托书的定义行写道：“Adjusted EBITDA represents Squarespace earnings before interest, taxes, depreciation and amortization”（调整后 EBITDA 指 Squarespace 的息税折旧及摊销前利润；第 2535 行）。这描述的其实是未调整的 EBITDA，却冠以“调整后”之名。委托书中预测的无杠杆 FCF 利润率，“calculated as adjusted EBITDA minus capital expenditures, taxes and other reconciling items, plus increases in deferred revenue and changes in net working capital”（按调整后 EBITDA 减去资本支出、税款和其他调节项，加上递延收入的增加和净营运资本的变动计算；第 2331 行）。10-K 则从经营现金流出发定义无杠杆 FCF：“cash flow from operating activities less cash paid for capital expenditures increased by cash paid for interest expense net of the associated tax benefit”（经营活动现金流减去资本支出付现，再加上扣除相关税收收益后的利息费用付现；第 1070 行）。可见同时存在两种无杠杆 FCF 口径，委托书的预测不是 10-K 的口径。未解决。

**合成的“approximately $252M”不是公司数字。** 分析师简报称它是按“Credit Agreement definition, which permits addbacks beyond the company's own non-GAAP measure”所作的估算（第 18 行）。信贷协议不在已收录的文件中。这个数字与委托书中 $252.8 million 的费用资助上限接近，但并不相同（见第 2 节和第 6 节）；两者不得合并。

**股权价值与“3.0%”的终止费说法。** 委托书称，$199,000,000 的公司终止费 “approximately 3.0% of the equity value implied by the Merger”（约占合并所隐含股权价值的 3.0%；第 1325 行）。委托书给出截至 2024-05-09 约 150.5 million 股完全稀释股份（第 1459 行）。按每股 $44.00 计算约为 $6.62 billion（推算），与 $198.7 million ÷ 3.0%（约 $6.62 billion，推算）一致。合成的分析师简报称企业价值“roughly $6.9B”（第 16 行）。已收录的文件中没有净债务数字，因此无法核对企业价值。本文没有的内容：净债务，以及 $6.9 billion 的计算口径。

**报价过程与分析师简报的说法相左（合成文件对公司备案的委托书）。** 分析师简报称 Permira 的 $44 是“an opening bid, not a closing one”（第 12 行，合成）。委托书记录的报价过程是：2024-04-26 为 $42.50（第 1170 行），2024-04-29 为 $43.25（第 1176 行），2024-05-09 为“best and final”的 $44.00“Final Proposal”（第 1203 行）。特别委员会在 2024-05-10 接受了 $44.00（第 1208 行）。所以 $44.00 是二月提案之后三次加价的终点，不是开价。
<!-- /context:section -->

<!-- context:section id="insider-and-process-red-flags" -->
## 4. 内部人与流程风险点

**特别委员会成立或授权接触之前，Permira 就已联系管理层和 JPM。** 合并委托书的背景部分给出以下时间顺序（均为 2024 年）：

| 日期 | 委托书所述 | 行号 |
|---|---|---|
| 2024-02-13 | Permira 的 Erlong 致电 Casalena，称将提交正式提案；随后送达每股 $40.50 的非约束性提案 | 1097-1098 |
| 2024-02-14 | Casalena 把提案送交董事会，并与 JPM 会面；委托书称 JPM 是 Squarespace 的财务顾问，“on an ongoing basis since Squarespace's direct listing” | 1101 |
| 2024-02-16 | 董事会与 JPM、Skadden 开会；Skadden 披露了它与 Permira Filing Parties 的关系 | 1102 |
| 2024-02-22 | 董事会成立特别委员会（Michael Fleisher、Jonathan Klein 和 Neela Montgomery），并授权其依据 DGCL 第 203 条行事 | 1103 |
| 2024-02-24 | JPM 告知 Permira，二月提案不够有吸引力 | 1107 |
| 2024-03-20 | Erlong 请 Casalena 见一位 Permira 高级合伙人；Fleisher 告诉 Casalena，除非特别委员会授权，不要与 Permira 会面 | 1120 |
| 2024-03-21 和 03-26 | Erlong 与 JPM 谈到成立特别委员会，以及 Permira 提出的把 Casalena 交割后的治理权与业绩指标挂钩的设想；JPM 最迟在 03-26 就该设想与 Casalena 沟通 | 1121 |
| 2024-03-26 | 特别委员会注意到 Permira“recent outreach to representatives of Squarespace (including Mr. Levy)”，随后才授权 Centerview 联系八家财务投资人，其中包括 Permira | 1127 |

特别委员会成立于 Permira 2 月 13 日来电之后，也晚于 JPM 获知二月提案。会议记录把 Levy 先生列为 Permira 尽调请求所联系的 Squarespace 代表。本文没有的内容：2 月 13 日至 3 月 20 日期间的这些接触发生时，特别委员会是否知情。

**Skadden 的双重角色。** Skadden 是 Squarespace 的外部法律顾问。它 “has historically represented and currently represents certain Permira Filing Parties on matters unrelated to Squarespace”（过去和现在都在与 Squarespace 无关的事项上代理若干 Permira Filing Parties；第 1102 行）。在委托书之前的两年里，它没有为 General Atlantic 或 Accel 提供过咨询，并且“has advised the Company on various non-public matters”（第 1102 行）。已核查的委托书各行没有描述这两项委托之间的信息隔离措施。

**第 203 条豁免与股权转投方。** 特别委员会批准了一项第 203 条豁免，允许 Casalena、General Atlantic 和 Accel “to enter into more detailed discussions with each other and Permira”（相互之间以及与 Permira 展开更详细的讨论）。特别委员会 “retained final authority over whether or not to approve any final transaction”（保留是否批准任何最终交易的最终决定权；第 1186 行）。2024-05-06，它把豁免扩大到与 Permira 的有限合伙人、共同投资人和融资方的讨论（第 1198 行）。Latham & Watkins 担任 Permira Advisers 的法律顾问（第 1178 行）。

**财务顾问与交易各方的关系（按委托书披露）。**

| 顾问 | 角色 | 披露的关系 |
|---|---|---|
| JPM | Squarespace 的财务顾问（第 1101 行）；未出具公允性意见（第 3046 行） | 费用约 $45 million，交易完成后支付（第 3046 行）。签署日前两年确认的费用：来自 Squarespace 约 $3 million，来自 Permira $23 million，来自 General Atlantic $39.9 million，来自 Accel 为零（第 3046 行） |
| Goldman Sachs | 依据委托书函担任 Permira Advisers 的财务顾问（第 2118 行） | 截至 2024-05-13 的前两年，从 Squarespace 确认约 $790,000（第 2115 行）；预计就合并和债务融资从 Permira Advisers 收取约 $80.3 million（第 2118 行）；为 General Atlantic 提供服务确认约 $57.0 million（第 2120 行） |
| Centerview | 特别委员会顾问（其代表出席特别委员会会议，第 1127 行） | 前两年未从 Squarespace 收取报酬。其英国关联方受聘于一家公司，而 General Atlantic SQRS II 基金持有该公司的少数股权（已收 EUR 500,000，预计再收约 EUR 1.5 million）。2023 年一笔出售交易中，它收到 General Atlantic 的投资组合公司 OneOncology 支付的 $25-35 million（第 1469 行） |

**Casalena 的交易计划。** Casalena 是首席执行官（10-Q Q1 2024，第 1587 行）。10-Q 称他在 2024-03-04 “adopted a 10b5-1 trading plan”（订立了 10b5-1 交易计划），涵盖 6 月至 11 月间 “up to 3,930,000 shares”（最多 3,930,000 股；第 1587 行）。该计划在 Permira 二月提案（第 1097 行）和特别委员会成立（第 1103 行）之后订立。委托书中截至委托书前 60 天的 Form 4 表列出了“pursuant to a Rule 10b5-1 trading plan”的出售（脚注见第 4254 行）。Casalena 的股权转投见第 1b 节。本文没有的内容：特别委员会或董事会是否知晓或批准了 3 月 4 日的计划，以及该计划在 9 月修订后是否有变更。
<!-- /context:section -->

<!-- context:section id="entity-names-and-lookalikes" -->
## 5. 未披露或不一致的实体名称

**A 方至 G 方是代号，委托书没有说明身份。** 特别委员会授权联系 “eight prospective financial sponsors, consisting of Permira, Party A, Party B, Party C, Party D, Party E, Party F and Party G”（八家潜在财务投资人，即 Permira 和 A 方至 G 方；第 1127 行）。本文没有的内容：A 方至 G 方的真实名称。

**Permira 及其载体。** 定义词“Permira”指“Permira Portfolio Management Limited”（第 584 行）。“Permira Advisers”定义为“Permira Advisers LLC”（第 585 行）。已核查的委托书各行没有说明这两个实体之间的关系。

**买方链条：Parent、Topco 与 Spaceship Parent, LP 是不同的名称。**

- “Parent”指“Spaceship Purchaser, Inc.”（第 579 行）。Merger Sub 是“Spaceship Group MergerCo, Inc.”（第 576 行）。
- Permira Filing Parties 名单包括“Spaceship Parent, LP”及其他“Spaceship”实体，其中有“Spaceship Intermediate 1, LP”和“Spaceship Intermediate 2, Inc.”（第 587 行）。
- “Spaceship Parent, LP, a Delaware limited partnership”是“HoldCo”的所有人（第 4579 行）。
- 另有一个“Topco”，是一家有限合伙企业，“indirectly owns 100% of the equity interests of Parent”（第 7071 行）。转投股份先注入 Topco，再注入 Parent。

委托书没有说明 Topco 是否就是 Spaceship Parent, LP，也没有说明由哪个 Spaceship 实体持有 Parent 的股权。未解决。

**Juliet 还是 Julie Frerking（同一附件中名字不一致）。** AC 2019 Family Trust 的通知栏（第 7171 行）写的收件人是“Juliet Frerking”，电子邮箱为“frerking@gmail.com”（第 7179 和 7183 行）。签署页写的是“/s/ Juliet Frerking”，但随后是“Name: Julie Frerking”和“Title: Trustee”（第 7460 和 7464 行）。受托人的法定姓名用哪种拼写，尚未解决。

**General Atlantic 的邮箱域名（无法核实）。** 通知栏（第 7718 行）给出的联系人是“Gordon Cruess”，邮箱“gcruess@generalatalantic.com”（栏目标题见第 7712-7718 行）。公司名是 General Atlantic，而这个域名多了一个“a”。文件没有说明这个地址是否有效。本文没有的内容：正确的域名。

**合成数据提供商摘录中名称相近的干扰项。** 该摘录是合成演示文件，其各行均标注为合成：

| 行（摘录文件中的行号） | 提供商所写名称 | 股票代码 | 所在地 | 为什么要注意 |
|---|---|---|---|---|
| 9 | “SQUARESPACE INC” | SQSP | New York | 名称写法模仿 EDGAR 公司索引；提供商收入为 1012.3 |
| 10 | “Squarespace, Inc.” | SQSP.N | New York, NY | Reuters 式的代码后缀；收入 1012.336（同一公司，取整不同） |
| 11 | “Spaceship Purchaser, Inc.” | 无 | Wilmington | 没有财务数据的空壳实体；可能是也可能不是买方 Parent |
| 12 | “Block, Inc. (fka Square, Inc.)” | SQ | Oakland | 真实存在、与本交易无关的支付公司，标注为名称相近的干扰项 |
| 13 | “Squarespace Technologies Ltd” | 无 | Dublin, IE | 虚构的无关公司，标注为名称相近的干扰项 |

仅凭名称匹配，无法确定这份摘录里的发行人是谁。所有行都应视为合成的第三方数据，不是公司事实。
<!-- /context:section -->

<!-- context:section id="open-questions" -->
## 6. 交易团队应当上报的待解问题

每个问题都注明了出处。交叉引用指向引用相关行的章节。除非另有说明，已收录的文件都不能回答这些问题。

1. **哪份协议管辖这笔交易？** Sept 8-K 把 5 月 13 日的协议修订并重述，价格为每股 $46.50（第 64 行）。2024-08-22 的委托书仍然描述 5 月版本（第 2 节）。本文没有的内容：A&R 合并协议全文，因为附件 2.1 没有收录。

2. **9 月修订后的费用资助上限是多少？** 委托书写明 Permira Investors 费用资助义务的总上限为 $252,816,666.67（第 3113-3114 行）。Sept 8-K 称费用资助协议已修订，但没有写明上限（第 165-168 行）。本文没有的内容：修订文本。

3. **适用哪一个损害赔偿上限？$20 million 的例外安排是否仍然有效？** Sept 8-K 把金钱损害赔偿上限定为 $245,575,276.79 加费用（第 146-147 行）。合并协议的 Parent 付款条款把执行中的费用、开支和利息总额限制在 $20,000,000（第 6792 行）。May 8-K 的 $198.7 million 上限和委托书的 $251.8 million 见第 2 节。本文没有的内容：A&R 协议是否沿用了 $20 million 的例外安排。

4. **实际融资的是哪笔定期贷款：$2.1 billion 还是 $2.3 billion？** 收盘 8-K 给出 $2.1 billion 定期贷款、$300 million 延迟提款贷款和 $250 million 循环信贷（第 76-77 行）。委托书的 Debt Financing 描述的是 $2.3 billion 的 Term Facility（第 3113 行）。委托书把修订后的股权承诺与“the increase in the size of the Term Facility”联系起来（第 1b 节）。本文没有的内容：修订前的定期贷款金额，以及最终的信贷协议。

5. **已承诺的资金来源能否覆盖 $5.26 billion 的资金用途？** 委托书把所需现金总额定为“approximately $5.26 billion”（第 2983 行）。委托书中的现金承诺是最高 $2,826,000,000 的股权加 $2.3 billion 的 Term Facility（第 3113 行）。股权加定期贷款合计 $5.126 billion，尚未计入任何股权转投或延迟提款金额（推算）。本文没有的内容：资金来源与用途表，以及转投股份的价值。

6. **Accel 交割后的持股比例，哪个才对？** 0.5% 不含 Accel Equity Commitment；9.0% 见合并后表格和 Sept 8-K。50.8% 是否包含 Accel 的股权投资，没有说明。见第 1b 和第 2 节。本文没有的内容：交割后的股权结构表。

7. **谁发布了收盘新闻稿？** 是 Merger Sub（收盘 8-K 第 155 行），还是 Squarespace（附件索引，第 170 行）。见第 2 节。本文没有的内容：新闻稿本身。

8. **要约到期时间的措辞是否正确？** “One (1) minute after 11:59 p.m. ... on October 11, 2024”（收盘 8-K 第 89 行）。本文没有的内容：存管机构的通知，或任何延期安排。

9. **循环信贷和延迟提款金额，在两份文件中是否一致？** 收盘 8-K 给出 $250 million 循环信贷和 $300 million 延迟提款定期贷款（第 76-77 行），委托书对 Revolving and DDTL Facilities 给出的金额相同（第 3113 行）。本文没有的内容：信贷协议或费用函。

10. **交割依据的是哪次会议或表决？** Sept 8-K 取消了定于 2024-09-20 的特别会议（第 195 行）。本文没有的内容：任何表决记录，或不开股东大会即交割的依据。

11. **为什么回购价格无法通过算术核对？** 现金 ÷ 股数，FY2023 约为 $20.32，而披露为 $22.17；Q1 2024 约为 $37.9，而披露为 $33.33（第 1a 节）。本文没有的内容：股份回购台账。

12. **任何比较用的是哪个 GMV 或 GPV 定义？** 10-K FY2023 给出两种 GMV 定义，10-Q Q1 2024 把该指标改称 GPV 并用了第三种表述（第 1a 节）。本文没有的内容：任何融资或估值中使用的经营指标定义。

13. **预测采用哪种无杠杆 FCF 口径？** 委托书的预测用调整后 EBITDA 减资本支出和其他项目（第 2331 行）；10-K 用经营现金流（第 1070 行）（第 3 节）。本文没有的内容：两者之间的调节。

14. **按完全稀释口径，企业价值是多少？** 约 150.5 million 股完全稀释股份（第 1459 行），按 $44.00 计算约为 $6.6 billion（第 3 节）。分析师简报的企业价值 $6.9 billion 是合成数据。本文没有的内容：净债务。

15. **谁代表 AC 2019 Family Trust 签字？** Juliet 或 Julie Frerking，身份为受托人（第 5 节，第 7460 和 7464 行）。本文没有的内容：该信托自己的信托证明。

16. **A 方至 G 方是谁？其中有人报价吗？** 只有代号（第 5 节，第 1127 行）。本文没有的内容：NDA 签署方的身份。

17. **Permira 的这些接触发生时，特别委员会知情吗？** 会议记录载有 2024-03-26 的接触，以及 03-21 和 03-26 与 JPM 的讨论（第 4 节）。本文没有的内容：2024-02-13 至 2024-03-20 之间向特别委员会作出的任何报告。

18. **2024 年 3 月 4 日的 10b5-1 计划，特别委员会或董事会是否放行？** Casalena 在 2024-03-04 订立该计划（10-Q Q1 2024，第 1587 行），而特别委员会在 2024-02-22 已经成立（第 4 节）。本文没有的内容：除股份上限外的计划条款，以及任何修订。

19. **General Atlantic 的邮箱地址是否有效？** 域名为“generalatalantic.com”（第 5 节，第 7718 行）。本文没有的内容：正确的地址。

20. **摘录中的“Spaceship Purchaser, Inc.”一行，是买方 Parent 吗？** 摘录是合成的，也没有给出注册人标识（第 5 节，摘录第 11 行）。本文没有的内容：Parent 的任何 EDGAR 或登记机关标识。
<!-- /context:section -->
