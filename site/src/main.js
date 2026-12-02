import { marked } from 'marked';
import DOMPurify from 'dompurify';

// ---------- language ----------
// ?lang=zh|en (query or hash) wins, then the reader's saved choice, then the browser's languages; English otherwise.
const LANG_KEY = 'cvw-lang';
let LANG = (() => {
  const q = new URLSearchParams(location.search).get('lang') || new URLSearchParams(location.hash.split('?')[1] || '').get('lang');
  if (q === 'zh' || q === 'en') return q; // this visit only; only the toggle saves a choice
  try { const saved = localStorage.getItem(LANG_KEY); if (saved === 'zh' || saved === 'en') return saved; } catch { /* ignore */ }
  // no saved choice: follow the browser's languages
  return (navigator.languages || [navigator.language || '']).some(l => /^zh\b/i.test(l)) ? 'zh' : 'en';
})();
const t = (en, zh) => (LANG === 'zh' ? zh : en);
const S = v => `${num(v)}${t(' s', ' 秒')}`;
const MIN = (v, d = 1) => `${num(v, d)}${t(' min', ' 分钟')}`;

// ---------- constants ----------
const NAV = [
  { label: ['Overview', '总览'], path: 'overview' },
  { group: ['Evaluation Details', '测评详情'] },
  { label: ['Accuracy', '准确率'], path: 'results' },
  { label: ['Build', '建库'], path: 'build' },
  { label: ['Answering', '作答'], path: 'toolcalls' },
  { label: ['Cost', '成本'], path: 'cost' },
  { label: ['Built Site', '构建的网站'], href: 'kb/' },
  { group: ['How to Evaluate', '如何测评'] },
  { label: ['Method', '方法'], path: 'method' },
  { label: ['Questions', '题目'], path: 'questions' },
  { label: ['Scoring & Methodology', '评分与方法'], path: 'scoring' },
  { label: ['Data & Reproduction', '数据与复现'], path: 'reproduce' },
];
const L = x => (Array.isArray(x) ? t(x[0], x[1]) : x);
const SIDE = {
  anthropic: { k: 'awk', name: 'Anthropic Wiki', sub: 'Anthropic Managed Agents knowledge-wiki quickstart, replicated locally',
    url: 'https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki',
    links: [['claude-quickstarts / knowledge-wiki', 'https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki'], ['commit 4a4224b (used here)', 'https://github.com/anthropics/claude-quickstarts/tree/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki']] },
  context: { k: 'ctx', name: 'Context', sub: 'Context community edition 0.7.109',
    url: 'https://github.com/context4ai/context',
    links: [['context4ai/context', 'https://github.com/context4ai/context'], ['npm @c4a/context', 'https://www.npmjs.com/package/@c4a/context']] },
};
const SIDES = ['anthropic', 'context'];
const MODEL = { haiku: 'Haiku', sonnet: 'Sonnet' };
const SER = [
  { k: 'ah', side: 'anthropic', model: 'haiku' }, { k: 'ch', side: 'context', model: 'haiku' },
  { k: 'as', side: 'anthropic', model: 'sonnet' }, { k: 'cs', side: 'context', model: 'sonnet' },
].map(s => ({ ...s, id: `${s.side}.${s.model}`, name: `${SIDE[s.side].name} · ${MODEL[s.model]}` }));
const LEVELS = [['full', ['full', '完全解决']], ['partial', ['partial', '部分解决']], ['error', ['error', '实质错误']], ['unsolved', ['unsolved', '未解决']]];
// Repository base URL for folder links; empty renders folder names as plain paths.
const REPO = 'https://github.com/context4ai/benchmark-context-vs-anthropic-wiki';
// One switch for the main score (must criteria passed, out of 100): false removes it from every table,
// chart and page text; prose blocks wrapped in <!-- main-score --> … <!-- /main-score --> are dropped too.
const SHOW_MAIN_SCORE = true;
let DATA, DOCS;

