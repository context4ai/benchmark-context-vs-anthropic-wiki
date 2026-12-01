#!/usr/bin/env python3
"""Summarize Claude Code session transcripts (.jsonl): time, tokens and list cost per model,
and the subagents that were started.

Usage: python3 -I session_usage.py <pricing.json> <out.json> [--since ISO] [--until ISO] <transcript.jsonl | dir> [...]
--since/--until keep only records whose timestamp falls in the window (UTC, e.g. 2026-12-01T09:28:40Z).
A directory is searched recursively for *.jsonl (main session plus subagents/*.jsonl).
Each API response is counted once (by message id). Cost uses the official list prices in
pricing.json, priced per request so Haiku's long-prompt prices apply where they should.
"""
import json, re, sys
from datetime import datetime
from pathlib import Path

pricing = json.loads(Path(sys.argv[1]).read_text())
out_path = Path(sys.argv[2])
files, args = [], sys.argv[3:]
since = until = None
while args and args[0] in ("--since", "--until"):
    if args[0] == "--since":
        since = args[1]
    else:
        until = args[1]
    args = args[2:]
def in_window(t):
    t = (t or "").replace("Z", "")[:23]
    return (not since or t >= since.replace("Z", "")[:23]) and (not until or t <= until.replace("Z", "")[:23])
for a in args:
    p = Path(a)
    files += sorted(p.rglob("*.jsonl")) if p.is_dir() else [p]

def canon(model):
    m = (model or "").split("/")[-1].split(":")[0]  # provider prefix, :variant suffix
    m = re.sub(r"-20\d{6}$", "", m)                 # date suffix
    return re.sub(r"(\d)\.(\d)", r"\1-\2", m)

def price(model, u):
    prompt = u["input"] + u["cache_write_5m"] + u["cache_write_1h"] + u["cache_read"]
    long = pricing["long_prompt_prices"].get(model)
    pr = long if long and prompt > long["over"] else pricing["prices"].get(model)
    if not pr:
        return None
    return (u["input"] * pr["input"] + u["cache_write_5m"] * pr["cache_write"]
            + u["cache_write_1h"] * pr["input"] * 2 + u["cache_read"] * pr["cache_read"]
            + u["output"] * pr["output"]) / 1e6

def ts(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))

requests, agents_called, times, per_file = {}, [], [], []
for f in files:
    sidechain = f.parent.name == "subagents" or f.name.startswith("agent-")
    n_before = len(requests)
    for line in f.open():
        try:
            d = json.loads(line)
        except ValueError:
            continue
        if d.get("timestamp") and not in_window(d["timestamp"]):
            continue
        if d.get("timestamp"):
            times.append(ts(d["timestamp"]))
        if d.get("type") != "assistant":
            continue
        m = d.get("message") or {}
        for c in m.get("content") or []:
            if isinstance(c, dict) and c.get("type") == "tool_use" and c.get("name") in ("Agent", "Task"):
                i = c.get("input") or {}
                agents_called.append({"file": f.name, "at": d.get("timestamp"),
                                      "subagent_type": i.get("subagent_type"), "model": i.get("model"),
                                      "description": i.get("description")})
        u = m.get("usage")
        if not u or not m.get("id"):
            continue
        cc = u.get("cache_creation") or {}
        w1h = cc.get("ephemeral_1h_input_tokens") or 0
        w5m = cc.get("ephemeral_5m_input_tokens")
        if w5m is None:  # no 5m/1h breakdown: the rest of the cache write is 5-minute
            w5m = max((u.get("cache_creation_input_tokens") or 0) - w1h, 0)
        prev = requests.get(m["id"])
        if prev and prev["output"] > (u.get("output_tokens") or 0):
            continue  # a streaming fragment of a response already counted with more output
        requests[m["id"]] = {"model": canon(m.get("model")), "sidechain": bool(d.get("isSidechain")) or sidechain,
                             "file": f.name, "at": d.get("timestamp"),
                             "input": u.get("input_tokens") or 0, "cache_write_5m": w5m, "cache_write_1h": w1h,
                             "cache_read": u.get("cache_read_input_tokens") or 0, "output": u.get("output_tokens") or 0}
    per_file.append({"file": str(f), "sidechain": sidechain, "requests": len(requests) - n_before})

by_model, unpriced = {}, set()
keys = ["input", "cache_write_5m", "cache_write_1h", "cache_read", "output"]
for r in requests.values():
    b = by_model.setdefault(r["model"], {"requests": 0, "subagent_requests": 0, **{k: 0 for k in keys}, "list_usd": 0.0})
    b["requests"] += 1
    b["subagent_requests"] += r["sidechain"]
    for k in keys:
        b[k] += r[k]
    c = price(r["model"], r)
    if c is None:
        unpriced.add(r["model"])
    else:
        b["list_usd"] += c
times.sort()
active = sum(min((b - a).total_seconds(), 60) for a, b in zip(times, times[1:]))
side_files = sum(1 for f in per_file if f["sidechain"])
warnings = []
if unpriced:
    warnings.append(f"unpriced models (counted as $0): {sorted(unpriced)}")
if len(agents_called) != side_files:
    warnings.append(f"{len(agents_called)} subagent starts but {side_files} subagent transcripts read")
summary = {
    "window": {"since": since, "until": until},
    "transcripts": per_file,
    "start": min(times).isoformat() if times else None,
    "end": max(times).isoformat() if times else None,
    "wall_seconds": (max(times) - min(times)).total_seconds() if times else 0,
    "active_seconds": active,  # gaps over 60 s (waiting for a person, idle) count as 60 s
    "requests": len(requests),
    "by_model": by_model,
    "total_list_usd": round(sum(b["list_usd"] for b in by_model.values()), 6),
    "unpriced_models": sorted(unpriced),
    "agents_called": agents_called,
    "warnings": warnings,
}
out_path.write_text(json.dumps(summary, indent=2) + "\n")
print(json.dumps({k: summary[k] for k in ["start", "end", "wall_seconds", "active_seconds", "requests", "total_list_usd"]}))
for m, b in by_model.items():
    print(f"  {m}: {b['requests']} req ({b['subagent_requests']} subagent), in {b['input']}, write {b['cache_write_5m']}+{b['cache_write_1h']}h, read {b['cache_read']}, out {b['output']}, ${b['list_usd']:.4f}")
print(f"  agents called: {len(agents_called)}")
for w in warnings:
    print("WARNING:", w, file=sys.stderr)
sys.exit(2 if warnings else 0)
