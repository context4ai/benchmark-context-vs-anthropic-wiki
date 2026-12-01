# Reproduce

Sessions are Claude Code sessions with ordinary file and shell tools; each launch prompt is
pasted in full into a new session after setting its model. Paths below are relative to the
repository root unless they start with `<work>/`.

## Working layout used by the scripts

The scripts in this folder were written for the working layout the benchmark was run in.
To rerun them, recreate that layout in a scratch folder `<work>/` (copy or symlink):

| Working layout (`<work>/`) | This repository |
| --- | --- |
| `raw/` | `corpus/` |
| `anthropic/wiki/`, `anthropic/session/uploads/` | `builds/anthropic-wiki/wiki/`, created by `prepare_anthropic_side.py` |
| `context/` | `builds/context/workspace/` |
| `benchmark/question/` | `questions/` |
| `benchmark/judge/`, `benchmark/blind-map.json` | `judge/`, `judge/blind-map.json` |
| `benchmark/anthropic-init/official/` | `builds/anthropic-wiki/official-prompts/` |
| `benchmark/anthropic-init/<build>/`, `benchmark/context-init/<build>/` | `builds/anthropic-wiki/`, `builds/context/` |
| `benchmark/anthropic-answer/`, `benchmark/context-answer/` | `answers/anthropic-wiki/`, `answers/context/` |
| `benchmark/scripts/`, `benchmark/pricing.json` | `reproduction/` |

The prompts and records in this repository have already been rewritten to repository paths.

## 1. Corpus
1. Clone anthropics/claude-quickstarts at commit 4a4224b (only `managed-agents/` is needed)
   to `<qs>`. In `<qs>/managed-agents/knowledge-wiki/`:
   `EDGAR_USER_AGENT="<name> <email>" python3 fetch_data_room.py --tier=core`.
2. `python3 -I reproduction/build_raw_md.py <qs>/managed-agents/knowledge-wiki corpus`
   (10 Markdown files, bodies verbatim; `corpus/MANIFEST.json` has SHA-256 of each).

## 2. Build inputs
- Knowledge-wiki side: `python3 -I reproduction/prepare_anthropic_side.py <qs>/managed-agents/knowledge-wiki builds/anthropic-wiki builds/anthropic-wiki/official-prompts`
  (official corpus, `batch_documents` -> 25 batches in `builds/anthropic-wiki/session/uploads/corpus/`,
  official prompts with local paths in `builds/anthropic-wiki/official-prompts/`).
  Start the build with an empty `builds/anthropic-wiki/wiki/`.
- Context side: a community workspace with `@c4a/context` and `@c4a/context-cli` 0.7.109
  from registry.npmjs.org (`bun install`), `./node_modules/.bin/context init . --language en`,
  `./node_modules/.bin/context plugin install --local . --agent claude`. Reader goal:
  `builds/context/background.md`. `builds/context/workspace/` is the finished workspace
  (without `node_modules/` and runtime scratch); a fresh build starts from a new workspace.

## 3. Builds (one Sonnet session each, in parallel)
| Side | Launch prompt | Records |
| --- | --- | --- |
| Knowledge wiki | `builds/anthropic-wiki/instructions.md` | same folder: build.md, artifacts.json, report.json |
| Context | `builds/context/instructions.md` | same folder: build.md, artifacts.json |

After a build, copy the session transcript (main session and its subagents) into a
transcripts folder (published, sanitized, in `transcripts/build-*/`), then:
- `python3 -I reproduction/session_usage.py reproduction/pricing.json <build>/usage.json --since <launch-prompt time> --until <last build message> <transcripts>`
- `python3 -I reproduction/audit.py <build>/audit.json --allow <roots> --deny judge --deny questions -- <transcripts>`
- `python3 -I reproduction/build_roles.py reproduction/pricing.json <transcripts> <anthropic|context> <build>/roles.json`

Recorded windows: wiki 2026-12-01T09:28:51Z..10:17:38Z; Context 09:28:40Z..10:31:30Z.

## 4. Answers
1. Context answers follow `.claude/commands/context-inspect-search.md` of the workspace,
   trimmed for this benchmark to the local knowledge-and-source path (deletions only):
   original and trimmed copies in `questions/inspect-search/`
   (copy `benchmark.md` over the command file).
2. `python3 -I reproduction/generate_answer_prompts.py <work>/benchmark` -> 120 prompt files
   (published in `answers/<side>/prompts/`).
3. One Sonnet scheduler session per side: `answers/anthropic-wiki/launch-prompt.md`,
   `answers/context/launch-prompt.md`. Each starts one fresh subagent per prompt
   file (haiku and sonnet, 3 runs, 10 questions).
4. Keep each scheduler transcript (published in `transcripts/answer-*/`); run
   `answer_usage.py` (per subagent = per answer), `audit.py` as for builds, and
   `answer_toolcalls.py <work>/benchmark analysis/answer-toolcalls.json`.

Pilot (before the full run): q04, q05, q09 on Haiku, one subagent each, answers and
prompts in `pilot/`.

## 5. Judging
1. Anonymize: every answer is copied as `judge/blind/<id>.md` (first line `question: <qid>`),
   shuffled into 12 batches of 10 in `judge/batches/`; the id map and shuffle seed are in
   `judge/blind-map.json`, which was kept outside the judge folder and never shown to judges.
2. One judge scheduler session (Claude Opus 5.5) with
   `judge/launch-prompt.md`; each batch is graded following `judge/judge-prompt.md`,
   writing `judge/results/<judge>/<id>.md`.
3. Per-answer usage: `python3 -I reproduction/answer_usage.py reproduction/pricing.json <work>/benchmark/<side>-answer <work>/benchmark/<side>-answer/usage.json`.
4. Summary: `python3 -I reproduction/summarize_results.py <work>/benchmark <judge> judge/summary-<judge>.json`.

## Checking the published usage figures
The published transcripts keep each response's message id (as `msg-NNNNN`), so the usage
scripts run on them directly and reproduce `builds/*/usage.json` and `answers/*/usage.json`:

    python3 -I reproduction/session_usage.py reproduction/pricing.json /tmp/build.json \
      --since <window.since> --until <window.until> transcripts/build-context
    python3 -I reproduction/answer_usage.py reproduction/pricing.json transcripts/answer-context /tmp/answers.json

The build window is the `window` recorded in `builds/<side>/usage.json`.
