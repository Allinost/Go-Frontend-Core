<template>
  <div class="ia-section">
    <div class="ia-section__header">
      <div>
        <h2 class="ia-section__title">交易与资金</h2>
        <p class="ia-section__subtitle">交易记录、成本批次、定投计划与资金费用统一管理。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <component :is="currentView" :key="active" embedded />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import TransactionsView from './TransactionsView.vue'
import LotsView from './LotsView.vue'
import DcaPlansView from './DcaPlansView.vue'
import CashFlowsView from './CashFlowsView.vue'
import FeesView from './FeesView.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const tabs = [
  { label: '交易记录', value: 'transactions' },
  { label: '成本批次', value: 'lots' },
  { label: '定投计划', value: 'dca' },
  { label: '资金流水', value: 'cash' },
  { label: '独立费用', value: 'fees' },
]
const viewMap = {
  transactions: TransactionsView,
  lots: LotsView,
  dca: DcaPlansView,
  cash: CashFlowsView,
  fees: FeesView,
}
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})
const currentView = computed(() => viewMap[active.value as keyof typeof viewMap] || TransactionsView)

function setActive(value: string) {
  if (tabs.some((tab) => tab.value === value)) emit('update:sub', value)
}
</script>

<style lang="scss" scoped>
.ia-section {
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: $nk-spacing-md;
    flex-wrap: wrap;
    margin-bottom: $nk-spacing-lg;
  }
  &__title {
    margin: 0;
    font-size: $nk-font-size-xl;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }
  &__subtitle {
    margin-top: 4px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }
}
</style>
