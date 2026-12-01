#!/usr/bin/env python3
"""Aggregate one judge's result files (the grades come from the judge; this only counts).

Usage: python3 -I summarize_results.py <benchmark dir> <judge-name> <out.json>
Joins judge/results/<judge>/<id>.md with blind-map.json and <side>-answer/usage.json.
Per side and answer model: mean main score (question means over runs, then over the 10
questions) with a 95% t-interval over questions, demo (q01-q04) and held-out (q05-q10)
means, level counts, all-must-pass rate, bonus rate, extra-error count, mean cost and time.
Also the paired per-question difference context - anthropic for each model.
"""
import json, re, statistics, sys
from collections import defaultdict
from pathlib import Path

B = Path(sys.argv[1]).resolve(); J = sys.argv[2]; out = Path(sys.argv[3])
T95 = {9: 2.262}
m = {it["id"]: it for it in json.loads((B / "blind-map.json").read_text())["items"]}
usage = {}
for side in ("anthropic", "context"):
    for a in json.loads((B / f"{side}-answer/usage.json").read_text())["answers"]:
        usage[(side, a["model"], f"run-{a['run']}", a["qid"])] = a
rows = []
for f in sorted((B / "judge/results" / J).glob("a*.md")):
    t = f.read_text()
    it = m[f.stem]
    level = re.search(r"^level:\s*(\w+)", t, re.M).group(1)
    score = float(re.search(r"^score:\s*([\d.]+)", t, re.M).group(1))
    bp, bc = map(int, re.search(r"^bonus:\s*(\d+)\s*/\s*(\d+)", t, re.M).groups())
    extra = re.search(r"^extra errors:\s*(.*)", t, re.M).group(1).strip()
    crit = dict(re.findall(r"^- (q\d\d-\w+|cite):\s*(PASS|FAIL)", t, re.M))
    u = usage[(it["side"], it["model"], it["run"], it["qid"])]
    rows.append({**{k: it[k] for k in ("id", "side", "model", "run", "qid")}, "level": level, "score": score,
                 "bonus": (bp, bc), "extra_error": not extra.lower().startswith("none"), "extra": extra,
                 "criteria": crit, "usd": u["list_usd"], "seconds": u["seconds"]})

def ci(xs):
    mean = statistics.mean(xs)
    half = T95[len(xs) - 1] * statistics.stdev(xs) / len(xs) ** 0.5 if len(xs) == 10 else None
    return round(mean, 1), (round(half, 1) if half is not None else None)

groups = defaultdict(list)
for r in rows:
    groups[(r["side"], r["model"])].append(r)
summary, qmeans = [], {}
for (side, model), rs in sorted(groups.items()):
    per_q = defaultdict(list)
    for r in rs:
        per_q[r["qid"]].append(r["score"])
    qm = {q: statistics.mean(v) for q, v in sorted(per_q.items())}
    qmeans[(side, model)] = qm
    mean, half = ci(list(qm.values()))
    lv = defaultdict(int)
    for r in rs:
        lv[r["level"]] += 1
    bp = sum(r["bonus"][0] for r in rs); bc = sum(r["bonus"][1] for r in rs)
    summary.append({"side": side, "model": model, "answers": len(rs), "mean": mean, "ci95": half,
                    "demo_mean": round(statistics.mean(v for q, v in qm.items() if q <= "q04"), 1),
                    "heldout_mean": round(statistics.mean(v for q, v in qm.items() if q > "q04"), 1),
                    "levels": dict(lv), "full_rate": round(lv["full"] / len(rs), 3),
                    "bonus_rate": round(bp / bc, 3) if bc else None,
                    "extra_errors": sum(r["extra_error"] for r in rs),
                    "usd_mean": round(statistics.mean(r["usd"] for r in rs), 5),
                    "seconds_mean": round(statistics.mean(r["seconds"] for r in rs), 1),
                    "per_question": {q: round(v, 1) for q, v in qm.items()}})
paired = {}
for model in ("haiku", "sonnet"):
    a, c = qmeans.get(("anthropic", model)), qmeans.get(("context", model))
    if a and c:
        d = [c[q] - a[q] for q in sorted(a)]
        mean, half = ci(d)
        paired[model] = {"context_minus_anthropic": mean, "ci95": half, "per_question": {q: round(c[q] - a[q], 1) for q in sorted(a)}}
out.write_text(json.dumps({"judge": J, "summary": summary, "paired": paired, "rows": rows}, indent=2) + "\n")
for s in summary:
    print(f"{s['side']:9} {s['model']:6} mean {s['mean']:5.1f} ±{s['ci95']}  demo {s['demo_mean']:5.1f}  held {s['heldout_mean']:5.1f}  "
          f"levels {s['levels']}  bonus {s['bonus_rate']}  extra_err {s['extra_errors']}  ${s['usd_mean']}  {s['seconds_mean']}s")
    print("          per q:", s["per_question"])
print("paired:", json.dumps({k: {kk: v[kk] for kk in ('context_minus_anthropic', 'ci95')} for k, v in paired.items()}))
for k, v in paired.items():
    print(" ", k, v["per_question"])
