## Repository

| Folder | Contents |
| --- | --- |
| `corpus/` | The 10 documents as Markdown, with a manifest of SHA-256 checksums |
| `builds/anthropic-wiki/` | The Anthropic Wiki build: build record, usage (time, tokens, cost, sub-agents), per-role usage, artifact checksums, the final report and the wiki itself (`wiki/`) |
| `builds/context/` | The Context build: build record, usage, per-role usage, artifact checksums and the workspace with the approved knowledge (`workspace/knowledge/`) and its package |
| `questions/` | The 10 public questions, verbatim |
| `answers/anthropic-wiki/`, `answers/context/` | All 120 answers as `<model>/run-<n>/<qid>.md` (n = 1–3, the three answers per question and model), with per-answer usage |
| `judge/` | Judge-facing keys, the judge prompt, blind answers, one result file per answer (`judge/results/opus/`), the blind map and the summary (`judge/summary-opus.json`) |
| `analysis/` | Error evidence (`analysis/error-evidence.json`), the report (`analysis/report-opus.md`), tool-call classification, per-role build usage and build phases |
| `transcripts/` | Session transcripts of the builds, the answer schedulers and their sub-agents |
| `reproduction/` | `reproduction/REPRODUCE.md` (every step and launch prompt), the scripts and `pricing.json` |
| `site/` | The source of this website |
| `site/public/kb/` | [Built Site](kb/): the website Context generated from the 14 approved pages, copied unedited (`site/public/kb/README.md` says how it was built) |

The knowledge site was generated from a copy of `builds/context/workspace/` with the website settings from `site/kb-site/` (title, homepage, theme) and `base: "/kb/"` added to its package, using that workspace's own Context CLI (`site/scripts/build-kb.mjs`). Set `SITE_BASE` when this site is served under a sub-path; the knowledge site is then built for `SITE_BASE` + `kb/`.

To rebuild the site data from the repository: `python3 site/scripts/generate_data.py` (or `bun run build` in `site/`). The judge's results are read from `judge/results/opus/`, and the kinds and evidence of the error-level answers from `analysis/error-evidence.json`.

## Licenses

- **SEC filings**: public documents filed with the U.S. Securities and Exchange Commission, fetched with the quickstart's own script.
- **Synthetic notes and the knowledge-wiki quickstart**: from Anthropic's [`claude-quickstarts`](https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki) repository (commit [4a4224b](https://github.com/anthropics/claude-quickstarts/tree/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki) used here), MIT License.
- **Context**: the community edition, [context4ai/context](https://github.com/context4ai/context), published as [`@c4a/context`](https://www.npmjs.com/package/@c4a/context) (0.7.109 used here), MIT License.
- Model outputs in this repository (wiki, knowledge pages, answers, grades) were produced for this benchmark.

## Limitations

- **One build per side, one domain.** Each system built its knowledge once, on one data room. A second build could come out differently.
- **Ten questions with a ceiling.** The official quickstart publishes only these 10 questions. More could be written, but for fairness this benchmark uses only the official ones. Nine of the ten are answered almost perfectly by both sides, so the 95% intervals are wide. Answers to the same question are correlated, so differences in level counts (6 error-level answers on each side here) show a direction at most, not a significant difference.
- **Scoring limits.** Our criteria rather than Anthropic's unpublished rubric, the rulings, limited blinding and the absence of human calibration are described on [Scoring & Methodology](#/scoring).
- **Not Managed Agents.** Both sides ran as Claude Code sub-agents. The Anthropic Wiki build used a rolling window of 5 instead of 25 parallel threads and a local directory instead of the memory store. Absolute times and costs do not transfer to the official setup: times also depend on network, API load and machine, and the official runs may have had a faster environment. Both sides here ran at the same time on the same machine and network, so the comparison between them holds.
- **No raw-documents baseline.** Without answers straight from the corpus, the number of questions after which a knowledge build pays for itself cannot be computed.
