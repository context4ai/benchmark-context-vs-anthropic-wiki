# Context vs. Anthropic Wiki on the Same Dataset

**[Benchmark website](https://context4ai.github.io/benchmark-context-vs-anthropic-wiki/)** · **[Knowledge site built by Context](https://context4ai.github.io/benchmark-context-vs-anthropic-wiki/kb/)** · English / 中文

Two ways of turning the same documents into a knowledge base for agents, compared on the same questions, the same models and the same judge.
**Accuracy is level on this question set. With Haiku, Context answers cost 31% less and arrive about 8.5 s sooner.**

| | What it is |
| --- | --- |
| **Anthropic Wiki** | The [`managed-agents/knowledge-wiki`](https://github.com/anthropics/claude-quickstarts/tree/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki) quickstart (`4a4224b`), replicated locally. Claude Code subagents stand in for Managed Agents threads, and a directory stands in for the memory store. The official prompts and 25-batch split are unchanged. |
| **Context** | The community edition of [Context](https://github.com/context4ai/context) (`@c4a/context` 0.7.109 from npm). It builds reviewed knowledge pages and a knowledge package. |

## Setup

| | |
| --- | --- |
| Corpus | The quickstart's core tier: 8 SEC EDGAR filings on the Squarespace take-private, plus its 2 synthetic notes. Used as-is. |
| Questions | The notebook's 10 public questions (4 demo, 6 held-out), with grading criteria derived from its notes |
| Build | One build per side: a Sonnet 5.5 lead session delegating to Haiku 5.5 subagents |
| Answers | Every question answered 3 times by Haiku 5.5 and 3 times by Sonnet 5.5 per side, each time by a fresh subagent: 120 answers |
| Judge | Claude Opus 5.5, blind, PASS/FAIL per criterion. Each answer gets one level: fully solved, partially solved, substantive error or unsolved. |
| Cost | Token counts from the transcripts, priced at official list prices (`reproduction/pricing.json`) |

## Results

| Side · answer model | Main score | Fully solved | Partially solved | Substantive error | Cost / answer | Time / answer |
| --- | --- | --- | --- | --- | --- | --- |
| Anthropic Wiki · Haiku | 97.4 | 25/30 | 3 | 2 | $0.0106 | 36.5 s |
| Context · Haiku | 96.0 | 22/30 | 4 | 4 | $0.0073 | 28.0 s |
| Anthropic Wiki · Sonnet | 96.9 | 24/30 | 2 | 4 | $0.1024 | 23.8 s |
| Context · Sonnet | 96.9 | 26/30 | 2 | 2 | $0.1019 | 25.1 s |

| Build | Anthropic Wiki | Context |
| --- | --- | --- |
| Duration | 48.8 min | 62.2 min |
| Haiku subagents | 52 | 23 |
| Cost | $13.26 | $12.72 |
| Output | 179 Markdown files, 1.07 MB | 14 reviewed pages; package of 26 files, 450 KB |

- **Accuracy is level.** Across the 60 answers per side, 49 vs 48 are fully solved and 6 vs 6 have a substantive error.
  The paired per-question difference (Context − Wiki) is −1.4 ± 6.0 with Haiku and 0.0 ± 2.8 with Sonnet (95% intervals).
- **The sides fail on different questions.** Wiki errors are mostly on q03: it presents the superseded $44.00 price as current, or names an individual.
  Context errors are mostly on q10, where it names an individual. q04 (FY2025 revenue, which does not exist after the October 2024 take-private) separates the sides most.
- **Answering with Haiku, Context is 31% cheaper and about 8.5 s faster per answer.** It reads less knowledge per answer (about 199k vs 294k prompt tokens).
  With Sonnet, the two sides cost and take about the same.
- **Build cost is close; the Context build is 13 minutes slower.** Context drafts in four gated, citation-checked batches, using fewer than half as many subagents.

Main score = must criteria passed (citation included) out of 100. It is averaged over the 3 answers to each question, then over the 10 questions.
Details: [`analysis/report-opus.md`](analysis/report-opus.md). Every substantive error with its evidence: [`analysis/error-evidence.json`](analysis/error-evidence.json).

## Repository

| Path | Contents |
| --- | --- |
| `corpus/` | The 10 documents as Markdown (bodies verbatim), with SHA-256 in `MANIFEST.json` |
| `builds/anthropic-wiki/` | Launch prompt, official prompts, build log, usage, per-role cost, and the resulting `wiki/` |
| `builds/context/` | Launch prompt, reader goal, build log, usage, per-role cost, and the finished `workspace/` (pages, sources, package in `dist/`) |
| `questions/` | Questions, shared answer prompt, per-side knowledge blocks, and the Context query command (`inspect-search/`) |
| `answers/` | 120 answers (`<side>/<model>/run-N/qNN.md`), their prompts, scheduler prompts, usage and tool-path audits |
| `judge/` | Judge prompt, keys and rulings, blind answers, id map, per-answer results, `summary-opus.json` |
| `analysis/` | Report and derived data (per-role build cost, tool-call classes, error evidence) |
| `transcripts/` | Sanitized Claude Code transcripts of both builds and both answer runs |
| `reproduction/` | Scripts, price table and [`REPRODUCE.md`](reproduction/REPRODUCE.md) |
| `pilot/` | Pilot answers; not counted |
| `site/` | Source of the website, including the Context knowledge site under `public/kb/` |
| `publish/` | The script that assembled and sanitized this repository |

To reproduce, follow [`reproduction/REPRODUCE.md`](reproduction/REPRODUCE.md). It covers fetching the corpus with the quickstart's fetcher, running the two build prompts, then the answer schedulers, then the judge prompt.

To build the website, run `cd site && bun install && SITE_BASE=/benchmark-context-vs-anthropic-wiki/ bun run build`.
The output goes to `site/dist/` and is published to the `gh-pages` branch. The knowledge site is rebuilt with `site/scripts/build-kb.mjs`.

**Edits made for publication:**
- **Transcripts:** only user and assistant records are kept. Session ids, local paths, and machine and personal details are replaced, and MCP file tools appear as `bash_file_*`.
- **Launch prompts:** rewritten as ordinary agent prompts with repository-relative paths.
- **Context changelogs:** the operator name is replaced with `benchmark-operator`. As a result, `dist/squarespace-dd-kb/CHANGELOG.md` no longer matches its hash in `builds/context/artifacts.json`.

## Limitations

- Ten questions with a ceiling. The official quickstart publishes only these 10 questions. More could be written, but for fairness only the official ones are used. Nine of the ten are answered almost perfectly by both sides; with one build per side and one domain, the intervals are wide and the results are exploratory.
- The official rubric is unpublished; the criteria are derived from the notebook's public notes. Four rulings made during grading are recorded in `judge/answer-keys.json`.
- Citation styles differ between the sides, so grading cannot be fully blind.
- The Wiki side runs on Claude Code subagents, not the Managed Agents runtime. Its absolute time and cost are not comparable with the official figures (23 min, $16.02), but both sides ran in the same environment.

## License

The benchmark prompts, scripts, results, reports and website are MIT-licensed (see `LICENSE`).
Third-party material is listed in `NOTICE`:
- **Corpus:** public SEC filings, plus the two synthetic notes and official prompts from anthropics/claude-quickstarts (MIT).
- **Context:** MIT; `builds/context/workspace/` contains files it installed and generated.
