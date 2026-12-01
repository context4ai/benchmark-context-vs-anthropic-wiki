#!/usr/bin/env python3
"""Classify the tool calls each answer subagent made, and how much text it read.

Usage: python3 -I answer_toolcalls.py <benchmark dir> <out.json>
Classes per side: the task prompt, the knowledge's entry map, searches, page reads, (Context)
the query procedure and traced source documents, and writing the answer. Bytes read are the
tool results of every call except writing the answer.
"""
import collections, glob, json, re, statistics as st, sys
from pathlib import Path

B = Path(sys.argv[1]).resolve()

def classify(side, c):
    if "/prompts/" in c:
        return "read task prompt"
    if re.search(r"cat\s*>|<<\s*'?EOF|file_write", c):
        return "write answer"
    if side == "anthropic":
        if "_index.md" in c:
            return "read index map"
        if "escalations" in c:
            return "read red-flag digest"
        if re.search(r"\bgrep\b|\brg\b", c):
            return "search wiki"
        if re.search(r"sed -n|head|cat |tail", c):
            return "read wiki page"
    else:
        if "context-inspect-search.md" in c:
            return "read query procedure"
        if "sources/file" in c:
            return "trace source document"
        if re.search(r"AGENTS\.md|structure\.yaml|index\.yaml|wikis/index", c):
            return "read workspace map"
        if re.search(r"\bgrep\b|\brg\b", c):
            return "search knowledge"
        if re.search(r"sed -n|head|cat |tail", c):
            return "read knowledge page"
    if re.search(r"\bls\b|\bfind\b", c):
        return "list files"
    return "other"

res = {}
for side in ("anthropic", "context"):
    rows = []
    for f in glob.glob(str(B / f"{side}-answer/transcripts/*/subagents/agent-*.jsonl")):
        model = json.loads(Path(f.replace(".jsonl", ".meta.json")).read_text())["model"]
        kinds, pend, read = [], {}, collections.Counter()
        for line in open(f):
            d = json.loads(line)
            content = (d.get("message") or {}).get("content")
            if not isinstance(content, list):
                continue
            for c in content:
                if c.get("type") == "tool_use":
                    i = c.get("input") or {}
                    text = " ".join(str(v) for v in i.values()) + " " + c["name"]
                    k = "load tools" if c["name"] == "ToolSearch" else classify(side, text)
                    kinds.append(k); pend[c["id"]] = k
                elif c.get("type") == "tool_result":
                    t = c.get("content"); t = t if isinstance(t, str) else json.dumps(t)
                    k = pend.get(c.get("tool_use_id"), "other")
                    if k not in ("write answer", "load tools", "read task prompt"):
                        read[k] += len(t.encode())
        rows.append({"model": model, "calls": kinds, "read": read})
    out = {}
    for model in ("haiku", "sonnet"):
        R = [r for r in rows if r["model"] == model]
        classes = sorted({k for r in R for k in r["calls"]})
        out[model] = {
            "answers": len(R),
            "calls_mean": round(st.mean(len(r["calls"]) for r in R), 2),
            "calls_per_class_mean": {k: round(sum(r["calls"].count(k) for r in R) / len(R), 2) for k in classes},
            "kb_read_per_class_mean": {k: round(sum(r["read"][k] for r in R) / len(R) / 1024, 1) for k in classes
                                       if any(r["read"][k] for r in R)},
            "kb_read_mean": round(st.mean(sum(r["read"].values()) for r in R) / 1024, 1),
            "answers_tracing_sources": sum(1 for r in R if "trace source document" in r["calls"]),
            "top_sequences": [{"sequence": s, "answers": n} for s, n in
                              collections.Counter(" > ".join(r["calls"]) for r in R).most_common(5)],
        }
    res[side] = out
Path(sys.argv[2]).write_text(json.dumps(res, indent=2) + "\n")
for side, o in res.items():
    for m, v in o.items():
        print(side, m, v["calls_mean"], v["kb_read_mean"], "KB", v["calls_per_class_mean"], v["kb_read_per_class_mean"], "trace", v["answers_tracing_sources"])
        print("   ", v["top_sequences"][0])
