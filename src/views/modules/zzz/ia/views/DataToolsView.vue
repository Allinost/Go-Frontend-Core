<template>
  <div class="ia-section">
    <div class="ia-section__header">
      <div>
        <h2 class="ia-section__title">数据与任务</h2>
        <p class="ia-section__subtitle">对账单导入、待复核、任务执行与市场数据源。</p>
      </div>
      <div class="ia-section__tabs">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          class="ia-section__tab"
          :class="{ 'ia-section__tab--active': active === tab.value }"
          @click="active = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>
    <component :is="currentView" :key="active" embedded @go-review="active = 'review'" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ImportView from './ImportView.vue'
import ImportReviewView from './ImportReviewView.vue'
import TasksView from './TasksView.vue'
import MarketDataView from '../../marketdata/index.vue'

const props = defineProps<{ initialSub?: string }>()

const tabs = [
  { label: '数据导入', value: 'import' },
  { label: '导入待复核', value: 'review' },
  { label: '任务触发', value: 'tasks' },
  { label: '市场数据源', value: 'marketdata' },
]
const viewMap = { import: ImportView, review: ImportReviewView, tasks: TasksView, marketdata: MarketDataView }
const active = ref(tabs.some((tab) => tab.value === props.initialSub) ? props.initialSub! : tabs[0].value)
const currentView = computed(() => viewMap[active.value as keyof typeof viewMap] || ImportView)

watch(() => props.initialSub, (value) => {
  if (value && tabs.some((tab) => tab.value === value)) active.value = value
})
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
  &__tabs {
    display: inline-flex;
    gap: 4px;
    padding: 4px;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-lg;
    background: $nk-color-neutral-50;
    flex-wrap: wrap;
  }
  &__tab {
    border: 0;
    background: transparent;
    padding: 7px 14px;
    border-radius: $nk-radius-md;
    color: $nk-color-neutral-600;
    font-size: $nk-font-size-sm;
    cursor: pointer;
    transition: all 0.15s;

    &:hover { color: $nk-color-neutral-900; }

    &--active {
      background: $nk-color-neutral-0;
      color: $nk-color-primary-600;
      font-weight: $nk-font-weight-semibold;
      box-shadow: 0 2px 8px color-mix(in srgb, #0f172a 8%, transparent);
    }
  }
}
</style>
