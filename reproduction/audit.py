#!/usr/bin/env python3
"""List every path a session touched (tool calls in its transcripts) and flag reads outside the allowed roots.

Usage: python3 -I audit.py <out.json> --allow <prefix> [--allow ...] --deny <prefix> [...] -- <transcript|dir> [...]
A path under a --deny prefix is a violation even inside an allowed root. Bash commands are scanned
for absolute paths; network tools (WebFetch/WebSearch) are violations.
"""
import json, re, sys
from pathlib import Path

args, files = sys.argv[2:], []
allow, deny = [], []
while args and args[0] != "--":
    flag, val, args = args[0], args[1], args[2:]
    (allow if flag == "--allow" else deny).append(val.rstrip("/") + "/")
for a in args[1:]:
    p = Path(a)
    files += sorted(p.rglob("*.jsonl")) if p.is_dir() else [p]
PATHLIKE = re.compile(r"(/workspace/[^\s'\"`;|&)><]+|/tmp/[^\s'\"`;|&)><]+|/home/[^\s'\"`;|&)><]+)")
touched, violations, tools = [], [], {}
for f in files:
    for line in f.open():
        try:
            d = json.loads(line)
        except ValueError:
            continue
        if d.get("type") != "assistant":
            continue
        for c in (d.get("message") or {}).get("content") or []:
            if not (isinstance(c, dict) and c.get("type") == "tool_use"):
                continue
            name, inp = c.get("name", ""), c.get("input") or {}
            tools[name] = tools.get(name, 0) + 1
            if name in ("WebFetch", "WebSearch"):
                violations.append({"file": f.name, "tool": name, "reason": "network"})
            text = json.dumps(inp)
            for p in set(PATHLIKE.findall(text)):
                p = p.rstrip("/.,") + ("/" if p.endswith("/") else "")
                touched.append({"file": f.name, "tool": name, "path": p})
                bad = any(p.startswith(x) or p + "/" == x for x in deny) or not any(
                    p.startswith(x) or p + "/" == x for x in allow)
                if bad:
                    violations.append({"file": f.name, "tool": name, "path": p, "reason": "outside allowed roots"})
Path(sys.argv[1]).write_text(json.dumps({"tools": tools, "violations": violations, "touched": touched}, indent=2) + "\n")
print(f"tools: {tools}")
print(f"{len(touched)} path mentions, {len(violations)} violations")
for v in violations[:30]:
    print("  VIOLATION", v)
sys.exit(1 if violations else 0)
