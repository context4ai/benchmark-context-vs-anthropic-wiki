#!/usr/bin/env python3
"""Generate site/public/data.json from the benchmark repository.

Usage: python3 scripts/generate_data.py [--root <repo root>]
The root defaults to the repository that contains site/. Judge grades come from the judge
result files; this script only counts them (same aggregation as the benchmark's
summarize step). """
import argparse, json, re, statistics
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser()
ap.add_argument('--root', default=str(SITE.parent))
ROOT = Path(ap.parse_args().root).resolve()
OUT = SITE / 'public' / 'data.json'

SIDES = {'anthropic': 'anthropic-wiki', 'context': 'context'}   # judge side id -> repo folder
MODELS = ('haiku', 'sonnet')
JUDGES = {'opus': 'Claude Opus 5.5'}
N_ANSWERS = 120
T95 = 2.262  # t(0.975, df=9): intervals are over the 10 questions
# Figures published with the official quickstart notebook (reference only, not re-measured here).
OFFICIAL = {'build_minutes': 23, 'build_usd': 16.02, 'answer_usd': {'haiku': 0.0056, 'sonnet': 0.064}}


def load(rel):
    return json.loads((ROOT / rel).read_text())


def r(v, d=1):
    return None if v is None else round(v, d)


def mean_ci(xs):
    m = statistics.mean(xs)
    h = T95 * statistics.stdev(xs) / len(xs) ** 0.5 if len(xs) == 10 else None
    return r(m), r(h)


def ts(s):
    return datetime.fromisoformat(s.replace('Z', '+00:00'))


# ---------- questions ----------
qdoc = load('questions/questions.json')
keys = load('judge/keys.json')
questions = []
for q in qdoc['questions']:
    kinds = Counter(c['kind'] for c in keys['keys'][q['id']]['criteria'])
    questions.append({'id': q['id'], 'group': q['group'], 'label': q['label'], 'question': q['question'],
                      'must': kinds.get('must', 0) + 1, 'forbidden': kinds.get('forbidden', 0)})
QIDS = [q['id'] for q in questions]

# ---------- answers: time, tokens, cost ----------
pricing = load('reproduction/pricing.json')['prices']
PRICE = {'haiku': pricing['claude-haiku-5-5'], 'sonnet': pricing['claude-sonnet-5-5']}
LONG = load('reproduction/pricing.json')['long_prompt_prices']  # prompt size (tokens) above which the long-prompt price applies
usage, answers, scheduler = {}, {}, {}
for side, folder in SIDES.items():
    u = load(f'answers/{folder}/usage.json')
    scheduler[side] = r(sum(s['list_usd'] for s in u['scheduler']), 2)
    for a in u['answers']:
        usage[(side, a['model'], f"run-{a['run']}", a['qid'])] = a
    for model in MODELS:
        rs = [a for a in u['answers'] if a['model'] == model]
        p = PRICE[model]
        cost = {'cache_write': sum(a['w5m'] * p['cache_write'] + a['w1h'] * 2 * p['input'] for a in rs),
                'cache_read': sum(a['read'] * p['cache_read'] for a in rs),
                'output': sum(a['output'] * p['output'] for a in rs),
                'input': sum(a['input'] * p['input'] for a in rs)}
        tot = sum(cost.values())
        mean = lambda k: statistics.mean(a[k] for a in rs)
        answers[f'{side}.{model}'] = {
            'n': len(rs), 'sec_mean': r(mean('seconds')), 'sec_median': r(statistics.median(a['seconds'] for a in rs)),
            'requests_mean': r(mean('requests')), 'tool_calls_mean': r(mean('tool_calls'), 2),
            'prompt_tokens_mean': round(statistics.mean(a['input'] + a['w5m'] + a['w1h'] + a['read'] for a in rs)),
            'cache_write_mean': round(statistics.mean(a['w5m'] + a['w1h'] for a in rs)),
            'cache_read_mean': round(mean('read')), 'output_mean': round(mean('output')),
            'usd_mean': round(mean('list_usd'), 5), 'usd_total': r(sum(a['list_usd'] for a in rs), 3),
            'cost_share': {k: r(100 * v / tot) for k, v in cost.items()},
            'official_usd': OFFICIAL['answer_usd'][model]}

