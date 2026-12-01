"""Pre-publish scan of the site sources and build: credentials, contact details, ids and local paths.

Extra patterns (one regex per line, '#' for comments) can be loaded from the file named by
the CHECK_SECRETS_EXTRA environment variable; keep such lists outside the repository.
"""
import os, re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]
PAT = [
    r'(?i)(api[_-]?key|secret|password|bearer|auth_?token)\s*[:=]\s*[A-Za-z0-9._-]{8,}',
    r'[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}\b',                  # e-mail addresses (allowlist below)
    r'\bsk-[A-Za-z0-9_-]{16,}', r'\bgh[pousr]_[A-Za-z0-9]{20,}', r'\bxox[abp]-[A-Za-z0-9-]{10,}',  # API-key shapes
    r'\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b',  # session / conversation ids
    r'\bagent-a[0-9a-f]{10,}\b', r'\btoolu_[A-Za-z0-9]{10,}',     # agent and tool-call ids
    r'mcp__\w+',                                                  # MCP tool names
    r'(?<![\w.])/(workspace|home|Users|root|tmp)/[\w.-]+',        # absolute local paths
    r'\b[A-Za-z]:\\[\w$.-]+',                                     # Windows paths
]
ALLOW_EMAIL = {'noreply@anthropic.com', 'user@example.com'}
# Extra list lines prefixed "[names] " are individual-name patterns: they are not applied to the
# knowledge site generated from the public filings (public/kb, dist/kb), which names people as the filings do.
NAME_PAT = []
extra = os.environ.get('CHECK_SECRETS_EXTRA')
if extra:
    for l in pathlib.Path(extra).read_text().splitlines():
        l = l.strip()
        if not l or l.startswith('#'):
            continue
        (NAME_PAT if l.startswith('[names] ') else PAT).append(l.removeprefix('[names] '))
KB = ('public/kb/', 'dist/kb/')
CORPUS = ROOT.parent / 'corpus'
CORPUS_TEXT = ''.join(f.read_text(errors='ignore') for f in CORPUS.glob('*.md')) if CORPUS.exists() else ''
EMAIL, UUID = PAT[1], PAT[5]


def kb_allowed(r, m, t):
    # in the knowledge site: e-mail addresses quoted from the corpus, and Context article ids
    if r == EMAIL:
        return m.group(0) in CORPUS_TEXT
    if r == UUID:
        return t[max(0, m.start() - 20):m.start()].endswith('"artifact_ref": "')
    return False
bad = []
for d in ['content', 'public', 'src', 'scripts', 'index.html', 'package.json', 'bun.lock', 'dist']:
    p = ROOT / d
    for f in ([p] if p.is_file() else p.rglob('*') if p.exists() else []):
        if f.is_file() and f.suffix in ('.md', '.json', '.js', '.mjs', '.html', '.css', '.txt', '.svg', '.lock', '.py', '.toml'):
            t = f.read_text(errors='ignore')
            in_kb = f.relative_to(ROOT).as_posix().startswith(KB)
            for r in PAT + ([] if in_kb else NAME_PAT):
                for m in re.finditer(r, t):
                    if m.group(0).lower() in ALLOW_EMAIL or (in_kb and kb_allowed(r, m, t)):
                        continue
                    bad.append(f'{f.relative_to(ROOT)}: {m.group(0)[:60]}')
if bad:
    print('Sensitive-content candidates:'); print('\n'.join(bad[:60])); sys.exit(1)
print(f'Sensitive-content scan: 0 candidates ({len(PAT) + len(NAME_PAT)} patterns{", with extra list" if extra else ""}; name patterns not applied to kb/)')
