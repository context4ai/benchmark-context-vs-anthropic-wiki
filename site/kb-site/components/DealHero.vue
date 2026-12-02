<script setup>
// Homepage banner: the configured hero copy (every site language; the site shows the reader's) beside a market
// chart that tells the deal once on load. The marked prices and dates come from the filings (agreed at $44.00,
// raised to $46.50, closed in cash); the candles and the line before the agreement are illustrative.
// Chart space is 0-100 on both axes, stretched to fit the banner.
import { VPButton } from 'vitepress/theme'
import { useData } from 'vitepress'
import hero from '../hero.json'
const { lang } = useData()
const y = p => 92 - (p - 35) * 76 / 14
// [x, open, close]: before the agreement, between agreement and amendment, between amendment and closing
const candles = [[6, 36.4, 37.0], [14, 37.0, 38.2], [22, 38.2, 37.6], [30, 37.6, 39.6], [38, 43.1, 43.6], [46, 43.6, 43.3], [54, 43.3, 43.8],
  [62, 45.9, 46.3], [70, 46.3, 46.1], [78, 46.1, 46.4]].map(([x, o, c], i) => ({
  x, o: y(o), c: y(c), h: y(Math.max(o, c) + 0.25 + (i * 7 % 5) * 0.06), l: y(Math.min(o, c) - 0.25 - (i * 3 % 4) * 0.06), up: c >= o,
}))
const pts = [...candles.slice(0, 4).map(k => [k.x, k.c]), [34, y(39.6)], [34, y(44)], [58, y(44)], [58, y(46.5)], [88, y(46.5)]]
const path = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px},${py.toFixed(2)}`).join(' ')
const area = `${path} L88,100 L${pts[0][0]},100 Z`
// the line is revealed left to right at constant speed, so each marker appears when the line reaches it
const DRAW_AT = 0.2, DRAW_FOR = 2.6, X0 = pts[0][0], X1 = pts[pts.length - 1][0]
const at = x => (DRAW_AT + DRAW_FOR * (x - X0) / (X1 - X0)).toFixed(2)
const events = [
  { x: 34, y: y(44), delay: at(34), place: 'below-right', text: { 'en-US': 'May 13, 2024 · agreed at $44.00', 'zh-CN': '2024 年 5 月 13 日 · 以 $44.00 达成协议' } },
  { x: 58, y: y(46.5), delay: at(58), place: 'above-left', text: { 'en-US': 'Sep 9, 2024 · raised to $46.50', 'zh-CN': '2024 年 9 月 9 日 · 上调至 $46.50' } },
  { x: 88, y: y(46.5), delay: at(88), place: 'above-end', text: { 'en-US': 'Oct 17, 2024 · closed, $46.50 in cash', 'zh-CN': '2024 年 10 月 17 日 · 以每股 $46.50 现金完成交割' } },
]
const levels = [[36.5], [40], [44, '$44.00'], [46.5, '$46.50']].map(([p, label]) => ({ y: y(p), label }))
const caption = { 'en-US': 'Illustrative chart · marked prices and dates from the filings', 'zh-CN': '示意图 · 标注的价格和日期来自原始文件' }
const ticker = {
  'en-US': 'Equity commitments up to $2.826B · Term loan $2.3B (2.1B at closing) · 97.5% of voting power tendered · FY2023 adjusted EBITDA $235.4M · Advisor fees ~$45M each',
  'zh-CN': '股权承诺最高 $2.826B · 定期贷款 $2.3B（交割时 $2.1B）· 97.5% 投票权接受要约 · FY2023 调整后 EBITDA $235.4M · 两家顾问各约 $45M',
}
</script>

<template>
  <section class="deal-hero">
    <div class="deal-hero__chart" role="img" :aria-label="caption[lang] || caption['en-US']">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <clipPath id="deal-reveal"><rect class="reveal" :x="X0 - 1" y="0" :width="X1 - X0 + 2" height="100" /></clipPath>
          <linearGradient id="deal-area-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="area-top" /><stop offset="0.55" class="area-bottom" /></linearGradient>
          <linearGradient id="deal-shine-fill"><stop offset="0" stop-color="#fff" stop-opacity="0" /><stop offset="0.5" stop-color="#fff" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></linearGradient>
          <mask id="deal-shine" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect class="shine" x="-14" y="0" width="14" height="100" fill="url(#deal-shine-fill)" /></mask>
        </defs>
        <line v-for="l in levels" :key="l.y" :class="['level', { priced: l.label }]" x1="0" x2="100" :y1="l.y" :y2="l.y" />
        <g v-for="(k, i) in candles" :key="i" :class="['candle', k.up ? 'up' : 'down']" :style="{ animationDelay: `${(0.1 + 0.16 * i).toFixed(2)}s` }">
          <line :x1="k.x" :x2="k.x" :y1="k.h" :y2="k.l" />
          <rect :x="k.x - 2.2" :y="Math.min(k.o, k.c)" width="4.4" :height="Math.max(1.2, Math.abs(k.o - k.c))" />
        </g>
        <g clip-path="url(#deal-reveal)">
          <path :d="area" class="area" />
          <path :d="path" class="price" />
        </g>
        <path :d="path" class="shimmer" mask="url(#deal-shine)" />
      </svg>
      <span v-for="l in levels.filter(l => l.label)" :key="l.label" class="level-label" :style="{ top: `${l.y}%` }" aria-hidden="true">{{ l.label }}</span>
      <template v-for="(e, i) in events" :key="i">
        <span class="mark" :style="{ left: `${e.x}%`, top: `${e.y}%`, animationDelay: `${e.delay}s` }" aria-hidden="true" />
        <span :class="['tag', e.place]" :style="{ left: `${e.x}%`, top: `${e.y}%`, animationDelay: `${(+e.delay + 0.12).toFixed(2)}s` }" aria-hidden="true">
          <span v-for="(text, tag) in e.text" :key="tag" :data-context-locales="tag" :lang="tag">{{ text }}</span>
        </span>
      </template>
      <span class="caption" aria-hidden="true"><span v-for="(text, tag) in caption" :key="tag" :data-context-locales="tag" :lang="tag">{{ text }}</span></span>
    </div>
    <ol class="deal-legend" aria-hidden="true">
      <li v-for="(e, i) in events" :key="i"><span v-for="(text, tag) in e.text" :key="tag" :data-context-locales="tag" :lang="tag">{{ text }}</span></li>
    </ol>
    <div v-for="(h, tag) in hero" :key="tag" class="deal-hero__body" :data-context-locales="tag" :lang="tag">
      <h1 class="name">{{ h.title }}</h1>
      <p class="text">{{ h.slogan }}</p>
      <p class="tagline">{{ h.description }}</p>
      <div class="actions">
        <VPButton v-for="a in h.actions" :key="a.text" :theme="a.theme" :text="a.text" :href="a.link" size="medium" />
      </div>
    </div>
    <div class="deal-ticker">
      <div class="deal-ticker__track">
        <span v-for="n in 2" :key="n" class="deal-ticker__run" :aria-hidden="n === 2 ? 'true' : null">
          <span v-for="(text, tag) in ticker" :key="tag" :data-context-locales="tag" :lang="tag">{{ text }}</span>
        </span>
      </div>
    </div>
  </section>
</template>

<style>
/* Finance accents for the whole site, built on Context's theme variables. */
:root { --deal-gold: #c9a227; --deal-link: var(--context-accent); }
.vp-doc table { font-variant-numeric: tabular-nums; }
.vp-doc a { color: var(--deal-link); text-decoration-color: color-mix(in srgb, var(--deal-link) 40%, transparent); }
.vp-doc a:hover { text-decoration-color: var(--deal-link); }
.vp-doc table th { color: var(--context-text); }
.vp-doc mark { background: color-mix(in srgb, var(--deal-gold) 28%, transparent); color: inherit; }
.dark .VPButton.brand { color: #0b1f3a; }
/* Context's map-card rule for the page count (".context-home-map-card-heading span", 11px) also matches the
   per-language spans inside translated card titles; keep those at the title's size and colour. */
.context-home-map-card-heading h3 span { font-size: inherit; color: inherit; }
</style>

<style scoped>
.deal-hero { position: relative; overflow: hidden; max-width: 1440px; margin: 0 auto; padding: 72px 32px 100px; }
/* chart: right half beside the copy; one-shot story (candles, line, markers), then only a glint along the line every 8 s */
.deal-hero__chart { position: absolute; top: 64px; bottom: 92px; left: max(50%, 720px); right: 32px; pointer-events: none; }
.deal-hero__chart svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.deal-hero__chart line, .deal-hero__chart path, .deal-hero__chart rect { vector-effect: non-scaling-stroke; }
.level { stroke: var(--context-border); stroke-width: 1; }
.level.priced { stroke-dasharray: 3 4; }
.level-label { position: absolute; right: 0; transform: translateY(calc(-100% - 3px)); font-size: 11px; line-height: 1; color: var(--context-muted-text); font-variant-numeric: tabular-nums; }
.candle { transform-box: fill-box; transform-origin: center; animation: deal-grow 0.5s ease-out backwards; }
.candle line { stroke-width: 1.5; }
.candle rect { stroke-width: 1; }
.candle.up line { stroke: color-mix(in srgb, var(--context-accent) 60%, transparent); }
.candle.up rect { fill: color-mix(in srgb, var(--context-accent) 40%, transparent); stroke: color-mix(in srgb, var(--context-accent) 55%, transparent); }
.candle.down line { stroke: color-mix(in srgb, var(--context-muted-text) 55%, transparent); }
.candle.down rect { fill: color-mix(in srgb, var(--context-muted-text) 36%, transparent); stroke: color-mix(in srgb, var(--context-muted-text) 50%, transparent); }
.area { stroke: none; fill: url(#deal-area-fill); }
.area-top { stop-color: var(--context-brand); stop-opacity: 0.07; }
.area-bottom { stop-color: var(--context-brand); stop-opacity: 0; }
.price { fill: none; stroke: var(--context-brand); stroke-width: 2.25; stroke-linejoin: round; stroke-linecap: round; }
.reveal { transform-box: fill-box; transform-origin: left; animation: deal-draw 2.6s linear 0.2s backwards; }
.shimmer { fill: none; stroke: var(--deal-gold); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
.shine { transform: translateX(-20px); animation: deal-shimmer 8s ease-in-out 3.6s infinite; }
.mark { position: absolute; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%; background: var(--deal-gold);
  box-shadow: 0 0 0 2px var(--context-background), 0 0 0 7px color-mix(in srgb, var(--deal-gold) 22%, transparent); animation: deal-pop 0.45s cubic-bezier(.3, 1.6, .5, 1) backwards; }
.tag { position: absolute; padding: 3px 8px; border: 1px solid var(--context-border); border-radius: 5px; white-space: nowrap; font-size: 12.5px; line-height: 17px;
  color: var(--context-text); background: color-mix(in srgb, var(--context-surface) 92%, transparent); box-shadow: 0 1px 2px rgb(0 0 0 / 4%); animation: deal-fade 0.5s ease-out backwards; }
.tag.below-right { margin: 14px 0 0 10px; }
.tag.above-left { transform: translate(calc(-100% - 12px), calc(-100% - 12px)); }
.tag.above-end { transform: translate(calc(-100% + 14px), calc(-100% - 50px)); }
.caption { position: absolute; right: 0; bottom: -22px; font-size: 11px; color: var(--context-muted-text); opacity: 0.85; }
@keyframes deal-draw { from { transform: scaleX(0); } to { transform: none; } }
@keyframes deal-grow { from { opacity: 0; transform: scaleY(0.2); } to { opacity: 1; transform: none; } }
@keyframes deal-pop { from { opacity: 0; transform: scale(0.3); } to { opacity: 1; transform: none; } }
@keyframes deal-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes deal-shimmer { 0% { transform: translateX(0); } 30%, 100% { transform: translateX(114px); } }
/* ticker: facts from the filings, drifting slowly along the bottom edge */
.deal-ticker { position: absolute; left: 0; right: 0; bottom: 14px; height: 30px; overflow: hidden; pointer-events: none;
  border-top: 1px solid color-mix(in srgb, var(--context-border) 70%, transparent);
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
.deal-ticker__track { display: flex; width: max-content; animation: deal-tick 90s linear infinite; }
.deal-ticker__run { padding: 0 32px; font-size: 12px; line-height: 30px; letter-spacing: 0.01em; white-space: nowrap; font-variant-numeric: tabular-nums;
  color: var(--context-muted-text); opacity: 0.95; }
@keyframes deal-tick { to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) {
  .candle, .reveal, .mark, .tag, .deal-ticker__track { animation: none; }
  .shimmer { display: none; }
}
.deal-hero__body { position: relative; max-width: 760px; }
.name { text-wrap: balance; margin: 0; font-size: clamp(34px, 5vw, 52px); line-height: 1.1; font-weight: 750; letter-spacing: -0.02em; color: var(--context-brand); }
.name::after { content: ''; display: block; width: 56px; height: 3px; margin-top: 14px; border-radius: 2px; background: var(--deal-gold); }
.text { text-wrap: balance; margin: 18px 0 0; font-size: clamp(22px, 3vw, 32px); line-height: 1.25; font-weight: 650; letter-spacing: -0.01em; color: var(--context-text); }
.tagline { margin: 14px 0 0; max-width: 680px; font-size: 16px; line-height: 1.65; color: var(--context-muted-text); }
.actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
/* below 1200px the copy narrows to the left half; below 1000px the chart sits faintly behind it without tags */
@media (max-width: 1199px) { .deal-hero__body { max-width: calc(50% - 40px); } .deal-hero__chart { left: 50%; } }
/* below 1000px the copy comes first and the chart follows at full width; below 600px the date chips move into a legend under the chart */
.deal-legend { display: none; }
@media (max-width: 999px) {
  .deal-hero { display: flex; flex-direction: column; padding-bottom: 76px; }
  .deal-hero__body { max-width: 760px; }
  .deal-hero__chart { order: 1; position: relative; top: auto; bottom: auto; left: auto; right: auto; width: 100%; height: clamp(220px, 42vw, 340px); margin: 36px 0 30px; }
  .deal-legend { order: 2; }
}
@media (max-width: 599px) {
  .deal-hero { padding: 40px 16px 84px; }
  .deal-hero__chart { height: 210px; margin: 28px 0 28px; }
  .tag { display: none; }
  .level-label { right: auto; left: 0; }
  .deal-legend { display: grid; gap: 6px; margin: 2px 0 8px; padding: 0; list-style: none; font-size: 12.5px; line-height: 1.4; color: var(--context-text); }
  .deal-legend li { display: flex; align-items: baseline; gap: 8px; }
  .deal-legend li::before { content: ''; flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--deal-gold); transform: translateY(-1px); }
}
</style>
