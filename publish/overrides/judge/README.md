# Judge

Shared by both sides. Answer and build sessions never read this folder.

- `answer-keys.json`: per question, the official notes (verbatim; not shown to judges),
  `judge_notes` (the same notes with wording about either side's format removed),
  PASS/FAIL criteria derived from them, and the corpus lines behind each fact
  (`evidence`). `citation_criterion` applies to every question. The criteria are ours, not
  Anthropic's: the official 21-question rubric and judges are unpublished. `rulings`
  records the four clarifications made during grading.
- `keys.json`: the judge-facing keys (judge_notes, criteria, evidence; no official notes).
- `judge-prompt.md`: the instructions for a judge agent. Grading is done by judge agents
  reading this prompt and judging with understanding, not by a script.
- `launch-prompt.md`: the judge scheduler prompt (Claude Opus 5.5 with batch subagents).
- `blind/`: answers under anonymous ids; `batches/`: the 12 shuffled batches of 10 ids.
- `blind-map.json`: the id-to-run map and shuffle seed. During grading it was kept outside
  the judge folder and never shown to judges; it is published here afterwards.
- `results/<judge-name>/`: one result file per answer; `summary-<judge>.json`: per-answer
  results joined with the map.

Judge: a Claude Opus 5.5 agent grading every answer blind, one subagent per batch of 10.

Reporting: the question is the unit; per side and answer model, the mean over its runs
is one value per question; sides are compared per question, demo (q01-q04) and held-out
(q05-q10) separately. One build per side and one domain: results are exploratory.
