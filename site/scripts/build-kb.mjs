// Regenerate site/public/kb/ from a copy of the benchmark's Context workspace.
// Usage: SITE_BASE=/ bun run scripts/build-kb.mjs --workspace <copy of builds/context/workspace with node_modules>
// SITE_BASE is the URL path this benchmark site is served under (default "/"); the knowledge
// site is built with base SITE_BASE + "kb/". The workspace copy is patched (kbPackage site.base)
// and built with its own Context CLI; the output is copied unedited.
import { readFile, writeFile, readdir, rm, cp, mkdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv.indexOf('--workspace');
if (arg < 0) { console.error('usage: SITE_BASE=/ bun run scripts/build-kb.mjs --workspace <workspace copy>'); process.exit(2); }
const ws = path.resolve(process.argv[arg + 1]);
const siteBase = ('/' + (process.env.SITE_BASE || '/').replace(/^\/+|\/+$/g, '') + '/').replace(/\/+/g, '/');
const kbBase = siteBase + 'kb/';
// use the published release history (author names as in builds/context/workspace) so the site's changelog matches the repository
for (const f of ['changelog.yaml', 'CHANGELOG.md']) await cp(path.join(site, '../builds/context/workspace', f), path.join(ws, f));
// Website presentation, all through Context's site configuration: kb-site/site.json becomes kbPackage.site,
// kb-site/theme.json the workspace theme, kb-site/components/ the top-bar mark and homepage banner slots,
// kb-site/translations/ (when present) the workspace's translations/ for the site.locales languages.
const conf = path.join(site, 'kb-site');
const siteConf = JSON.parse(await readFile(path.join(conf, 'site.json'), 'utf8'));
const mapYaml = await readFile(path.join(ws, 'src/knowledge-map.yaml'), 'utf8');
const firstKey = [...mapYaml.matchAll(/- key: (\S+)\n\s+parent: null\n(?:.*\n)*?\s+order: (\d+)/g)].sort((a, b) => a[2] - b[2])[0]?.[1];
const firstSection = firstKey ? `/sections/${createHash('sha256').update(firstKey).digest('hex').slice(0, 20)}.html` : '/llms/index.html';
const fill = v => JSON.parse(JSON.stringify(v).replaceAll('{firstSection}', firstSection));
siteConf.home = fill(siteConf.home);
siteConf.locales = fill(siteConf.locales || {});
await mkdir(path.join(ws, 'src/site'), { recursive: true });
await cp(path.join(conf, 'theme.json'), path.join(ws, 'src/site/theme.json'));
await cp(path.join(conf, 'components'), path.join(ws, 'src/site/components'), { recursive: true });
// banner and resources copy per language tag (primary first); the components render every language and the site shows the reader's
const hero = {}, home = {};
for (const [tag, c] of [[siteConf.lang || 'en-US', siteConf], ...Object.entries(siteConf.locales)]) {
  const h = { ...siteConf.home, ...c.home };
  hero[tag] = { title: h.title, slogan: h.slogan, description: h.description, actions: h.actions };
  home[tag] = { benchmark: { ...siteConf._benchmarkResource, ...c._benchmarkResource }, resources: h.resources };
  delete c._benchmarkResource;
}
await writeFile(path.join(ws, 'src/site/hero.json'), JSON.stringify(hero, null, 2) + '\n');
await writeFile(path.join(ws, 'src/site/home.json'), JSON.stringify(home, null, 2) + '\n');
if (await stat(path.join(conf, 'translations')).catch(() => null)) {
  await rm(path.join(ws, 'translations'), { recursive: true, force: true });
  await cp(path.join(conf, 'translations'), path.join(ws, 'translations'), { recursive: true });
}
const indexTs = path.join(ws, 'src/index.ts');
const src = await readFile(indexTs, 'utf8');
// replace the kbPackage `site: {...}` value (balanced braces)
const at = src.search(/\bsite:\s*\{/);
if (at < 0) { console.error('src/index.ts has no kbPackage site setting'); process.exit(1); }
let i = src.indexOf('{', at), depth = 0, end = -1;
for (; i < src.length; i++) { if (src[i] === '{') depth++; else if (src[i] === '}' && --depth === 0) { end = i + 1; break; } }
await writeFile(indexTs, src.slice(0, at) + `site: ${JSON.stringify({ ...siteConf, base: kbBase })}` + src.slice(end));
execFileSync('./node_modules/.bin/context', ['build'], { cwd: ws, stdio: 'inherit' });
const out = (await readdir(path.join(ws, 'dist'))).filter(d => d.endsWith('-site'));
if (out.length !== 1) { console.error(`expected one dist/*-site directory, found ${out.length}`); process.exit(1); }
const target = path.join(site, 'public/kb');
await rm(target, { recursive: true, force: true });
await cp(path.join(ws, 'dist', out[0]), target, { recursive: true });
const version = JSON.parse(await readFile(path.join(ws, 'package.json'), 'utf8')).dependencies?.['@c4a/context'] || 'unknown';
await writeFile(path.join(target, 'README.md'), `# Context's knowledge site

This folder is the website Context generated from the knowledge built in this benchmark
(\`builds/context/workspace/\`), copied unedited. It was produced from a copy of that workspace
with the website settings in \`site/kb-site/\` (title, homepage, languages, theme, banner, translations) and \`base: "${kbBase}"\` added to its \`kbPackage\` \`site\`, then \`./node_modules/.bin/context build\`
(@c4a/context ${version}). Regenerate with \`SITE_BASE=${siteBase} bun run scripts/build-kb.mjs --workspace <copy>\`.

Base: \`${kbBase}\`
`);
console.log(`Knowledge site (base ${kbBase}) copied to site/public/kb/`);
