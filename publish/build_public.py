#!/usr/bin/env python3
"""Assemble and sanitize the public benchmark repository from the private working folder.

Usage (from the repository root):
    python3 publish/build_public.py --config <private publish-config.json> [--gate-only | --transcripts-only]

The config (kept outside the repository) names the private source folder, the private
folder for id maps, the path mapping, the identity and tool-name replacements, and the
forbidden patterns of the final gate. This script holds only generic logic, so it can be
rerun whenever the source changes (for example after a judge run finishes).

Steps: assemble the layout, sanitize transcripts (keep user/assistant records only,
strip host blocks, neutral ids), sanitize every other text file, apply the hand-written
overrides in publish/overrides/, delete archives, then run the gate. Exit code 1 if
the gate finds a forbidden hit outside site/, or a file over 25 MB.
"""
import argparse
import collections
import json
import os
import re
import shutil
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANAGED = ["corpus", "builds", "questions", "answers", "judge", "analysis", "pilot",
           "reproduction", "transcripts"]
SKIP_SCAN_DIRS = {".git", "node_modules"}
MAX_BYTES = 25 * 1024 * 1024

UUID = re.compile(r"\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b")
TOOLU = re.compile(r"\btoolu_[A-Za-z0-9]{12,}")
MSG = re.compile(r"\bmsg_[A-Za-z0-9]{12,}")
REQ = re.compile(r"\breq_[A-Za-z0-9]{12,}")
GEN = re.compile(r"\bgen-[0-9]{6,}-[A-Za-z0-9]+")
AGENT = re.compile(r"\b(?:agent-)?(a[0-9a-f]{16})\b")
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+\x40[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
AT = re.compile(r"\x40")

BLOCKS = [
    re.compile(r"<system[-]reminder>.*?</system[-]reminder>\s*", re.S),
    re.compile(r"<local[-]command-([a-z]+)>.*?</local[-]command-\1>\s*", re.S),
    re.compile(r"<command-(name|message|args)>.*?</command-\1>\s*", re.S),
    re.compile(r"\S* ?hook[ ]additional context:.*?(?=\n\n|\Z)", re.S),
]
KEEP_RECORD = ("timestamp", "type", "isSidechain")
KEEP_MESSAGE = ("id", "role", "model", "content", "usage", "stop_reason")
KEEP_USAGE = ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens",
              "output_tokens", "cache_creation", "server_tool_use")
KEEP_META = ("agentType", "description", "model")
REDACTED = "[output redacted: a file or listing outside the benchmark folders]"


class Ids:
    """Neutral sequential ids, consistent across all files of one run."""

    def __init__(self):
        self.maps = collections.defaultdict(dict)
        self.agents = {}

    def get(self, kind, key, fmt):
        m = self.maps[kind]
        if key not in m:
            m[key] = fmt % (len(m) + 1)
        return m[key]

    def agent(self, hexid):
        if hexid not in self.agents:
            self.agents[hexid] = self.get("agent-other", hexid, "agent-x%03d")
        return self.agents[hexid]

    def apply(self, s):
        s = UUID.sub("<session>", s)
        s = TOOLU.sub(lambda m: self.get("tool", m.group(0), "tool-%05d"), s)
        s = MSG.sub(lambda m: self.get("msg", m.group(0), "msg-%05d"), s)
        s = REQ.sub(lambda m: self.get("req", m.group(0), "req-%05d"), s)
        s = GEN.sub(lambda m: self.get("gen", m.group(0), "gen-%05d"), s)
        s = AGENT.sub(lambda m: self.agent(m.group(1)), s)
        return s


