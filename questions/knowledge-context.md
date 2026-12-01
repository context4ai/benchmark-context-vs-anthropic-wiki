Knowledge: the Context knowledge base built in the workspace
builds/context/workspace (its delivered package is under dist/).
Answer through Context's query procedure: read
builds/context/workspace/.claude/commands/context-inspect-search.md
and follow it for this question in the default source mode (repo-first), with local
files only. If you run the Context CLI, run it only as
./node_modules/.bin/context inside that workspace, never a bare `context`, and never run
production commands. It may trace the workspace's registered sources when the knowledge
has a gap; cite the knowledge pages and sources it gives you.
