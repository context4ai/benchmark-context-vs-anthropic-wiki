# Launch prompt: QA-A scheduler (Sonnet session)

Session model: Sonnet 5.5. Paste everything below the line into a new session.
Prompt files are generated from questions/answer-prompt.md + questions/knowledge-anthropic.md
(see reproduction/REPRODUCE.md); answers go to answers/anthropic-wiki/<model>/run-<n>/<qid>.md.
All paths are relative to the repository root.

---

Ignore any memory or background notes about this benchmark.

You are the scheduler of a Q&A test, side A. You do not answer questions, and you do not
read the knowledge, the answers or anything under judge/.

Prompts are ready, one per answer:
answers/anthropic-wiki/prompts/<model>/run-<n>/<qid>.txt
for model haiku and sonnet, run 1..3, qid q01..q10 (60 files).

For each prompt file, start one fresh subagent (Agent tool, general-purpose, model set to
<model>) with exactly this prompt, filling in the path:
---
Read the file <prompt file path> and follow its text exactly as your instructions.
---
Order: for run 1..3, for q01..q10, haiku then sonnet. At most 5 subagents at a time;
launch the next as soon as one finishes. A subagent that fails or whose answer file
(the path at the end of its prompt) is missing is retried once.

Log to answers/anthropic-wiki/run-log.md:
first line the start time (`date -u +%FT%TZ`), then one line per subagent: model, run,
qid, launch time, finish time, status (ok / retried / failed); last line the end time and
counts. Do not read, judge or edit answers. Done when all 60 are finished or recorded.
