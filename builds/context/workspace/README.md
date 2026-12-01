# awk-context-kb

This is a project-local Context workspace.

## Setup

```bash
mkdir -p .tmp/install
TMPDIR="$PWD/.tmp/install" bun install
context status --format json
```

Install or refresh the global Agent integration with `context plugin install`. The current status response selects the legal commands, gates, and manuals for the next step; do not choose lifecycle commands from a memorized sequence.

## Project Layout

- `src/index.ts`: source, phase, and package declarations.
- `src/package-templates/`: package output templates.
- `sources/`: registered sources and captured snapshots.
- `knowledge/`: durable approved knowledge and its structural projection with minimal closed source inputs.
- `repo-content.yaml` / `repo-content/`: same-repository docs and authored Skill registration and symlink view; originals stay in project directories.
- `context-evidence.sourcegraph.wasm`: optional repository-root remote read enhancement; use `context evidence install` to maintain it, never auto-install during queries.
- `dist/`: generated packages.
- `.tmp/agent-payloads/`: optional Agent-owned command inputs. Initialization creates it; recreate it before writing if scratch cleanup removed it.
- `.tmp/install/`: workspace-local temporary files used during dependency installation.
- `.tmp/context-runtime/`: Context runtime state. The CLI removes completed task state after successful delivery; do not manually empty the runtime directory.

Do not create another hidden Context workspace or edit lifecycle-managed state by hand.

## Manuals

Use the resources selected by `context status --format json` for step-specific instructions. General SDK documentation starts at:

- `node_modules/@c4a/context/docs/README.md`
- `node_modules/@c4a/context/docs/reference/project-api.md`
- `node_modules/@c4a/context/docs/reference/package-templates.md`
- These docs come with the workspace SDK; when `context status` reports `version_alignment`, upgrade the SDK as it says first, or they may lag the running CLI.
