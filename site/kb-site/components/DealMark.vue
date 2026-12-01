<script setup>
// Top-bar brand: a small two-candle mark (navy and emerald) and the site title in every site language,
// since the brand slot replaces the title.
import { useData } from 'vitepress'
const { site, theme } = useData()
</script>

<template>
  <span class="deal-brand">
    <svg class="deal-mark" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
      <path d="M5 2.5v11M11 1.5v11" />
      <rect x="3" y="5" width="4" height="6" rx="0.8" class="down" />
      <rect x="9" y="3.5" width="4" height="5.5" rx="0.8" class="up" />
    </svg>
    <template v-if="theme.contextLocales?.titles">
      <span v-for="(title, tag) in theme.contextLocales.titles" :key="tag" :data-context-locales="tag" :lang="tag">{{ title }}</span>
    </template>
    <span v-else>{{ site.title }}</span>
  </span>
</template>

<style scoped>
.deal-brand { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
path { stroke: var(--context-muted-text); stroke-width: 1; fill: none; }
.down { fill: var(--context-brand); }
.up { fill: var(--context-accent); }
</style>
