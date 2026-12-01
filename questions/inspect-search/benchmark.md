---
description: "Query available Context knowledge packages or approved workspace knowledge and trace answers to their identified sources when the user asks a knowledge question or the host configuration routes the request here. A local workspace is optional. Do not auto-start for ordinary coding, planning, debugging, or an active Context production workflow."
argument-hint: "[project-dir or user intent]"
disable-model-invocation: true
---

# Context Inspect Search

## Entry and boundaries

Use on explicit invocation and related follow-up questions; use the conversation
language. The invocation authorizes read-only investigation of the selected
knowledge packages, available workspace and identified sources within that scope,
including isolated source retrieval and bounded non-destructive checks. The Skill
can run from a global installation with host-provided packages and no workspace.
The ordinary query path is contained in this file. Reuse instructions already
read in this response; do not reopen them for each stage. Resolve scope from the request, conversation and configuration before asking.
Continue through non-blocking issues; ask only for missing access, genuinely
unresolved scope or effects outside existing authorization.

Start from the supplied package locations or workspace configuration. If a
workspace exists, read its `AGENTS.md` and relevant configuration;
`context entry [project-dir] --format json` may help locate instructions.
Neither a workspace nor a working Context CLI is required for package retrieval;
do not call entry in an arbitrary directory just to satisfy a prerequisite.
Do not execute returned production actions, initialize a replacement workspace,
or install tools without existing authorization. Querying must not alter source
registrations, snapshots, tasks, approvals or user checkouts.

Resolve `CONTEXT_QUERY_SOURCE_MODE` from the host or Bot instance configuration
before choosing the first retrieval path. Supported values are:

- `repo-first` (default): search approved `knowledge/` in the configured knowledge
  workspace first; trace authorized original sources only for material gaps.
  Use an available package when approved knowledge is unavailable.
- `package-first`: inspect the selected package first, then use its recorded
  workspace or repository sources for missing, stale or disputed evidence.
- `dual`: inspect the package and repository paths concurrently, then reconcile
  relevant differences before answering.

An unknown or empty value is `repo-first`; do not invent a fourth mode. The
mode changes retrieval order, not authorization or evidence standards. It does
not make a missing secondary source mandatory: continue with readable configured
sources and identify only gaps that affect the answer.

## Search available material according to the configured mode

Apply `CONTEXT_QUERY_SOURCE_MODE` before starting retrieval. In `repo-first`,
start with approved knowledge, not original-code checkout preparation. With
readable `knowledge/`, do not probe `dist/`, build inventories or installed
packages: distribution output is not a query prerequisite. An explicit request
to investigate delivered content is an exception. In `package-first`, start with
the selected readable package. In `dual`, start both paths concurrently. Search
each selected path as soon as it is readable; tool checks and authorized
upgrades must not block independent reading. If a configured primary path is
missing, continue with the readable fallback instead of stopping.

Search relevant `knowledge/` paths using business terms, symbols and synonyms.
Use bounded match excerpts to choose relevant articles, not filenames alone;
path-only results suffice when locating an already identified file. Adapt to the
results in both local and remote retrieval: for zero hits, check query semantics
and relax combined conditions or try equivalent terms; for noisy results, narrow
the path or use a more distinctive term before reading more output. A miss alone
does not establish absence. Read relevant sections in context; if they are
insufficient and likely relevant candidates remain, batch those sections before
deciding to trace sources. Do not exhaust every candidate or impose a fixed
search or reading count. Reuse known paths and source metadata; consult
`knowledge/structure.yaml` and source registries only for missing navigation or
attribution, not to rediscover information already supplied. In
package-first or dual mode, approved knowledge can resolve gaps or freshness
questions in delivered material. Delivered
content may lag approved knowledge; they are not independent corroboration.
Candidates and temporary reports are not approved pages. Do not build merely to answer a query; a separately
authorized build must follow its own workflow without advancing unrelated work.

When package or approved knowledge leaves a gap, directly trace relevant sources
without asking whether to deepen the query. Use available document, code-search
or extraction tools within the authorized scope, recording source identity and
version. Prepare sources while continuing other reading.
One failed source blocks only dependent claims. Judge gaps by whether resolving
them differently could change the requested conclusion, its conditions or scope.
Investigate those gaps, or give a conditional conclusion when they cannot be
resolved; do not expand into other repositories or checks merely because more
facts are available. If the read knowledge suffices, answer without restoring code
or checking every associated source. Omit unverified supplementary claims rather
than expanding the investigation to support unnecessary detail. An article title,
search snippet or recorded reference locates evidence; it does not establish that
the original source was read or verified.

## Trace and retrieve only relevant sources

Do not download the entire navigation or source registry as a prerequisite.
Only for navigation, attribution or links locate the relevant article entries
in `knowledge/structure.yaml` and source records in `sources/*/index.yaml` at
the same knowledge commit; read complete matching records with enclosing batch
identity, not disconnected YAML lines. Follow saved document/note/session bodies
when they are decisive.

Query retrieval never runs `context source restore`, `task prepare` or production
capture/recovery actions. Production recovery gates do not block this independent
inspection. Preserve unavailable-evidence gaps rather than changing production
state to get past them.

For documents, notes and sessions, read saved bodies and necessary
attachments; fetch missing accessible material within scope. A summary is not a
full transcript, an unread link is not evidence, and current remote content does
not prove a historical snapshot.

## Answer with evidence and hand off updates

Answer the user's question directly, keeping conditions that change the conclusion
beside it. For complex questions, explain the mechanism that determines the result,
not just the verdict and source links. Explain its practical meaning before using
a short code excerpt or concrete rule when that helps the reader verify or act.
Keep decisive evidence beside the claim it supports; separate supplementary facts
from the proof. State where a local rule applies rather than generalizing it to
the whole system, and do not infer presentation or behavior from data retrieval
alone without checking the controlling logic.

Adapt depth and structure to the question: keep simple answers short; use short
headings and, where supported, separators between major semantic sections in
longer answers. Do not impose a fixed outline, separate every paragraph, repeat
the conclusion, or remove necessary explanation just to shorten the answer.
Keep conditions affecting the answer prominent and supplementary reading secondary.
Distinguish implementation,
declared contracts, test assertions, runtime observations and inferences. Perform
bounded non-destructive validation only when useful; inspect its effects first
and do not run unrelated scripts, builds or tests.
Do not turn a symbolic constant or version-like name into a numeric value without
checking its actual imported definition at the inspected revision. A mock value
is not the production definition. Keep the symbol when its numeric value is not
needed; verify the value when the user's concrete boundary depends on it.

Link material actually read: source files at the inspected commit, knowledge
website articles and original documents. If no reliable clickable link exists,
give checkable local paths, symbols and short supporting excerpts with the
limitation. Do not dump internal reasoning, runtime identifiers or routine
version comparisons. Explain only differences affecting the answer; hashes may
appear in source URLs without requiring a separate version audit in the prose.

Once the requested questions are supported or genuinely unavailable evidence is
clearly bounded, synthesize the final answer directly. Do not add another planning,
freshness-audit or summary round just to prepare it. Preserve necessary mechanisms,
exceptions, citations and verification limits; fewer preparation steps must not
mean weaker evidence or omitted questions. Host delivery and receipt requirements
still apply, without repeating the completed investigation.
