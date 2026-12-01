#!/usr/bin/env python3
"""Per-answer usage from a scheduler session's subagent transcripts (one subagent = one answer).

Usage: python3 -I answer_usage.py <pricing.json> <side>-answer dir> <out.json>
The directory is a working <side>-answer folder (transcripts/<session>/subagents/) or a
published transcripts/answer-<side> folder (session.jsonl, subagents/).
Maps each subagent to its prompt file (<side>-answer/prompts/<model>/run-<n>/<qid>.txt, named in
its first message), and reports per answer: requested and served models, requests, tokens
(input, cache write 5m/1h, cache read, output), list cost at official prices (priced per
request), tool calls, first/last timestamp and duration. Also totals per model and the
scheduler's own usage.
"""
import json, re, sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path

pricing = json.loads(Path(sys.argv[1]).read_text())
D = Path(sys.argv[2]).resolve()
out = Path(sys.argv[3])

def canon(m):
    m = (m or "").split("/")[-1].split(":")[0]
    m = re.sub(r"-20\d{6}$", "", m)
    return re.sub(r"(\d)\.(\d)", r"\1-\2", m)

def price(model, u):
    prompt = u["input"] + u["w5m"] + u["w1h"] + u["read"]
    long = pricing["long_prompt_prices"].get(model)
    pr = long if long and prompt > long["over"] else pricing["prices"].get(model)
    if not pr:
        return None
    return (u["input"] * pr["input"] + u["w5m"] * pr["cache_write"] + u["w1h"] * pr["input"] * 2
            + u["read"] * pr["cache_read"] + u["output"] * pr["output"]) / 1e6

def ts(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))

def usage_of(path):
    reqs, times, tools, first_text = {}, [], 0, None
    for line in open(path):
        try:
            d = json.loads(line)
        except ValueError:
            continue
        if d.get("timestamp"):
            times.append(ts(d["timestamp"]))
        m = d.get("message") or {}
        if d.get("type") == "user" and first_text is None:
            c = m.get("content")
            first_text = c if isinstance(c, str) else " ".join(x.get("text", "") for x in c or [] if isinstance(x, dict))
        if d.get("type") != "assistant" or not m.get("id"):
            continue
        tools += sum(1 for c in m.get("content") or [] if isinstance(c, dict) and c.get("type") == "tool_use")
        u = m.get("usage") or {}
        cc = u.get("cache_creation") or {}
        w1h = cc.get("ephemeral_1h_input_tokens") or 0
        w5m = cc.get("ephemeral_5m_input_tokens")
        if w5m is None:
            w5m = max((u.get("cache_creation_input_tokens") or 0) - w1h, 0)
        r = {"model": canon(m.get("model")), "input": u.get("input_tokens") or 0, "w5m": w5m, "w1h": w1h,
             "read": u.get("cache_read_input_tokens") or 0, "output": u.get("output_tokens") or 0}
        if m["id"] in reqs and reqs[m["id"]]["output"] > r["output"]:
            continue
        reqs[m["id"]] = r
    keys = ["input", "w5m", "w1h", "read", "output"]
    tot = {k: sum(r[k] for r in reqs.values()) for k in keys}
    costs = [price(r["model"], r) for r in reqs.values()]
    times.sort()
    return {"served_models": sorted({r["model"] for r in reqs.values()}), "requests": len(reqs), **tot,
            "list_usd": None if None in costs else round(sum(costs), 6), "tool_calls": tools,
            "start": times[0].isoformat() if times else None, "end": times[-1].isoformat() if times else None,
            "seconds": (times[-1] - times[0]).total_seconds() if times else 0}, first_text or ""

answers, problems = [], []
T = D / "transcripts" if (D / "transcripts").is_dir() else D
mains = sorted(T.glob("*.jsonl"))
for f in sorted([*T.glob("*/subagents/agent-*.jsonl"), *T.glob("subagents/agent-*.jsonl")]):
    u, first = usage_of(f)
    m = re.search(r"prompts/(haiku|sonnet)/run-(\d)/(q\d\d)\.txt", first)
    meta = f.with_suffix(".meta.json")
    meta = json.loads(meta.read_text()) if meta.exists() else {}
    if not m:
        problems.append(f"{f.name}: no prompt file in first message")
        continue
    model, run, qid = m.group(1), int(m.group(2)), m.group(3)
    if u["served_models"] != [f"claude-{model}-5-5"]:
        problems.append(f"{f.name}: requested {model}, served {u['served_models']}")
    answers.append({"agent": f.stem, "model": model, "run": run, "qid": qid, "meta_model": meta.get("model"), **u})
seen = defaultdict(int)
for a in answers:
    seen[(a["model"], a["run"], a["qid"])] += 1
dups = {f"{k}": v for k, v in seen.items() if v > 1}
missing = [f"{m} run-{r} {q}" for m in ("haiku", "sonnet") for r in (1, 2, 3) for q in [f"q{i:02d}" for i in range(1, 11)]
           if (m, r, q) not in seen]
by_model = {}
for mname in ("haiku", "sonnet"):
    A = [a for a in answers if a["model"] == mname]
    if A:
        by_model[mname] = {"answers": len(A), "list_usd_total": round(sum(a["list_usd"] or 0 for a in A), 4),
                           "list_usd_mean": round(sum(a["list_usd"] or 0 for a in A) / len(A), 5),
                           "seconds_mean": round(sum(a["seconds"] for a in A) / len(A), 1),
                           "tool_calls_mean": round(sum(a["tool_calls"] for a in A) / len(A), 2),
                           "output_mean": round(sum(a["output"] for a in A) / len(A)),
                           "prompt_tokens_mean": round(sum(a["input"] + a["w5m"] + a["w1h"] + a["read"] for a in A) / len(A))}
sched = [usage_of(f)[0] for f in mains]
out.write_text(json.dumps({"by_model": by_model, "scheduler": sched, "problems": problems, "duplicates": dups,
                           "missing": missing, "answers": sorted(answers, key=lambda a: (a["model"], a["run"], a["qid"]))},
                          indent=2) + "\n")
print(json.dumps({"by_model": by_model, "problems": problems[:5], "duplicates": dups, "missing": missing[:5],
                  "scheduler_usd": [s["list_usd"] for s in sched]}, indent=1))