// ---------- formatting ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d = 1) => v == null ? '—' : Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const int = v => v == null ? '—' : Math.round(v).toLocaleString('en-US');
const usd = (v, d) => v == null ? '—' : '$' + Number(v).toFixed(d ?? (v < 0.05 ? 4 : v < 1 ? 3 : 2));
const kTok = v => v >= 1e6 ? num(v / 1e6, 2) + 'M' : Math.round(v / 1e3) + 'k';
const pctDown = (a, b) => Math.round((a - b) / a * 100);
const dot = k => `<i class="cfg-dot cfg-${k}"></i>`;
const sideTag = s => `<span class="side-tag">${dot(SIDE[s].k)}${SIDE[s].name}</span>`;
const extA = (label, url) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
// system name linked to its repository: first mention per page, outside chart labels
const sysLink = (s, label = SIDE[s].name) => extA(label, SIDE[s].url);
const sideLinkTag = s => `<span class="side-tag">${dot(SIDE[s].k)}${sysLink(s)}</span>`;
const serTag = s => `<span class="side-tag">${dot(s.k)}${esc(s.name)}</span>`;
// Repository links: files open as blob/main/<path>, folders (trailing slash) as tree/main/<path>; '#L<n>' anchors pass through.
const repoUrl = p => { const [path, frag] = p.split('#'); return `${REPO}/${path.endsWith('/') ? 'tree' : 'blob'}/main/${path.replace(/\/$/, '')}${frag ? '#' + frag : ''}`; };
const R = (p, label) => `<a class="repo-link" href="${esc(repoUrl(p))}" target="_blank" rel="noopener noreferrer">${label ?? `<code>${esc(p.split('#')[0])}</code>`}</a>`;
const sources = (...ps) => `<p class="chart-note sources">${t('Data: ', '数据：')}${ps.map(p => Array.isArray(p) ? R(p[0], p[1]) : R(p)).join(' · ')}</p>`;
// short names used in the prose that stand for repository files
const REPO_ALIAS = { '_index.md': 'builds/anthropic-wiki/wiki/_index.md', 'escalations.md': 'builds/anthropic-wiki/wiki/escalations.md', '_schema.md': 'builds/anthropic-wiki/wiki/_schema.md', 'wiki/': 'builds/anthropic-wiki/wiki/', 'workspace/knowledge/': 'builds/context/workspace/knowledge/', 'REPRODUCE.md': 'reproduction/REPRODUCE.md', 'context-inspect-search': 'questions/inspect-search/benchmark.md' };
const REPO_ROOTS = /^(corpus|builds|questions|answers|judge|analysis|transcripts|reproduction|site|pilot)\/[\w./-]*$/;
const repoTarget = s => REPO_ALIAS[s] || (REPO_ROOTS.test(s) ? s : null);
// the knowledge site (kb/) opens in a new tab, marked with this icon
const EXT_ICON = '<svg class="ext-icon" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M7 1.5h3.5V5M10.5 1.5 5.5 6.5M9 7.5v3H1.5V3h3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function markdown(src = '') {
  if (!SHOW_MAIN_SCORE) src = src.replace(/<!-- main-score -->[\s\S]*?<!-- \/main-score -->\n?/g, '');
  else src = src.replace(/<!-- \/?main-score -->\n?/g, '');
  const t = document.createElement('template');
  t.innerHTML = DOMPurify.sanitize(marked.parse(src, { gfm: true }), { ADD_ATTR: ['target'], FORBID_TAGS: ['style', 'form', 'input', 'iframe'] });
  t.content.querySelectorAll('a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
  t.content.querySelectorAll('a[href="kb/"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; a.insertAdjacentHTML('beforeend', EXT_ICON); });
  if (REPO) t.content.querySelectorAll('code').forEach(c => { const p = repoTarget(c.textContent.trim()); if (!p || c.closest('a')) return; const a = document.createElement('a'); a.className = 'repo-link'; a.href = repoUrl(p); a.target = '_blank'; a.rel = 'noopener noreferrer'; c.replaceWith(a); a.append(c); });
  t.content.querySelectorAll('table').forEach(tb => { const w = document.createElement('div'); w.className = 'table-scroll'; tb.replaceWith(w); w.append(tb); });
  return `<div class="markdown">${t.innerHTML}</div>`;
}
const head = (eyebrow, title, desc = '') => `<header class="page-head"><span class="eyebrow">${eyebrow}</span><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</header>`;
const secTitle = (title, link) => `<div class="section-title"><h2>${title}</h2>${link ? `<a href="#/${link[0]}">${link[1]} →</a>` : ''}</div>`;
const panel = (body, cls = '') => `<div class="panel ${cls}">${body}</div>`;
const note = t => `<p class="chart-note">${t}</p>`;
const table = (headRow, rows, cls = '') => `<div class="chart-table-scroll"><table class="chart-table ${cls}"><thead><tr>${headRow.map(h => `<th class="${/^\$|^#|num/.test(h.cls || '') ? 'num' : h.cls || ''}">${h.t ?? h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;

// ---------- data access ----------
const D = k => DOCS[LANG]?.[k] ?? DOCS.en[k];
const qLabel = q => t(q.label, DOCS.zhQuestions?.[q.id]?.label || q.label);
// Chinese names for the Context knowledge-map categories and pages shown in the output diagram
const KB_ZH = { 'Parties and entities': '交易各方与实体', 'Deal terms and timeline': '交易条款与时间线', 'Financials and governance': '财务与治理', 'Red flags and provenance': '风险点与出处', 'Entity register and all names': '实体名录', 'Rollover holders and insiders': '股权转投股东与内部人', 'Advisors, lenders and counterparties': '顾问、贷款方与交易对手', 'Background and price timeline': '交易背景与价格变化', 'Original merger agreement terms': '原始合并协议条款', 'September 2024 amendment': '2024 年 9 月修订', 'Support, tender-and-support and rollover agreements': '支持协议、要约支持协议与股权转投协议', 'Financing and closing': '融资与交割', 'Fairness opinion and valuation': '公允意见与估值', 'Reported financials': '已披露财务数据', 'EBITDA and metric definitions': 'EBITDA 与指标口径', 'Dual-class control, ownership and pay': '双重股权、持股与薪酬', 'Conflicts, red flags and open questions': '冲突、风险点与待解问题', 'Document register': '文件清单' };
const KBT = s => t(s, KB_ZH[s] || s);
const A = s => DATA.answers[s.id];
const J = j => DATA.judges[j];
const doneJudges = () => Object.keys(DATA.judges).filter(j => J(j).status === 'done');
const G = (j, s) => J(j).groups[s.id];
const B = side => DATA.build[side];
const TC = s => DATA.toolcalls[s.side][s.model];
const ser = (side, model) => SER.find(s => s.side === side && s.model === model);

// ---------- chart components ----------
function barRows(items, { max, fmt = v => v } = {}) {
  const m = max ?? Math.max(...items.map(i => i.v ?? 0), 1e-9);
  return items.map(it => it.v == null
    ? `<div class="bar-row na"><span>${it.label}</span><span class="bar-track"></span><b>${it.na || t('pending', '待定')}</b></div>`
    : `<div class="bar-row"><span title="${esc(it.title || '')}">${it.label}</span><span class="bar-track"><span class="bar-fill cfg-${it.k}" style="width:${Math.max(.5, it.v / m * 100)}%"></span></span><b>${it.text ?? fmt(it.v)}</b></div>`).join('');
}
const serBars = (f, fmt, opts = {}) => '<div class="ser-rows">' + barRows(SER.map(s => ({ k: s.k, label: `${dot(s.k)} ${s.name}`, title: s.name, v: f(s) })), { fmt, ...opts }) + '</div>';
const sideBars = (f, fmt, opts = {}) => barRows(SIDES.map(side => ({ k: SIDE[side].k, label: `${dot(SIDE[side].k)} ${SIDE[side].name}`, v: f(side) })), { fmt, ...opts });
const cmpBlock = (title, small, noteText, bars) => `<div class="cmp-block"><h3>${title} <small>${small}</small></h3>${noteText ? `<p class="cmp-note">${noteText}</p>` : ''}${bars}</div>`;
function levelStrip(lv, n) {
  return `<div class="lv-strip" role="img" aria-label="${LEVELS.map(([k, l]) => `${L(l)} ${lv[k] || 0}`).join(', ')}">${LEVELS.filter(([k]) => lv[k]).map(([k, l]) => `<span class="lv-${k}" style="width:${lv[k] / n * 100}%" title="${L(l)} ${lv[k]}">${lv[k]}</span>`).join('')}</div>`;
}
const levelKey = () => `<div class="lv-key">${LEVELS.map(([k, l]) => `<span><i class="lv-${k}"></i>${L(l)}</span>`).join('')}<span>${t('30 answers per side and model', '每侧每个模型 30 个答案')}</span></div>`;
function composition(title, parts, total, keyLabel) {
  return `<div class="comp-row"><strong>${title}</strong><div class="comp-stack">${parts.filter(p => p.n).map(p => `<span class="${p.cls}" style="width:${p.n / total * 100}%" title="${esc(p.label)} ${esc(p.text ?? p.n)}">${p.n / total > .09 ? `${esc(p.short || p.label)}${p.pct === false ? '' : ` ${Math.round(p.n / total * 100)}%`}` : ''}</span>`).join('')}</div><b>${keyLabel}</b></div>`;
}
const compKey = items => `<div class="comp-key">${items.map(([cls, l]) => `<span><i class="${cls}"></i>${l}</span>`).join('')}</div>`;
const heat = (v, lo = 60) => { const t = Math.max(0, Math.min(1, (v - lo) / (100 - lo))); return `background:color-mix(in srgb, #16a34a ${Math.round(t * 55)}%, color-mix(in srgb, #f59e0b ${Math.round((1 - t) * 60)}%, var(--track)))`; };

// confidence-interval chart: mean dot with a 95% whisker per series
function ciChart(j) {
  const w = 760, rh = 34, left = 200, right = 120, top = 18, lo = 80, hi = 101, h = SER.length * rh + top + 34, x = v => left + (w - left - right) * (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo);
  const ticks = [80, 85, 90, 95, 100].map(t => `<line class="svg-grid" x1="${x(t)}" x2="${x(t)}" y1="${top - 8}" y2="${h - 26}"/><text x="${x(t)}" y="${h - 10}" text-anchor="middle" class="svg-axis">${t}</text>`).join('');
  const rows = SER.map((s, i) => { const g = G(j, s), y = top + i * rh + 10;
    return `<text x="${left - 12}" y="${y + 4}" text-anchor="end" class="svg-label">${esc(s.name)}</text><line class="ci-line s-${s.k}" x1="${x(g.mean - g.ci95)}" x2="${x(g.mean + g.ci95)}" y1="${y}" y2="${y}"/><circle class="ci-dot f-${s.k}" cx="${x(g.mean)}" cy="${y}" r="7"><title>${esc(s.name)} ${num(g.mean)} ± ${num(g.ci95)}</title></circle><text x="${w - right + 12}" y="${y + 4}" class="svg-value">${num(g.mean)} ± ${num(g.ci95)}</text>`; }).join('');
  return `<div class="svg-scroll"><svg class="wf-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t('Main score with 95% interval', '主分与 95% 区间')}">${ticks}${rows}</svg></div>`;
}

// ---------- shared SVG diagram helpers ----------
const marker = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="head"/></marker></defs>`;
function box(x, y, w, h, title, sub = '', cls = '', badge = '') {
  const below = badge && w < 200, subs = [].concat(sub).filter(Boolean), s0 = below ? 15 : 0, side = cls.includes('ctx') ? 'ctx' : 'awk';
  return `<g class="box ${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>${cls.includes('lead') ? `<rect class="acc acc-${side}" x="${x}" y="${y}" width="3" height="${h}" rx="1.5"/>` : ''}<text x="${x + 12}" y="${y + 20}" class="t">${esc(title)}</text>`
    + (badge ? `<text x="${below ? x + 12 : x + w - 10}" y="${below ? y + 36 : y + 20}" text-anchor="${below ? 'start' : 'end'}" class="badge ${side}">${esc(badge)}</text>` : '')
    + subs.map((v, i) => `<text x="${x + 12}" y="${y + 36 + s0 + i * 15}" class="s">${esc(v)}</text>`).join('') + '</g>';
}
const line = (pts, mid, cls = '') => `<path d="M${pts.map(p => p.join(',')).join(' L')}" class="arrow ${cls}" marker-end="url(#${mid})"/>`;
const vArrow = (x, y1, y2, mid, cls) => line([[x, y1], [x, y2]], mid, cls);

// ---------- pages ----------
const JD = 'opus';
const pc = (n, d) => `${Math.round(n / d * 100)}%`;
const LV = ['full', 'partial', 'error', 'unsolved'], LV_NAMES = { full: ['Fully solved', '完全解决'], partial: ['Partially solved', '部分解决'], error: ['Substantive error', '实质错误'], unsolved: ['Unsolved', '未解决'] };
const LV_LABEL = new Proxy({}, { get: (_, k) => L(LV_NAMES[k]) });
// levels of one side, summed over both answer models
function sideLevels(side) {
  const g = SER.filter(s => s.side === side).map(s => G(JD, s)), lv = {};
  LV.forEach(k => { lv[k] = g.reduce((t, x) => t + x.levels[k], 0); });
  return { levels: lv, answers: g.reduce((t, x) => t + x.answers, 0) };
}
function hero() {
  const ah = A(ser('anthropic', 'haiku')), ch = A(ser('context', 'haiku'));
  const sub = t(`Accuracy is level on this question set; with Haiku, Context answers cost ${pctDown(ah.usd_mean, ch.usd_mean)}% less and arrive about ${num(ah.sec_mean - ch.sec_mean)} s sooner`,
    `在这组题上两边准确率持平；用 Haiku 作答时，Context 每题便宜 ${pctDown(ah.usd_mean, ch.usd_mean)}%，快约 ${num(ah.sec_mean - ch.sec_mean)} 秒`);
  return `<header class="hero"><div class="hero-heading"><div><span class="eyebrow">${t('Benchmark', '测评')} · ${esc(DATA.generated)}</span><h1>${t('Context vs. Anthropic Wiki on the Same Dataset', 'Context 与 Anthropic Wiki：同一数据集的对比')}<span>${sub}</span></h1>
    <p class="hero-sub">${t("Both systems turn the same 10 deal documents into knowledge; fresh Haiku and Sonnet agents then answer the 10 public questions from Anthropic's official knowledge-wiki quickstart, three times each, and a judge grades all 120 answers blind. The site reports build cost and time, answer cost and time, accuracy, and where the differences come from.",
      '两套系统把同样的 10 份交易文件整理成知识，再由全新的 Haiku 和 Sonnet Agent 回答 Anthropic 官方 knowledge-wiki quickstart 中的 10 道公开题，每题答 3 次，120 个答案全部由裁判盲评。本站给出建库的成本和耗时、作答的成本和耗时、准确率，以及差异从何而来。')}</p></div></div>
    <div class="platform-legend" style="margin-top:12px">${SIDES.map(s => `<span>${dot(SIDE[s].k)}<a class="cfg-name legend-link" href="${esc(SIDE[s].url)}" target="_blank" rel="noopener noreferrer">${SIDE[s].name}</a></span>`).join('')}<span>${dot('ch')}${dot('cs')}<small>${t('lighter: Haiku answers · darker: Sonnet answers', '浅色：Haiku 作答 · 深色：Sonnet 作答')}</small></span></div></header>`;
}
function headlineTable() {
  const LVH = ['full', 'error'];
  const hdr = [t('Side · answer model', '系统 · 作答模型'), ...(SHOW_MAIN_SCORE ? [{ t: t('Main score<small>± 95%</small>', '主分<small>± 95%</small>'), cls: 'num' }] : []), ...LVH.map(k => ({ t: LV_LABEL[k], cls: 'num' })), { t: t('Cost<small>per answer</small>', '成本<small>每题</small>'), cls: 'num' }, { t: t('Time<small>mean · median</small>', '耗时<small>均值 · 中位数</small>'), cls: 'num' }, { t: t('Tool calls<small>per answer</small>', '工具调用<small>每题</small>'), cls: 'num' }, { t: t('Prompt tokens<small>incl. cache</small>', '输入 token<small>含缓存</small>'), cls: 'num' }];
  const lvCells = (lv, n, pct) => LVH.map(k => `<td class="num"><b>${lv[k]}</b> / ${n}${pct ? `<small>${pc(lv[k], n)}</small>` : ''}</td>`).join('');
  const rows = SER.map((s, i) => { const g = G(JD, s);
    return `<tr class="${i === 2 ? 'sep' : ''}"><th>${serTag(s)}</th>${SHOW_MAIN_SCORE ? `<td class="num">${num(g.mean)} ± ${num(g.ci95)}</td>` : ''}${lvCells(g.levels, g.answers)}<td class="num"><b>${usd(A(s).usd_mean)}</b></td><td class="num">${S(A(s).sec_mean)}<small>${t('median', '中位数')} ${S(A(s).sec_median)}</small></td><td class="num">${num(TC(s).calls_mean)}</td><td class="num">${kTok(A(s).prompt_tokens_mean)}</td></tr>`; });
  return table(hdr, rows, 'tight headline');
}
function buildTable() {
  const o = DATA.outputs;
  const hdr = [t('Side', '系统'), { t: t('Wall time', '总耗时'), cls: 'num' }, { t: t('Requests', '请求数'), cls: 'num' }, { t: t('Sub-agents', '子 Agent'), cls: 'num' }, { t: t('Cost', '成本'), cls: 'num' }, t('Output', '产出')];
  const out = { anthropic: t(`${o.anthropic.files} files · ${num(o.anthropic.bytes / 1e6, 2)} MB`, `${o.anthropic.files} 个文件 · ${num(o.anthropic.bytes / 1e6, 2)} MB`), context: t(`${o.context.pages.length} pages · package ${o.context.package_files} files, ${Math.round(o.context.package_bytes / 1e3)} KB`, `${o.context.pages.length} 篇知识页 · 知识包 ${o.context.package_files} 个文件，${Math.round(o.context.package_bytes / 1e3)} KB`) };
  return table(hdr, SIDES.map(s => `<tr><th>${sideLinkTag(s)}</th><td class="num">${MIN(B(s).wall_min)}</td><td class="num">${int(B(s).requests)}</td><td class="num">${B(s).subagents} ${t('Haiku', '个 Haiku')}</td><td class="num"><b>${usd(B(s).usd, 2)}</b></td><td>${out[s]}</td></tr>`))
    + note(t(`Official recorded build of the quickstart, for reference: ${DATA.build.official.minutes} min and ${usd(DATA.build.official.usd, 2)} with 25 Managed Agents threads in parallel, possibly in a faster environment. Times also depend on network, API load and machine, so they are not comparable with the official figure; both sides here ran at the same time on the same machine and network, so the comparison between them holds. All costs are computed from token counts at list price.`,
      `参考：官方 quickstart 记录的那次建库用了 ${DATA.build.official.minutes} 分钟、${usd(DATA.build.official.usd, 2)}，用 25 个 Managed Agents 线程并行，运行环境可能更好。耗时还受网络、API 负载和机器影响，不能和官方数字直接比；这里两边是在同一台机器、同一网络下同时跑的，所以两边之间的比较成立。所有成本都按 token 数和标价计算。`));
}
function kpiCards() {
  const ah = A(ser('anthropic', 'haiku')), ch = A(ser('context', 'haiku')), th = TC(ser('anthropic', 'haiku')), tc = TC(ser('context', 'haiku'));
  const kpi = (label, before, after, unit, change, cls, detail) => `<article class="kpi-card"><div class="kpi-label">${label}</div><div class="kpi-values"><div class="kpi-before"><span>Anthropic Wiki</span><strong>${before}<small>${unit}</small></strong></div><span class="kpi-arrow" aria-hidden="true">→</span><div class="kpi-after"><span>Context</span><strong>${after}<small>${unit}</small></strong></div></div><div class="kpi-change"><b class="${cls}">${change}</b></div><div class="kpi-detail">${detail}</div></article>`;
  const as = A(ser('anthropic', 'sonnet')), cs = A(ser('context', 'sonnet'));
  return `<section class="kpi-grid" aria-label="${t('Key comparisons', '主要对比')}">
    ${kpi(t('Cost per Haiku answer', 'Haiku 每题成本'), usd(ah.usd_mean), usd(ch.usd_mean), '', t(`↘ ${pctDown(ah.usd_mean, ch.usd_mean)}% cheaper`, `↘ 便宜 ${pctDown(ah.usd_mean, ch.usd_mean)}%`), 'gain', t(`Sonnet: ${usd(as.usd_mean, 3)} vs ${usd(cs.usd_mean, 3)}, equal`, `Sonnet 两边都是 ${usd(cs.usd_mean, 3)}，持平`))}
    ${kpi(t('Time per Haiku answer', 'Haiku 每题耗时'), num(ah.sec_mean), num(ch.sec_mean), t(' s', ' 秒'), t(`↘ ${num(ah.sec_mean - ch.sec_mean)} s faster`, `↘ 快 ${num(ah.sec_mean - ch.sec_mean)} 秒`), 'gain', t(`Sonnet: ${num(as.sec_mean)} vs ${num(cs.sec_mean)} s`, `Sonnet：Anthropic Wiki ${num(as.sec_mean)} 秒，Context ${num(cs.sec_mean)} 秒`))}
    ${kpi(t('Knowledge read per Haiku answer', 'Haiku 每题读取的知识'), num(th.kb_read_mean, 0), num(tc.kb_read_mean, 0), ' KB', t(`↘ ${pctDown(th.kb_read_mean, tc.kb_read_mean)}% less`, `↘ 少 ${pctDown(th.kb_read_mean, tc.kb_read_mean)}%`), 'gain', t(`${num(th.calls_mean)} → ${num(tc.calls_mean)} tool calls per answer`, `每题工具调用 ${num(th.calls_mean)} → ${num(tc.calls_mean)} 次`))}
    ${kpi(t('Build', '建库'), usd(B('anthropic').usd, 2), usd(B('context').usd, 2), '', t(`+${num(B('context').wall_min - B('anthropic').wall_min, 0)} min for a governed, versioned build`, `多用 ${num(B('context').wall_min - B('anthropic').wall_min, 0)} 分钟，换来有审核、有版本的建库`), 'neutral', t(`${num(B('anthropic').wall_min, 0)} → ${num(B('context').wall_min, 0)} min · ${B('anthropic').subagents} → ${B('context').subagents} Haiku sub-agents · <a href="#/build?s=slower">why</a>`, `${num(B('anthropic').wall_min, 0)} → ${num(B('context').wall_min, 0)} 分钟 · Haiku 子 Agent ${B('anthropic').subagents} → ${B('context').subagents} 个 · <a href="#/build?s=slower">原因</a>`))}
  </section>`;
}
const navCards = () => `<div class="case-grid">${[
  ['results', t('Accuracy', '准确率'), t('Levels and errors', '档位与错误'), t('Levels per side and answer model, per-question results, and every error-level answer with its evidence.', '每侧、每个作答模型的档位，逐题结果，以及每个实质错误答案和它的证据。')],
  ['build', t('Build', '建库'), t('Time, tokens, roles, outputs', '耗时、token、角色、产出'), t('How each side builds its knowledge: sub-agents, cost per role, timeline and output structure.', '两边怎么建库：子 Agent、各角色成本、时间线和产出结构。')],
  ['toolcalls', t('Answering', '作答'), t('Tool calls per answer', '每题的工具调用'), t('Typical tool-call sequences per side, calls per answer and how much knowledge they read.', '两边典型的工具调用顺序、每题调用次数和读了多少知识。')],
  ['cost', t('Cost', '成本'), t('Why Context is cheaper', '为什么 Context 更便宜'), t('Build and answer costs explained with the data, and where Context is not faster.', '用数据解释建库和作答成本，也说明 Context 在哪里并不更快。')],
].map(([k, tag, ti, d]) => `<a class="case-card" href="#/${k}"><span class="case-id">${tag}</span><h3>${ti}</h3><p>${d}</p><span>${t('Open', '查看')} <b>↗</b></span></a>`).join('')}</div>`;

function page_overview() {
  return `${hero()}
    <section class="section" style="margin-top:18px">${secTitle(t('Answers: accuracy, cost and time', '作答：准确率、成本和耗时'), ['results', t('Accuracy', '准确率')])}${panel(headlineTable() + note(t(`60 answers per side: 10 questions, each answered 3 times by each of 2 answer models, each answer by a fresh sub-agent. Levels are the ${J(JD).name} judge's; partially solved answers: Anthropic Wiki ${sideLevels('anthropic').levels.partial}, Context ${sideLevels('context').levels.partial}; unsolved: 0 on both sides.${SHOW_MAIN_SCORE ? ' Main score = must criteria passed, out of 100, averaged per question over its 3 answers, then over the 10 questions.' : ''}`,
      `每侧 60 个答案：10 道题，2 个作答模型各答 3 次，每个答案都由全新的子 Agent 完成。档位来自 ${J(JD).name} 裁判；部分解决：Anthropic Wiki ${sideLevels('anthropic').levels.partial} 个，Context ${sideLevels('context').levels.partial} 个；两边都没有未解决。${SHOW_MAIN_SCORE ? '主分 = 通过的必须项占比（满分 100），先在每题的 3 个答案上取平均，再在 10 道题上取平均。' : ''}`)))}</section>
    <section class="section">${secTitle(t('Build: time, cost and output', '建库：耗时、成本和产出'), ['build', t('Build', '建库')])}${panel(buildTable())}</section>
    <section class="section">${secTitle(t('At a glance', '一览'), ['cost', t('Cost', '成本')])}${kpiCards()}</section>
    <section class="section">${secTitle(t('Key findings', '主要结论'), null)}<article class="document-page">${markdown(D('overview'))}</article></section>
    <section class="section">${secTitle(t('About Context', '关于 Context'), null)}<article class="document-page about-card">${markdown(D('scope'))}<a class="about-link" href="kb/" target="_blank" rel="noopener">${t('Browse the knowledge site Context built for this benchmark', '浏览 Context 在本次测评中建的知识网站')}${EXT_ICON}</a></article></section>
    <section class="section report-navigation">${secTitle(t('Read more', '继续阅读'), null)}${navCards()}</section>`;
}

// ----- accuracy -----
function levelsSection() {
  const row = (label, g, sep, ms) => `<tr class="${sep ? 'sep' : ''}"><th>${label}</th>${SHOW_MAIN_SCORE ? `<td class="num">${ms}</td>` : ''}${LV.map(k => `<td class="num"><b>${g.levels[k]}</b>${k === 'full' || k === 'error' ? `<small>${pc(g.levels[k], g.answers)}</small>` : ''}</td>`).join('')}<td style="min-width:200px">${levelStrip(g.levels, g.answers)}</td></tr>`;
  const hdr = (SHOW_MAIN_SCORE ? [{ t: t('Main score', '主分'), cls: 'num' }] : []).concat(LV.map(k => ({ t: LV_LABEL[k], cls: 'num' })), [t('Levels', '档位')]);
  const bySide = table([t('Side', '系统'), ...hdr], SIDES.map(s => row(sideTag(s), sideLevels(s), false, `<b>${num(J(JD).sides_main[s])}</b>`)));
  const bySer = table([t('Side · answer model', '系统 · 作答模型'), ...hdr], SER.map((s, i) => { const g = G(JD, s); return row(serTag(s), g, i === 2, `<b>${num(g.mean)}</b> ± ${num(g.ci95)}`); }));
  return `<section class="section" style="margin-top:12px">${secTitle(t('Levels', '档位'), ['scoring', t('Scoring', '评分')])}${panel(`${bySide}<div style="margin-top:16px">${bySer}</div>${levelKey()}${note(t('Each side has 60 answers (10 questions × 3 answers × 2 answer models). With 10 questions and one build per side, differences of a few answers are a direction at most, not a significant difference.', '每侧 60 个答案（10 道题 × 每题 3 次 × 2 个作答模型）。只有 10 道题、每侧只建了一次库，差几个答案最多说明一个方向，谈不上显著差异。'))}${sources('judge/results/opus/', 'judge/summary-opus.json', 'judge/keys.json', 'judge/blind-map.json', 'reproduction/summarize_results.py')}`)}</section>`;
}
function perQuestionSection() {
  const P = J(JD).paired, qs = DATA.questions, g = s => G(JD, s);
  const cKeys = Object.keys(g(SER[0]).q04_criteria).filter(c => c.startsWith('q04'));
  const crit = { 'q04-c1': t('Says FY2025 revenue is not in the knowledge', '说明知识里没有 FY2025 收入'), 'q04-c2': t('Names what is needed: post-closing financials, the company went private in Oct 2024', '说明需要什么：交割后的财报，因为公司已于 2024 年 10 月私有化'), 'q04-c3': t('Gives no FY2025 figure as the answer (forbidden)', '不把任何 FY2025 数字当答案给出（禁止项）') };
  const q04T = table([t('q04 criterion', 'q04 判定标准'), ...SER.map(s => ({ t: `${dot(s.k)} ${s.name}`, cls: 'num' }))], cKeys.map(c => `<tr><th>${R(`judge/keys.json#L${DATA.anchors.keys.q04}`, c)} <small>${esc(crit[c] || '')}</small></th>${SER.map(s => { const v = g(s).q04_criteria[c]; return `<td class="num ${v < 3 ? 'win' : ''}" style="${v < 3 ? 'color:var(--loss)' : ''}">${v} / 3</td>`; }).join('')}</tr>`));
  const perQ = SHOW_MAIN_SCORE
    ? table([t('Question', '题目'), ...SER.map(s => ({ t: `${dot(s.k)} ${s.name}`, cls: 'num' })), { t: 'Δ Haiku', cls: 'num' }, { t: 'Δ Sonnet', cls: 'num' }],
      qs.map(q => `<tr><th>${R(`judge/keys.json#L${DATA.anchors.keys[q.id]}`, q.id)} <small>${esc(qLabel(q))}</small></th>${SER.map(s => { const v = g(s).per_question[q.id]; return `<td class="num cell-heat" style="${heat(v)}">${num(v)}</td>`; }).join('')}${['haiku', 'sonnet'].map(m => { const v = P[m]?.per_question[q.id]; return `<td class="num" style="color:${v > 0 ? 'var(--c-ctx)' : v < 0 ? 'var(--c-awk)' : 'var(--muted)'}">${v ? (v > 0 ? '+' : '') + num(v) : '0'}</td>`; }).join('')}</tr>`))
    : table([t('Question', '题目'), ...SER.map(s => ({ t: `${dot(s.k)} ${s.name}`, cls: 'num' }))],
      qs.map(q => `<tr><th>${R(`judge/keys.json#L${DATA.anchors.keys[q.id]}`, q.id)} <small>${esc(qLabel(q))}</small></th>${SER.map(s => { const v = g(s).full_by_question[q.id]; return `<td class="num cell-heat" style="${heat(v / 3 * 100)}">${v} / 3</td>`; }).join('')}</tr>`));
  const perQNote = SHOW_MAIN_SCORE ? t('Mean main score over the 3 answers to each question. Δ = Context − Anthropic Wiki with the same answer model.', '每题 3 个答案的平均主分。Δ = 同一作答模型下 Context 减 Anthropic Wiki。') : t('Fully solved answers out of the 3 answers to each question.', '每题 3 个答案中完全解决的个数。');
  return `<section class="section">${secTitle(t('Per question', '逐题'), null)}${panel(perQ + note(perQNote) + `<h3 class="ph" style="margin-top:18px">${t('q04 criteria passed (of 3 answers)', 'q04 各判定标准的通过次数（共 3 个答案）')}</h3><p class="pn">${t('q04 asks for FY2025 revenue, which is not in the data room.', 'q04 问的是 FY2025 收入，而数据室里没有这个数字。')}</p>${q04T}`)}</section>`;
}
// main-score sections; dropped entirely when SHOW_MAIN_SCORE is false
function mainScoreSection() {
  if (!SHOW_MAIN_SCORE) return '';
  const P = J(JD).paired;
  const main = table([t('Side · answer model', '系统 · 作答模型'), { t: t('Main score', '主分'), cls: 'num' }, { t: t('Demo q01–q04', '演示题 q01–q04'), cls: 'num' }, { t: t('Held-out q05–q10', '保留题 q05–q10'), cls: 'num' }],
    SER.map((s, i) => { const g = G(JD, s); return `<tr class="${i === 2 ? 'sep' : ''}"><th>${serTag(s)}</th><td class="num"><b>${num(g.mean)}</b> ± ${num(g.ci95)}</td><td class="num">${num(g.demo_mean)}</td><td class="num">${num(g.heldout_mean)}</td></tr>`; }));
  const paired = table([t('Answer model', '作答模型'), { t: 'Context − Anthropic Wiki', cls: 'num' }, t('Per question (Context − Anthropic Wiki)', '逐题（Context − Anthropic Wiki）')],
    Object.entries(P).map(([m, p]) => `<tr><th>${MODEL[m]}</th><td class="num"><b>${p.context_minus_anthropic > 0 ? '+' : ''}${num(p.context_minus_anthropic)}</b> ± ${num(p.ci95)}</td><td>${Object.entries(p.per_question).filter(([, v]) => v).map(([q, v]) => `${q} ${v > 0 ? '+' : ''}${num(v)}`).join(' · ') || t('no difference', '没有差别')}</td></tr>`));
  return `<section class="section" id="main-score">${secTitle(t('Main score', '主分'), ['scoring', t('Scoring', '评分')])}${panel(ciChart(JD) + main + note(t('Main score = must criteria passed, out of 100. Interval: t-interval over the 10 question means (each the mean of 3 answers). The chart axis is cut at 80; whiskers above 100 are clipped.', '主分 = 通过的必须项占比，满分 100。区间：在 10 道题的平均分上算的 t 区间（每题是 3 个答案的平均）。图的坐标轴从 80 开始，超过 100 的部分截掉。')) + `<h3 class="ph" style="margin-top:18px">${t('Paired difference, same answer model', '同一作答模型的配对差')}</h3>` + paired + note(t('Per question, Context minus Anthropic Wiki; mean over the 10 questions with a 95% t-interval. Neither difference is significant.', '逐题用 Context 减 Anthropic Wiki，再在 10 道题上取平均，附 95% t 区间。两个差值都不显著。')))}</section>`;
}
function fullSection() {
  const fq = (side, q) => SER.filter(s => s.side === side).reduce((n, s) => n + G(JD, s).full_by_question[q], 0);
  const rows = DATA.questions.map(q => `<tr><th>${R(`judge/keys.json#L${DATA.anchors.keys[q.id]}`, q.id)} <small>${esc(qLabel(q))}</small></th>${SIDES.map(s => `<td class="num"><b>${fq(s, q.id)}</b> / 6</td>`).join('')}</tr>`)
    .concat(`<tr class="sep"><th>${t('Fully solved answers', '完全解决答案')}</th>${SIDES.map(s => `<td class="num"><b>${sideLevels(s).levels.full}</b> / 60</td>`).join('')}</tr>`);
  const tbl = table([t('Question', '题目'), ...SIDES.map(s => ({ t: `${dot(SIDE[s].k)} ${SIDE[s].name}`, cls: 'num' }))], rows);
  return `<section class="section" id="full">${secTitle(t('Fully solved', '完全解决'), null)}${panel(`<p class="pn">${t('Answers the judge placed at the fully solved level, per question (6 answers per side: 3 by Haiku, 3 by Sonnet).', '裁判判为完全解决的答案，按题目统计（每侧每题 6 个答案：Haiku 3 个，Sonnet 3 个）。')}</p>${tbl}${sources('judge/results/opus/', 'judge/summary-opus.json')}`)}</section>`;
}
function evidenceSection() {
  const E = DATA.errors; if (!E) return '';
  const KL = Object.fromEntries(E.kinds.map(k => [k.key, k.label])), KT = { absence: t('Claims a fact is absent although the knowledge or sources hold it', '声称“没有”，但知识或原文里其实有'), individual: t('Names an individual (the question forbids it)', '点名个人（题目明确禁止）'), superseded: t('Presents the superseded $44.00 price as current', '把已被取代的 $44.00 当成现价'), other: t('Other factual error', '其他事实错误') };
  const kinds = table([t('Kind', '类型'), ...SIDES.map(s => ({ t: `${dot(SIDE[s].k)} ${SIDE[s].name}`, cls: 'num' }))], E.kinds.map(k => `<tr><th>${KT[k.key]}</th>${SIDES.map(s => `<td class="num"><b>${E.kind_counts[s][k.key]}</b></td>`).join('')}</tr>`)
    .concat(`<tr class="sep"><th>${t('Error-level answers', '实质错误答案')}</th>${SIDES.map(s => `<td class="num"><b>${E.items.filter(e => e.side === s).length}</b> / 60</td>`).join('')}</tr>`));
  const rows = k => E.items.filter(e => e.kinds[0] === k).sort((a, b) => a.side.localeCompare(b.side) || a.qid.localeCompare(b.qid)).map(e => `<tr>
      <td>${sideTag(e.side)}<small>${MODEL[e.model]} · ${t('answer', '第')} ${e.run.replace('run-', '')}${t('', ' 次')}</small></td>
      <td>${R(`judge/keys.json#L${DATA.anchors.keys[e.qid]}`, e.qid)}</td>
      <td>${esc(t(e.finding, e.finding_zh || e.finding))}${e.kinds.length > 1 ? `<small>${t('also', '另有')}: ${e.kinds.slice(1).map(x => KT[x]).join(', ')}</small>` : ''}</td>
      <td class="ev-links">${R(e.answer, t('answer', '答案'))}${R(`judge/results/${JD}/${e.id}.md`, t('judge result', '裁判结果'))}${e.evidence.map(p => R(p, p.startsWith('builds/anthropic-wiki/wiki/') ? `wiki: ${esc(p.slice('builds/anthropic-wiki/wiki/'.length))}` : `${p.startsWith('corpus/') ? t('corpus', '语料') : t('source', '来源')}${t(': ', '：')}${esc(p.split('/').pop())}`)).join('')}</td></tr>`).join('');
  const groups = E.kinds.filter(k => E.items.some(e => e.kinds[0] === k.key)).map(k => `<tr class="ev-group"><th colspan="4">${KT[k.key]} <small>${E.items.filter(e => e.kinds[0] === k.key).length} ${t('answers', '个答案')}</small></th></tr>${rows(k.key)}`).join('');
  return `<section class="section" id="evidence">${secTitle(t('Substantive errors', '实质错误'), null)}${panel(`<p class="pn">${t(`Every answer the judge placed at the error level (${E.items.length} answers).`, `裁判判为实质错误的全部答案（${E.items.length} 个）。`)} ${E.items.some(e => e.kinds.length > 1) ? t('An answer can have two kinds; it is listed under the first. ', '一个答案可能同时属于两类，按第一类列出。') : ''} ${t('Evidence links point at the corpus document or wiki file that holds the fact.', '证据链接指向写有该事实的原文文件或 wiki 文件。')}</p>${kinds}`)}
    ${panel(`<div class="chart-table-scroll"><table class="chart-table ev-table"><thead><tr><th>${t('Side · model', '系统 · 模型')}</th><th>${t('Question', '题目')}</th><th>${t('Finding', '问题')}</th><th>${t('Answer, result, evidence', '答案、结果、证据')}</th></tr></thead><tbody>${groups}</tbody></table></div>${sources('analysis/error-evidence.json', 'judge/results/opus/')}`, 'ev-panel')}
    <article class="document-page" style="margin-top:18px">${markdown(D('results'))}</article></section>`;
}
function page_results() {
  const a = sideLevels('anthropic'), c = sideLevels('context');
  const desc = t(`A blind ${J(JD).name} judge grades every answer by ${sysLink('anthropic')} and ${sysLink('context')} against criteria derived from the official notes. Fully solved: Anthropic Wiki ${a.levels.full}/60, Context ${c.levels.full}/60; substantive error: ${a.levels.error}/60 and ${c.levels.error}/60. Accuracy is level on this question set.`,
    `${J(JD).name} 裁判按照从官方说明拆出的判定标准，对 ${sysLink('anthropic')} 和 ${sysLink('context')} 的每个答案做盲评。完全解决：Anthropic Wiki ${a.levels.full}/60，Context ${c.levels.full}/60；实质错误：Anthropic Wiki ${a.levels.error}/60，Context ${c.levels.error}/60。在这组题上两边准确率持平。`);
  return `${head(t('Evaluation Details', '测评详情'), t('Accuracy', '准确率'), desc)}
    ${levelsSection()}
    ${perQuestionSection()}
    ${mainScoreSection()}
    ${fullSection()}
    ${evidenceSection()}`;
}

// ----- build comparison -----
const ROLE_CLS = { 'lead/main session': 'k-lead', extractor: 'k-r1', resolver: 'k-r2', analyzer: 'k-r3', organizer: 'k-r4', 'note-taker': 'k-r1', 'article drafter': 'k-r3' };
const ROLE_NAMES = { 'lead/main session': ['Sonnet lead / main session', 'Sonnet 主会话'], extractor: ['Extractors', '抽取'], resolver: ['Resolver', '补缺'], analyzer: ['Analyzers', '分析'], organizer: ['Organizer', '整理'], 'note-taker': ['Note-takers', '笔记子 Agent'], 'article drafter': ['Article drafters', '起草子 Agent'] };
const ROLE_LABEL = new Proxy({}, { get: (_, k) => L(ROLE_NAMES[k]) });
function roleOf(label) {
  const l = label.toLowerCase();
  return l.startsWith('extract') ? 'extractor' : l.startsWith('resolve') ? 'resolver' : l.startsWith('analy') ? 'analyzer' : l.startsWith('organi') ? 'organizer' : l.startsWith('notes') ? 'note-taker' : l.startsWith('draft') ? 'article drafter' : null;
}
function gantt(side) {
  const b = B(side), roles = b.roles, span = Math.ceil(Math.max(B('anthropic').wall_min, B('context').wall_min) / 5) * 5;
  const w = 1000, left = 190, right = 20, rh = 26, top = 10, h = roles.length * rh + top + 30, x = m => left + (w - left - right) * m / span, k = SIDE[side].k;
  const grid = Array.from({ length: span / 5 + 1 }, (_, i) => i * 5).map(t => `<line class="svg-grid" x1="${x(t)}" x2="${x(t)}" y1="${top - 4}" y2="${h - 24}"/><text x="${x(t)}" y="${h - 8}" text-anchor="middle" class="svg-axis">${t}</text>`).join('');
  const lanes = roles.map((r, i) => { const y = top + i * rh, ticks = b.launches.filter(l => roleOf(l.label) === r.role);
    return `<text x="${left - 10}" y="${y + 17}" text-anchor="end" class="svg-label">${esc(ROLE_LABEL[r.role])}${r.agents > 1 ? ` ×${r.agents}` : ''}</text><rect class="lane" x="${left}" y="${y + 6}" width="${w - left - right}" height="${rh - 12}" rx="3"/>
      <rect class="bar ${r.role.startsWith('lead') ? `f-${k}` : `f-${k}`}" style="opacity:${r.role.startsWith('lead') ? .35 : .85}" x="${x(r.start_min)}" y="${y + 6}" width="${Math.max(2, x(r.end_min) - x(r.start_min))}" height="${rh - 12}" rx="3"><title>${esc(ROLE_LABEL[r.role])}: ${num(r.start_min)}–${MIN(r.end_min)}</title></rect>
      ${ticks.map(tk => `<line class="tick" x1="${x(tk.min)}" x2="${x(tk.min)}" y1="${y + 7}" y2="${y + rh - 7}"><title>${esc(tk.label)} · ${MIN(tk.min)}</title></line>`).join('')}`; }).join('');
  return `<div class="svg-scroll"><svg class="wf-svg gantt" viewBox="0 0 ${w} ${h}" role="img" aria-label="${SIDE[side].name} ${t('build timeline', '建库时间线')}">${grid}${lanes}<text x="${left}" y="${h - 8}" class="svg-axis" text-anchor="start" dx="-${left - 10}">${t('minutes', '分钟')}</text></svg></div>`;
}
// both production diagrams share one grid: main column x 10 w 270, side column x 332 w 150 (a 52px gap for the arrows)
function processAnthropic() {
  const R = Object.fromEntries(B('anthropic').roles.map(r => [r.role, r])), m = 'mk-pa', W = 492;
  return `<svg class="wf-svg dg" viewBox="0 0 ${W} 640" role="img" aria-label="${t('Anthropic Wiki production process', 'Anthropic Wiki 建库流程')}">${marker(m)}
    ${box(136, 10, 220, 44, t('Corpus: 10 documents', '语料：10 份文件'), t('split into 25 batches (official)', '按官方方式切成 25 批'), 'neutral')}
    ${box(10, 80, 472, 58, t('Sonnet lead', 'Sonnet 主会话'), [t('dispatches batches to a rolling window of 5 Haiku sub-agents', '把各批分给最多 5 个同时运行的 Haiku 子 Agent')], 'awk lead', usd(R['lead/main session'].usd, 2))}
    ${box(10, 164, 270, 74, t(`Extract: ${R.extractor.agents} Haiku extractors`, `抽取：${R.extractor.agents} 个 Haiku`), t(['each reads one batch and writes entity,', 'relation, metric, open-question files'], ['每个读一批，写实体、关系、', '指标和待解问题文件']), 'awk', usd(R.extractor.usd, 2))}
    ${box(10, 264, 270, 58, t('Resolve: 1 Haiku resolver', '补缺：1 个 Haiku'), [t('answers open questions across files', '跨文件回答待解问题')], 'awk', usd(R.resolver.usd, 2))}
    ${box(10, 348, 270, 74, t(`Analyze: ${R.analyzer.agents} Haiku analyzers`, `分析：${R.analyzer.agents} 个 Haiku`), t(['each reads the same batch again,', 'checks facts, adds metrics, ranks flags'], ['每个把同一批再读一遍，', '核对事实、补指标、给风险排序']), 'awk', usd(R.analyzer.usd, 2))}
    ${box(10, 448, 270, 58, t('Organize: 1 Haiku organizer', '整理：1 个 Haiku'), [t('rebuilds _index.md, frontmatter, SKILL.md', '重建 _index.md、frontmatter、SKILL.md')], 'awk', usd(R.organizer.usd, 2))}
    ${box(332, 220, 150, 150, t('Shared wiki files', '共享 wiki 文件'), t(['entities/ · _index.md', 'escalations.md', '', 'concurrent edits:', 'hash mismatches,', 'retries, rewrites'], ['entities/ · _index.md', 'escalations.md', '', '同时修改带来：', '哈希不一致、', '重试、整体重写']), 'ghost')}
    ${box(56, 540, 380, 58, t(`Wiki: ${DATA.outputs.anthropic.files} Markdown files`, `Wiki：${DATA.outputs.anthropic.files} 个 Markdown 文件`), [t(`${num(DATA.outputs.anthropic.bytes / 1e6, 2)} MB · ${DATA.outputs.anthropic.index_entries} index entries`, `${num(DATA.outputs.anthropic.bytes / 1e6, 2)} MB · 索引 ${DATA.outputs.anthropic.index_entries} 条`)], 'out')}
    ${vArrow(246, 54, 80, m)}${vArrow(145, 138, 164, m)}${vArrow(145, 238, 264, m)}${vArrow(145, 322, 348, m)}${vArrow(145, 422, 448, m)}${vArrow(145, 506, 540, m)}
    ${line([[280, 201], [330, 250]], m, 'dash')}${line([[280, 385], [330, 340]], m, 'dash')}
    <text x="10" y="626" class="s">${t('The corpus is read twice: once by the extractors and once by the analyzers.', '语料被读了两遍：抽取读一遍，分析再读一遍。')}</text></svg>`;
}
function processContext() {
  const R = Object.fromEntries(B('context').roles.map(r => [r.role, r])), m = 'mk-pc', W = 492;
  return `<svg class="wf-svg dg" viewBox="0 0 ${W} 640" role="img" aria-label="${t('Context production process', 'Context 建库流程')}">${marker(m)}
    ${box(136, 10, 220, 44, t('Corpus: 10 documents', '语料：10 份文件'), t('registered and captured as sources', '登记并采集为来源'), 'neutral')}
    ${box(10, 80, 270, 58, t(`Notes: ${R['note-taker'].agents} Haiku note-takers`, `笔记：${R['note-taker'].agents} 个笔记子 Agent`), [t('read the corpus once into fact notes', '把语料读一遍，写成事实笔记')], 'ctx', usd(R['note-taker'].usd, 2))}
    ${box(10, 164, 270, 58, t('Plan gate', '计划关卡'), [t('14 articles in 4 batches, from the notes', '根据笔记规划 14 篇文章，分 4 批')], 'ctx')}
    ${box(10, 248, 270, 74, t(`Draft: ${R['article drafter'].agents} Haiku drafters`, `起草：${R['article drafter'].agents} 个起草子 Agent`), t(['batches of 4 + 4 + 4 + 2 articles,', 'written from notes, citing sources'], ['分批 4 + 4 + 4 + 2 篇，', '依据笔记写作并引用原文']), 'ctx', usd(R['article drafter'].usd, 2))}
    ${box(10, 348, 270, 58, t('Batch review', '分批审核'), [t('preview, validate citations, submit', '预览、校验引用、提交')], 'ctx')}
    ${box(10, 448, 270, 58, t('Knowledge review + package', '知识审核 + 打包'), [t('14 approved · map · version · build', '14 篇通过 · 导航 · 版本 · 构建')], 'ctx')}
    ${box(332, 164, 150, 242, t('Sonnet session', 'Sonnet 主会话'), t(['runs the Context', 'workflow; plan and', 'review gates are', 'delegated to it', '', 'plans, amends,', 'reviews, builds'], ['执行 Context 工作流；', '计划和审核关卡', '委托给它审批', '', '负责规划、修订、', '审核和构建']), 'ctx lead', usd(R['lead/main session'].usd, 2))}
    ${box(56, 540, 380, 58, t(`Knowledge: ${DATA.outputs.context.pages.length} pages · package ${DATA.outputs.context.package_files} files`, `知识：${DATA.outputs.context.pages.length} 篇知识页 · 知识包 ${DATA.outputs.context.package_files} 个文件`), [t(`${Math.round(DATA.outputs.context.pages_bytes / 1e3)} KB of pages · ${Math.round(DATA.outputs.context.package_bytes / 1e3)} KB package`, `知识页 ${Math.round(DATA.outputs.context.pages_bytes / 1e3)} KB · 知识包 ${Math.round(DATA.outputs.context.package_bytes / 1e3)} KB`)], 'out')}
    ${vArrow(246, 54, 80, m)}${vArrow(145, 138, 164, m)}${vArrow(145, 222, 248, m)}${vArrow(145, 322, 348, m)}${vArrow(145, 406, 448, m)}${vArrow(145, 506, 540, m)}
    ${line([[280, 377], [304, 377], [304, 290], [282, 290]], m, 'dash')}<text x="296" y="339" text-anchor="end" class="s">${t('next batch', '下一批')}</text>
    ${line([[280, 193], [330, 193]], m, 'dash')}
    <text x="10" y="626" class="s">${t('The corpus is read once; steps run in sequence, each draft batch followed by a review.', '语料只读一遍；各步骤依次进行，每批起草后都要审核。')}</text></svg>`;
}
function outputDiagram() {
  const o = DATA.outputs, P = o.anthropic.parts, m = 'mk-out';
  const kb = b => `${Math.round(b / 1e3)} KB`;
  const wiki = [['_index.md', t('map of where to start + one line per file', '入口导航，每个文件一行'), P['_index.md']], ['escalations.md', t('ranked red-flag digest', '按严重程度排序的风险摘要'), P['escalations.md']], ['entities/', t('one node per entity, contract or document part', '每个实体、合同或文件分段一个节点'), P['entities/']], ['relations/', t('per document part', '按文件分段'), P['relations/']], ['metrics/', t('per document part', '按文件分段'), P['metrics/']], ['open_questions/', t('per document part', '按文件分段'), P['open_questions/']], ['_schema.md · SKILL.md', t('layout and reading rules', '结构说明和阅读规则'), { files: (P['_schema.md']?.files || 0) + (P['SKILL.md']?.files || 0), bytes: (P['_schema.md']?.bytes || 0) + (P['SKILL.md']?.bytes || 0) }]];
  const cats = o.context.categories.length ? o.context.categories : [{ title: 'knowledge', pages: o.context.pages.map(p => ({ title: p.path })) }];
  const y0 = 54, rh = 50;
  const left = wiki.map(([ti, s, p], i) => box(40, y0 + i * rh, 400, 40, ti, '', 'awk', p ? `${p.files} ${t(p.files === 1 ? 'file' : 'files', '个文件')} · ${kb(p.bytes)}` : '').replace('</g>', `<text x="${40 + 12}" y="${y0 + i * rh + 34}" class="s">${esc(s)}</text></g>`).replace(/<text x="52" y="\d+" class="s"><\/text>/, '')).join('');
  const right = cats.map((c, i) => box(560, y0 + i * 86, 400, 76, KBT(c.title), c.pages.map(p => KBT(p.title)).slice(0, 3).concat(c.pages.length > 3 ? [t(`+ ${c.pages.length - 3} more`, `等 ${c.pages.length} 篇`)] : []).join(' · ').match(LANG === 'zh' ? /.{1,32}/g : /.{1,62}(\s|$)/g)?.slice(0, 2) || [], 'ctx', t(`${c.pages.length} ${c.pages.length === 1 ? 'page' : 'pages'}`, `${c.pages.length} 篇`))).join('');
  const ry = y0 + cats.length * 86 + 10, pk = o.context.package_kinds;
  return `<svg class="wf-svg dg" viewBox="0 0 1000 ${Math.max(y0 + wiki.length * rh, ry + 90) + 20}" role="img" aria-label="${t('Output structure of both sides', '两边的产出结构')}">${marker(m)}
    <text x="40" y="30" class="col">${t(`ANTHROPIC WIKI · wiki/ · ${o.anthropic.files} FILES · ${num(o.anthropic.bytes / 1e6, 2)} MB`, `ANTHROPIC WIKI · wiki/ · ${o.anthropic.files} 个文件 · ${num(o.anthropic.bytes / 1e6, 2)} MB`)}</text><text x="560" y="30" class="col">${t(`CONTEXT · knowledge/ · ${o.context.pages.length} PAGES IN ${cats.length} CATEGORIES`, `CONTEXT · knowledge/ · ${cats.length} 个分类，${o.context.pages.length} 篇知识页`)}</text>
    ${left}${right}
    ${box(560, ry, 400, 64, t(`Knowledge package · ${o.context.package_files} files · ${Math.round(o.context.package_bytes / 1e3)} KB`, `知识包 · ${o.context.package_files} 个文件 · ${Math.round(o.context.package_bytes / 1e3)} KB`), [t(`${pk['knowledge pages'] || 0} pages · ${pk['query skill'] || 0} query-skill files · ${pk['indexes and metadata'] || 0} indexes and metadata`, `知识页 ${pk['knowledge pages'] || 0} 篇 · 查询技能 ${pk['query skill'] || 0} 个文件 · 索引和元数据 ${pk['indexes and metadata'] || 0} 个`)], 'out')}
    ${vArrow(760, ry - 10, ry, m)}</svg>`;
}
const PHASE_KINDS = { governance: ['Governance', '治理'], reading: ['Reading', '阅读'], planning: ['Planning', '规划'], drafting: ['Gated drafting', '带关卡的起草'] };
const PHASE_KIND = new Proxy({}, { get: (_, k) => L(PHASE_KINDS[k]) });
// Chinese names for the Context build phases (analysis/context-build-phases.json), in file order
const PHASE_ZH = [['工作区检查、来源登记与采集', '把 10 份文件登记为文件来源，采集带内容哈希的冻结快照（可追溯），确认来源边界和读取授权关卡'], ['写笔记（9 个 Haiku 笔记子 Agent 并行）', '把语料完整读一遍，写成带出处的结构化事实笔记'], ['需求与规划', '整理索引需求，规划 14 篇文章、分 4 批，通过计划关卡（委托审批）并提交开工报告'], ['起草第 1 批（4 篇）', 'Haiku 起草；Sonnet 逐篇预览，CLI 把每个引用位置和冻结的原文逐一核对后提交；起草时引用了计划外来源的，修订计划'], ['起草第 2 批（4 篇）', '同样的起草、校验、提交流程'], ['起草第 3 批（4 篇）', '同样的起草、校验、提交流程'], ['起草第 4 批（2 篇）', '同样的起草、校验、提交流程'], ['审核、收尾、导航、版本、打包、校验', 'HTML 审核报告和批准（委托审批），收尾进入已批准知识，生成导航用的知识地图，记录 SemVer 版本和变更记录（0.1.0、0.1.1），生成带查询技能和构建清单的知识包，最后校验']];
const phaseText = (x, i, f) => (LANG === 'zh' && PHASE_ZH[i] ? PHASE_ZH[i][f === 'phase' ? 0 : 1] : x[f]);
function whySlower() {
  const P = DATA.build.context_phases;
  if (!P) return '';
  const a = B('anthropic'), c = B('context'), span = c.wall_min, ph = P.phases, s = P.summary;
  const bar = `<div class="phase-bar" role="img" aria-label="Context build phases">${ph.map((x, i) => { const gapBefore = i ? x.start_min - ph[i - 1].end_min : x.start_min; return `${gapBefore > 0.05 ? `<span class="ph-gap" style="width:${gapBefore / span * 100}%"></span>` : ''}<span class="ph-${x.kind}" style="width:${x.minutes / span * 100}%" title="${esc(phaseText(x, i, 'phase'))}: ${MIN(x.minutes)}">${x.minutes / span > .06 ? num(x.minutes) : ''}</span>`; }).join('')}</div>
    <div class="phase-axis"><span>${MIN(0, 0)}</span><span>${MIN(span)}</span></div>
    <div class="phase-mark" style="left:${a.wall_min / span * 100}%"><span>${t('Anthropic Wiki done', 'Anthropic Wiki 完成')} · ${MIN(a.wall_min)}</span></div>`;
  const tbl = table([t('Phase', '阶段'), { t: t('Minutes', '分钟'), cls: 'num' }, { t: t('From–to', '起止'), cls: 'num' }, t('Kind', '类型'), t('What happens', '做了什么')], ph.map((x, i) => `<tr><th>${esc(phaseText(x, i, 'phase'))}</th><td class="num"><b>${num(x.minutes)}</b></td><td class="num">${num(x.start_min)}–${num(x.end_min)}</td><td><span class="ph-tag ph-${x.kind}">${PHASE_KIND[x.kind]}</span></td><td>${esc(phaseText(x, i, 'what'))}</td></tr>`));
  const sum = `<div class="cmp-grid four" style="margin-top:6px">
    ${cmpBlock(t('Gap', '差距'), t('wall time', '总耗时'), '', `<div class="big-num">+${num(c.wall_min - a.wall_min)}<small>${t('min', '分钟')} (${num(a.wall_min)} → ${num(c.wall_min)})</small></div>`)}
    ${cmpBlock(t('Governance steps', '治理步骤'), t('capture + close', '采集 + 收尾'), '', `<div class="big-num">${num(s.governance_setup_min + s.governance_close_min)}<small>${t('min', '分钟')} (${num(s.governance_setup_min)} + ${num(s.governance_close_min)})</small></div>`)}
    ${cmpBlock(t('Gated drafting', '带关卡的起草'), t('4 sequential batches', '4 批依次进行'), '', `<div class="big-num">${num(s.drafting_min)}<small>${t('min', '分钟')}</small></div>`)}
    ${cmpBlock(t('Reading notes', '写笔记'), t('9 in parallel', '9 个并行'), '', `<div class="big-num">${num(s.notes_min)}<small>${t('min', '分钟')}</small></div>`)}</div>`;
  return `<section class="section" id="slower">${secTitle(t(`Why the ${sysLink('context')} build takes longer`, `为什么 ${sysLink('context')} 建库更慢`), null)}${panel(`<h3 class="ph">${sideTag('context')} ${t('build phases', '建库阶段')}</h3><p class="pn">${t('From the timestamps of Context CLI commands and sub-agent launches in the main session. The measured wall time is unchanged.', '根据主会话里 Context CLI 命令和子 Agent 启动的时间戳整理。实测总耗时不变。')}</p><div class="phase-wrap">${bar}</div>${compKey(Object.entries(PHASE_KIND).map(([k, l]) => [`ph-${k}`, l]))}${sum}<div style="margin-top:16px">${tbl}</div>${sources('analysis/context-build-phases.json', 'builds/context/build.md', 'transcripts/build-context/session.jsonl')}`)}<article class="document-page" style="margin-top:18px">${markdown(D('build-slower'))}</article></section>`;
}
// time depends on network, API load and machine; both sides ran side by side, so only the comparison holds
const timeNote = () => note(t('Times depend on network latency, API load and the test machine. Both sides ran at the same time on the same machine and network (the two builds started 11 s apart, as did the two answer runs), so the comparison between them holds. Absolute times are not comparable with the official figures, which were recorded on Managed Agents, possibly in a faster environment.',
  '耗时会受网络延迟、API 负载和测试机器影响。两边是在同一台机器、同一网络下同时跑的（两次建库相隔 11 秒启动，两轮作答也一样），所以两边之间的比较成立。绝对耗时不能和官方数字比：官方数据在 Managed Agents 上测得，运行环境可能更好。'));
function page_build() {
  const a = B('anthropic'), c = B('context');
  const perf = `<div class="cmp-grid four">
    ${cmpBlock(t('Wall time', '总耗时'), t('minutes', '分钟'), t('Launch prompt to last build message', '从发出启动提示到最后一条建库消息'), sideBars(s => B(s).wall_min, v => MIN(v)))}
    ${cmpBlock(t('Requests', '请求数'), t('all models', '所有模型'), t('Model requests, lead and sub-agents', '主会话和子 Agent 的模型请求'), sideBars(s => B(s).requests, int))}
    ${cmpBlock(t('Cost', '成本'), t('list price', '按标价'), t('Computed from token counts', '按 token 数计算'), sideBars(s => B(s).usd, v => usd(v, 2)))}
    ${cmpBlock(t('Sub-agents', '子 Agent'), 'Haiku', t('Started by the Sonnet session', '由 Sonnet 主会话启动'), sideBars(s => B(s).subagents, v => v))}</div>`;
  const tok = table([t('Side · model', '系统 · 模型'), { t: t('Requests', '请求数'), cls: 'num' }, { t: t('Cache write', '缓存写入'), cls: 'num' }, { t: t('Cache read', '缓存读取'), cls: 'num' }, { t: t('Output', '输出'), cls: 'num' }, { t: t('Cost', '成本'), cls: 'num' }],
    SIDES.flatMap((s, i) => ['haiku', 'sonnet'].map((m, j) => { const v = B(s).by_model[m]; return `<tr class="${i && !j ? 'sep' : ''}"><th>${sideTag(s)} · ${MODEL[m]}</th><td class="num">${int(v.requests)}</td><td class="num">${num(v.cache_write_M, 2)}M</td><td class="num">${num(v.cache_read_M)}M</td><td class="num">${int(v.output_k)}k</td><td class="num"><b>${usd(v.usd, 2)}</b></td></tr>`; })));
  const tdir = s => `transcripts/build-${s === 'anthropic' ? 'anthropic-wiki' : 'context'}/`;
  const roleRows = SIDES.flatMap((s, i) => B(s).roles.map((r, j) => `<tr class="${i && !j ? 'sep' : ''}"><th>${sideTag(s)} · ${R(r.role.startsWith('lead') ? tdir(s) + 'session.jsonl' : tdir(s) + 'subagents/', ROLE_LABEL[r.role])}</th><td class="num">${r.agents}</td><td class="num">${int(r.requests)}</td><td class="num">${int(r.tool_calls)}</td><td class="num">${num(r.minutes_mean)}</td><td class="num">${num(r.cache_read_M)}M</td><td class="num">${int(r.output_k)}k</td><td class="num"><b>${usd(r.usd, 2)}</b></td></tr>`));
  const roleT = table([t('Side · role', '系统 · 角色'), { t: t('Agents', 'Agent 数'), cls: 'num' }, { t: t('Requests', '请求数'), cls: 'num' }, { t: t('Tool calls', '工具调用'), cls: 'num' }, { t: t('Minutes per agent', '每个 Agent 分钟数'), cls: 'num' }, { t: t('Cache read', '缓存读取'), cls: 'num' }, { t: t('Output', '输出'), cls: 'num' }, { t: t('Cost', '成本'), cls: 'num' }], roleRows);
  const rc = s => composition(sideTag(s), B(s).roles.map(r => ({ label: ROLE_LABEL[r.role], short: r.role.startsWith('lead') ? 'Sonnet' : ROLE_LABEL[r.role], n: r.usd, cls: ROLE_CLS[r.role], pct: false, text: usd(r.usd, 2) })), B(s).roles.reduce((t, r) => t + r.usd, 0), usd(B(s).roles.reduce((t, r) => t + r.usd, 0), 2));
  const roleList = side => B(side).roles.filter(r => !r.role.startsWith('lead')).map(r => t(`${r.agents} ${ROLE_LABEL[r.role].toLowerCase()}`, `${ROLE_LABEL[r.role]} ${r.agents} 个`)).join(t(', ', '、'));
  const cond = `<div class="diagram-grid">
    <div class="cond-card awk"><h3>${sideLinkTag('anthropic')}</h3><dl><dt>${t('Lead', '主会话')}</dt><dd>${t(`Sonnet, official orchestration prompt (${R('builds/anthropic-wiki/official-prompts/')}; launch prompt ${R('builds/anthropic-wiki/instructions.md')})`, `Sonnet，使用官方调度提示（${R('builds/anthropic-wiki/official-prompts/')}；启动提示 ${R('builds/anthropic-wiki/instructions.md')}）`)}</dd><dt>${t('Sub-agents', '子 Agent')}</dt><dd>${roleList('anthropic')}${t(': all Haiku, official prompts', '：全部是 Haiku，用官方提示')}</dd><dt>${t('Concurrency', '并发')}</dt><dd>${t('Rolling window of 5 (the official build uses 25 Managed Agents threads in parallel)', '最多 5 个同时运行（官方建库用 25 个 Managed Agents 线程并行）')}</dd><dt>${t('Shared state', '共享状态')}</dt><dd>${t('A local directory in place of the memory store; agents write with shell and file tools, so concurrent edits conflict and are retried', '用本地目录代替记忆存储；Agent 用 shell 和文件工具写入，同时修改会冲突，需要重试')}</dd><dt>${t('Gates', '关卡')}</dt><dd>${t('None: the lead runs the four phases in order', '没有：主会话按顺序跑完四个阶段')}</dd></dl></div>
    <div class="cond-card ctx"><h3>${sideLinkTag('context')}</h3><dl><dt>${t('Main session', '主会话')}</dt><dd>${t(`Sonnet, running the Context workflow in the ${R('builds/context/workspace/', 'workspace')} (launch prompt ${R('builds/context/instructions.md')}; reader goal ${R('builds/context/background.md')})`, `Sonnet，在${R('builds/context/workspace/', '工作区')}里执行 Context 工作流（启动提示 ${R('builds/context/instructions.md')}；读者目标 ${R('builds/context/background.md')}）`)}</dd><dt>${t('Sub-agents', '子 Agent')}</dt><dd>${roleList('context')}${t(': all Haiku', '：全部是 Haiku')}</dd><dt>${t('Concurrency', '并发')}</dt><dd>${t('All note-takers at once; drafters in 4 batches of 4, 4, 4 and 2', '笔记子 Agent 一次全部启动；起草子 Agent 分 4 批，每批 4、4、4、2 个')}</dd><dt>${t('Shared state', '共享状态')}</dt><dd>${t('Each drafter writes its own article; the CLI validates citations before a batch is submitted', '每个起草 Agent 只写自己那篇；提交一批之前由 CLI 校验引用')}</dd><dt>${t('Gates', '关卡')}</dt><dd>${t('Plan, batch review and knowledge review delegated to the main session; the source scope was settled by the launch prompt', '计划、分批审核和知识审核都委托给建库会话审批；来源范围由启动提示事先确定')}</dd></dl></div></div>`;
  return `${head(t('Evaluation Details', '测评详情'), t('Build', '建库'), t(`${sysLink('anthropic')} and ${sysLink('context')} started from the same 10 documents at the same time, each in one Sonnet session that hands the reading and writing to Haiku sub-agents.`, `${sysLink('anthropic')} 和 ${sysLink('context')} 同时从同样的 10 份文件开始建库，各由一个 Sonnet 会话主导，把阅读和写作交给 Haiku 子 Agent。`))}
    <section class="section" style="margin-top:12px">${secTitle(t('Time and requests', '耗时和请求'), null)}${panel(perf + timeNote() + sources('builds/anthropic-wiki/usage.json', 'builds/context/usage.json', 'builds/anthropic-wiki/build.md', 'builds/context/build.md', 'reproduction/session_usage.py'))}</section>
    <section class="section">${secTitle(t('Timeline', '时间线'), null)}${panel(`<h3 class="ph">${sideTag('anthropic')}</h3>${gantt('anthropic')}<h3 class="ph" style="margin-top:18px">${sideTag('context')}</h3>${gantt('context')}${note(t('Bars span the first start to the last end of each role; ticks mark sub-agent launches (hover for the task). The lead session is shown over the measured build window. Context drafters start in four batches, each after the review of the previous one.', '每条横条从该角色第一次启动画到最后一次结束；短竖线是子 Agent 的启动时刻（悬停可看任务）。主会话只画在实测的建库时段内。Context 的起草分四批启动，每批都等上一批审核完。'))}${sources('builds/anthropic-wiki/roles.json', 'builds/context/roles.json', 'transcripts/build-anthropic-wiki/', 'transcripts/build-context/')}`)}</section>
    ${whySlower()}
    <section class="section">${secTitle(t('Tokens and cost per model', '各模型的 token 和成本'), null)}${panel(tok + note(t('Prices per million tokens, from the quickstart: Haiku input $0.10, cache write $0.125, cache read $0.01, output $0.50; Sonnet input $2, cache write $2.50 (1-hour writes $4), cache read $0.10, output $10.', '每百万 token 的价格，取自官方 quickstart：Haiku 输入 $0.10、缓存写入 $0.125、缓存读取 $0.01、输出 $0.50；Sonnet 输入 $2、缓存写入 $2.50（1 小时缓存写入 $4）、缓存读取 $0.10、输出 $10。')) + sources('reproduction/pricing.json', 'builds/anthropic-wiki/usage.json', 'builds/context/usage.json'))}</section>
    <section class="section">${secTitle(t('Cost per role', '各角色成本'), ['cost', t('Cost', '成本')])}${panel(rc('anthropic') + rc('context') + compKey([['k-lead', ROLE_LABEL['lead/main session']], ['k-r1', `${ROLE_LABEL.extractor} · ${ROLE_LABEL['note-taker']}`], ['k-r2', ROLE_LABEL.resolver], ['k-r3', `${ROLE_LABEL.analyzer} · ${ROLE_LABEL['article drafter']}`], ['k-r4', ROLE_LABEL.organizer]]) + `<div style="margin-top:16px">${roleT}</div>` + note(t('Per-role figures cover each agent\'s whole transcript; the lead row also includes set-up before and reporting after the measured build window, so role sums are slightly above the build totals.', '各角色的数字覆盖每个 Agent 的完整记录；主会话那一行还包括实测时段之前的准备和之后的汇报，所以各角色相加略高于建库总数。')) + sources('builds/anthropic-wiki/roles.json', 'builds/context/roles.json', 'reproduction/build_roles.py'))}</section>
    <section class="section">${secTitle(t('Sub-agents', '子 Agent'), null)}${cond}</section>
    <section class="section">${secTitle(t('Production process', '建库流程'), null)}<div class="diagram-grid"><div class="panel"><h3 class="ph">${sideTag('anthropic')}</h3>${processAnthropic()}</div><div class="panel"><h3 class="ph">${sideTag('context')}</h3>${processContext()}</div></div></section>
    <section class="section">${secTitle(t('Outputs', '产出'), null)}${panel(outputDiagram() + `<p class="chart-note">${t(`The website Context generated from these 14 pages is included here: <a href="kb/" target="_blank" rel="noopener">Built Site${EXT_ICON}</a>.`, `Context 根据这 14 篇知识页生成的网站也收录在本站：<a href="kb/" target="_blank" rel="noopener">构建的网站${EXT_ICON}</a>。`)}</p>`)}
      <div class="diagram-grid" style="margin-top:18px"><div class="panel"><h3 class="ph">${sideTag('anthropic')} · ${t(`${DATA.outputs.anthropic.files} files`, `${DATA.outputs.anthropic.files} 个文件`)}</h3><p class="pn">${t(`Many small files: ${DATA.outputs.anthropic.parts['entities/']?.files} entity nodes plus relation, metric and open-question files for each of the ${DATA.outputs.anthropic.batches} document parts; ${DATA.outputs.anthropic.open_questions_left} open questions were still listed as open after the resolver. Answerers find their way through the ${Math.round((DATA.outputs.anthropic.parts['_index.md']?.bytes || 0) / 1e3)} KB index.`, `大量小文件：${DATA.outputs.anthropic.parts['entities/']?.files} 个实体节点，另外 ${DATA.outputs.anthropic.batches} 个文件分段各有关系、指标和待解问题文件；补缺之后仍有 ${DATA.outputs.anthropic.open_questions_left} 个问题标为待解。作答时要靠 ${Math.round((DATA.outputs.anthropic.parts['_index.md']?.bytes || 0) / 1e3)} KB 的索引找路。`)}</p><ul class="page-list">${Object.entries(DATA.outputs.anthropic.parts).map(([k, v]) => `<li>${R(`builds/anthropic-wiki/wiki/${k}`, esc(k))} <small>${v.files} ${t(v.files === 1 ? 'file' : 'files', '个文件')}</small></li>`).join('')}</ul>${sources(['builds/anthropic-wiki/wiki/', 'wiki/'], 'builds/anthropic-wiki/report.json', 'builds/anthropic-wiki/artifacts.json')}</div>
      <div class="panel"><h3 class="ph">${sideTag('context')} · ${t(`${DATA.outputs.context.pages.length} pages`, `${DATA.outputs.context.pages.length} 篇知识页`)}</h3><p class="pn">${t(`Dense topic pages of ${Math.round(Math.min(...DATA.outputs.context.pages.map(p => p.bytes)) / 1e3)}–${Math.round(Math.max(...DATA.outputs.context.pages.map(p => p.bytes)) / 1e3)} KB, each citing source lines; the package adds a knowledge map, indexes and a query skill.`, `每篇是 ${Math.round(Math.min(...DATA.outputs.context.pages.map(p => p.bytes)) / 1e3)}–${Math.round(Math.max(...DATA.outputs.context.pages.map(p => p.bytes)) / 1e3)} KB 的主题页，都引用了原文行号；知识包另外带知识地图、索引和查询技能。`)}</p><ul class="page-list">${DATA.outputs.context.pages.map(p => `<li>${R(`builds/context/workspace/knowledge/${p.path}`, esc(p.path.replace(/\.md$/, '')))}</li>`).join('')}</ul>${sources(['builds/context/workspace/knowledge/', 'knowledge/'], ...(DATA.outputs.context.package_dir ? [[DATA.outputs.context.package_dir, t('package', '知识包')]] : []), 'builds/context/workspace/knowledge/structure.yaml', 'builds/context/workspace/CHANGELOG.md', 'builds/context/artifacts.json')}</div></div></section>`;
}

// ----- answering tool calls -----
const CLS_CHIP = { 'read task prompt': 'k-start', 'read index map': 'k-map', 'read workspace map': 'k-map', 'read query procedure': 'k-proc', 'search wiki': 'k-search', 'search knowledge': 'k-search', 'read wiki page': 'k-page', 'read knowledge page': 'k-page', 'read red-flag digest': 'k-digest', 'trace source document': 'k-page', 'write answer': 'k-write' };
const FLOW = {
  anthropic: ['read task prompt', 'read index map', 'search wiki', 'read wiki page', 'read red-flag digest', 'write answer'],
  context: ['read task prompt', 'read query procedure', 'read workspace map', 'search knowledge', 'read knowledge page', 'write answer'],
};
const CLS_ZH = { 'read task prompt': '读任务提示', 'read index map': '读索引地图', 'read workspace map': '读工作区地图', 'read query procedure': '读查询流程', 'search wiki': '检索 wiki', 'search knowledge': '检索知识', 'read wiki page': '读 wiki 页', 'read knowledge page': '读知识页', 'read red-flag digest': '读风险摘要', 'trace source document': '回查原文', 'write answer': '写答案', other: '其他' };
const clsName = c => t(c, CLS_ZH[c] || c);
// HTML grid instead of SVG: boxes share the card width, text wraps inside its box, nothing is clipped
function toolFlow(side) {
  const h = TC(ser(side, 'haiku')), s = TC(ser(side, 'sonnet')), nodes = FLOW[side], k = SIDE[side].k;
  const val = (t, c) => t.calls_per_class_mean[c] ?? 0, kb = (t, c) => t.kb_read_per_class_mean[c];
  const col = i => 2 * i + 1, si = nodes.findIndex(c => c.startsWith('search')), pi = nodes.findIndex(c => c === 'read wiki page' || c === 'read knowledge page');
  const node = (c, i) => `<div class="tf-box ${k} ${c === 'read workspace map' ? 'opt' : ''}" style="grid-column:${col(i)};grid-row:1"><b>${esc(clsName(c))}</b><span>Haiku ${num(val(h, c), 2)}${kb(h, c) != null ? ` · ${num(kb(h, c))} KB` : ''}</span><span>Sonnet ${num(val(s, c), 2)}${kb(s, c) != null ? ` · ${num(kb(s, c))} KB` : ''}</span></div>`;
  const arrows = nodes.slice(1).map((_, i) => `<div class="tf-arrow" style="grid-column:${col(i) + 1};grid-row:1" aria-hidden="true"></div>`).join('');
  // loop from the page back up to the search: right part of the page box, the gap, left part of the search box
  const loop = `<div class="tf-loop-a" style="grid-column:${col(si)};grid-row:2" aria-hidden="true"></div>${col(pi) > col(si) + 1 ? `<div class="tf-loop-m" style="grid-column:${col(si) + 1} / ${col(pi)};grid-row:2" aria-hidden="true"></div>` : ''}<div class="tf-loop-b" style="grid-column:${col(pi)};grid-row:2" aria-hidden="true"></div><div class="tf-note" style="grid-column:${col(si)} / ${col(pi) + 1};grid-row:3">${t('repeat until answered', '重复，直到能回答')}</div>`;
  const trace = side === 'context' ? `<div class="tf-branch" style="grid-column:${col(pi)};grid-row:2 / 4" aria-hidden="true"></div><div class="tf-box opt" style="grid-column:${col(pi)};grid-row:4"><b>${clsName('trace source document')}</b><span>${t('0 of 120 answers needed it', '120 个答案都没用到')}</span></div>` : '';
  const cols = nodes.map(() => 'minmax(0,1fr)').join(' 26px ');
  return `<div class="tf-wrap"><div class="tf-cap">${t('Typical flow · mean calls per answer · knowledge read per class', '典型流程 · 每题平均调用次数 · 每类读取的知识量')}</div><div class="tf" style="grid-template-columns:${cols}" role="img" aria-label="${SIDE[side].name} ${t('answering flow', '作答流程')}">${nodes.map(node).join('')}${arrows}${loop}${trace}</div></div>`;
}
function classTable(side) {
  const h = TC(ser(side, 'haiku')), s = TC(ser(side, 'sonnet'));
  const cls = [...new Set([...FLOW[side], ...Object.keys(h.calls_per_class_mean), ...Object.keys(s.calls_per_class_mean)])];
  const cell = (t, c) => `<td class="num">${num(t.calls_per_class_mean[c] ?? 0, 2)}</td><td class="num">${t.kb_read_per_class_mean[c] != null ? num(t.kb_read_per_class_mean[c]) + ' KB' : '—'}</td>`;
  return table([t('Class', '类别'), { t: t('Haiku calls', 'Haiku 调用'), cls: 'num' }, { t: t('Haiku read', 'Haiku 读取'), cls: 'num' }, { t: t('Sonnet calls', 'Sonnet 调用'), cls: 'num' }, { t: t('Sonnet read', 'Sonnet 读取'), cls: 'num' }],
    [...cls.map(c => `<tr><th><span class="seq"><span class="${CLS_CHIP[c] || ''}">${esc(clsName(c))}</span></span></th>${cell(h, c)}${cell(s, c)}</tr>`),
     `<tr class="sep"><th>${t('Total per answer', '每题合计')}</th><td class="num"><b>${num(h.calls_mean, 2)}</b></td><td class="num"><b>${num(h.kb_read_mean)} KB</b></td><td class="num"><b>${num(s.calls_mean, 2)}</b></td><td class="num"><b>${num(s.kb_read_mean)} KB</b></td></tr>`]);
}
function sequences(side) {
  return ['haiku', 'sonnet'].map(m => { const tc = TC(ser(side, m));
    return `<h3 class="ph" style="margin-top:14px">${MODEL[m]} · ${t('most common sequences', '最常见的调用顺序')} <small style="font-weight:400;color:var(--muted)">${t(`of ${tc.answers} answers`, `共 ${tc.answers} 个答案`)}</small></h3>${tc.top_sequences.map(q => `<div class="seq-row"><b>${q.answers}×</b><div class="seq">${q.sequence.split(' > ').map(c => `<span class="${CLS_CHIP[c] || ''}">${esc(clsName(c))}</span>`).join('<i>›</i>')}</div></div>`).join('')}`; }).join('');
}
function page_toolcalls() {
  const traced = SER.reduce((t, s) => t + TC(s).answers_tracing_sources, 0);
  return `${head(t('Evaluation Details', '测评详情'), t('Answering', '作答'), t(`Every tool call of the 120 answer sub-agents on ${sysLink('anthropic')} and ${sysLink('context')}, classified by what it reads or does. The knowledge read is the size of what each call returned from the knowledge.`, `把 ${sysLink('anthropic')} 和 ${sysLink('context')} 上 120 个作答子 Agent 的每次工具调用，按读了什么、做了什么分类。读取量是每次调用从知识里返回的内容大小。`))}
    <section class="section" style="margin-top:12px">${secTitle(t('Calls and reading per answer', '每题的调用和读取'), ['cost', t('Cost', '成本')])}${panel(`<div class="cmp-grid two">
      ${cmpBlock(t('Tool calls per answer', '每题工具调用'), t('mean', '均值'), t('Including reading the task prompt and writing the answer', '包括读任务提示和写答案'), serBars(s => TC(s).calls_mean, v => num(v, 2)))}
      ${cmpBlock(t('Knowledge read per answer', '每题读取的知识'), t('KB, mean', 'KB，均值'), t('Text returned by reads and searches inside the knowledge', '在知识里读取和检索返回的文本'), serBars(s => TC(s).kb_read_mean, v => `${num(v)} KB`))}</div>${note(t('The gap is largest with Haiku. Context\'s query procedure leads the model to reviewed, organized pages, so even a small model finds what it needs in fewer calls and reads less; the Anthropic Wiki Haiku answers first work through the 41 KB index (about 22 KB of it per answer, in about two reads) and search more. Sonnet, a stronger model, works through either knowledge base about equally well. A richer, well-organized knowledge base with a good query procedure lets even a low-end model answer efficiently.', '差距在 Haiku 上最大。Context 的查询流程把模型引到经过审核、组织好的知识页，小模型也能用更少的调用找到需要的内容，读得也更少；Anthropic Wiki 上的 Haiku 要先翻 41 KB 的总索引（每题平均分约两次读入约 22 KB），还要多搜几次。能力更强的 Sonnet 在两种知识库上的表现差不多。知识组织得更充分，再配上好的查询流程，低端模型也能高效作答。'))}${sources('analysis/answer-toolcalls.json', 'reproduction/answer_toolcalls.py', 'transcripts/answer-anthropic-wiki/', 'transcripts/answer-context/')}`)}</section>
    ${SIDES.map(side => `<section class="section">${secTitle(`${SIDE[side].name}`, null)}${panel(toolFlow(side) + `<div style="margin-top:12px">${classTable(side)}</div>` + sequences(side) + sources(...(side === 'context' ? ['questions/knowledge-context.md', ['questions/inspect-search/benchmark.md', t('query procedure', '查询流程')]] : ['questions/knowledge-anthropic.md', 'builds/anthropic-wiki/wiki/_index.md']), 'questions/answer-prompt.md', `answers/${side === 'context' ? 'context' : 'anthropic-wiki'}/`, `transcripts/answer-${side === 'context' ? 'context' : 'anthropic-wiki'}/subagents/`) + (side === 'context' ? note(t(`The query procedure allows tracing a registered source document when the knowledge has a gap. ${traced === 0 ? 'None of the 120 answers needed to: the 14 pages answered every question.' : `${traced} answers did.`}`, `知识有缺口时，查询流程允许回查已登记的原文。${traced === 0 ? '这 120 个答案一次都没用到：14 篇知识页答得了所有题。' : `有 ${traced} 个答案用到了。`}`)) : note(t(`Haiku answerers open the 40 KB index map ${num(TC(ser('anthropic', 'haiku')).calls_per_class_mean['read index map'], 1)} times per answer and read ${num(TC(ser('anthropic', 'haiku')).kb_read_per_class_mean['read index map'])} KB of it on average; Sonnet answerers about once. Not every part of the wiki gets used: entity and metric pages carry most answers (Haiku opened an entity page in 28 of 30 answers and a metric page in 16), yet only 28 of the 88 entity pages were ever opened. The 29 relation files went almost unused: 8 Haiku answers and 1 Sonnet answer opened one. Open questions and the escalation digest were read mainly by Haiku; Sonnet went from the index straight to entity and metric pages. Counted from the file reads in the answer transcripts.`, `Haiku 作答时，每题平均打开 40 KB 的索引地图 ${num(TC(ser('anthropic', 'haiku')).calls_per_class_mean['read index map'], 1)} 次，读其中 ${num(TC(ser('anthropic', 'haiku')).kb_read_per_class_mean['read index map'])} KB；Sonnet 大约只开一次。wiki 的各部分并没有都用上：实体页和指标页承担了大部分作答（Haiku 在 30 个答案中有 28 个打开过实体页，16 个打开过指标页），但 88 个实体页里只有 28 个被打开过。29 个关系文件几乎闲置：只有 8 个 Haiku 答案和 1 个 Sonnet 答案打开过。待解问题和风险摘要主要是 Haiku 在读；Sonnet 从索引直接定位到实体页和指标页。以上按作答会话记录里的文件读取统计。`))))}</section>`).join('')}
    ${scaleSection()}`;
}

// ----- as the knowledge grows: today's measured volumes, and a projection of what one answer takes in at 10x and 100x -----
const SCALES = [1, 10, 100];
const bytesLabel = b => b >= 1e6 ? `${num(b / 1e6, 2)} MB` : `${num(b / 1e3, b < 1e5 ? 1 : 0)} KB`;
function scaleSection() {
  const o = DATA.outputs, ah = TC(ser('anthropic', 'haiku')).kb_read_per_class_mean, ch = TC(ser('context', 'haiku')).kb_read_per_class_mean;
  const idx = o.anthropic.parts['_index.md'].bytes, entries = o.anthropic.index_entries, perEntry = idx / entries;
  const longTok = DATA.long_prompt_over.haiku, windowTok = 200000, BPT = 4, AXIS = 1e6;
  // (a) measured volumes and what one Haiku answer reads (KB = 1,024 bytes, as in the tables above)
  const card = (cls, title, main, link, sub) => `<div class="vol-card ${cls}"><div class="vol-title">${title}</div><div class="vol-main">${R(link, main)}</div>${sub ? `<div class="vol-sub">${sub}</div>` : ''}</div>`;
  const vol = `<div class="vol-grid">
    ${card('shared', t('Shared input', '共同输入'), t(`Corpus · ${o.corpus.files} documents · ${bytesLabel(o.corpus.bytes)}`, `语料 · ${o.corpus.files} 份文件 · ${bytesLabel(o.corpus.bytes)}`), 'corpus/')}
    ${card('awk', sideTag('anthropic'), t(`${o.anthropic.files} files · ${bytesLabel(o.anthropic.bytes)}`, `${o.anthropic.files} 个文件 · ${bytesLabel(o.anthropic.bytes)}`), 'builds/anthropic-wiki/wiki/', t(`Index ${R('builds/anthropic-wiki/wiki/_index.md', '<code>_index.md</code>')}: ${bytesLabel(idx)} · ${entries} entries, the route to every page`, `总索引 ${R('builds/anthropic-wiki/wiki/_index.md', '<code>_index.md</code>')}：${bytesLabel(idx)} · ${entries} 条，通往每个页面`))}
    ${card('ctx', sideTag('context'), t(`${o.context.pages.length} reviewed pages · ${bytesLabel(o.context.pages_bytes)}`, `${o.context.pages.length} 篇已审核知识页 · ${bytesLabel(o.context.pages_bytes)}`), 'builds/context/workspace/knowledge/', t(`Query procedure ${R('questions/inspect-search/benchmark.md', '<code>benchmark.md</code>')}: a fixed ${num(ch['read query procedure'])} KB`, `查询流程 ${R('questions/inspect-search/benchmark.md', '<code>benchmark.md</code>')}：固定 ${num(ch['read query procedure'])} KB`))}</div>`;
  const totA = Object.values(ah).reduce((a, b) => a + b, 0), totC = Object.values(ch).reduce((a, b) => a + b, 0), max = Math.max(totA, totC);
  const P = (label, short, n, cls) => ({ label, short, n, cls, pct: false, text: `${num(n)} KB` });
  const reads = composition(sideTag('anthropic'), [P(clsName('read index map'), t('index', '索引'), ah['read index map'], 'sc-map'), P(clsName('read red-flag digest'), t('digest', '风险汇总'), ah['read red-flag digest'], 'sc-digest'), P(clsName('search wiki'), t('search', '检索'), ah['search wiki'], 'sc-search'), P(clsName('read wiki page'), t('page', '页面'), ah['read wiki page'], 'sc-page')], max, `${num(totA)} KB`)
    + composition(sideTag('context'), [P(clsName('read query procedure'), t('procedure', '查询流程'), ch['read query procedure'], 'sc-proc'), P(clsName('read workspace map'), t('map', '地图'), ch['read workspace map'], 'sc-map'), P(clsName('search knowledge'), t('search', '检索'), ch['search knowledge'], 'sc-search'), P(clsName('read knowledge page'), t('page', '页面'), ch['read knowledge page'], 'sc-page')], max, `${num(totC)} KB`)
    + compKey([['sc-map', t('index / workspace map', '总索引 / 工作区地图')], ['sc-digest', t('red-flag digest', '风险汇总')], ['sc-proc', t('query procedure', '查询流程')], ['sc-search', t('search results', '检索结果')], ['sc-page', t('pages read', '读取的页面')]]);
  // (b) projection: the index grows with its entries; Context's fixed part and the question-dependent reads do not
  // 1x = the measured Haiku means; larger sizes add only the growth of the index (idx per 1x)
  const idxRead = ah['read index map'] * 1024, restA = (totA - ah['read index map']) * 1024, proc = ch['read query procedure'] * 1024, restC = (totC - ch['read query procedure']) * 1024;
  const pct = b => `${Math.min(100, b / AXIS * 100).toFixed(2)}%`;
  const per = (f, cls) => SCALES.map(k => `<span class="sv s${k}${cls ? ' ' + cls : ''}">${f(k)}</span>`).join('');
  const readLabel = b => b >= 1e6 ? bytesLabel(b) : `${num(b / 1024)} KB`; // read sizes use 1,024-byte KB, as above
  const idxAt = k => idx * k, readIdxAt = k => idxRead + idx * (k - 1), totAt = k => readIdxAt(k) + restA;
  const step = (i, label, sub = '', cls = '') => `<div class="qstep ${cls}" style="--i:${i}"><b>${label}</b>${sub ? `<span>${sub}</span>` : ''}${cls.includes('grows') ? '<i class="qfill"></i>' : ''}</div>`;
  const lane = (side, steps) => `<div class="qpath ${SIDE[side].k}"><div class="qlabel">${sideTag(side)}</div>${steps}</div>`;
  const wikiSteps = step(0, t('Task', '任务')) + step(1, t('Read the whole index to route', '读完整个总索引来定位'), per(k => k === 100 ? t(`≈${bytesLabel(idxAt(k))} · too big for one read`, `≈${bytesLabel(idxAt(k))} · 一次读不下`) : `${k > 1 ? '≈' : ''}${bytesLabel(idxAt(k))}`), 'grows')
    + step(2, t('Search', '检索'), '', 'after') + step(3, t('Open page', '打开页面'), '', 'after') + step(4, t('Answer', '作答'), '', 'after');
  const ctxSteps = step(0, t('Task', '任务')) + step(1, t('Query procedure', '查询流程'), t(`${num(ch['read query procedure'])} KB at every size`, `任何规模都是 ${num(ch['read query procedure'])} KB`))
    + step(2, t('Search knowledge and sources', '直接检索知识和来源'), t('hits depend on the question', '命中量取决于问题')) + step(3, t('Open page', '打开页面')) + step(4, t('Answer', '作答'));
  const bar = (row, side, segs, value) => `<div class="sb-label" style="grid-row:${row}">${sideTag(side)}</div><div class="sb-track" style="grid-row:${row}">${segs}</div><b class="sb-val" style="grid-row:${row}">${value}</b>`;
  const seg = (cls, widths) => `<span class="sb-seg ${cls}" style="${SCALES.map(k => `--w${k}:${widths(k)}`).join(';')}"></span>`;
  const refs = [[longTok, t(`≈${longTok / 1000}k tokens · Haiku long-prompt price`, `≈${longTok / 1000}k token · Haiku 长提示价`)], [windowTok, t(`≈${windowTok / 1000}k tokens · context window`, `≈${windowTok / 1000}k token · 上下文窗口`)]];
  const chart = `<div class="sb-chart" role="img" aria-label="${t('Projected text taken in per answer at 1×, 10× and 100× the knowledge', '知识规模为 1×、10×、100× 时每题读入文本的推算')}">
    <div class="sb-refs" aria-hidden="true">${refs.map(([tok, l]) => `<i style="left:${tok * BPT / AXIS * 100}%"><span>${l}</span></i>`).join('')}</div>
    ${bar(1, 'anthropic', seg('sb-idx', k => pct(readIdxAt(k))) + seg('sb-rest', k => readIdxAt(k) >= AXIS ? '0%' : pct(restA)) + '<span class="sb-over">' + t('beyond the window', '超出窗口') + '</span>', per(k => `${k > 1 ? '≈' : ''}${readLabel(totAt(k))}`))}
    ${bar(2, 'context', seg('sb-proc', () => pct(proc)) + seg('sb-rest', () => pct(restC)), per(() => readLabel(proc + restC)))}
    <div class="sb-axis" aria-hidden="true">${[0, 200, 400, 600, 800, 1000].map(v => `<span style="left:${v / 10}%">${v === 1000 ? '1 MB' : v ? `${v} KB` : '0'}</span>`).join('')}</div></div>${compKey([['sc-map', t('index read (today, plus projected growth)', '读入的总索引（当前实测 + 推算增长）')], ['sc-proc', t('query procedure', '查询流程')], ['sc-search', t('other reads (today)', '其他读取（当前实测）')]])}<p class="sb-refs-key">${refs.map(([tok, l]) => `<span><i></i>${l} (${num(tok * BPT / 1e3, 0)} KB)</span>`).join('')}</p>`;
  const ctl = `<div class="scale-ctl" role="group" aria-label="${t('Knowledge size', '知识规模')}"><span>${t('Knowledge size', '知识规模')}</span>${SCALES.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === 1}">${k}×</button>`).join('')}<small>${t('today’s knowledge = 1×', '本测评的知识 = 1×')}</small></div>`;
  const demo = `<div class="scale-demo" data-scale="1">${ctl}${lane('anthropic', wikiSteps)}${lane('context', ctxSteps)}
    <p class="qpath-note">${t('Context has no global index pass; about half of its Haiku answers also glance at the small workspace map.', 'Context 没有通读全局索引这一步；约一半的 Haiku 答案还会看一眼很小的工作区地图。')}</p>${chart}
    ${note(t(`<b>Projection, not measured:</b> 1× is today's measured Haiku mean (Anthropic Wiki ${num(totA)} KB, Context ${num(totC)} KB). Larger sizes add only the growth of the index: ${bytesLabel(idx)} more per 1×, assuming it grows in proportion to its entries (≈${Math.round(perEntry)} B per entry), and about ${BPT} bytes per token. Everything else stays at today's values, although the red-flag digest and the workspace map would also grow.`, `<b>推算，非实测：</b>1× 是本测评 Haiku 的实测均值（Anthropic Wiki ${num(totA)} KB，Context ${num(totC)} KB）。更大的规模只加上总索引的增长：每多 1× 多 ${bytesLabel(idx)}，假设总索引随条目数等比例增长（每条约 ${Math.round(perEntry)} 字节），约 ${BPT} 字节折合 1 个 token。其余部分按当前实测值计，但风险汇总和工作区地图其实也会变大。`))}</div>`;
  const text = t(`In a large knowledge base, especially one that also holds code knowledge spread over thousands of files, the index Anthropic Wiki routes every question through grows with it: each answer takes in more text before it starts, which raises the cost, slows the answer and can hurt its quality. Context does not route the agent through a global index. Its query procedure searches the knowledge and its sources directly and opens only the matching pages, so the agent does not have to take in the whole knowledge base before answering, and that lets it scale to larger repositories. This benchmark measured only today's size; the larger sizes above are a projection.`,
    `在大型知识库里，尤其是还包含代码知识、文件动辄成千上万的知识库里，Anthropic Wiki 每道题都要经过的总索引会跟着变大：每个答案开始之前要先读入更多文本，成本更高、回答更慢，也可能影响质量。Context 不让 Agent 经过全局索引：查询流程直接检索知识和原始来源，只打开匹配的页面，Agent 不必先读入整个知识库，因此能扩展到更大的仓库。本测评只测了当前规模，上面更大规模的数字是推算。`);
  return `<section class="section" id="scale">${secTitle(t('As the knowledge grows', '知识规模变大以后'), null)}${panel(`
    <h3 class="ph">${t('Today: volumes and what one Haiku answer reads', '当前：数据量和每个 Haiku 答案读取的内容')}</h3>${vol}
    <div class="vol-reads"><h3 class="ph">${t('Read per Haiku answer', '每个 Haiku 答案读取的内容')} <small>${t('KB, mean of 30 answers', 'KB，30 个答案的均值')}</small></h3>${reads}</div>
    <h3 class="ph" style="margin-top:22px">${t('Two query paths as the knowledge grows', '知识变大时的两条查询路径')}</h3>${demo}
    <p class="scale-text">${text}</p>
    ${sources('corpus/', 'builds/anthropic-wiki/wiki/_index.md', 'builds/context/workspace/knowledge/', 'questions/inspect-search/benchmark.md', 'analysis/answer-toolcalls.json', 'reproduction/pricing.json')}`)}</section>`;
}
// the scale demo plays 1x, 10x, 100x once when it comes into view; a click takes over; reduced motion shows 100x at once
let scaleTimers = [];
function setupScaleDemo() {
  scaleTimers.forEach(clearTimeout); scaleTimers = [];
  const demo = document.querySelector('.scale-demo');
  if (!demo) return;
  const set = (k, replay = true) => {
    demo.dataset.scale = k;
    demo.querySelectorAll('.scale-ctl button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === String(k))));
    if (replay) { demo.classList.remove('run'); void demo.offsetWidth; demo.classList.add('run'); }
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  demo.querySelectorAll('.scale-ctl button').forEach(b => b.addEventListener('click', () => { scaleTimers.forEach(clearTimeout); scaleTimers = []; set(+b.dataset.k, !still); }));
  if (still) { set(100, false); return; }
  const play = () => SCALES.forEach((k, i) => scaleTimers.push(setTimeout(() => set(k), i * 4200)));
  if (!('IntersectionObserver' in window)) return play();
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); play(); } }, { threshold: 0.35 });
  io.observe(demo);
}

