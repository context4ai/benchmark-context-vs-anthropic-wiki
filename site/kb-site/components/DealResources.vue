<script setup>
// Homepage resources in every site language: the configured cards plus a card back to the benchmark site, whose
// address is the site base without its last segment (the knowledge site is served at <benchmark>/kb/). That card
// is outside the knowledge site, so it carries target="_self": the VitePress router then leaves it to the browser.
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import home from '../home.json'
const { site } = useData()
const zh = tag => tag.startsWith('zh')
const grids = computed(() => Object.entries(home).map(([tag, h]) => [tag, [
  { ...h.benchmark, href: site.value.base.replace(/[^/]+\/$/, ''), action: zh(tag) ? '访问' : 'Open', outside: true },
  ...h.resources.map(r => ({ ...r, action: zh(tag) ? '访问' : 'Open' })),
  { title: 'LLM Docs', description: zh(tag) ? '面向 Agent 和模型的结构化知识入口。' : 'Structured knowledge entry points for agents and models.', href: withBase('/llms/index.html'), action: zh(tag) ? '打开文档' : 'Open docs', internal: true },
  { title: 'Changelog', description: zh(tag) ? '查看知识内容的版本变化与更新时间。' : 'Review knowledge versions and update history.', href: withBase('/changelog.html'), action: zh(tag) ? '查看更新' : 'View updates', internal: true },
]]))
</script>

<template>
  <section class="context-home-section context-home-resources" aria-labelledby="context-home-resources-title">
    <div class="context-home-section-heading">
      <p class="context-home-kicker">RESOURCES</p>
      <h2 id="context-home-resources-title"><span v-for="tag in Object.keys(home)" :key="tag" :data-context-locales="tag" :lang="tag">{{ zh(tag) ? '工具与资源' : 'Tools and resources' }}</span></h2>
    </div>
    <div v-for="[tag, cards] in grids" :key="tag" class="context-home-resource-grid" :data-context-locales="tag" :lang="tag">
      <article v-for="(c, i) in cards" :key="c.title" class="context-home-resource-card" :style="{ '--context-home-delay': `${35 * i}ms` }">
        <div class="context-home-resource-heading">
          <h3>{{ c.title }}</h3>
          <div class="context-home-resource-actions">
            <a class="context-home-resource-action" :href="c.href" v-bind="c.outside ? { target: '_self' } : c.internal ? {} : { target: '_blank', rel: 'noopener noreferrer' }">{{ c.action }}</a>
          </div>
        </div>
        <p>{{ c.description }}</p>
      </article>
    </div>
  </section>
</template>
