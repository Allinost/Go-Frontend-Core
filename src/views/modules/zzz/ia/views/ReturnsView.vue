<template>
  <div class="ia-returns">
    <div class="ia-returns__header" :class="{ 'ia-returns__header--embedded': embedded }">
      <h2 v-if="!embedded" class="ia-returns__title">收益率</h2>
      <div class="ia-returns__filters">
        <AccountSelector v-model="accountId" class="ia-returns__account" @change="load" />
        <DateRangePicker @change="handleRangeChange" />
      </div>
    </div>
    <NkLoading v-if="loading" />
      <div v-else-if="returns" class="ia-returns__content">
        <div class="ia-returns__cards">
          <NkCard>
            <template #header>简单收益率</template>
            <div class="ia-returns__metric">
              <span class="ia-returns__metric-value" :class="valueClass(returns.simple_return)">
                {{ formatPct(returns.simple_return) }}
              </span>
              <span class="ia-returns__metric-hint">区间资产变化 + 外部现金流</span>
            </div>
          </NkCard>
          <NkCard>
            <template #header>资金加权收益率</template>
            <div class="ia-returns__metric">
              <span class="ia-returns__metric-value" :class="valueClass(returns.money_weighted)">
                {{ formatPct(returns.money_weighted) }}
              </span>
              <span class="ia-returns__metric-hint">Modified Dietz</span>
            </div>
          </NkCard>
          <NkCard>
            <template #header>XIRR</template>
            <div class="ia-returns__metric">
              <span class="ia-returns__metric-value" :class="valueClass(returns.xirr)">
                {{ formatPct(returns.xirr) }}
              </span>
              <span class="ia-returns__metric-hint">资金流不足时为 -</span>
              <span v-if="returns.xirr_window" class="ia-returns__metric-hint">
                窗口 {{ dateOnly(returns.xirr_window.start_date) }} ~ {{ dateOnly(returns.xirr_window.end_date) }}（{{ returns.xirr_window.days }} 天 / {{ returns.xirr_window.cash_flow_count }} 笔外部现金流）
              </span>
            </div>
          </NkCard>
          <NkCard>
            <template #header>区间净流入</template>
            <div class="ia-returns__metric">
              <span class="ia-returns__metric-value">{{ formatMoney(returns.net_external_flow) }}</span>
              <span class="ia-returns__metric-hint">{{ returns.flow_count }} 笔外部现金流</span>
            </div>
          </NkCard>
        </div>
        <div class="ia-returns__period">
          <span>统计区间: {{ dateOnly(returns.start_date) }} ~ {{ dateOnly(returns.end_date) }}</span>
          <span>期初 {{ formatMoney(returns.start_value) }} · 期末 {{ formatMoney(returns.end_value) }}</span>
        </div>
        <p v-if="returns.note" class="ia-returns__note">{{ returns.note }}</p>
        <MetricQualityPanel
          title="收益率指标质量与口径"
          :data-quality="returns.data_quality"
          :warnings="returns.warnings"
          :metrics="returns.metrics"
          :as-of="returns.as_of"
          :method="returns.method"
          :labels="metricLabels"
          :format="formatMetric"
        />
      </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getReturns } from '@/api/ia'
import type { ReturnsResp } from '@/types/ia'
import AccountSelector from '../common/AccountSelector.vue'
import DateRangePicker from '../common/DateRangePicker.vue'
import MetricQualityPanel from '../common/MetricQualityPanel.vue'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

const metricLabels: Record<string, string> = {
  start_value: '起始资产（CNY）',
  end_value: '结束资产（CNY）',
  net_external_flow: '净外部资金流（CNY）',
  simple_return: '简单收益率',
  money_weighted: '资金加权收益率（Modified Dietz）',
  xirr: '年化资金加权收益率（XIRR）',
}
const ratioMetricKeys = new Set(['simple_return', 'money_weighted', 'xirr'])
function formatMetric(key: string, value: number | null) {
  if (value == null) return 'N/A'
  return ratioMetricKeys.has(key) ? formatPct(value) : formatMoney(value)
}

const loading = ref(false)
const returns = ref<ReturnsResp | null>(null)
const accountId = ref('')
const startDate = ref('')
const endDate = ref('')

function handleRangeChange(start: string, end: string) {
  startDate.value = start
  endDate.value = end
  load()
}

function formatPct(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '-'
  return `${value >= 0 ? '+' : ''}${(value * 100).toFixed(2)}%`
}

function formatMoney(value?: number | null) {
  if (value == null) return '-'
  return Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function valueClass(value?: number | null) {
  if (value == null || value === 0) return ''
  return value > 0 ? 'ia-positive' : 'ia-negative'
}

function dateOnly(value?: string) {
  return value ? String(value).slice(0, 10) : '-'
}

async function load() {
  loading.value = true
  try {
    const params: any = {}
    if (accountId.value) params.account_id = accountId.value
    if (startDate.value) params.start = startDate.value
    if (endDate.value) params.end = endDate.value
    const res = await getReturns(params)
    returns.value = res.data
  } catch (e) {
    returns.value = null
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style lang="scss" scoped>
.ia-returns {
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: $nk-spacing-lg;
    flex-wrap: wrap;
    gap: $nk-spacing-sm;

    &--embedded {
      justify-content: flex-end;
    }
  }
  &__title {
    font-size: $nk-font-size-xl;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }
  &__filters {
    display: flex;
    gap: $nk-spacing-sm;
    align-items: center;
  }
  &__account { width: 160px; }
  &__cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: $nk-spacing-lg;
    margin-bottom: $nk-spacing-lg;
  }
  &__metric {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: $nk-spacing-md;
    &-value {
      font-size: $nk-font-size-3xl;
      font-weight: $nk-font-weight-bold;
    }
    &-hint {
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-400;
    }
  }
  &__period {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px 16px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }
  &__note {
    margin-top: 8px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
    text-align: center;
  }
}
.ia-positive { color: $nk-color-success; }
.ia-negative { color: $nk-color-error; }

@media (max-width: 640px) {
  .ia-returns__account { width: 100%; }
}
</style>
