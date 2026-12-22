<template>
  <div class="asset-hub">
    <div class="asset-hub__header">
      <div>
        <h3 class="asset-hub__title">财富总览</h3>
        <p class="asset-hub__subtitle">统一统计区 + 视角切换：综合财富（资产 + 投资）与资产视角；IA 对账统一在综合财富页展示。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>

    <div class="asset-hub__stats">
      <template v-if="active === 'wealth'">
        <NkCard class="asset-stat">
          <div class="asset-stat__label">总资产</div>
          <div class="asset-stat__value">{{ fmt(wealthOverview?.totals?.total_assets) }}</div>
          <div v-if="wealthOverview" class="asset-stat__hint">资产 {{ fmt(wealthOverview.assets?.total_assets) }} + 投资 {{ fmt(wealthOverview.totals?.investment_value) }}</div>
        </NkCard>
        <NkCard class="asset-stat">
          <div class="asset-stat__label">总负债</div>
          <div class="asset-stat__value asset-stat__value--danger">{{ fmt(wealthOverview?.totals?.total_liabilities) }}</div>
        </NkCard>
        <NkCard class="asset-stat">
          <div class="asset-stat__label">净资产</div>
          <div class="asset-stat__value asset-stat__value--primary">{{ fmt(wealthOverview?.totals?.net_worth) }}</div>
        </NkCard>
        <NkCard class="asset-stat">
          <div class="asset-stat__label">流动资产</div>
          <div class="asset-stat__value">{{ fmt(wealthOverview?.totals?.liquid_assets) }}</div>
          <div v-if="wealthOverview" class="asset-stat__hint">含投资现金 {{ fmt(wealthOverview.investments?.cash_balance_cny) }}</div>
        </NkCard>
        <NkCard class="asset-stat">
          <div class="asset-stat__label">投资账户市值</div>
          <div class="asset-stat__value">{{ fmt(wealthOverview?.investments?.total_value_cny) }}</div>
          <div v-if="wealthOverview" class="asset-stat__hint">成本 {{ fmt(wealthOverview.investments?.cost_cny) }} · 浮盈 {{ fmt(wealthOverview.investments?.unrealized_pnl) }}</div>
        </NkCard>
      </template>
      <template v-else>
        <NkCard class="asset-stat">
          <div class="asset-stat__label">总资产</div>
          <div class="asset-stat__value">{{ fmt(assetOverview?.total_assets) }}</div>
        </NkCard>
        <NkCard class="asset-stat">
          <div class="asset-stat__label">总负债</div>
          <div class="asset-stat__value asset-stat__value--danger">{{ fmt(assetOverview?.total_liabilities) }}</div>
        </NkCard>
        <NkCard class="asset-stat">
          <div class="asset-stat__label">净资产</div>
          <div class="asset-stat__value asset-stat__value--primary">{{ fmt(assetOverview?.net_worth) }}</div>
        </NkCard>
        <NkCard class="asset-stat">
          <div class="asset-stat__label">账户 / 条目</div>
          <div class="asset-stat__value">{{ (s.accounts || []).length }} / {{ (s.items || []).length }}</div>
        </NkCard>
      </template>
    </div>

    <component
      :is="currentView"
      :key="active"
      embedded
      v-bind="active === 'wealth' ? { hideStats: true, onLoaded: onWealthLoaded } : {}"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import OverviewTab from './OverviewTab.vue'
import WealthTab from './WealthTab.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()
const s: any = inject('assetTabState')
const wealthOverview = ref<any>(null)
const assetOverview = computed(() => s.overview)

const tabs = [
  { label: '综合财富', value: 'wealth' },
  { label: '资产总览', value: 'overview' },
]
const viewMap = { wealth: WealthTab, overview: OverviewTab }
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})
const currentView = computed(() => viewMap[active.value as keyof typeof viewMap] || WealthTab)

function onWealthLoaded(overview: any) {
  wealthOverview.value = overview
}

function fmt(value?: number | null) {
  const n = Number(value)
  if (value == null || !Number.isFinite(n)) return '—'
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function setActive(value: string) {
  if (tabs.some((tab) => tab.value === value)) emit('update:sub', value)
}
</script>