# ---------- judges ----------
bmap = {it['id']: it for it in load('judge/blind-map.json')['items']}


def read_results(judge):
    d = ROOT / 'judge' / 'results' / judge
    files = sorted(d.glob('a*.md')) if d.exists() else []
    rows = []
    for f in files:
        t, it = f.read_text(), bmap[f.stem]
        extra = re.search(r'^extra errors:\s*(.*)', t, re.M).group(1).strip()
        rows.append({'id': f.stem, 'side': it['side'], 'model': it['model'], 'run': it['run'], 'qid': it['qid'],
                     'level': re.search(r'^level:\s*(\w+)', t, re.M).group(1),
                     'score': float(re.search(r'^score:\s*([\d.]+)', t, re.M).group(1)),
                     'extra_error': not extra.lower().startswith('none'),
                     'criteria': dict(re.findall(r'^- (q\d\d-\w+|cite):\s*(PASS|FAIL)', t, re.M))})
    return rows


def summarize(rows):
    groups, qmeans, out = defaultdict(list), {}, {}
    for x in rows:
        groups[(x['side'], x['model'])].append(x)
    for (side, model), rs in sorted(groups.items()):
        per_q = defaultdict(list)
        for x in rs:
            per_q[x['qid']].append(x['score'])
        qm = {q: statistics.mean(per_q[q]) for q in QIDS}
        qmeans[(side, model)] = qm
        m, h = mean_ci(list(qm.values()))
        lv = Counter(x['level'] for x in rs)
        err_q = Counter(x['qid'] for x in rs if x['level'] == 'error')
        err_ids = defaultdict(list)
        for x in sorted(rs, key=lambda x: x['run']):
            if x['level'] == 'error':
                err_ids[x['qid']].append(x['id'])
        out[f'{side}.{model}'] = {
            'answers': len(rs), 'mean': m, 'ci95': h,
            'demo_mean': r(statistics.mean(qm[q] for q in QIDS[:4])), 'heldout_mean': r(statistics.mean(qm[q] for q in QIDS[4:])),
            'levels': {k: lv.get(k, 0) for k in ('full', 'partial', 'error', 'unsolved')},
            'extra_errors': sum(x['extra_error'] for x in rs), 'error_by_question': dict(sorted(err_q.items())), 'error_ids': dict(sorted(err_ids.items())),
            'per_question': {q: r(v) for q, v in qm.items()},
            'full_by_question': {q: sum(1 for x in rs if x['qid'] == q and x['level'] == 'full') for q in QIDS},
            'q04_criteria': {c: sum(1 for x in rs if x['criteria'].get(c) == 'PASS') for c in sorted({c for x in rs if x['qid'] == 'q04' for c in x['criteria']})}}
    paired = {}
    for model in MODELS:
        a, c = qmeans.get(('anthropic', model)), qmeans.get(('context', model))
        if a and c:
            d = [c[q] - a[q] for q in QIDS]
            m, h = mean_ci(d)
            paired[model] = {'context_minus_anthropic': m, 'ci95': h, 'per_question': {q: r(c[q] - a[q]) for q in QIDS}}
    # side main score: mean over both answer models' question means
    sides_main = {side: r(statistics.mean(v for (s, _), qm in qmeans.items() if s == side for v in qm.values())) for side in SIDES}
    return {'groups': out, 'paired': paired, 'sides_main': sides_main}


judges, results = {}, {}
for j, name in JUDGES.items():
    rows = read_results(j)
    results[j] = rows
    done = len(rows) == N_ANSWERS
    judges[j] = {'name': name, 'files': len(rows), 'status': 'done' if done else 'pending', **(summarize(rows) if done else {})}