class Sanitizer:
    def __init__(self, cfg, ids):
        self.ids = ids
        prefix = cfg["path_prefix"]
        tail = r"(?![\w-])"
        rules = []
        for pre in [prefix] + cfg.get("alias_prefixes", []):
            for src, dst in cfg["path_map"]:
                rules.append((re.compile(re.escape(pre + "/" + src) + tail), dst))
        parts = prefix.strip("/").split("/")
        suffixes = ["/".join(parts[k:]) for k in range(1, len(parts))]
        for src, dst in cfg["path_map"]:
            for suf in suffixes:
                rules.append((re.compile(r"(?<![\w/.-])(?:\.\./)*" + re.escape(suf + "/" + src) + tail), dst))
            if src.startswith("benchmark/"):
                rules.append((re.compile(r"(?<![\w/.-])" + re.escape(src) + tail), dst))
        for src, dst in cfg["literal_after_paths"]:
            rules.append((re.compile(re.escape(src)), dst))
        for src, dst in cfg["tool_renames"]:
            if src.startswith("regex:"):
                rules.append((re.compile(src[6:]), dst))
            else:
                rules.append((re.compile(re.escape(src)), dst))
        for pat, dst in cfg["regex_replacements"]:
            rules.append((re.compile(pat), dst))
        self.rules = rules
        self.trigger = re.compile("|".join("(?:%s)" % p.pattern.replace("(?i)", "") for p, _ in rules)
                                  + r"|\x40|toolu_|msg_|req_|gen-|[0-9a-f]{8}-|a[0-9a-f]{16}", re.I)
        self.drop_lines = [re.compile(p, re.I) for p in cfg.get("drop_line_patterns", [])]
        self.keep_emails = set()
        self.redact = [re.compile(p) for p in cfg.get("redact_tool_results", [])]

    def text(self, s, drop_lines=False):
        if drop_lines and self.drop_lines:
            s = "".join(l for l in s.splitlines(True) if not any(p.search(l) for p in self.drop_lines))
        if not self.trigger.search(s):
            return s
        for pat, dst in self.rules:
            s = pat.sub(dst, s)
        s = EMAIL.sub(lambda m: m.group(0) if known_email(m.group(0), self.keep_emails) else "<email>", s)
        return self.ids.apply(s)

    def walk(self, obj):
        if isinstance(obj, str):
            return self.text(obj)
        if isinstance(obj, list):
            return [self.walk(x) for x in obj]
        if isinstance(obj, dict):
            return {self.text(k): self.walk(v) for k, v in obj.items()}
        return obj


def strip_blocks(s):
    for b in BLOCKS:
        s = b.sub("", s)
    return s


def clean_content(content):
    """Strip host blocks from message content; None if nothing is left."""
    if isinstance(content, str):
        c = strip_blocks(content)
        return c if c.strip() else None
    out = []
    for b in content:
        t = b.get("type")
        if t == "text":
            txt = strip_blocks(b.get("text", ""))
            if txt.strip():
                out.append({"type": "text", "text": txt})
        elif t == "thinking":
            out.append({"type": "thinking", "thinking": strip_blocks(b.get("thinking", ""))})
        elif t == "tool_use":
            out.append({"type": "tool_use", "id": b.get("id"), "name": b.get("name"),
                        "input": b.get("input")})
        elif t == "tool_result":
            inner = b.get("content")
            if isinstance(inner, str):
                inner = strip_blocks(inner)
            elif isinstance(inner, list):
                kept = []
                for x in inner:
                    if x.get("type") == "text":
                        tx = strip_blocks(x.get("text", ""))
                        if tx.strip():
                            kept.append({"type": "text", "text": tx})
                    else:
                        kept.append(x)
                inner = kept
            r = {"type": "tool_result", "tool_use_id": b.get("tool_use_id"), "content": inner}
            if "is_error" in b:
                r["is_error"] = b["is_error"]
            out.append(r)
        else:
            out.append(b)
    return out or None


def clean_record(rec):
    if rec.get("type") not in ("user", "assistant"):
        return None
    msg = rec.get("message")
    if not isinstance(msg, dict):
        return None
    content = clean_content(msg.get("content", ""))
    if content is None:
        return None
    out = {k: rec[k] for k in KEEP_RECORD if k in rec}
    m = {k: msg[k] for k in KEEP_MESSAGE if k in msg}
    m["content"] = content
    if isinstance(m.get("usage"), dict):
        m["usage"] = {k: v for k, v in m["usage"].items() if k in KEEP_USAGE}
    out["message"] = m
    return out


def first_timestamp(path):
    with open(path, encoding="utf-8") as f:
        for line in f:
            try:
                ts = json.loads(line).get("timestamp")
            except ValueError:
                continue
            if ts:
                return ts
    return ""


