// Build the static site into dist/. Extra arguments go to generate_data.py (e.g. -- --root <repo>).
import { mkdir, readFile, writeFile, readdir, cp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
// SITE_BASE: the URL path this site is served under (default "/"). The knowledge site in public/kb is
// built for SITE_BASE + "kb/" by scripts/build-kb.mjs; stop if the two disagree.
const siteBase = ('/' + (process.env.SITE_BASE || '/').replace(/^\/+|\/+$/g, '') + '/').replace(/\/+/g, '/');
try {
  const kbBase = (await readFile('public/kb/README.md', 'utf8')).match(/^Base: `([^`]+)`/m)[1];
  if (kbBase !== siteBase + 'kb/') { console.error(`public/kb was built for ${kbBase}, but SITE_BASE is ${siteBase}: run SITE_BASE=${siteBase} bun run scripts/build-kb.mjs --workspace <copy>`); process.exit(1); }
} catch (e) { if (e.code !== 'ENOENT') throw e; }
execFileSync('python3', ['scripts/generate_data.py', ...process.argv.slice(2)], { stdio: 'inherit' });
await rm('dist', { recursive: true, force: true });
await mkdir('dist/assets', { recursive: true });
await cp('public', 'dist', { recursive: true });
await cp('index.html', 'dist/index.html');
// page prose per language: content/*.md (English) and content/zh/*.md (Simplified Chinese)
const docs = { en: {}, zh: {} };
for (const [lang, dir] of [['en', 'content'], ['zh', 'content/zh']])
  for (const name of await readdir(dir)) if (name.endsWith('.md')) docs[lang][name.slice(0, -3)] = await readFile(`${dir}/${name}`, 'utf8');
docs.zhQuestions = JSON.parse(await readFile('content/zh/questions.json', 'utf8'));
await writeFile('dist/methods.json', JSON.stringify(docs));
await writeFile('dist/assets/site.css', (await Promise.all(['base.css', 'styles.css', 'bench.css'].map(f => readFile(`src/${f}`, 'utf8')))).join('\n'));
execFileSync(process.execPath, ['build', 'src/main.js', '--target', 'browser', '--outdir', 'dist/assets', '--minify'], { stdio: 'inherit' });
execFileSync('python3', ['scripts/check-secrets.py'], { stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/check-links.mjs'], { stdio: 'inherit' });
console.log('Built context-vs-anthropic-wiki benchmark site -> dist/');
