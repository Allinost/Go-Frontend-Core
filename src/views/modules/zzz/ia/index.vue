<template>
  <div class="ia-page">
    <div class="ia-page__header">
      <div>
        <h2 class="ia-page__title">投资分析</h2>
        <div class="ia-page__subtitle">资产 · 持仓 · 交易 · 收益风险 · 工具</div>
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
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Component } from 'vue'

import OverviewView from './views/OverviewView.vue'
import AccountsView from './views/AccountsView.vue'
import AssetsView from './views/AssetsView.vue'
import PositionsView from './views/PositionsView.vue'
import TransactionsView from './views/TransactionsView.vue'
import LotsView from './views/LotsView.vue'
import CashFeesView from './views/CashFeesView.vue'
import AllocationsView from './views/AllocationsView.vue'
import FxRatesView from './views/FxRatesView.vue'
import DcaPlansView from './views/DcaPlansView.vue'
import AlertsView from './views/AlertsView.vue'
import AdviceView from './views/AdviceView.vue'
import PerformanceReportView from './views/PerformanceReportView.vue'
import TradeReportsView from './views/TradeReportsView.vue'
import MarketToolsView from './views/MarketToolsView.vue'
import DataToolsView from './views/DataToolsView.vue'

type TabItem = { label: string; value: string }
type NavGroup = { label: string; items: TabItem[] }

const groups: NavGroup[] = [
  {
    label: '资产与持仓',
    items: [
      { label: '资产总览', value: 'overview' },
      { label: '持仓列表', value: 'positions' },
      { label: '账户管理', value: 'accounts' },
      { label: '标的管理', value: 'assets' },
      { label: '资产配置', value: 'allocations' },
    ],
  },
  {
    label: '决策与洞察',
    items: [
      { label: '买卖建议', value: 'advice' },
      { label: '选股与指数', value: 'market-tools' },
      { label: '价格告警', value: 'alerts' },
    ],
  },
  {
    label: '交易与成本',
    items: [
      { label: '交易记录', value: 'transactions' },
      { label: '成本批次', value: 'lots' },
      { label: '资金与费用', value: 'cash-fees' },
      { label: '定投计划', value: 'dca' },
    ],
  },
  {
    label: '分析报告',
    items: [
      { label: '收益与风险', value: 'performance' },
      { label: '交易与费用', value: 'trade-reports' },
    ],
  },
  {
    label: '数据与工具',
    items: [
      { label: '汇率', value: 'fx-rates' },
      { label: '数据与任务', value: 'data-tools' },
    ],
  },
]

const viewMap: Record<string, Component> = {
  overview: OverviewView,
  accounts: AccountsView,
  assets: AssetsView,
  positions: PositionsView,
  transactions: TransactionsView,
  lots: LotsView,
  'cash-fees': CashFeesView,
  allocations: AllocationsView,
  'fx-rates': FxRatesView,
  dca: DcaPlansView,
  alerts: AlertsView,
  advice: AdviceView,
  performance: PerformanceReportView,
  'trade-reports': TradeReportsView,
  'market-tools': MarketToolsView,
  'data-tools': DataToolsView,
}

// 兼容旧链接：把已合并的页签映射到新页面，并保留内部子页签定位。
const legacyTabs: Record<string, { tab: string; sub?: string }> = {
  risk: { tab: 'performance', sub: 'risk' },
  'equity-curve': { tab: 'performance', sub: 'curve' },
  returns: { tab: 'performance', sub: 'returns' },
  attribution: { tab: 'performance', sub: 'attribution' },
  'trades-review': { tab: 'trade-reports', sub: 'trades' },
  dividends: { tab: 'trade-reports', sub: 'dividends' },
  'fees-report': { tab: 'trade-reports', sub: 'fees' },
  'cash-flows': { tab: 'cash-fees', sub: 'cash' },
  fees: { tab: 'cash-fees', sub: 'fees' },
  screen: { tab: 'market-tools', sub: 'screen' },
  'index-analysis': { tab: 'market-tools', sub: 'index' },
  import: { tab: 'data-tools', sub: 'import' },
  review: { tab: 'data-tools', sub: 'review' },
  tasks: { tab: 'data-tools', sub: 'tasks' },
  marketdata: { tab: 'data-tools', sub: 'marketdata' },
}

function resolveRouteTab(value: unknown): { tab: string; sub?: string } {
  // 旧链接合并映射：返回新页面 + 内部子页签。

  const key = typeof value === 'string' ? value : 'overview'
  if (legacyTabs[key]) return legacyTabs[key]
  if (viewMap[key]) return { tab: key }
  return { tab: 'overview' }
}

const route = useRoute()
const router = useRouter()

const navRef = ref<HTMLElement>()
const initialResolved = resolveRouteTab(route.query.tab)
const initialSub = initialResolved.sub || (typeof route.query.sub === 'string' ? route.query.sub : '')
const activeTab = ref(initialResolved.tab)
const activeSub = ref(initialSub)
const currentView = computed(() => viewMap[activeTab.value] || OverviewView)
const viewKey = computed(() => `${activeTab.value}:${activeSub.value}`)
const viewProps = computed(() => (activeSub.value ? { initialSub: activeSub.value } : {}))

function selectTab(value: string) {
  activeTab.value = value
  activeSub.value = ''
  const query: Record<string, any> = { ...route.query, tab: value }
  delete query.sub
  router.replace({ query })
}

watch(
  () => [route.query.tab, route.query.sub],
  ([tab, sub]) => {
    const resolved = resolveRouteTab(tab)
    if (resolved.tab !== activeTab.value) activeTab.value = resolved.tab
    activeSub.value = resolved.sub || (typeof sub === 'string' ? sub : '')
  },
)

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
