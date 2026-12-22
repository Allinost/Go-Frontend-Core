<template>
  <div class="asset-hub">
    <div class="asset-hub__header">
      <div>
        <h3 class="asset-hub__title">财富总览</h3>
        <p class="asset-hub__subtitle">综合财富视角与资产视角统一入口；IA 对账统一在综合财富页展示。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <component :is="currentView" :key="active" embedded />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import OverviewTab from './OverviewTab.vue'
import WealthTab from './WealthTab.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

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

function setActive(value: string) {
  if (tabs.some((tab) => tab.value === value)) emit('update:sub', value)
}
</script>
