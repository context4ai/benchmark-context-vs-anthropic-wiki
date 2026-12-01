# Knowledge-wiki replica vs community Context: time, tokens and accuracy (Opus judge)

Date: 2026-12-01. Judge: Claude Opus 5.5 (blind grading by 12 batch subagents, including
4 rulings made during grading and 24 re-grades). Bonus-criterion pass rates are fairly subjective and are not used in this report.

## 1. Setup

| Item | Detail |
| --- | --- |
| Corpus | The official core tier of 8 SEC filings + 2 files marked synthetic (the same 10 documents as the official recorded run) |
| Knowledge-wiki side | Local replica of the official workflow: Sonnet lead, 52 Haiku subagents (25 extract, 1 resolve, 25 analyze, 1 organize), official prompts, official 25-batch split |
| Context side | Community @c4a/context 0.7.109: Sonnet main session + 23 Haiku subagents, fully delegated reviews, producing a knowledge package of 14 knowledge pages |
| Questions | The 10 public official questions (4 demo + 6 held-out), each split into criteria from the official notes |
| Answering | One fresh subagent per question; Haiku and Sonnet, 3 runs each; 60 answers per side |
| Answer method | Wiki side reads the wiki under the official analyst rules; Context side answers through inspect-search (trimmed for this benchmark to the local knowledge-and-source path) and may trace back to sources |
| Scoring | Main score = must-pass criteria passed / must-pass criteria × 100 (including "key figures are sourced"); levels: error (violates a prohibition or has a substantive error) > unsolved > full > partial |
| Cost | Computed per request from token counts at the official list prices (quickstart utilities.py) |

## 2. Build

| | Knowledge-wiki replica | Context |
| --- | --- | --- |
| Duration | 48.8 min | 62.2 min |
| Requests | 1,396 (Haiku 1,289 / Sonnet 107) | 1,025 (Haiku 900 / Sonnet 125) |
| Haiku tokens | cache write 7.26M · cache read 117.8M · output 2.39M | cache write 4.04M · cache read 91.2M · output 1.77M |
| Sonnet tokens | cache write 0.16M · cache read 11.9M · output 44k | cache write 0.27M · cache read 22.5M · output 66k |
| Cost | **$13.26** (Haiku $10.98 + Sonnet $2.28) | **$12.72** (Haiku $8.72 + Sonnet $4.00) |
| Output | 179 files, 1.07 MB | 14 knowledge pages; package of 26 files, 450 KB |
| Reference: official recorded run | 23 min, $16.02 | — |

## 3. Answering: time and tokens

| Side · model | Time per question (mean / median) | Requests | Prompt tokens (incl. cache) | of which cache write | Output tokens | Cost per question |
| --- | --- | --- | --- | --- | --- | --- |
| wiki · Haiku | 36.5 s / 33.2 s | 8.5 | 294k | 45k | 5.1k | **$0.0106** |
| Context · Haiku | 28.0 s / 27.0 s | 7.2 | 199k | 30k | 3.6k | **$0.0073** |
| wiki · Sonnet | 23.8 s / 22.3 s | 6.1 | 162k | 27k | 2.0k | **$0.1024** |
| Context · Sonnet | 25.1 s / 24.2 s | 6.4 | 166k | 27k | 2.2k | **$0.1019** |

- Cost breakdown: cache writes 52–67% (the fixed cost of every new session writing the Claude Code system prompt and tool definitions), cache reads 13–23%, output 20–25%.
- Scheduler session overhead (not counted per question): QA-A $2.12, QA-C $1.82.
- Reference: in the official notebook, Haiku reading the wiki costs $0.0056/question and Sonnet $0.064/question. This replica runs on Claude Code subagents with a heavier fixed overhead, so absolute values are about 1.6–1.9× the official ones; both sides share the same environment, so the relative comparison holds.

## 4. Accuracy (Opus judge)

| Side · model | Mean main score (95% CI, over questions) | Demo q01–04 | Held-out q05–10 | full / partial / error | Substantive errors outside the criteria |
| --- | --- | --- | --- | --- | --- |
| wiki · Haiku | 97.4 ±3.1 | 95.1 | 98.9 | 25 / 3 / 2 | 2 |
| wiki · Sonnet | 96.9 ±5.2 | 92.4 | 100.0 | 24 / 2 / 4 | 4 |
| Context · Haiku | 96.0 ±7.5 | 91.7 | 98.9 | 22 / 4 / 4 | 1 |
| Context · Sonnet | 96.9 ±6.9 | 92.4 | 100.0 | 26 / 2 / 2 | 1 |

