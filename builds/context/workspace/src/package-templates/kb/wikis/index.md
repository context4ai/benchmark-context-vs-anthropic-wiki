---
type: Knowledge Bundle
title: "{{displayName}}"
description: "Approved knowledge bundle generated from a Context workspace."
tags:
  - context
  - knowledge-base
timestamp: "{{knowledgeTimestamp}}"
resource: "context://package/{{packageName}}/{{wikisRoot}}"
package: "{{packageName}}"
package_kind: "{{packageKind}}"
knowledge_count: {{knowledgeCount}}
---


# {{displayName}}

Who this is for: a due-diligence team evaluating the Permira funds' take-private of Squarespace, Inc. (SQSP), and agents answering their questions from this knowledge base alone.

Scope: ten documents only (10-K FY2022 and FY2023, 10-Q Q1 2024, three 8-Ks of 2024-05-13, 2024-09-09 and 2024-10-17, the 2024 DEF 14A, the DEFM14A merger proxy, and two documents marked synthetic: an analyst note and a data-provider extract). A fact absent here may still exist elsewhere: pages say "not in this document" rather than claim global absence. The knowledge base holds `{{knowledgeCount}}` approved page(s).

Suggested reading order: the document register (what each source is and is not), the entity register (who is who, all names), the price timeline, then the original terms and the September 2024 amendment (superseded values kept), financing and closing, valuation, financials and EBITDA definitions (bases kept apart), governance, and last the conflicts, red flags and open questions page.

Known gaps: the full merger agreement text, credit agreement, Annex tables and Form 4 detail are only partly or not in the corpus; conflicting figures are shown side by side, not resolved.

## Contents

{{knowledgeGroupsMarkdown}}

## How To Use

- Start from the navigation above, then open linked pages or child indexes for source-linked details.
- Use the bundled context-knowledge-query Skill when this bundle is installed as an agent knowledge package.
- Package authors should replace or edit this generic index before publishing when the package needs bundle scope, known gaps, project-specific reading paths, or task entry points; otherwise explicitly accept the unchanged default during Context package-template review.
