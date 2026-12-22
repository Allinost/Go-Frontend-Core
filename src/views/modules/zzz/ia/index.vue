<template>
  <div class="ia-page">
    <div class="ia-page__header">
      <div>
        <h2 class="ia-page__title">投资分析</h2>
        <div class="ia-page__subtitle">组合总览 · 交易情况 · 分析报告 · 决策与监控 · 账户与数据</div>
      </div>
    </div>

    <div class="ia-page__body">
      <aside ref="navRef" class="ia-nav">
        <div v-for="group in groups" :key="group.label" class="ia-nav__group">
          <div class="ia-nav__label">{{ group.label }}</div>
          <button
            v-for="tab in group.items"
            :key="tab.value"
            type="button"
            class="ia-nav__item"
            :class="{ 'ia-nav__item--active': activeTab === tab.value }"
            :aria-current="activeTab === tab.value ? 'page' : undefined"
            @click="selectTab(tab.value)"
          >
            {{ tab.label }}
          </button>
        </div>
      </aside>

      <section class="ia-page__content">
        <component :is="currentView" :key="viewKey" v-bind="viewProps" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Component } from 'vue'

import OverviewView from './views/OverviewView.vue'
import AccountsView from './views/AccountsView.vue'
import PositionsView from './views/PositionsView.vue'
import AllocationsView from './views/AllocationsView.vue'
import FxRatesView from './views/FxRatesView.vue'
import AlertsView from './views/AlertsView.vue'
import PerformanceReportView from './views/PerformanceReportView.vue'
import TradeReportsView from './views/TradeReportsView.vue'
import MarketToolsView from './views/MarketToolsView.vue'
import TradeFundsView from './views/TradeFundsView.vue'
import DataToolsView from './views/DataToolsView.vue'
import { iaNavGroups, iaSubTabs, resolveIaRouteTab, resolveIaSub } from './navigation'

const groups = iaNavGroups

const viewMap: Record<string, Component> = {
  overview: OverviewView,
  accounts: AccountsView,
  positions: PositionsView,
  allocations: AllocationsView,
  'fx-rates': FxRatesView,
  alerts: AlertsView,
  performance: PerformanceReportView,
  'trade-reports': TradeReportsView,
  transactions: TradeFundsView,
  'market-tools': MarketToolsView,
  'data-tools': DataToolsView,
}

const route = useRoute()
const router = useRouter()

const navRef = ref<HTMLElement>()
const initialResolved = resolveIaRouteTab(route.query.tab, route.query.sub)
const activeTab = ref(initialResolved.tab)
const activeSub = ref(resolveIaSub(initialResolved.tab, initialResolved.sub ?? route.query.sub))
const currentView = computed(() => viewMap[activeTab.value] || OverviewView)
const currentSubTabs = computed(() => iaSubTabs[activeTab.value] || [])
// 子页签由父级统一持有并经 ?sub= 同步；切换主 Tab 不因 sub 变化重建页面壳。
const viewKey = computed(() => activeTab.value)
const viewProps = computed(() => {
  if (!currentSubTabs.value.length) return {}
  return { sub: activeSub.value, 'onUpdate:sub': selectSub }
})

function canonicalQuery(tab: string, sub: string) {
  const query: Record<string, any> = { ...route.query, tab }
  if (sub) query.sub = sub
  else delete query.sub
  return query
}

function applyRoute(tabValue: unknown, subValue: unknown) {
  const resolved = resolveIaRouteTab(tabValue, subValue)
  if (resolved.tab !== activeTab.value) activeTab.value = resolved.tab
  const nextSub = resolveIaSub(resolved.tab, resolved.sub ?? subValue)
  activeSub.value = nextSub
  const currentTab = typeof route.query.tab === 'string' ? route.query.tab : ''
  const currentSub = typeof route.query.sub === 'string' ? route.query.sub : ''
  if (currentTab !== resolved.tab || currentSub !== nextSub) {
    void router.replace({ query: canonicalQuery(resolved.tab, nextSub) })
  }
}

function selectTab(value: string) {
  if (!viewMap[value]) return
  activeTab.value = value
  activeSub.value = resolveIaSub(value)
  const query = canonicalQuery(value, activeSub.value)
  if (route.query.tab !== value || route.query.sub !== activeSub.value) router.replace({ query })
}

function selectSub(value: string) {
  const tab = activeTab.value
  const subs = iaSubTabs[tab] || []
  if (!subs.some((sub) => sub.value === value)) return
  activeSub.value = value
  if (route.query.tab !== tab || route.query.sub !== value) {
    router.replace({ query: canonicalQuery(tab, value) })
  }
}

watch(
  () => [route.query.tab, route.query.sub],
  ([tab, sub]) => applyRoute(tab, sub),
)

onMounted(() => applyRoute(route.query.tab, route.query.sub))

