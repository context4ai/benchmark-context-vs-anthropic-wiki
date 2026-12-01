# Questions

Shared by both sides. `questions.json` holds the 10 public questions from the official
notebook, verbatim (4 demo, 6 held-out battery). `answer-prompt.md` is the one answer
prompt both sides use; only the `{{KNOWLEDGE}}` block differs per side
(`knowledge-anthropic.md`, `knowledge-context.md`; `knowledge-raw.md` is for a raw-documents
baseline that was not run).

- One fresh session per question, read-only, no network, no subagents.
- An answer session reads its own side's knowledge only; never `judge/`.
- Answers go to `answers/<side>/<model>/run-<n>/<qid>.md`.
- `inspect-search/`: the Context query command used by the Context side.
  `original.md` is `.claude/commands/context-inspect-search.md` as installed by
  `@c4a/context` 0.7.109; `benchmark.md` is the copy trimmed for this benchmark to the
  local knowledge-and-source path (deletions only), copied over the command file before
  the answer runs.