def plan_transcripts(src_dir, ids, private_map):
    """Return [(src, dst_rel, kind)] for one transcript folder and register agent ids."""
    jobs = []
    mains = sorted(f for f in os.listdir(src_dir) if f.endswith(".jsonl"))
    for i, f in enumerate(mains):
        name = "session.jsonl" if i == 0 else "session-%d.jsonl" % (i + 1)
        jobs.append((os.path.join(src_dir, f), name, "main"))
        private_map[name] = f
    subs = []
    for root, _, files in os.walk(src_dir):
        for f in files:
            m = re.match(r"agent-(a[0-9a-f]{16})\.jsonl$", f)
            if m:
                subs.append((first_timestamp(os.path.join(root, f)), m.group(1), root))
    subs.sort()
    for n, (_, hexid, root) in enumerate(subs, 1):
        label = "agent-%03d" % n
        ids.agents[hexid] = label
        private_map["subagents/" + label] = hexid
        jobs.append((os.path.join(root, "agent-%s.jsonl" % hexid), "subagents/%s.jsonl" % label, "sub"))
        meta = os.path.join(root, "agent-%s.meta.json" % hexid)
        if os.path.exists(meta):
            jobs.append((meta, "subagents/%s.meta.json" % label, "meta"))
    return jobs


def write_transcript(src, dst, kind, san):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if kind == "meta":
        with open(src, encoding="utf-8") as f:
            meta = json.load(f)
        meta = san.walk({k: meta[k] for k in KEEP_META if k in meta})
        with open(dst, "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False)
            f.write("\n")
        return
    redacted = set()
    with open(src, encoding="utf-8") as f, open(dst, "w", encoding="utf-8") as out:
        for line in f:
            try:
                rec = json.loads(line)
            except ValueError:
                continue
            rec = clean_record(rec)
            if rec is None:
                continue
            rec = san.walk(rec)
            for b in rec["message"]["content"] if isinstance(rec["message"]["content"], list) else []:
                if b["type"] == "tool_use" and any(p.search(json.dumps(b["input"])) for p in san.redact):
                    redacted.add(b["id"])
                elif b["type"] == "tool_result" and b["tool_use_id"] in redacted:
                    b["content"] = REDACTED
            out.write(json.dumps(rec, ensure_ascii=False) + "\n")


def ignore_common(d, names):
    return {n for n in names if n.endswith(".zip") or n in ("node_modules", ".tmp", "transcripts")}


def copy(src, dst):
    if os.path.isdir(src):
        shutil.copytree(src, dst, ignore=ignore_common)
    elif os.path.exists(src):
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)
    else:
        print("  missing source:", src)


