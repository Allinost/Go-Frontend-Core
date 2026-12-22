<template>
  <div class="ia-section">
    <div class="ia-section__header">
      <div>
        <h2 class="ia-section__title">数据管理</h2>
        <p class="ia-section__subtitle">标的资料、数据导入、待复核、任务触发与市场数据源。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <component :is="currentView" :key="active" embedded @go-review="setActive('review')" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AssetsView from './AssetsView.vue'
import ImportView from './ImportView.vue'
import ImportReviewView from './ImportReviewView.vue'
import TasksView from './TasksView.vue'
import MarketDataView from '../../marketdata/index.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const tabs = [
  { label: '标的资料', value: 'assets' },
  { label: '数据导入', value: 'import' },
  { label: '导入待复核', value: 'review' },
  { label: '任务触发', value: 'tasks' },
  { label: '市场数据源', value: 'marketdata' },
]
const viewMap = {
  assets: AssetsView,
  import: ImportView,
  review: ImportReviewView,
  tasks: TasksView,
  marketdata: MarketDataView,
}
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})
const currentView = computed(() => viewMap[active.value as keyof typeof viewMap] || AssetsView)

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