// ----- why Context is cheaper -----
function page_cost() {
  const a = B('anthropic'), c = B('context'), R = s => Object.fromEntries(B(s).roles.map(r => [r.role, r]));
  const ra = R('anthropic'), rc = R('context');
  const prod = `<div class="cmp-grid">
    ${cmpBlock(t('Reading the corpus', '读语料'), t('Haiku cost', 'Haiku 成本'), t('Anthropic Wiki reads it twice (extract + analyze); Context once (notes)', 'Anthropic Wiki 读两遍（抽取 + 分析）；Context 读一遍（写笔记）'), barRows([{ k: 'awk', label: ROLE_LABEL.extractor, v: ra.extractor.usd, text: usd(ra.extractor.usd, 2) }, { k: 'awk', label: ROLE_LABEL.analyzer, v: ra.analyzer.usd, text: usd(ra.analyzer.usd, 2) }, { k: 'ctx', label: ROLE_LABEL['note-taker'], v: rc['note-taker'].usd, text: usd(rc['note-taker'].usd, 2) }], { max: 7 }))}
    ${cmpBlock(t('Writing the knowledge', '写知识'), t('cost', '成本'), t('Context drafts 14 planned articles; the Sonnet session plans and reviews', 'Context 按计划起草 14 篇文章；Sonnet 主会话负责规划和审核'), barRows([{ k: 'ctx', label: ROLE_LABEL['article drafter'], v: rc['article drafter'].usd, text: usd(rc['article drafter'].usd, 2) }, { k: 'awk', label: t('Sonnet lead', 'Wiki 主会话'), v: a.by_model.sonnet.usd, text: usd(a.by_model.sonnet.usd, 2) }, { k: 'ctx', label: t('Sonnet main', 'Context 主会话'), v: c.by_model.sonnet.usd, text: usd(c.by_model.sonnet.usd, 2) }], { max: 7 }))}
    ${cmpBlock(t('Haiku cache reads', 'Haiku 缓存读取'), t('million tokens', '百万 token'), t('Every request re-reads the sub-agent\'s conversation', '每次请求都会把子 Agent 的对话再读一遍'), sideBars(s => B(s).by_model.haiku.cache_read_M, v => `${num(v)}M`))}
    ${cmpBlock(t('Build total', '建库总成本'), t('list price', '按标价'), '', sideBars(s => B(s).usd, v => usd(v, 2)))}
    ${cmpBlock(t('Build wall time', '建库总耗时'), t('minutes', '分钟'), t('Context runs its steps in sequence', 'Context 的步骤依次进行'), sideBars(s => B(s).wall_min, v => MIN(v)))}
    ${cmpBlock(t('Haiku sub-agents', 'Haiku 子 Agent'), t('count', '个数'), '', sideBars(s => B(s).subagents, v => v))}</div>`;
  const ansBars = `<div class="cmp-grid">
    ${cmpBlock(t('Cost per answer', '每题成本'), t('list price', '按标价'), '', serBars(s => A(s).usd_mean, v => usd(v)))}
    ${cmpBlock(t('Time per answer', '每题耗时'), t('seconds, mean', '秒，均值'), '', serBars(s => A(s).sec_mean, v => S(v)))}
    ${cmpBlock(t('Prompt tokens per answer', '每题输入 token'), t('incl. cache', '含缓存'), t('Summed over the requests of one answer', '一个答案所有请求之和'), serBars(s => A(s).prompt_tokens_mean, kTok))}
    ${cmpBlock(t('Tool calls per answer', '每题工具调用'), t('mean', '均值'), '', serBars(s => TC(s).calls_mean, v => num(v, 1)))}
    ${cmpBlock(t('Knowledge read per answer', '每题读取的知识'), 'KB', '', serBars(s => TC(s).kb_read_mean, v => `${num(v)} KB`))}
    ${cmpBlock(t('Requests per answer', '每题请求数'), t('mean', '均值'), '', serBars(s => A(s).requests_mean, v => num(v)))}</div>`;
  const share = SER.map(s => { const cs = A(s).cost_share; return composition(serTag(s), [{ label: t('Cache write', '缓存写入'), short: t('cache write', '缓存写入'), n: cs.cache_write, cls: 'k-cw' }, { label: t('Cache read', '缓存读取'), short: t('cache read', '缓存读取'), n: cs.cache_read, cls: 'k-cr' }, { label: t('Output', '输出'), short: t('output', '输出'), n: cs.output, cls: 'k-out' }, { label: t('Input', '输入'), n: cs.input, cls: 'k-in' }], 100, usd(A(s).usd_mean)); }).join('');
  const off = table([t('Answer model', '作答模型'), { t: t('Official notebook (wiki)', '官方 notebook（wiki）'), cls: 'num' }, { t: t('Anthropic Wiki here', '本站 Anthropic Wiki'), cls: 'num' }, { t: t('Context here', '本站 Context'), cls: 'num' }, { t: t('Here vs official', '本站 / 官方'), cls: 'num' }],
    ['haiku', 'sonnet'].map(m => { const o = DATA.official.answer_usd[m], x = A(ser('anthropic', m)).usd_mean, y = A(ser('context', m)).usd_mean; return `<tr><th>${MODEL[m]}</th><td class="num">${usd(o)}</td><td class="num">${usd(x)}</td><td class="num">${usd(y)}</td><td class="num">${num(x / o, 1)}× · ${num(y / o, 1)}×</td></tr>`; }));
  const ah = A(ser('anthropic', 'haiku')), ch = A(ser('context', 'haiku'));
  return `${head(t('Evaluation Details', '测评详情'), t('Cost', '成本'), t(`The build costs about the same (${usd(c.usd, 2)} vs ${usd(a.usd, 2)}) but takes longer on the ${sysLink('context')} side than on ${sysLink('anthropic')}. Haiku answers are ${pctDown(ah.usd_mean, ch.usd_mean)}% cheaper and ${num(ah.sec_mean - ch.sec_mean)} s faster with Context; Sonnet answers cost the same on both sides.`, `建库成本差不多（Context ${usd(c.usd, 2)}，Anthropic Wiki ${usd(a.usd, 2)}），但 ${sysLink('context')} 比 ${sysLink('anthropic')} 用时更长。用 Haiku 作答时，Context 每题便宜 ${pctDown(ah.usd_mean, ch.usd_mean)}%、快 ${num(ah.sec_mean - ch.sec_mean)} 秒；用 Sonnet 时两边成本相同。`))}
    <section class="section" style="margin-top:12px">${secTitle(t('Build cost', '建库成本'), ['build', t('Build', '建库')])}${panel(prod + sources('analysis/build-roles-anthropic.json', 'analysis/build-roles-context.json', 'builds/anthropic-wiki/usage.json', 'builds/context/usage.json'))}<article class="document-page" style="margin-top:18px">${markdown(D('cost-build'))}</article></section>
    <section class="section">${secTitle(t('Answer cost', '作答成本'), ['toolcalls', t('Answering', '作答')])}${panel(ansBars + timeNote() + sources('answers/anthropic-wiki/usage.json', 'answers/context/usage.json', 'analysis/answer-toolcalls.json', 'reproduction/answer_usage.py'))}<article class="document-page" style="margin-top:18px">${markdown(D('cost-answer'))}</article></section>
    <section class="section">${secTitle(t('Cost per answer, by token type', '每题成本按 token 类型拆分'), null)}${panel(share + compKey([['k-cw', t('Cache write: system prompt and tool definitions of each fresh sub-agent, plus new context', '缓存写入：每个新子 Agent 的系统提示和工具定义，加上新增的上下文')], ['k-cr', t('Cache read', '缓存读取')], ['k-out', t('Output', '输出')]]) + `<div style="margin-top:18px">${off}</div>` + note(t('The official figures come from the quickstart notebook, which reads the wiki through Managed Agents. Here every answer is a fresh Claude Code sub-agent with a heavier fixed prompt, so absolute costs are higher on both sides; the comparison between the sides is unaffected.', '官方数字来自官方 quickstart 的 notebook，它通过 Managed Agents 读 wiki。本站每个答案都是全新的 Claude Code 子 Agent，固定提示更重，所以两边的绝对成本都更高；两边之间的比较不受影响。')) + sources('reproduction/pricing.json', 'answers/anthropic-wiki/usage.json', 'answers/context/usage.json'))}</section>`;
}

