#!/usr/bin/env python3
"""Build corpus/*.md from the official knowledge-wiki corpus (core tier + 2 synthetic files).

Mirrors the official notebook's corpus: the 8 EDGAR .txt files as fetched, the analyst
note read from the .docx the way utilities.normalize_docx does (paragraphs, Heading 1 as
'# ', then tables), and the vendor CSV. Bodies are kept verbatim; only YAML front matter
(from the [SOURCE: ...] line) is added, plus a markdown table for the CSV.
Usage: python3 build_raw_md.py <knowledge-wiki dir> <raw out dir>
"""
import csv, hashlib, io, json, re, sys, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

KW, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

def yaml_str(v):
    return json.dumps(v, ensure_ascii=False)

def front(meta):
    return "---\n" + "".join(f"{k}: {yaml_str(v)}\n" for k, v in meta.items()) + "---\n\n"

def parse_source(line):
    m = re.match(r"\[SOURCE: (.*)\]\s*$", line)
    parts = [p.strip() for p in m.group(1).split("|")]
    meta = {"source": parts[0]}
    for p in parts[1:]:
        k, _, v = p.partition(":")
        meta[k.strip().replace(" ", "_")] = v.strip()
    return meta

def docx_md(path):
    # same output shape as utilities.normalize_docx (python-docx), with the stdlib
    root = ET.fromstring(zipfile.ZipFile(path).read("word/document.xml"))
    body = root.find(f"{W}body")
    parts, tables = [], []
    for el in body:
        if el.tag == f"{W}p":
            text = "".join(t.text or "" for t in el.iter(f"{W}t"))
            if not text.strip():
                continue
            st = el.find(f"{W}pPr/{W}pStyle")
            heading1 = st is not None and st.get(f"{W}val") in ("Heading1",)
            parts.append(("# " if heading1 else "") + text)
        elif el.tag == f"{W}tbl":
            rows = [["".join(t.text or "" for t in tc.iter(f"{W}t")).strip() for tc in tr.iter(f"{W}tc")]
                    for tr in el.iter(f"{W}tr")]
            tables.append(rows)
    for rows in tables:
        parts.append("| " + " | ".join(rows[0]) + " |")
        parts.append("|" + "---|" * len(rows[0]))
        for r in rows[1:]:
            parts.append("| " + " | ".join(r) + " |")
    return "\n\n".join(parts)

manifest = []
def write(name, meta, body, src):
    p = OUT / name
    p.write_text(front(meta) + body.rstrip("\n") + "\n")
    manifest.append({"file": name, "from": str(src.relative_to(KW)),
                     "source_sha256": hashlib.sha256(src.read_bytes()).hexdigest(),
                     "sha256": hashlib.sha256(p.read_bytes()).hexdigest(), "bytes": p.stat().st_size})

for txt in sorted((KW / "data_room/docs").glob("*.txt")):
    first, _, rest = txt.read_text().partition("\n")
    meta = {"title": txt.stem, **parse_source(first)}
    write(txt.stem + ".md", meta, rest.lstrip("\n"), txt)

note = KW / "example_data/analyst_note.docx"
write("analyst_note.md", {"title": "analyst_note", "source": "synthetic demo document (marked)",
      "kind": "analyst flash note", "as-of": "2024-05-14"}, docx_md(note), note)

csvp = KW / "example_data/data_provider_extract.csv"
rows = list(csv.reader(io.StringIO(csvp.read_text())))
table = ["| " + " | ".join(rows[0]) + " |", "|" + "---|" * len(rows[0])]
table += ["| " + " | ".join(c.replace("|", "\\|") for c in r) + " |" for r in rows[1:]]
write("data_provider_extract.md", {"title": "data_provider_extract", "source": "synthetic demo document (marked)",
      "kind": "data provider extract (CSV)"}, "\n".join(table), csvp)

(OUT / "MANIFEST.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(json.dumps(manifest, indent=1))