watch(activeTab, () => {
  nextTick(() => {
    navRef.value?.querySelector<HTMLElement>('.ia-nav__item--active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
})
</script>

<style lang="scss" scoped>
.ia-page {
  &__header {
    margin-bottom: $nk-spacing-lg;
  }
  &__title {
    font-size: $nk-font-size-xl;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }
  &__subtitle {
    margin-top: 4px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }
  &__body {
    display: flex;
    gap: $nk-spacing-lg;
    align-items: flex-start;
  }
  &__content {
    flex: 1;
    min-width: 0;
  }
}

.ia-nav {
  width: 176px;
  flex-shrink: 0;
  padding: 12px 10px;
  border: 1px solid $nk-color-neutral-100;
  border-radius: 12px;
  background: color-mix(in srgb, $nk-color-neutral-0 88%, $nk-color-neutral-50);
  box-shadow: 0 4px 18px color-mix(in srgb, #0f172a 4%, transparent);
  position: sticky;
  top: 12px;

  &__group + &__group {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px dashed $nk-color-neutral-100;
  }
  &__label {
    padding: 2px 8px 6px;
    font-size: 11px;
    font-weight: 600;
    color: $nk-color-neutral-400;
    letter-spacing: 0.06em;
  }
  &__item {
    position: relative;
    display: block;
    width: 100%;
    padding: 8px 10px 8px 12px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    text-align: left;
    font-size: 13px;
    color: $nk-color-neutral-700;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }
  &__item:hover {
    background: color-mix(in srgb, $nk-color-primary-500 6%, $nk-color-neutral-0);
    color: $nk-color-neutral-900;
  }
  &__item--active {
    background: color-mix(in srgb, $nk-color-primary-500 10%, $nk-color-neutral-0);
    color: $nk-color-primary-600;
    font-weight: 600;
  }
  &__item--active::before {
    content: '';
    position: absolute;
    left: 3px;
    top: 8px;
    bottom: 8px;
    width: 3px;
    border-radius: 999px;
    background: $nk-color-primary-500;
  }
}

@media (max-width: 900px) {
  .ia-page__body {
    flex-direction: column;
  }
  .ia-page__content {
    width: 100%;
    overflow-x: auto;
  }
  .ia-nav {
    position: static;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
    border-radius: 10px;
  }
  .ia-nav::-webkit-scrollbar {
    display: none;
  }
  .ia-nav__group {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 4px;
  }
  .ia-nav__group + .ia-nav__group {
    margin: 0;
    padding: 0 0 0 6px;
    border-top: 0;
    border-left: 1px dashed $nk-color-neutral-200;
  }
  .ia-nav__label {
    display: none;
  }
  .ia-nav__item {
    width: auto;
    padding: 7px 10px;
    white-space: nowrap;
    font-size: 12px;
  }
  .ia-nav__item--active::before {
    display: none;
  }
}
</style>

<style lang="scss">
.ia-data-panel {
  border: 1px solid var(--nk-color-neutral-200);
  border-radius: 12px;
  background: var(--nk-color-neutral-0);
  overflow-x: auto;
  box-shadow: 0 4px 18px color-mix(in srgb, #0f172a 4%, transparent);
}

.ia-data-panel > table {
  width: 100%;
  border-collapse: collapse;
}

.ia-data-panel > .nk-empty {
  padding: 24px 0;
}

.ia-stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: var(--nk-spacing-md);
  margin-bottom: var(--nk-spacing-lg);
}

.ia-stat-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 16px;
  border: 1px solid var(--nk-color-neutral-200);
  border-radius: 12px;
  background: var(--nk-color-neutral-0);
  box-shadow: 0 4px 18px color-mix(in srgb, #0f172a 4%, transparent);
}

.ia-stat-card > span {
  font-size: 12px;
  color: var(--nk-color-neutral-500);
}

.ia-stat-card > strong {
  font-size: 20px;
  font-weight: 600;
  color: var(--nk-color-neutral-900);
}

.ia-stat-card > em {
  font-style: normal;
  font-size: 12px;
  color: var(--nk-color-neutral-400);
}

@media (max-width: 640px) {
  .ia-stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

<style lang="scss">
// 列表页的表格统一成卡片式外观；放在非 scoped 块中以便作用到子视图。
.ia-page__content {
  > div > table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    background: $nk-color-neutral-0;
    border: 1px solid $nk-color-neutral-100;
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
    th {
      padding: 11px 14px;
      background: $nk-color-neutral-50;
      border-bottom: 1px solid $nk-color-neutral-100;
      font-weight: $nk-font-weight-medium;
      color: $nk-color-neutral-600;
      font-size: $nk-font-size-sm;
      text-align: left;
      white-space: nowrap;
    }
    td {
      padding: 11px 14px;
      border-bottom: 1px solid $nk-color-neutral-100;
      color: $nk-color-neutral-800;
      text-align: left;
      white-space: nowrap;
    }
    tbody tr:last-child td {
      border-bottom: 0;
    }
    tbody tr:hover td {
      background: $nk-color-neutral-50;
    }
    .text-right {
      text-align: right;
    }
  }
}
</style>
