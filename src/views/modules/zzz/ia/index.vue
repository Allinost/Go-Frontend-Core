<template>
  <div class="ia-page">
    <div class="ia-page__header">
      <div>
        <h2 class="ia-page__title">投资分析</h2>
        <div class="ia-page__subtitle">账户 · 标的 · 持仓 · 交易 · 分析报表 · 工具</div>
      </div>
    </div>

    <div class="ia-page__body">
      <aside class="ia-nav">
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
        <component :is="currentView" :key="activeTab" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Component } from 'vue'

import OverviewView from './views/OverviewView.vue'
import AccountsView from './views/AccountsView.vue'
import AssetsView from './views/AssetsView.vue'
import PositionsView from './views/PositionsView.vue'
import TransactionsView from './views/TransactionsView.vue'
import CashFlowsView from './views/CashFlowsView.vue'
import AllocationsView from './views/AllocationsView.vue'
import FeesView from './views/FeesView.vue'
import FxRatesView from './views/FxRatesView.vue'
import DcaPlansView from './views/DcaPlansView.vue'
import AlertsView from './views/AlertsView.vue'
import AdviceView from './views/AdviceView.vue'
import RiskView from './views/RiskView.vue'
import EquityCurveView from './views/EquityCurveView.vue'
import ReturnsView from './views/ReturnsView.vue'
import TradesReviewView from './views/TradesReviewView.vue'
import DividendReportView from './views/DividendReportView.vue'
import FeesReportView from './views/FeesReportView.vue'
import ScreenView from './views/ScreenView.vue'
import IndexAnalysisView from './views/IndexAnalysisView.vue'
import ImportView from './views/ImportView.vue'
import TasksView from './views/TasksView.vue'

type TabItem = { label: string; value: string }
type NavGroup = { label: string; items: TabItem[] }

const groups: NavGroup[] = [
  {
    label: '概览',
    items: [
      { label: '资产总览', value: 'overview' },
      { label: '持仓列表', value: 'positions' },
      { label: '买卖建议', value: 'advice' },
    ],
  },
  {
    label: '账户与资产',
    items: [
      { label: '账户管理', value: 'accounts' },
      { label: '标的管理', value: 'assets' },
      { label: '资产配置', value: 'allocations' },
    ],
  },
  {
    label: '交易与流水',
    items: [
      { label: '交易记录', value: 'transactions' },
      { label: '资金流水', value: 'cash-flows' },
      { label: '独立费用', value: 'fees' },
      { label: '定投计划', value: 'dca' },
    ],
  },
  {
    label: '分析报告',
    items: [
      { label: '风险指标', value: 'risk' },
      { label: '收益曲线', value: 'equity-curve' },
      { label: '收益率', value: 'returns' },
      { label: '交易复盘', value: 'trades-review' },
      { label: '分红报告', value: 'dividends' },
      { label: '费用报告', value: 'fees-report' },
    ],
  },
  {
    label: '工具',
    items: [
      { label: '汇率', value: 'fx-rates' },
      { label: '价格告警', value: 'alerts' },
      { label: '个股筛选', value: 'screen' },
      { label: '指数分析', value: 'index-analysis' },
      { label: '数据导入', value: 'import' },
      { label: '任务触发', value: 'tasks' },
    ],
  },
]

const viewMap: Record<string, Component> = {
  overview: OverviewView,
  accounts: AccountsView,
  assets: AssetsView,
  positions: PositionsView,
  transactions: TransactionsView,
  'cash-flows': CashFlowsView,
  allocations: AllocationsView,
  fees: FeesView,
  'fx-rates': FxRatesView,
  dca: DcaPlansView,
  alerts: AlertsView,
  advice: AdviceView,
  risk: RiskView,
  'equity-curve': EquityCurveView,
  returns: ReturnsView,
  'trades-review': TradesReviewView,
  dividends: DividendReportView,
  'fees-report': FeesReportView,
  screen: ScreenView,
  'index-analysis': IndexAnalysisView,
  import: ImportView,
  tasks: TasksView,
}

const route = useRoute()
const router = useRouter()

const initialTab = typeof route.query.tab === 'string' && viewMap[route.query.tab] ? route.query.tab : 'overview'
const activeTab = ref(initialTab)
const currentView = computed(() => viewMap[activeTab.value] || OverviewView)

function selectTab(value: string) {
  activeTab.value = value
}

watch(activeTab, (value) => {
  if (route.query.tab !== value) {
    router.replace({ query: { ...route.query, tab: value } })
  }
})

watch(
  () => route.query.tab,
  (value) => {
    if (typeof value === 'string' && viewMap[value] && value !== activeTab.value) {
      activeTab.value = value
    }
  },
)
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
  width: 168px;
  flex-shrink: 0;
  padding: 10px 8px;
  border: 1px solid $nk-color-neutral-100;
  border-radius: 10px;
  background: $nk-color-neutral-0;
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
    color: $nk-color-neutral-400;
    letter-spacing: 0.04em;
  }
  &__item {
    display: block;
    width: 100%;
    padding: 7px 10px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    text-align: left;
    font-size: 13px;
    color: $nk-color-neutral-700;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }
  &__item:hover {
    background: $nk-color-neutral-50;
    color: $nk-color-neutral-900;
  }
  &__item--active {
    background: rgba(22, 119, 255, 0.08);
    color: $nk-color-primary-600;
    font-weight: 600;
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
  }
  .ia-nav__group {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
  }
  .ia-nav__group + .ia-nav__group {
    margin-top: 8px;
    padding-top: 8px;
  }
  .ia-nav__label {
    width: 100%;
  }
  .ia-nav__item {
    width: auto;
  }
}
</style>