# ---------- error-level answers (judge's level) with their kind, finding and evidence ----------
KINDS = [('absence', 'absence claim'), ('individual', 'names an individual'), ('superseded', 'superseded value'), ('other', 'other factual error')]
errors = None
if judges['opus']['status'] == 'done':
    evid = json.loads((ROOT / 'analysis/error-evidence.json').read_text()) if (ROOT / 'analysis/error-evidence.json').exists() else {}
    curated = json.loads((SITE / 'content/error-findings.json').read_text())
    items = []
    for x in sorted(results['opus'], key=lambda x: (x['side'], x['qid'], x['model'], x['run'])):
        if x['level'] != 'error':
            continue
        ev, cu = evid.get(x['id'], {}), curated.get(x['id'], {})
        kind_text = ev.get('kind', '')
        kinds = sorted((k for k, s in KINDS if s in kind_text), key=lambda k: kind_text.find(dict(KINDS)[k]))  # first named kind first
        items.append({'id': x['id'], 'side': x['side'], 'model': x['model'], 'run': x['run'], 'qid': x['qid'],
                      'answer': f"answers/{SIDES[x['side']]}/{x['model']}/{x['run']}/{x['qid']}.md", 'kinds': kinds or ['other'],
                      'finding': cu.get('finding') or ev.get('note', ''), 'finding_zh': cu.get('finding_zh', ''), 'evidence': ev.get('paths') or cu.get('paths', [])})
    errors = {'items': items, 'kinds': [{'key': k, 'label': s} for k, s in KINDS],
              'kind_counts': {side: {k: sum(1 for e in items if e['side'] == side and k in e['kinds']) for k, _ in KINDS} for side in SIDES}}

# ---------- answering tool calls ----------
toolcalls = load('analysis/answer-toolcalls.json')

# ---------- builds ----------


def build_side(folder, roles_order):
    u = load(f'builds/{folder}/usage.json')
    roles = load(f'builds/{folder}/roles.json')
    t0 = ts(u['start'])
    by_model = {}
    for m, v in u['by_model'].items():
        k = 'haiku' if 'haiku' in m else 'sonnet'
        by_model[k] = {'requests': v['requests'], 'cache_write_M': r((v['cache_write_5m'] + v['cache_write_1h']) / 1e6, 2),
                       'cache_read_M': r(v['cache_read'] / 1e6, 1), 'output_k': round(v['output'] / 1e3), 'input': v['input'], 'usd': r(v['list_usd'], 2)}
    rl = []
    for name in roles_order:
        v = roles[name]
        rl.append({'role': name, 'agents': v['agents'], 'requests': v['requests'], 'usd': r(v['list_usd'], 2), 'tool_calls': v['tool_calls'],
                   'minutes_mean': v['minutes_mean'], 'cache_read_M': v['cache_read_M'], 'cache_write_M': v['cache_write_M'], 'output_k': v['output_k'],
                   # the lead session also covers set-up before and reporting after the measured window
                   'start_min': r(max(0, (ts(v['first_start']) - t0).total_seconds() / 60)),
                   'end_min': r(min(u['wall_seconds'], (ts(v['last_end']) - t0).total_seconds()) / 60)})
    launches = [{'min': r((ts(a['at']) - t0).total_seconds() / 60, 2), 'model': a['model'], 'label': a['description']} for a in u['agents_called']]
    return {'wall_min': r(u['wall_seconds'] / 60), 'launches': launches, 'requests': u['requests'], 'usd': r(u['total_list_usd'], 2),
            'subagents': len(u['agents_called']), 'by_model': by_model, 'roles': rl}


build = {'anthropic': build_side('anthropic-wiki', ['lead/main session', 'extractor', 'resolver', 'analyzer', 'organizer']),
         'context': build_side('context', ['lead/main session', 'note-taker', 'article drafter']),
         'official': {'minutes': OFFICIAL['build_minutes'], 'usd': OFFICIAL['build_usd']}}
phases_file = ROOT / 'analysis/context-build-phases.json'
if phases_file.exists():
    ph = json.loads(phases_file.read_text())
    for x in ph['phases']:
        n = x['phase'].lower()
        x['kind'] = 'governance' if ('registration' in n or n.startswith('review')) else 'drafting' if n.startswith('drafting') else 'planning' if 'plan' in n else 'reading'
    build['context_phases'] = {'phases': ph['phases'], 'summary': ph['summary']}

