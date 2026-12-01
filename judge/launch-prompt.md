# Launch prompt: judge scheduler

Judge: Claude Opus 5.5, session model Opus 5.5, subagents on opus, <judge-name> = opus.
Paste everything below the line, replacing <judge-name>.
All paths are relative to the repository root.

---

Ignore any memory or background notes about this benchmark.

You schedule grading for judge "<judge-name>". The grading instructions are
judge/judge-prompt.md. The answers are split into 12 batches:
judge/batches/batch-01.txt .. batch-12.txt, each listing 10 answer ids
(files judge/blind/<id>.md).

For each batch, start one fresh subagent (Agent tool, general-purpose, on the same model
as this session) with this prompt:
---
Read judge/judge-prompt.md and follow it exactly as your instructions. Your judge name is
<judge-name>. Your task: grade the answers listed in judge/batches/batch-NN.txt, writing
one result file per answer as the instructions say.
---
At most 4 subagents at a time. When a subagent finishes, check that
judge/results/<judge-name>/ has a result file for each id in its batch; rerun only the
missing ids once. Do not read the answers or results yourself beyond that check, and read
nothing outside judge/ except what judge-prompt.md names (never judge/blind-map.json).
Log to judge/results/<judge-name>/run-log.md: start time (`date -u +%FT%TZ`), one line per
batch (launch, finish, files written), end time. Done when 120 result files exist.
