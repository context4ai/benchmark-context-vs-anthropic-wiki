**Where the 13 minutes go.** The governance steps proper take about 8 minutes: workspace check, source registration and capture (4.8 min) at the start, and review, close, knowledge map, version, package and verify (3.2 min) at the end. Most of the time is the four drafting batches, 43.8 minutes in all. They run one after another: each batch is drafted, previewed, validated against the sources and submitted before the next one starts. The batches could run with more parallelism; that was not tried here. The Anthropic Wiki build has no such steps. Its sub-agents write straight into a memory directory with no gate, version, package or citation check. Its extract and analyze passes keep a window of five sub-agents busy (25 in parallel in the official run), so it finishes sooner.

**What the extra time buys.** The Context build is aimed at knowledge that a team keeps iterating on, not at a one-off extraction:

- **Traceability.** Sources are captured as frozen snapshots with content hashes. Every article section cites source line ranges, and the CLI validates each citation against the snapshots before a batch is accepted.
- **Planned, gated writing.** Articles are planned first and drafted in 4 gated batches (preview, validate, submit). When drafts cited sources outside their plan, the plan was amended rather than the check skipped.
- **Review and approval.** A review report and an approval gate come before anything becomes knowledge. Here the gate was delegated to the session; in normal use a person approves.
- **Navigation.** A knowledge map controls how pages are grouped and which ones are visible.
- **Versions.** SemVer versions with a changelog (0.1.0, then 0.1.1 for the map), so later updates are reviewable changes.
- **Delivery.** A package with a query skill and a build inventory that maps every delivered file back to approved knowledge and its sources.
- **Non-static resources.** Images, diagrams and attachments are captured and converted when present. This corpus had none, so that cost is about zero here.
- **Standard procedures.** Review and publishing run through the same CLI gates and routes every time, instead of depending on each agent's prompt.
