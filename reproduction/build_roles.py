#!/usr/bin/env python3
"""Per-role breakdown of a build: subagents grouped by the role named in their first message.

Usage: python3 -I build_roles.py <pricing.json> <build transcripts dir> <side> <out.json>
side anthropic: roles wiki-extractor / wiki-resolver / wiki-analyzer / wiki-organizer.
side context: corpus note-takers vs article drafters (other subagents are reported as other).
The main session is reported as "lead/main". Costs at official list prices, per request.
"""
import json, re, statistics as st, sys
from datetime import datetime
from pathlib import Path

pricing = json.loads(Path(sys.argv[1]).read_text()); D = Path(sys.argv[2]); side = sys.argv[3]

def canon(m):
    m = (m or "").split("/")[-1].split(":")[0]; m = re.sub(r"-20\d{6}$", "", m)
    return re.sub(r"(\d)\.(\d)", r"\1-\2", m)

def usage(f):
    reqs, times, first, tools = {}, [], None, 0
    for line in open(f):
        d = json.loads(line); m = d.get("message") or {}
        if d.get("timestamp"):
            times.append(datetime.fromisoformat(d["timestamp"].replace("Z", "+00:00")))
        if d.get("type") == "user" and first is None:
            c = m.get("content"); first = c if isinstance(c, str) else " ".join(x.get("text", "") for x in c or [] if isinstance(x, dict))
        if d.get("type") != "assistant" or not m.get("id"):
            continue
        tools += sum(1 for c in m.get("content") or [] if isinstance(c, dict) and c.get("type") == "tool_use")
        u = m.get("usage") or {}; cc = u.get("cache_creation") or {}
        w1h = cc.get("ephemeral_1h_input_tokens") or 0; w5m = cc.get("ephemeral_5m_input_tokens")
        if w5m is None: w5m = max((u.get("cache_creation_input_tokens") or 0) - w1h, 0)
        r = dict(model=canon(m.get("model")), input=u.get("input_tokens") or 0, w5m=w5m, w1h=w1h,
                 read=u.get("cache_read_input_tokens") or 0, output=u.get("output_tokens") or 0)
        if m["id"] in reqs and reqs[m["id"]]["output"] > r["output"]: continue
        reqs[m["id"]] = r
    usd = 0
    for r in reqs.values():
        p = r["input"] + r["w5m"] + r["w1h"] + r["read"]; long = pricing["long_prompt_prices"].get(r["model"])
        pr = long if long and p > long["over"] else pricing["prices"][r["model"]]
        usd += (r["input"] * pr["input"] + r["w5m"] * pr["cache_write"] + r["w1h"] * pr["input"] * 2 + r["read"] * pr["cache_read"] + r["output"] * pr["output"]) / 1e6
    times.sort()
    return {"requests": len(reqs), "usd": usd, "seconds": (times[-1] - times[0]).total_seconds() if times else 0,
            "read": sum(r["read"] for r in reqs.values()), "write": sum(r["w5m"] + r["w1h"] for r in reqs.values()),
            "output": sum(r["output"] for r in reqs.values()), "tool_calls": tools,
            "start": times[0] if times else None, "end": times[-1] if times else None}, first or ""

def role(first):
    if side == "anthropic":
        m = re.search(r"wiki-(extractor|resolver|analyzer|organizer)", first)
        return m.group(1) if m else "other"
    if re.search(r"draft|article|candidate", first, re.I): return "article drafter"
    if re.search(r"note|read.*corpus|fact", first, re.I): return "note-taker"
    return "other"

groups = {}
for f in sorted(D.glob("*/subagents/agent-*.jsonl")):
    u, first = usage(f); groups.setdefault(role(first), []).append(u)
main = [usage(f)[0] for f in D.glob("*.jsonl")]
out = {}
for k, U in list(groups.items()) + [("lead/main session", main)]:
    out[k] = {"agents": len(U), "requests": sum(u["requests"] for u in U), "list_usd": round(sum(u["usd"] for u in U), 3),
              "minutes_mean": round(st.mean(u["seconds"] for u in U) / 60, 1),
              "first_start": min(u["start"] for u in U).isoformat(), "last_end": max(u["end"] for u in U).isoformat(),
              "cache_read_M": round(sum(u["read"] for u in U) / 1e6, 2), "cache_write_M": round(sum(u["write"] for u in U) / 1e6, 2),
              "output_k": round(sum(u["output"] for u in U) / 1e3, 1), "tool_calls": sum(u["tool_calls"] for u in U)}
Path(sys.argv[4]).write_text(json.dumps(out, indent=2) + "\n")
for k, v in out.items(): print(side, k, v)