Paired per-question difference for the same model (Context − wiki): Haiku −1.4 (±6.0), Sonnet 0.0 (±2.8); neither is significant.

Main score per question (mean of 3 runs):

| Question | wiki·Haiku | Context·Haiku | wiki·Sonnet | Context·Sonnet |
| --- | --- | --- | --- | --- |
| q01 price evolution | 91.7 | 100 | 100 | 100 |
| q02 EBITDA basis | 100 | 100 | 91.7 | 100 |
| q03 buyer entity chain | 100 | 100 | 100 | 100 |
| q04 FY2025 trap | 88.9 | 66.7 | 77.8 | 69.5 |
| q05 tender offer and closing | 100 | 100 | 100 | 100 |
| q06 buyback | 100 | 100 | 100 | 100 |
| q07 advisor fees | 100 | 100 | 100 | 100 |
| q08 performance trend | 100 | 100 | 100 | 100 |
| q09 financing | 100 | 93.3 | 100 | 100 |
| q10 GA and Accel | 93.3 | 100 | 100 | 100 |

Sources of the error level (the main score can be 100 while a prohibition is violated or a substantive error is made):

| Cause | wiki | Context |
| --- | --- | --- |
| q03 names an individual / presents the superseded $44.00 as the current price | 4 (Sonnet 3, Haiku 1) | 1 (Haiku: claims the proxy does not state the HoldCo–Parent relationship; it does) |
| q10 names an individual (Casalena) | 0 | 4 (Haiku 3, Sonnet 1) |
| q04 says the knowledge base has no FY2025 estimate / says an FY2025 10-K will still be filed after delisting | 1 (Sonnet) | 1 (Sonnet) |
| q09 2-cent rounding difference in a computed total | 1 (Haiku) | 0 |

## 5. Analysis

1. **Accuracy does not separate the two sides.** All four groups score 96–97 with overlapping intervals; apart from q04, almost every one of the 10 public questions is answered at full marks, so there is a clear ceiling. The differences are concentrated in q04 and in "prohibition" slips.
2. **q04 is the only discriminating question.** Points are lost for not stating that "the company was taken private on 2024-10-17, so post-closing financials would be needed". Context missed it in 6/6 answers, the wiki in 3/6. A possible reason (not verified answer by answer): the wiki's company entity page gathers the closing and delisting information, so it is seen together with revenue; Context's financials page and closing page are separate, and a search for "FY2025 revenue" did not bring in the closing context.
3. **The two sides fail differently.** Wiki-side errors are mostly on q03 (Sonnet presenting a superseded price as current, or naming an individual); Context-side errors are mostly on q10 (naming Casalena). Both are about following the question's extra constraints rather than factual mistakes; substantive factual errors outside the criteria: wiki 6, Context 2.
4. **Cost and speed: Context is clearly cheaper with Haiku.** Per question it is 31% cheaper, about 8.5 s faster and uses 32% fewer prompt tokens; with Sonnet the two sides are even. Build costs are close ($12.72 vs $13.26); the Context build is slower (62 vs 49 minutes) but uses less than half as many subagents (23 vs 52).
5. **Conclusion:** on this set of public questions, community Context and the replicated official knowledge wiki are equally accurate, Context is cheaper when a small model answers, and the wiki is steadier on the trap question that needs background synthesis.

## 6. Limitations

- One build per side and a single domain; only 10 questions, mostly at full marks, so the 95% intervals are wide and the conclusions are exploratory. The official quickstart publishes only these 10 questions; more could be written, but for fairness only the official ones are used.
- The criteria were derived from the official notes, not from the official rubric; 4 rulings were made during grading (see `rulings` in judge/answer-keys.json) and the affected answers were re-graded.
- The two sides use different citation formats, so a judge could in principle infer the side; no background was given, but grading cannot be fully blind.
- One Haiku answer on each side is in Chinese (caused by a language preference in the host environment's memory); it is not penalized.
- This replica runs on Claude Code subagents, not on the official Managed Agents; absolute costs and durations are not directly comparable with the official figures.
- No raw-documents baseline was run, so the official "questions to break even" figure cannot be computed.

Data: `judge/summary-opus.json` (per answer), `answers/<side>/usage.json`, `builds/<side>/usage.json`.
