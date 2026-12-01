#!/usr/bin/env python3
"""Prepare the knowledge-wiki replica's inputs from the official quickstart, unchanged in content.

Usage: python3 prepare_anthropic_side.py <knowledge-wiki dir> <awk/anthropic dir> <prompts out dir>

- corpus: the official doc_files of the recorded run: data_room/docs/*.txt (8 EDGAR filings),
  analyst_note.txt (docx read as utilities.normalize_docx does, with the official header) and
  data_provider_extract.csv.txt (verbatim), as utilities.add_example_documents writes them.
- batches: utilities.batch_documents(doc_files, 120_000), written to
  <anthropic>/session/uploads/corpus/batch-NN/ (official: /mnt/session/uploads/corpus/batch-NN).
- prompts: the official texts with only the sandbox paths mapped to local ones:
  /mnt/session/uploads -> <anthropic>/session/uploads, /mnt/memory/ -> <anthropic>/wiki/.
"""
import ast, hashlib, json, sys
from pathlib import Path

KW, ANTH, OUT = (Path(a).resolve() for a in sys.argv[1:4])
def load_functions(path, names, ns):
    """Take only the named top-level functions from a module, without importing it (utilities.py imports
    the anthropic SDK at module level; build_raw_md.py runs on import)."""
    src = Path(path).read_text()
    for node in ast.parse(src).body:
        if isinstance(node, ast.FunctionDef) and node.name in names:
            exec(compile(ast.Module([node], []), str(path), "exec"), ns)
    return ns
import types, zipfile
from xml.etree import ElementTree as ET
kw = types.SimpleNamespace(**load_functions(KW / "utilities.py", {"batch_documents", "fill"}, {"Path": Path}))
docx_md = load_functions(Path(__file__).parent / "build_raw_md.py", {"docx_md"},
                         {"zipfile": zipfile, "ET": ET,
                          "W": "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"})["docx_md"]

UPLOADS, WIKI = ANTH / "session" / "uploads", ANTH / "wiki"
DOCS = UPLOADS / "docs"
DOCS.mkdir(parents=True, exist_ok=True)
for f in sorted((KW / "data_room/docs").glob("*.txt")):
    (DOCS / f.name).write_text(f.read_text())
(DOCS / "analyst_note.txt").write_text(
    "[SOURCE: synthetic demo document (marked) | analyst flash note | as-of: 2024-05-14]\n\n"
    + docx_md(KW / "example_data/analyst_note.docx"))
(DOCS / "data_provider_extract.csv.txt").write_text((KW / "example_data/data_provider_extract.csv").read_text())
doc_files = sorted(DOCS.glob("*.txt"))

batches = kw.batch_documents(doc_files, 120_000)
CORPUS = UPLOADS / "corpus"
manifest = {"documents": [f.name for f in doc_files], "batches": []}
for i, batch in enumerate(batches, 1):
    d = CORPUS / f"batch-{i:02d}"
    d.mkdir(parents=True, exist_ok=True)
    for name, text in batch:
        (d / name).write_text(text)
    manifest["batches"].append({"dir": str(d), "files": [n for n, _ in batch],
                                "chars": sum(len(t) for _, t in batch)})
WIKI.mkdir(parents=True, exist_ok=True)

nb = json.loads((KW / "distill_documents_into_knowledge_wiki.ipynb").read_text())
def cell_values(idx, names, ns):
    src = "".join(nb["cells"][idx]["source"])
    for node in ast.parse(src).body:
        if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name) and node.targets[0].id in names:
            ns[node.targets[0].id] = eval(compile(ast.Expression(node.value), "nb", "eval"), ns)
    return ns
ns = {}
cell_values(12, {"RESOLVE_LIMIT", "ALLOW_WEB_RESEARCH", "EXTRACTOR_SYSTEM", "WIKI_SCHEMA", "RESOLVER_SYSTEM"}, ns)
cell_values(16, {"STEERING"}, ns)
assert ns["ALLOW_WEB_RESEARCH"] is False and ns["RESOLVE_LIMIT"] == 10

def local(text):
    return text.replace("/mnt/session/uploads", str(UPLOADS)).replace("/mnt/memory/", str(WIKI) + "/")
P = KW / "prompts"
texts = {
    "wiki-schema.md": ns["WIKI_SCHEMA"],
    "wiki-extractor.md": local(ns["EXTRACTOR_SYSTEM"]),
    "wiki-resolver.md": local(ns["RESOLVER_SYSTEM"]),
    "wiki-analyzer.md": local(kw.fill((P / "analyzer_system.md").read_text(), instructions=ns["STEERING"])),
    "wiki-organizer.md": local(kw.fill((P / "organizer_system.md").read_text(), instructions=ns["STEERING"])),
    "lead-system.md": local((P / "lead_system.md").read_text()),
}
batch_dirs = "\n".join(b["dir"] for b in manifest["batches"])
texts["build-message.md"] = (
    f"Build the knowledge wiki at {WIKI} from the source documents mounted under {CORPUS}, grouped into the batch "
    f"directories listed below.\n\n<batches>\n{batch_dirs}\n</batches>\n\n"
    'You have four predefined agents. "wiki-extractor" reads one batch of documents and files what they say into the '
    'wiki. "wiki-resolver" works the wiki\'s open questions once every batch has been extracted. "wiki-analyzer" '
    're-reads one batch against the wiki and adds what was missed, once the resolver is done. "wiki-organizer" tidies '
    "the whole wiki once the analyzers are done. Run this as one workflow run and tell me what happened.\n")
OUT.mkdir(parents=True, exist_ok=True)
for name, t in texts.items():
    assert "/mnt/" not in t or name == "wiki-schema.md", name
    (OUT / name).write_text(t if t.endswith("\n") else t + "\n")
manifest["prompts"] = {n: hashlib.sha256((OUT / n).read_bytes()).hexdigest() for n in texts}
(OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(f"{len(doc_files)} documents -> {sum(len(b['files']) for b in manifest['batches'])} files in {len(batches)} batches")
for n in texts:
    print(f"  {n}: {(OUT / n).stat().st_size} bytes")
