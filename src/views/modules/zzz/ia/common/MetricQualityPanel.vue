<template>
  <NkCard class="ia-quality">
    <template #header>
      <div class="ia-quality__head">
        <span>{{ title }}</span>
        <div class="ia-quality__meta">
          <NkTag :type="qualityTag(dataQuality)">{{ qualityLabel(dataQuality) }}</NkTag>
          <span v-if="asOf">截止 {{ asOf }}</span>
          <span v-if="method">口径 {{ method }}</span>
        </div>
      </div>
    </template>

    <div v-if="warnings.length" class="ia-quality__warnings">
      <div v-for="(w, i) in warnings" :key="i">⚠ {{ w }}</div>
    </div>

    <div class="ia-quality__table-wrap">
      <table class="ia-quality__table">
        <thead>
          <tr>
            <th>指标</th>
            <th class="text-right">值</th>
            <th>数据质量</th>
            <th>警告 / N/A 原因</th>
            <th>口径</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="metricRows.length === 0">
            <td colspan="5" class="ia-quality__empty">暂无指标质量数据</td>
          </tr>
          <tr v-for="m in metricRows" :key="m.key">
            <td>
              {{ labelFor(m.key) }}
              <div class="ia-quality__muted">{{ m.key }}</div>
            </td>
            <td class="text-right">
              <span v-if="m.metric.value == null" class="ia-quality__na">N/A</span>
              <span v-else>{{ formatMetric(m.key, m.metric.value) }}</span>
            </td>
            <td><NkTag :type="qualityTag(m.metric.data_quality)">{{ qualityLabel(m.metric.data_quality) }}</NkTag></td>
            <td class="ia-quality__wrap">
              <span v-if="m.metric.na_reason" class="ia-quality__na">N/A：{{ m.metric.na_reason }}</span>
              <span v-if="m.metric.warnings?.length">{{ m.metric.warnings.join('；') }}</span>
              <span v-if="!m.metric.na_reason && !m.metric.warnings?.length" class="ia-quality__muted">—</span>
            </td>
            <td class="ia-quality__wrap ia-quality__muted">{{ m.metric.method }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </NkCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { AttributionMetric } from '@/types/ia'

const props = withDefaults(
  defineProps<{
    title?: string
    dataQuality?: string
    warnings?: string[]
    metrics?: Record<string, AttributionMetric>
    asOf?: string
    method?: string
    labels?: Record<string, string>
    format?: (key: string, value: number | null) => string
  }>(),
  {
    title: '指标质量与口径',
    dataQuality: '',
    warnings: () => [],
    metrics: () => ({}),
    asOf: '',
    method: '',
    labels: () => ({}),
  },
)

const qualityLabels: Record<string, string> = {
  good: '质量良好',
  partial: '部分可用',
  stale: '数据过期',
  unavailable: '不可用',
}
const qualityTags: Record<string, any> = {
  good: 'success',
  partial: 'warning',
  stale: 'warning',
  unavailable: 'info',
}

const metricRows = computed(() => {
  const metrics = props.metrics || {}
  return Object.keys(metrics).map((key) => ({ key, metric: metrics[key] }))
})

function qualityLabel(q?: string) {
  if (!q) return '未知'
  return qualityLabels[q] || q
}
function qualityTag(q?: string) {
  return (q && qualityTags[q]) || 'info'
}
function labelFor(key: string) {
  return props.labels[key] || key
}
function formatMetric(key: string, value: number | null) {
  if (props.format) return props.format(key, value)
  if (value == null) return 'N/A'
  return Number(value).toLocaleString('zh-CN', { maximumFractionDigits: 4 })
}
</script>

<style lang="scss" scoped>
.ia-quality {
  margin-top: $nk-spacing-md;
  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }
  &__meta {
    display: flex;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-500;
  }
  &__warnings {
    margin-bottom: $nk-spacing-md;
    padding: $nk-spacing-sm $nk-spacing-md;
    border-radius: $nk-radius-md;
    background: color-mix(in srgb, $nk-color-warning 12%, transparent);
    color: $nk-color-warning;
    font-size: $nk-font-size-sm;
    line-height: 1.6;
  }
  &__table-wrap {
    overflow-x: auto;
  }
  &__table {
    width: 100%;
    border-collapse: collapse;
    th, td {
      padding: 7px 10px;
      border-bottom: 1px solid $nk-color-neutral-100;
      text-align: left;
      vertical-align: top;
      white-space: nowrap;
      font-size: $nk-font-size-xs;
    }
    th {
      background: $nk-color-neutral-50;
      font-weight: $nk-font-weight-medium;
      color: $nk-color-neutral-600;
    }
    td { color: $nk-color-neutral-800; }
    .text-right { text-align: right; }
  }
  &__empty {
    text-align: center !important;
    color: $nk-color-neutral-400 !important;
    padding: $nk-spacing-md !important;
  }
  &__wrap {
    white-space: normal !important;
    min-width: 160px;
    max-width: 320px;
    line-height: 1.5;
  }
  &__muted {
    font-size: 11px;
    color: $nk-color-neutral-500;
  }
  &__na {
    color: $nk-color-warning;
  }
}
</style>