def assemble(S):
    B = os.path.join(S, "benchmark")
    T = REPO
    for d in MANAGED:
        shutil.rmtree(os.path.join(T, d), ignore_errors=True)
    for f in sorted(os.listdir(os.path.join(S, "raw"))):
        if f.endswith(".md") or f == "MANIFEST.json":
            copy(os.path.join(S, "raw", f), os.path.join(T, "corpus", f))

    aw = os.path.join(T, "builds", "anthropic-wiki")
    for f in ("build.md", "artifacts.json", "report.json", "usage.json", "audit.json", "instructions.md"):
        copy(os.path.join(B, "anthropic-init", "20261201-sonnet", f), os.path.join(aw, f))
    copy(os.path.join(B, "anthropic-init", "official"), os.path.join(aw, "official-prompts"))
    copy(os.path.join(B, "analysis", "build-roles-anthropic.json"), os.path.join(aw, "roles.json"))
    copy(os.path.join(S, "anthropic", "wiki"), os.path.join(aw, "wiki"))

    cx = os.path.join(T, "builds", "context")
    for f in ("build.md", "artifacts.json", "usage.json", "audit.json", "instructions.md"):
        copy(os.path.join(B, "context-init", "20261201-sonnet", f), os.path.join(cx, f))
    copy(os.path.join(B, "context-init", "background.md"), os.path.join(cx, "background.md"))
    copy(os.path.join(B, "analysis", "build-roles-context.json"), os.path.join(cx, "roles.json"))
    ws = os.path.join(S, "context")
    for f in sorted(os.listdir(ws)):
        if f not in ("node_modules", ".tmp"):
            copy(os.path.join(ws, f), os.path.join(cx, "workspace", f))
    # The workspace's own .gitignore would keep dist/ and sources/ out of this repository.
    os.remove(os.path.join(cx, "workspace", ".gitignore"))

    q = os.path.join(T, "questions")
    for f in sorted(os.listdir(os.path.join(B, "question"))):
        copy(os.path.join(B, "question", f), os.path.join(q, f))
    copy(os.path.join(B, "context-answer", "inspect-search"), os.path.join(q, "inspect-search"))

    for side, src in (("anthropic-wiki", "anthropic-answer"), ("context", "context-answer")):
        for f in ("haiku", "sonnet", "usage.json", "audit.json", "run-log.md", "launch-prompt.md", "prompts"):
            copy(os.path.join(B, src, f), os.path.join(T, "answers", side, f))

    j = os.path.join(T, "judge")
    for f in ("keys.json", "answer-keys.json", "judge-prompt.md", "launch-prompt.md", "README.md",
              "blind", "batches", "results"):
        copy(os.path.join(B, "judge", f), os.path.join(j, f))
    for f in sorted(os.listdir(os.path.join(B, "judge"))):
        if f.startswith("summary-") and f.endswith(".json"):
            copy(os.path.join(B, "judge", f), os.path.join(j, f))
    copy(os.path.join(B, "blind-map.json"), os.path.join(j, "blind-map.json"))

    for f in sorted(os.listdir(os.path.join(B, "analysis"))):
        if f.endswith(".json"):
            copy(os.path.join(B, "analysis", f), os.path.join(T, "analysis", f))
    copy(os.path.join(B, "report-opus.md"), os.path.join(T, "analysis", "report-opus.md"))
    copy(os.path.join(B, "pilot"), os.path.join(T, "pilot"))
    for f in sorted(os.listdir(os.path.join(B, "scripts"))):
        if f.endswith(".py"):
            copy(os.path.join(B, "scripts", f), os.path.join(T, "reproduction", f))
    copy(os.path.join(B, "pricing.json"), os.path.join(T, "reproduction", "pricing.json"))
    copy(os.path.join(B, "REPRODUCE.md"), os.path.join(T, "reproduction", "REPRODUCE.md"))


def sanitize_tree(san, verbatim_prefixes):
    changed = collections.Counter()
    for d in MANAGED:
        if d == "transcripts":
            continue
        for root, _, files in os.walk(os.path.join(REPO, d)):
            for f in files:
                p = os.path.join(root, f)
                rel = os.path.relpath(p, REPO).replace(os.sep, "/")
                if any(rel.startswith(v) for v in verbatim_prefixes):
                    continue
                with open(p, "rb") as fh:
                    data = fh.read()
                try:
                    text = data.decode("utf-8")
                except UnicodeDecodeError:
                    continue
                new = None
                if f.endswith(".json"):
                    try:
                        obj = json.loads(text)
                    except ValueError:
                        obj = None
                    if obj is not None:
                        new_obj = san.walk(obj)
                        if new_obj == obj:
                            continue
                        indent = 2 if "\n " in text else None
                        new = json.dumps(new_obj, ensure_ascii=False, indent=indent)
                        new += "\n" if text.endswith("\n") else ""
                if new is None:
                    new = san.text(text, drop_lines=f.endswith((".md", ".txt")))
                if new != text:
                    with open(p, "w", encoding="utf-8") as out:
                        out.write(new)
                    changed["/".join(rel.split("/")[:2])] += 1
    return changed


