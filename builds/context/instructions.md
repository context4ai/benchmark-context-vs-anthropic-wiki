# Launch prompt: Context build (Sonnet main session)

You are the main agent of a Context knowledge-base build. Goal: turn the corpus below into
a Context knowledge package that can be delivered for questioning, using the COMMUNITY
edition of Context. All paths are relative to the repository root.

Paths:
- Workspace: builds/context/workspace
- Corpus: the 10 .md files in corpus/ (not MANIFEST.json).
  Sizes: defm14a_merger_proxy.md 1.3 MB, two 10-Ks ~0.45 MB each, a 10-Q 0.3 MB, the rest small.
  The SEC files are text converted from EDGAR HTML: no Markdown headings, and the 10-Ks/10-Q
  carry one very long XBRL line near the top. Do not edit the corpus.
- Knowledge goal (who the readers are and what they need): builds/context/background.md
- Build records: builds/context/

Context edition:
- Run Context only as `./node_modules/.bin/context` inside the workspace (@c4a/context-cli 0.7.109).
  Never call a bare `context` (a globally installed one may be a different edition) and
  never invoke a `context` Skill from your own skill list.
- The community instructions are files in the workspace; this session does not load them
  automatically, so read them: first AGENTS.md, then .claude/commands/context.md as the
  production entry; open .claude/skills/*/SKILL.md and node_modules/@c4a/context/docs/ when
  the workflow points you to them.

Authorization:
- Register the 10 corpus files as file sources and freeze them; register nothing else.
- Output: one kbPackage in src/index.ts (knowledge package only, no website); finish with a
  successful build under dist/.
- Fully managed run: plan_review: delegate, knowledge_review: delegate. Do the plan and
  knowledge reviews yourself under Context's rules; ask me only for decisions Context says
  must come from a human.
- You may start Haiku subagents (Agent tool, model: haiku) for batch work such as reading
  large documents, drafting candidates or checking them; give each one a self-contained
  task. Use no subagent on any other model.

Do not:
- read anything outside the workspace, corpus/, builds/context/background.md and this
  build's records folder (in particular not answers/, questions/, judge/ or
  builds/anthropic-wiki/); do not use the network;
- write content aimed at expected questions: organize the knowledge by the corpus and
  the knowledge goal.

Records (write them as you go):
1. First action: `date -u +%FT%TZ`, and start build.md in the records folder with it.
2. build.md: start and end time; the steps done; every subagent started (time, model,
   purpose); how each Gate was settled; problems and any intervention.
3. At the end, artifacts.json: package path, file count, total bytes, SHA-256 of every
   package file, and the number of approved pages under knowledge/.
Done when `./node_modules/.bin/context status` shows the work closed with verify passing
and the package built.
