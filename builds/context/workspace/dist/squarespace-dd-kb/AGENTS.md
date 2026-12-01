# Squarespace take-private: due-diligence knowledge base

This package was generated from a Context knowledge workspace.

Package: `squarespace-dd-kb`
Kind: `kb`
Approved knowledge files: `14`

## How To Use

Use the Markdown files in this package as source-linked product and code
knowledge. Prefer cited facts from the included knowledge pages over memory.

The bundled context-knowledge-query Skill teaches agents how to navigate OKF
indexes, search across the Context packages available to the project, and cite
copied OKF root directories, starting with `wikis/`. Package-specific
search hints live in `others/context/search-guide.md`.

Selected OKF root directories such as `wikis/`, `guides/`,
`rules/`, and `feats/` follow an OKF-compatible Context profile:
OKF fields and Context extension fields stay at the top level, and no `context`
or `schema` field is emitted. Root mapping:
`wikis/` maps from structured `codeindex`, `business`, and `product` knowledge;
`guides/` maps from `architecture`, `sop`, `faq`, `decision`, and `incident`;
`rules/` maps from `standards` and `test`; `feats/` maps from `feats`. Treat
`wikis/` as the entity-and-relationship layer; guides and rules may
explain or constrain that layer. Other selected OKF root indexes are generated
unless the template supplies them.

## Included Knowledge

The approved Markdown files are copied into this package during `context build`.
