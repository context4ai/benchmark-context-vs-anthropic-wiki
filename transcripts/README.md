# Transcripts

Claude Code session transcripts of the four runs, sanitized for publication.

| Folder | Session |
| --- | --- |
| `build-anthropic-wiki/` | Knowledge-wiki replica build: Sonnet lead (`session.jsonl`) and 52 Haiku subagents |
| `build-context/` | Context build: Sonnet main session and 23 Haiku subagents |
| `answer-anthropic-wiki/` | QA scheduler for the wiki side and one subagent per answer (60) |
| `answer-context/` | QA scheduler for the Context side and one subagent per answer (60) |

Each folder holds `session.jsonl` (the main session) and `subagents/agent-NNN.jsonl`,
numbered in order of start time; `agent-NNN.meta.json` keeps the subagent's type,
description and model.

What was changed from the raw transcripts:
- Only `user` and `assistant` records are kept. Each keeps `timestamp`, `type`,
  `isSidechain` and `message` (`id`, `role`, `model`, `content`, `usage` token counts,
  `stop_reason`). The message id (as `msg-NNNNN`) lets the usage scripts count each API
  response once: Claude Code writes one record per content block of a response. Host bookkeeping records and session, machine and request identifiers
  are removed; thinking-block signatures are removed.
- Host-injected blocks inside message text and tool results (system reminders, hook
  notices, local slash-command echoes) are removed.
- Session ids, tool-use ids, message and request ids and agent ids are replaced with
  neutral sequential ids (`<session>`, `tool-NNNNN`, `msg-NNNNN`, `agent-NNN`), consistently
  across all files of this repository.
- Paths are rewritten to repository paths (for example `answers/context/...`); other
  local paths become `<workspace>`, `<home>` or `<local>`; personal and host-specific
  names are replaced with neutral placeholders.
- Tool names were normalized: the runs used a development bridge whose file tools were
  named after it; they appear here as `bash_file_read`, `bash_file_write` and
  `bash_file_edit`. Other tool names (including Claude Code's `ToolSearch`) are unchanged.
- User prompts are otherwise verbatim. The "Tool note" paragraphs at the top of the launch
  prompts and subagent prompts were adapters for that environment (where to find files and
  which tools to use); they are not part of the benchmark method. The cleaned prompts in
  `builds/*/instructions.md`, `answers/*/launch-prompt.md` and `judge/launch-prompt.md`
  are the method.
