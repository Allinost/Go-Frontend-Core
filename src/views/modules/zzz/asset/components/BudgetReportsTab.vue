<template>
  <div class="asset-hub">
    <div class="asset-hub__header">
      <div>
        <h3 class="asset-hub__title">预算与报表</h3>
        <p class="asset-hub__subtitle">预算组计划、支出洞察、预算分类规则、月度账单与年度报表。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <BudgetTab v-if="isBudgetSub" :key="active" :sub="active" embedded />
    <BillsTab v-else-if="active === 'bills'" />
    <ReportTab v-else />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BudgetTab from './BudgetTab.vue'
import BillsTab from './BillsTab.vue'
import ReportTab from './ReportTab.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const tabs = [
  { label: '预算组计划', value: 'groups' },
  { label: '支出洞察', value: 'insights' },
  { label: '预算与分类规则', value: 'legacy' },
  { label: '月度账单', value: 'bills' },
  { label: '年度报表', value: 'report' },
]
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})
const isBudgetSub = computed(() => ['groups', 'insights', 'legacy'].includes(active.value))

function setActive(value: string) {
  if (tabs.some((tab) => tab.value === value)) emit('update:sub', value)
}
</script>