# outputs
art_a = load('builds/anthropic-wiki/artifacts.json')
wiki = ROOT / 'builds/anthropic-wiki/wiki'
parts = defaultdict(lambda: [0, 0])
if wiki.exists():
    for f in wiki.rglob('*'):
        if f.is_file():
            rel = f.relative_to(wiki).parts
            k = rel[0] + '/' if len(rel) > 1 else rel[0]
            parts[k][0] += 1; parts[k][1] += f.stat().st_size
report = load('builds/anthropic-wiki/report.json')
art_c = load('builds/context/artifacts.json')
kdir = ROOT / 'builds/context/workspace/knowledge'
pages = [{'path': p.split('knowledge/', 1)[1], 'bytes': (kdir / p.split('knowledge/', 1)[1]).stat().st_size if (kdir / p.split('knowledge/', 1)[1]).exists() else None}
         for p in art_c['approved_page_paths']]
categories = []
maps = sorted((ROOT / 'builds/context/workspace/dist').glob('*/context-knowledge-map.json')) if (ROOT / 'builds/context/workspace/dist').exists() else []
if maps:
    for e in json.loads(maps[0].read_text())['entries']:
        categories.append({'title': e['title'], 'pages': [{'title': c['title'], 'file': c['href'].rsplit('/', 1)[-1]} for c in e['children']]})
pkg_kinds = Counter()
for f in art_c['files']:
    p = f['path'].split('/', 2)[2]
    pkg_kinds['knowledge pages' if p.startswith(('wikis/business/', 'guides/faq/')) else 'query skill' if p.startswith('skills/') else 'indexes and metadata'] += 1
corpus = sorted((ROOT / 'corpus').glob('*.md'))
proc = ROOT / 'questions/inspect-search/benchmark.md'
outputs = {
    'corpus': {'files': len(corpus), 'bytes': sum(f.stat().st_size for f in corpus)},
    'query_procedure_bytes': proc.stat().st_size if proc.exists() else None,
    'anthropic': {'files': art_a['file_count'], 'bytes': art_a['total_bytes'], 'parts': {k: {'files': v[0], 'bytes': v[1]} for k, v in sorted(parts.items())},
                  'index_entries': report['index_entries'], 'open_questions_left': report['still_open'], 'batches': report['batches_expected']},
    'context': {'pages': pages, 'pages_bytes': sum(p['bytes'] or 0 for p in pages), 'package_files': art_c['file_count'],
                'package_bytes': art_c['total_bytes'], 'package_dir': (maps[0].parent.relative_to(ROOT).as_posix() + '/') if maps else None, 'package_kinds': dict(pkg_kinds), 'categories': categories, 'version': art_c['workspace_version']}}



def line_of(rel, pattern):
    # 1-based line of the first match, for #L anchors into repository files
    f = ROOT / rel
    if not f.exists():
        return None
    for i, l in enumerate(f.read_text().splitlines(), 1):
        if re.search(pattern, l):
            return i
    return None


anchors = {'keys': {q: line_of('judge/keys.json', rf'^\s*"{q}": \{{') for q in QIDS},
           'questions': {q: line_of('questions/questions.json', rf'"id": "{q}"') for q in QIDS},
           'rulings': line_of('judge/answer-keys.json', r'^\s*"rulings"')}
data = {'anchors': anchors, 'errors': errors, 'generated': datetime.now().strftime('%Y-%m-%d'), 'questions': questions, 'answers': answers, 'scheduler_usd': scheduler,
        'judges': judges, 'toolcalls': toolcalls, 'build': build, 'outputs': outputs, 'official': OFFICIAL,
        'pricing': {m: PRICE[m] for m in MODELS}, 'long_prompt_over': {'haiku': LONG['claude-haiku-5-5']['over']}}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n')
print(f"data.json: {len(questions)} questions; judges " + ', '.join(f"{j} {v['files']}/{N_ANSWERS} ({v['status']})" for j, v in judges.items()))
