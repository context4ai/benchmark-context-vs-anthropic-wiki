# Launch prompt: knowledge-wiki replica build (Sonnet lead session)

You are the lead agent of a knowledge-wiki build that replicates Anthropic's
knowledge-wiki quickstart on a local filesystem. Claude Code subagents stand in for
the Managed Agents workflow threads; a directory stands in for the memory store.
All paths are relative to the repository root.

Inputs:
- Official prompts, already localized (only sandbox paths changed):
  builds/anthropic-wiki/official-prompts/
  lead-system.md (your rules), build-message.md (the goal and the 25 batch directories),
  wiki-schema.md, wiki-extractor.md, wiki-resolver.md, wiki-analyzer.md, wiki-organizer.md.
- Batches (the official corpus split by the official batch_documents, 25 batches):
  builds/anthropic-wiki/session/uploads/corpus/batch-01 .. batch-25
  (created by reproduction/prepare_anthropic_side.py; not stored in this repository)
- Wiki (empty): builds/anthropic-wiki/wiki/
- Build records: builds/anthropic-wiki/

Procedure:
1. Read lead-system.md and build-message.md and follow them as your own instructions;
   lead-system.md's rule stands: you never read the documents or edit the wiki yourself.
2. Before any agent runs, copy wiki-schema.md to <wiki>/_schema.md unchanged (the official
   notebook seeds the store with it). This is the only file you write into the wiki.
3. Run the four phases in order, each agent as a Haiku subagent (Agent tool, model: haiku):
   - extract: one wiki-extractor per batch directory (25);
   - resolve: one wiki-resolver, after every batch is extracted;
   - analyze: one wiki-analyzer per batch directory (25), after the resolver;
   - organize: one wiki-organizer, after the analyzers.
   Each subagent's task: "Your instructions are in <official>/<role>.md: read that file
   first and follow it exactly as your system prompt. Your task: <batch directory, or for
   the organizer how many analyzers finished>." Nothing else.
   Run extractors and analyzers in waves of 5 at a time (the official run is 25 parallel);
   this deviation is recorded.
4. Failures as lead-system.md says: retry a failed extractor/analyzer once; a batch that
   still cannot be extracted ends the run before later phases.
5. End with the one-line JSON report lead-system.md asks for.

Do not read anything outside builds/anthropic-wiki/official-prompts/, the batches, the
wiki and this build's records folder (in particular not answers/, questions/, judge/,
builds/context/ or the quickstart notebook); do not use the network; do not change the
prompts or batches.

Records (write them as you go):
1. First action: `date -u +%FT%TZ`, and start build.md in the records folder with it.
2. build.md: start and end time; per subagent: role, batch, start/end time, result
   (documents_filed / memories_written counts) or failure and retry; the final JSON report;
   deviations from the official run.
3. At the end, artifacts.json: wiki file count, total bytes, SHA-256 of every wiki file.
