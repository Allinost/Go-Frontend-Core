<template>
  <div class="ia-section">
    <div class="ia-section__header">
      <div>
        <h2 class="ia-section__title">选股与指数</h2>
        <p class="ia-section__subtitle">潜力股/质量股筛选与主要指数趋势分析。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <component :is="currentView" :key="active" embedded />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ScreenView from './ScreenView.vue'
import IndexAnalysisView from './IndexAnalysisView.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const tabs = [
  { label: '个股筛选', value: 'screen' },
  { label: '指数分析', value: 'index' },
]
const viewMap = { screen: ScreenView, index: IndexAnalysisView }
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})
const currentView = computed(() => viewMap[active.value as keyof typeof viewMap] || ScreenView)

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