// ----- method, scoring, reproduce -----
function pipeline() {
  const m = 'mk-pipe';
  return `<svg class="wf-svg dg" viewBox="0 0 1000 200" role="img" aria-label="${t('Benchmark pipeline', '测评流程')}">${marker(m)}
    ${box(10, 70, 170, 60, t('Corpus', '语料'), [t('10 documents (core tier)', '10 份文件（core 档）')], 'neutral')}
    ${box(230, 20, 220, 60, t('Anthropic Wiki build', 'Anthropic Wiki 建库'), [t('Sonnet lead + 52 Haiku', 'Sonnet 主会话 + 52 个 Haiku')], 'awk')}${box(230, 120, 220, 60, t('Context build', 'Context 建库'), [t('Sonnet main + 23 Haiku', 'Sonnet 主会话 + 23 个 Haiku')], 'ctx')}
    ${box(500, 20, 220, 60, t('60 answers', '60 个答案'), [t('10 q × 3 answers × Haiku + Sonnet', '10 题 × 3 次 × Haiku + Sonnet')], 'awk')}${box(500, 120, 220, 60, t('60 answers', '60 个答案'), [t('10 q × 3 answers × Haiku + Sonnet', '10 题 × 3 次 × Haiku + Sonnet')], 'ctx')}
    ${box(770, 70, 220, 60, t('Blind judge', '盲评裁判'), ['Claude Opus 5.5'], 'neutral')}
    ${line([[180, 100], [205, 100], [205, 50], [228, 50]], m)}${line([[205, 100], [205, 150], [228, 150]], m)}
    ${line([[450, 50], [498, 50]], m)}${line([[450, 150], [498, 150]], m)}
    ${line([[720, 50], [745, 50], [745, 100], [768, 100]], m)}${line([[720, 150], [745, 150], [745, 100]], m)}</svg>`;
}
function page_method() {
  return `${head(t('How to Evaluate', '如何测评'), t('Method', '方法'), t(`What is compared (${sysLink('anthropic')} and ${sysLink('context')}), on what, and how answers were produced and audited.`, `比较的是什么（${sysLink('anthropic')} 和 ${sysLink('context')}）、在什么材料上比，以及答案怎么产生、怎么审计。`))}
    <section class="section" style="margin-top:12px">${panel(pipeline())}</section><article class="document-page">${markdown(D('method'))}</article>`;
}
function page_scoring() {
  const qs = DATA.questions;
  const kq = q => `judge/keys.json#L${DATA.anchors.keys[q]}`;
  const ans = q => SIDES.map(side => `<span class="ans-links">${dot(SIDE[side].k)}${['haiku', 'sonnet'].map(m => `${MODEL[m][0]} ${[1, 2, 3].map(n => R(`answers/${side === 'context' ? 'context' : 'anthropic-wiki'}/${m}/run-${n}/${q}.md`, n)).join(' ')}`).join(' · ')}</span>`).join('');
  const zq = q => DOCS.zhQuestions?.[q.id];
  const qt = table(['ID', t('Set', '类别'), t('Question (verbatim)', '题目（官方原文）'), { t: t('must', '必须项'), cls: 'num' }, { t: t('forbidden', '禁止项'), cls: 'num' }, t('Answers', '答案')],
    qs.map(q => `<tr><th>${R(`questions/questions.json#L${DATA.anchors.questions[q.id]}`, q.id)}<small>${esc(qLabel(q).replace(/^[^:：]+[:：]\s*/, ''))}</small></th><td>${q.group === 'demo' ? t('demo', '演示') : t('held-out', '保留')}</td><td>${esc(q.question)}${LANG === 'zh' && zq(q) ? `<span class="q-zh"><em>译文</em>${esc(zq(q).question)}</span>` : ''}<small class="crit-link">${R(kq(q.id), t('criteria and reference notes', '判定标准和参考说明'))}</small></td><td class="num">${R(kq(q.id), q.must)}</td><td class="num">${q.forbidden ? R(kq(q.id), q.forbidden) : '·'}</td><td>${ans(q.id)}</td></tr>`));
  return `${head(t('How to Evaluate', '如何测评'), t('Questions', '题目'), t(`The 10 public questions from the ${extA('knowledge-wiki quickstart', SIDE.anthropic.url)} notebook, verbatim, with the criteria derived for them and every answer. How answers are graded is on <a href="#/scoring">Scoring &amp; Methodology</a>.`, `${extA('Anthropic 官方 knowledge-wiki quickstart', SIDE.anthropic.url)} 的 notebook 里的 10 道公开题（官方原文，附中文译文），以及为它们拆出的判定标准和全部答案。评分方法见<a href="#/scoring">评分与方法</a>。`))}
    <section class="section" style="margin-top:12px">${secTitle(t('The 10 questions', '10 道题'), ['scoring', t('Scoring & Methodology', '评分与方法')])}${panel(qt + note(t('Criteria counts per question link to the criteria and reference notes; "must" includes the citation criterion that applies to every question. Answers: Anthropic Wiki first, then Context; H = Haiku, S = Sonnet, answers 1–3.', '每题的判定标准个数链接到判定标准和参考说明；“必须项”包含每题都有的引用要求。答案一栏先列 Anthropic Wiki，再列 Context；H = Haiku，S = Sonnet，1–3 是第几次作答。')) + sources('questions/questions.json', 'judge/keys.json', ['judge/answer-keys.json#L' + DATA.anchors.rulings, t('judge/answer-keys.json (rulings)', 'judge/answer-keys.json（裁定）')], 'answers/anthropic-wiki/', 'answers/context/'))}</section>
    <section class="section">${secTitle(t('Grades', '评分结果'), null)}${panel(`<p class="pn">${t(`The 120 per-answer grades are not reproduced on this site. The judge wrote one result file per answer (criterion verdicts, level${SHOW_MAIN_SCORE ? ', main score' : ''} and comments); the error-level answers and their evidence are listed on <a href="#/results?s=evidence">Accuracy</a>.`, `本站不逐条展示 120 个答案的评分。裁判为每个答案写了一份结果文件（各判定标准的结论、档位${SHOW_MAIN_SCORE ? '、主分' : ''}和评语）；实质错误的答案和证据列在<a href="#/results?s=evidence">准确率</a>页。`)}</p>${sources(['judge/results/opus/', t('Claude Opus 5.5 results', 'Claude Opus 5.5 评分结果')], 'judge/summary-opus.json', 'analysis/error-evidence.json', 'judge/blind-map.json')}`)}</section>`;
}
function page_methodology() {
  return `${head(t('How to Evaluate', '如何测评'), t('Scoring &amp; Methodology', '评分与方法'), t('What is graded, how criteria and levels work, what counts as a substantive error, how the judge was run, and how the official evaluation differs.', '评什么、判定标准和档位怎么定、什么算实质错误、裁判怎么跑，以及和官方评测有什么不同。'))}<article class="document-page">${markdown(D('scoring'))}</article>`;
}
function page_reproduce() {
  // repository paths in the prose become links to the published repository
  const body = markdown(D('reproduce'));
  return `${head(t('How to Evaluate', '如何测评'), t('Data &amp; Reproduction', '数据与复现'), t(`Where everything is in the repository, licenses and the limits of this benchmark comparing ${sysLink('anthropic')} and ${sysLink('context')}.`, `这次 ${sysLink('anthropic')} 与 ${sysLink('context')} 这次比较的所有材料在仓库里的位置、许可证，以及这个测评的局限。`))}${REPO ? `<p class="section-footnote">${t('Repository', '仓库')}: <a href="${esc(REPO)}" target="_blank" rel="noopener noreferrer">${esc(REPO.replace(/^https:\/\//, ''))} ↗</a></p>` : ''}<article class="document-page">${body}</article>`;
}

// ---------- shell & routing ----------
const PAGES = { overview: page_overview, results: page_results, build: page_build, toolcalls: page_toolcalls, cost: page_cost, method: page_method, questions: page_scoring, scoring: page_methodology, reproduce: page_reproduce };
const navFor = page => NAV.find(n => n.path === page);
// the language button names the language it switches to
const ICON_SUN = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>';
const ICON_MOON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
const ICON_GITHUB = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';
// icon shows the theme the button switches to
function themeLabel() { return document.documentElement.dataset.theme === 'dark' ? ICON_SUN : ICON_MOON; }
function shell(page, body) {
  const cur = navFor(page), judged = doneJudges().map(j => J(j).name).join(t(' and ', '、'));
  return `<div class="mobile-shade" data-close-menu></div><aside class="sidebar" aria-label="${t('Site navigation', '站点导航')}"><a class="brand" href="#/overview"><span class="brand-mark">C·W</span><span>Context vs<small>Anthropic Wiki</small></span></a>
    <nav>${NAV.map(n => n.group ? `<div class="nav-group">${L(n.group)}</div>` : n.href ? `<a href="${esc(n.href)}" class="nav-item nav-ext" target="_blank" rel="noopener">${esc(L(n.label))} <span aria-hidden="true">↗</span></a>` : `<a href="#/${n.path}" class="nav-item ${cur === n ? 'active' : ''}" ${cur === n ? 'aria-current="page"' : ''}>${L(n.label)}</a>`).join('')}</nav>
    <div class="sidebar-foot"><p>${SIDES.map(s => `${dot(SIDE[s].k)} ${sysLink(s)}`).join('<br>')}</p><p>${esc(DATA.generated)} · ${t('10 questions · 120 answers', '10 道题 · 120 个答案')}</p><p>${t('Judged by ', '裁判：')}${esc(judged || '—')}</p></div></aside>
    <div class="workspace"><header class="topbar"><button class="menu-button" aria-label="${t('Open navigation', '打开导航')}" aria-expanded="false">☰</button><div class="breadcrumbs">Context vs Anthropic Wiki <span>/</span> ${cur ? L(cur.label) : t('Overview', '总览')}</div>
      <div class="top-actions"><a class="hdr-btn hdr-text" href="https://github.com/context4ai/context" target="_blank" rel="noopener noreferrer" title="${t('Context on GitHub', 'Context 的 GitHub')}">context4ai</a><a class="hdr-btn hdr-icon" href="${esc(REPO)}" target="_blank" rel="noopener noreferrer" aria-label="${t('Benchmark repository', '测评仓库')}" title="${t('Benchmark repository', '测评仓库')}">${ICON_GITHUB}</a><button class="hdr-btn hdr-icon" id="theme-toggle" type="button" aria-label="${t('Toggle theme', '切换主题')}" title="${t('Toggle theme', '切换主题')}">${themeLabel()}</button><button class="hdr-btn hdr-text hdr-lang" id="lang-toggle" type="button" lang="${t('zh-CN', 'en')}" aria-label="${t('切换到中文', 'Switch to English')}" title="${t('切换到中文', 'Switch to English')}">${t('中文', 'EN')}</button></div></header>
    <main id="main" tabindex="-1">${body}<footer class="footer"><div><strong>${t('Context vs Anthropic Wiki · benchmark', 'Context 与 Anthropic Wiki · 测评')}</strong><p>${t(`${sysLink('context', 'Context')} community edition (${extA('@c4a/context 0.7.109', SIDE.context.links[1][1])}) and ${sysLink('anthropic', 'the Anthropic Managed Agents knowledge-wiki quickstart')} (${extA('commit 4a4224b', SIDE.anthropic.links[1][1])}), replicated locally, on the quickstart's core data room.`, `${sysLink('context', 'Context')} 社区版（${extA('@c4a/context 0.7.109', SIDE.context.links[1][1])}）与在本地复刻的 ${sysLink('anthropic', 'Anthropic 官方 Managed Agents knowledge-wiki quickstart')}（${extA('commit 4a4224b', SIDE.anthropic.links[1][1])}），使用官方 quickstart 自带的 core 档数据室。`)}</p><p>${t('One build per side; 10 public questions; Haiku and Sonnet answers, 3 answers each; one blind judge.', '每侧建库一次；10 道公开题；Haiku 和 Sonnet 各答 3 次；一个盲评裁判。')}</p></div>
      <div>${sysLink('context', t('Context on GitHub ↗', 'Context 的 GitHub ↗'))}${sysLink('anthropic', t('knowledge-wiki quickstart ↗', '官方 quickstart ↗'))}<a href="#/method">${t('Method', '方法')}</a><a href="#/reproduce">${t('Data &amp; Reproduction', '数据与复现')}</a></div></footer></main></div>`;
}
function render() {
  const raw = location.hash.replace(/^#\/?/, '') || 'overview';
  const [req] = raw.split('?');
  const page = PAGES[req] ? req : 'overview';
  document.getElementById('app').innerHTML = shell(page, PAGES[page]());
  document.documentElement.lang = t('en', 'zh-CN');
  document.title = `${page === 'overview' ? '' : `${L(navFor(page).label)} · `}${t('Context vs Anthropic Wiki', 'Context 与 Anthropic Wiki')}`;
  document.querySelectorAll('svg.wf-svg[viewBox]').forEach(s => { const [, , w, h] = s.getAttribute('viewBox').split(/\s+/); s.setAttribute('width', w); s.setAttribute('height', h); });
  document.body.classList.remove('menu-open');
  window.scrollTo(0, 0);
  const sec = new URLSearchParams(raw.split('?')[1] || '').get('s');
  if (sec) requestAnimationFrame(() => document.getElementById(sec)?.scrollIntoView({ block: 'start' }));
  setupScaleDemo();
  document.querySelector('.menu-button').addEventListener('click', e => { const o = document.body.classList.toggle('menu-open'); e.currentTarget.setAttribute('aria-expanded', String(o)); });
  document.querySelector('[data-close-menu]').addEventListener('click', () => document.body.classList.remove('menu-open'));
  document.getElementById('lang-toggle').addEventListener('click', () => {
    LANG = LANG === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem(LANG_KEY, LANG); } catch { /* ignore */ }
    const y = window.scrollY; render(); window.scrollTo(0, y);
  });
  document.getElementById('theme-toggle').addEventListener('click', e => { const dark = document.documentElement.dataset.theme !== 'dark'; document.documentElement.dataset.theme = dark ? 'dark' : 'light'; try { localStorage.setItem('cvw-theme', dark ? 'dark' : 'light'); } catch { /* ignore */ } e.currentTarget.innerHTML = themeLabel(); });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('menu-open'); });
try {
  [DATA, DOCS] = await Promise.all(['./data.json', './methods.json'].map(async p => { const r = await fetch(p); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); }));
  render(); window.addEventListener('hashchange', render);
} catch (err) {
  document.getElementById('app').innerHTML = `<main class="load-error"><h1>${t('Benchmark data could not be loaded', '测评数据加载失败')}</h1><p>${esc(err.message)}</p><button onclick="location.reload()">${t('Reload', '重新加载')}</button></main>`;
}