def apply_overrides():
    src = os.path.join(REPO, "publish", "overrides")
    n = 0
    for root, _, files in os.walk(src):
        for f in files:
            rel = os.path.relpath(os.path.join(root, f), src)
            dst = os.path.join(REPO, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(os.path.join(root, f), dst)
            n += 1
    return n


def delete_archives():
    gone = []
    for root, dirs, files in os.walk(REPO):
        rel = os.path.relpath(root, REPO)
        if rel.split(os.sep)[0] in (".git", "site"):
            continue
        for f in files:
            if f.lower().endswith(".zip"):
                os.remove(os.path.join(root, f))
                gone.append(os.path.join(rel, f))
    return gone


def word_at(text, m):
    a, b = m.start(), m.end()
    while a > 0 and (text[a - 1].isalnum() or text[a - 1] in "_-.\x40"):
        a -= 1
    while b < len(text) and (text[b].isalnum() or text[b] in "_-.\x40"):
        b += 1
    return text[a:b]


AT_OK = [
    re.compile(r"^\x40[a-z0-9][\w.-]*/[\w.-]"),                 # npm scope: @scope/pkg
    re.compile(r"^[\w.-]\x40(?:[\^~<>=*]|\d|latest|next|npm:|workspace:|github:|https?:)"),  # pkg@version
    re.compile(r"^(?:\s|^)\x40(?:\s|$)"),                       # a lone "@" ("repo @ commit")
    re.compile(r"^.?\x40\{"),                                   # reflog / template syntax
    re.compile(r"^.?\x40(?:index|key|first|last|root|commit|revision|version|ref)\b"),  # template variables, placeholders
]
DECORATOR = re.compile(r"^\s*\x40[A-Za-z_][\w.]*")


def known_email(s, keep_emails):
    """True if s ends with an address printed in the corpus (JSON escapes may precede it)."""
    s = s.lower()
    return any(s.endswith(k) for k in keep_emails)


EMAIL_AROUND = re.compile(r"[A-Za-z0-9._%+-]*\x40([A-Za-z0-9.-]*)")


def at_allowed(text, i, fname, keep_emails):
    if not text[i + 1:i + 2].isalnum():
        return True                                             # not an address ("@@", "@|", "@<", "@")
    a = i
    while a > 0 and re.match(r"[A-Za-z0-9._%+-]", text[a - 1]):
        a -= 1
    m = EMAIL_AROUND.match(text, a)
    if m and m.start() < i:
        local, domain = text[a:i].lower(), m.group(1).lower()
        for k in keep_emails:
            kl, kd = k.split("\x40")
            if local.endswith(kl) and kd.startswith(domain.rstrip(".")):
                return True                                     # an address printed in the corpus, maybe cut off
    window = text[max(0, i - 1):i + 40]
    if AT_OK[0].match(text[i:i + 40]) or AT_OK[1].match(window) or AT_OK[3].match(window) or AT_OK[4].match(window):
        return True
    if AT_OK[2].match(text[max(0, i - 1):i + 2]) or i == 0 and AT_OK[2].match(text[:2]):
        return True
    line_start = text.rfind("\n", 0, i) + 1
    if fname.endswith((".py", ".ts", ".js", ".mjs")) and DECORATOR.match(text[line_start:i + 40]):
        return True
    for e in EMAIL.finditer(text, max(0, i - 80), min(len(text), i + 80)):
        if e.start() <= i < e.end():
            return known_email(e.group(0), keep_emails)
    return False


def gate(cfg, keep_emails):
    forbidden = [(lab, re.compile(p, re.I if "i" in fl else 0)) for lab, p, fl in cfg["forbidden"]]
    forbidden.append(("UUID", UUID))
    allows = collections.defaultdict(list)
    for a in cfg.get("allow", []):
        allows[a["label"]].append((re.compile(a["path"]) if a.get("path") else None,
                                   re.compile(a["word"], re.I) if a.get("word") else None))
    hits, allowed, site_hits = collections.Counter(), collections.Counter(), collections.Counter()
    samples = collections.defaultdict(list)
    big, total, nfiles = [], 0, 0

    def record(lab, rel, in_site, snippet):
        if in_site:
            site_hits[lab] += 1
            key, cap = "site:" + lab, 5
        else:
            hits[lab] += 1
            key, cap = lab, 10
        if len(samples[key]) < cap:
            samples[key].append("%s: %s" % (rel, snippet.replace("\n", " ")[:200]))

    for root, dirs, files in os.walk(REPO):
        dirs[:] = [d for d in dirs if d not in SKIP_SCAN_DIRS]
        for f in files:
            p = os.path.join(root, f)
            rel = os.path.relpath(p, REPO).replace(os.sep, "/")
            size = os.path.getsize(p)
            total += size
            nfiles += 1
            if size > MAX_BYTES:
                big.append((rel, size))
            with open(p, "rb") as fh:
                text = fh.read().decode("utf-8", errors="replace")
            in_site = rel.startswith("site/")
            for target in (text, rel):
                for lab, pat in forbidden:
                    for m in pat.finditer(target):
                        w = word_at(target, m)
                        ok = any((pp is None or pp.search(rel)) and (wp is None or wp.search(w))
                                 for pp, wp in allows.get(lab, []))
                        if lab == "gmail" and known_email(w, keep_emails):
                            ok = True
                        if ok:
                            allowed[lab] += 1
                        else:
                            record(lab, rel, in_site, target[max(0, m.start() - 60):m.end() + 60])
            if "\x00" in text:
                continue                                        # binary file
            for m in AT.finditer(text):
                if at_allowed(text, m.start(), f, keep_emails):
                    allowed["@"] += 1
                else:
                    record("@", rel, in_site, text[max(0, m.start() - 60):m.end() + 60])
    labels = [lab for lab, _ in forbidden] + ["@"]
    print("\nGate: forbidden hits outside site/ | allowed by whitelist | hits inside site/")
    for lab in labels:
        print("  %-16s %6d | %6d | %6d" % (lab, hits[lab], allowed[lab], site_hits[lab]))
    for k, v in samples.items():
        print("  samples", k)
        for s in v:
            print("     ", s)
    for rel, size in big:
        print("  TOO LARGE: %s %.1f MB" % (rel, size / 1048576))
    print("Files: %d, total size: %.1f MB" % (nfiles, total / 1048576))
    return sum(hits.values()) == 0 and not big


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True)
    ap.add_argument("--gate-only", action="store_true")
    ap.add_argument("--transcripts-only", action="store_true", help="rewrite transcripts/ only, then run the gate")
    args = ap.parse_args()
    with open(args.config, encoding="utf-8") as f:
        cfg = json.load(f)
    S = cfg["source"]
    ids = Ids()
    san = Sanitizer(cfg, ids)

    # E-mail addresses printed in the public filings stay verbatim wherever they are quoted.
    corpus_emails = set()
    for f in os.listdir(os.path.join(S, "raw")):
        if f.endswith(".md"):
            with open(os.path.join(S, "raw", f), encoding="utf-8") as fh:
                corpus_emails.update(e.lower() for e in EMAIL.findall(fh.read()))
    san.keep_emails = corpus_emails

    if not args.gate_only:
        if not args.transcripts_only:
            print("Assembling into", REPO)
            assemble(S)

        print("Transcripts")
        private_map = {}
        groups = [
            ("benchmark/anthropic-init/20261201-sonnet/transcripts", "build-anthropic-wiki"),
            ("benchmark/context-init/20261201-sonnet/transcripts", "build-context"),
            ("benchmark/anthropic-answer/transcripts", "answer-anthropic-wiki"),
            ("benchmark/context-answer/transcripts", "answer-context"),
        ]
        plans = [(name, plan_transcripts(os.path.join(S, src), ids, private_map.setdefault(name, {})))
                 for src, name in groups]
        for name, jobs in plans:
            for src, dst, kind in jobs:
                write_transcript(src, os.path.join(REPO, "transcripts", name, dst), kind, san)
            print("  %-22s %d files" % (name, len(jobs)))

        if not args.transcripts_only:
            print("Sanitizing text files")
            for k, v in sorted(sanitize_tree(san, ["corpus/"]).items()):
                print("  changed %-40s %d" % (k, v))
            print("Overrides applied:", apply_overrides())
            print("Archives deleted:", len(delete_archives()))

        os.makedirs(cfg["private_dir"], exist_ok=True)
        with open(os.path.join(cfg["private_dir"], "transcript-id-map.json"), "w", encoding="utf-8") as f:
            json.dump({"files": private_map,
                       "agents": {v: k for k, v in ids.agents.items()},
                       "ids": {k: {v2: k2 for k2, v2 in m.items()} for k, m in ids.maps.items()}},
                      f, indent=1)

    ok = gate(cfg, corpus_emails)
    print("GATE", "PASSED" if ok else "FAILED")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
