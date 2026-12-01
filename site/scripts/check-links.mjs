// Render every page of dist/ in headless Chromium and check that each repository link
// (REPO/blob|tree/main/<path>) points at a path tracked in the repository (git ls-files).
// Set CHROMIUM to the browser binary; SKIP_LINK_CHECK=1 skips the check.
import { readFile, readdir, stat } from 'node:fs/promises';
import { execFileSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
import { fileURLToPath } from 'node:url';
import path from 'node:path';
if (process.env.SKIP_LINK_CHECK === '1') { console.log('Link check: skipped'); process.exit(0); }
const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), repoRoot = path.resolve(site, '..');
const REPO = (await readFile(path.join(site, 'src/main.js'), 'utf8')).match(/const REPO = '([^']*)'/)[1];
const ls = (...a) => execFileSync('git', ['ls-files', ...a], { cwd: repoRoot, encoding: 'utf8' }).split('\n').filter(Boolean);
// tracked files plus new, not ignored files (to be committed); the latter are listed as a warning
const tracked = new Set(ls()), untracked = new Set(ls('--others', '--exclude-standard'));
const files = new Set([...tracked, ...untracked]);
const dirs = new Set([...files].flatMap(f => f.split('/').slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join('/'))));
const routes = (await readFile(path.join(site, 'src/main.js'), 'utf8')).match(/const PAGES = \{([^}]*)\}/)[1].match(/(\w+):/g).map(s => s.slice(0, -1));
const server = Bun.serve({ port: 0, hostname: '127.0.0.1', async fetch(req) {
  const p = decodeURIComponent(new URL(req.url).pathname), f = Bun.file(path.join(site, 'dist', p === '/' ? 'index.html' : p));
  return (await f.exists()) ? new Response(f) : new Response('not found', { status: 404 });
} });
const chromium = process.env.CHROMIUM || 'chromium', esc = REPO.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const seen = new Map(), missing = [];
try {
  for (const lang of ['en', 'zh']) for (const r of routes) {
    // async, so the in-process server keeps answering while the browser loads the page
    const { stdout: dom } = await run(chromium, ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=4000', '--dump-dom', `http://127.0.0.1:${server.port}/?lang=${lang}#/${r}`], { encoding: 'utf8', maxBuffer: 64e6, timeout: 90000 });
    for (const m of dom.matchAll(new RegExp(`href="${esc}/(blob|tree)/main/([^"#]*)`, 'g'))) {
      const kind = m[1], p = decodeURIComponent(m[2].replace(/&amp;/g, '&'));
      seen.set(`${kind}:${p}`, (seen.get(`${kind}:${p}`) || 0) + 1);
      if (!(kind === 'blob' ? files.has(p) : dirs.has(p)) && !missing.includes(`${lang}/${r}: ${kind} ${p}`)) missing.push(`${lang}/${r}: ${kind} ${p}`);
    }
  }
} finally { server.stop(true); }
// The generated knowledge site in public/kb: every absolute internal link must resolve inside kb/.
const kbDir = path.join(site, 'public/kb'), kbMissing = [];
let kbLinks = 0;
try {
  const kbBase = (await readFile(path.join(kbDir, 'README.md'), 'utf8')).match(/^Base: `([^`]+)`/m)[1];
  const walk = async d => (await Promise.all((await readdir(d, { withFileTypes: true })).map(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))).flat();
  const exists = async p => { try { return (await stat(p)).isFile(); } catch { return false; } };
  for (const f of (await walk(kbDir)).filter(f => f.endsWith('.html'))) {
    for (const m of (await readFile(f, 'utf8')).matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      const u = m[1]; kbLinks++;
      if (u === kbBase.replace(/[^/]+\/$/, '')) continue; // the link back to this benchmark site's home
      if (!u.startsWith(kbBase)) { kbMissing.push(`${path.relative(site, f)}: ${u} (outside ${kbBase})`); continue; }
      const rel = decodeURIComponent(u.slice(kbBase.length)), p = path.join(kbDir, rel);
      if (!(await exists(p) || await exists(p + '.html') || await exists(path.join(p, 'index.html')))) kbMissing.push(`${path.relative(site, f)}: ${u}`);
    }
  }
} catch (e) { if (e.code !== 'ENOENT') throw e; }
if (kbMissing.length) { console.error(`Link check: ${kbMissing.length} knowledge-site links do not resolve inside kb/:\n${[...new Set(kbMissing)].slice(0, 40).join('\n')}`); process.exit(1); }
if (kbLinks) console.log(`Link check: ${kbLinks} knowledge-site links resolve inside kb/`);
const total = [...seen.values()].reduce((a, b) => a + b, 0);
if (missing.length) { console.error(`Link check: ${missing.length} repository link targets not in git ls-files:\n${missing.join('\n')}`); process.exit(1); }
const pending = [...seen.keys()].filter(k => k.startsWith('blob:') && untracked.has(k.slice(5)));
if (pending.length) console.warn(`Link check: ${pending.length} link targets exist but are not committed yet:\n${pending.map(k => '  ' + k.slice(5)).join('\n')}`);
console.log(`Link check: ${total} repository links on ${routes.length} pages × 2 languages, ${seen.size} distinct targets, all present in the repository`);
