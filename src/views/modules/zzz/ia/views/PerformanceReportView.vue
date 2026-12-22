<template>
  <div class="ia-section">
    <div class="ia-section__header">
      <div>
        <h2 class="ia-section__title">收益与风险</h2>
        <p class="ia-section__subtitle">组合净值、区间收益与风险指标集中查看。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <component :is="currentView" :key="active" embedded />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import EquityCurveView from './EquityCurveView.vue'
import ReturnsView from './ReturnsView.vue'
import RiskView from './RiskView.vue'
import AttributionView from './AttributionView.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const tabs = [
  { label: '收益曲线', value: 'curve' },
  { label: '收益率', value: 'returns' },
  { label: '风险指标', value: 'risk' },
  { label: '绩效归因', value: 'attribution' },
]
const viewMap = { curve: EquityCurveView, returns: ReturnsView, risk: RiskView, attribution: AttributionView }
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})
const currentView = computed(() => viewMap[active.value as keyof typeof viewMap] || EquityCurveView)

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
