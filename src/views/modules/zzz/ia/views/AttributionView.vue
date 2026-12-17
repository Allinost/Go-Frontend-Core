<template>
  <div class="ia-attr">
    <div class="ia-attr__header" :class="{ 'ia-attr__header--embedded': embedded }">
      <h2 v-if="!embedded" class="ia-attr__title">绩效归因</h2>
      <div class="ia-attr__filters">
        <AccountSelector v-model="accountId" class="ia-attr__account" @change="load" />
        <DateRangePicker @change="handleRangeChange" />
      </div>
    </div>

    <NkLoading v-if="loading && !attr" />
    <template v-else-if="attr">
      <div class="ia-attr__meta">
        <NkTag :type="qualityTag(attr.data_quality)">{{ qualityLabel(attr.data_quality) }}</NkTag>
        <span>区间 {{ dateOnly(attr.start_date) }} ~ {{ dateOnly(attr.end_date) }}</span>
        <span>敞口 {{ dateOnly(attr.exposure_start_date) }} ~ {{ dateOnly(attr.exposure_end_date) }}</span>
        <span>口径：{{ attr.scope || '全局' }} · 基准币种 {{ attr.base_currency || 'CNY' }} · 截止 {{ dateOnly(attr.as_of) }}</span>
      </div>

      <div v-if="attr.warnings?.length" class="ia-attr__warnings">
        <div v-for="(w, i) in attr.warnings" :key="i">⚠ {{ w }}</div>
      </div>

      <div class="ia-attr__cards">
        <NkCard>
          <template #header>期初 / 期末资产（CNY）</template>
          <div class="ia-attr__metric">
            <span class="ia-attr__metric-value">{{ money(attr.end_value_cny) }}</span>
            <span class="ia-attr__metric-hint">期初 {{ money(attr.start_value_cny) }}</span>
          </div>
        </NkCard>
        <NkCard>
          <template #header>净外部资金流（CNY）</template>
          <div class="ia-attr__metric">
            <span class="ia-attr__metric-value" :class="valueClass(attr.net_external_flow_cny)">
              {{ signedMoney(attr.net_external_flow_cny) }}
            </span>
            <span class="ia-attr__metric-hint">
              投入 {{ money(attr.deposits_cny) }} · 取出 {{ money(attr.withdrawals_cny) }} · 划转净额
              {{ signedMoney(attr.transfers_net_cny) }}
            </span>
          </div>
        </NkCard>
        <NkCard>
          <template #header>期间总损益（CNY）</template>
          <div class="ia-attr__metric">
            <span class="ia-attr__metric-value" :class="valueClass(attr.total_pnl_cny)">
              {{ signedMoney(attr.total_pnl_cny) }}
            </span>
            <span class="ia-attr__metric-hint">期末 − 期初 − 净外部资金流</span>
          </div>
        </NkCard>
        <NkCard>
          <template #header>残差校验</template>
          <div class="ia-attr__metric">
            <span class="ia-attr__metric-value" :class="attr.residual_exceeded ? 'ia-negative' : 'ia-positive'">
              {{ signedMoney(attr.components.residual) }}
            </span>
            <span class="ia-attr__metric-hint">
              容差 ±{{ money(attr.residual_tolerance_cny) }} ·
              <NkTag :type="attr.residual_exceeded ? 'danger' : 'success'">
                {{ attr.residual_exceeded ? '超出容差' : '容差内' }}
              </NkTag>
            </span>
          </div>
        </NkCard>
      </div>

      <NkCard class="ia-attr__section">
        <template #header>损益分项拆分（CNY）</template>
        <div class="ia-attr__components">
          <div v-for="c in componentCards" :key="c.key" class="ia-attr__component">
            <span class="ia-attr__component-label">{{ c.label }}</span>
            <strong :class="valueClass(c.value)">{{ signedMoney(c.value) }}</strong>
            <span class="ia-attr__component-key">{{ c.key }}</span>
          </div>
        </div>
        <div class="ia-attr__formula">
          恒等式：分红 + 已实现 + 未实现 + FX + 费用 + 税费 + 残差 =
          <strong :class="formulaDiff <= 0.01 ? 'ia-positive' : 'ia-negative'">{{ signedMoney(componentSum) }}</strong>
          <span v-if="formulaDiff > 0.01" class="ia-negative">（与总损益相差 {{ signedMoney(formulaDiff) }}）</span>
          <span v-else class="ia-positive">（与总损益一致）</span>
        </div>
      </NkCard>

      <NkCard class="ia-attr__section">
        <template #header>分币种敞口与 FX 影响</template>
        <div class="ia-attr__table-wrap">
          <table class="ia-attr__table">
            <thead>
              <tr>
                <th>币种</th>
                <th class="text-right">期初敞口（原币）</th>
                <th class="text-right">期末敞口（原币）</th>
                <th class="text-right">净外部流（原币）</th>
                <th class="text-right">本地损益</th>
                <th class="text-right">期初汇率</th>
                <th class="text-right">期末汇率</th>
                <th class="text-right">损益 CNY</th>
                <th class="text-right">分红 CNY</th>
                <th class="text-right">已实现 CNY</th>
                <th class="text-right">未实现 CNY</th>
                <th class="text-right">FX 影响 CNY</th>
                <th class="text-right">费用 CNY</th>
                <th class="text-right">税费 CNY</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!attr.currencies?.length">
                <td colspan="14" class="ia-attr__empty">暂无分币种明细</td>
              </tr>
              <tr v-for="c in attr.currencies || []" :key="c.currency">
                <td><NkTag>{{ c.currency }}</NkTag></td>
                <td class="text-right">{{ number(c.start_exposure_local) }}</td>
                <td class="text-right">{{ number(c.end_exposure_local) }}</td>
                <td class="text-right">{{ signedNumber(c.net_external_flow_local) }}</td>
                <td class="text-right" :class="valueClass(c.local_gain)">{{ signedNumber(c.local_gain) }}</td>
                <td class="text-right">{{ rate(c.start_fx_rate) }}</td>
                <td class="text-right">{{ rate(c.end_fx_rate) }}</td>
                <td class="text-right" :class="valueClass(c.gain_cny)">{{ signedMoney(c.gain_cny) }}</td>
                <td class="text-right" :class="valueClass(c.dividends_cny)">{{ signedMoney(c.dividends_cny) }}</td>
                <td class="text-right" :class="valueClass(c.realized_cny)">{{ signedMoney(c.realized_cny) }}</td>
                <td class="text-right" :class="valueClass(c.unrealized_cny)">{{ signedMoney(c.unrealized_cny) }}</td>
                <td class="text-right" :class="valueClass(c.fx_impact_cny)">{{ signedMoney(c.fx_impact_cny) }}</td>
                <td class="text-right" :class="valueClass(c.fees_cny)">{{ signedMoney(c.fees_cny) }}</td>
                <td class="text-right" :class="valueClass(c.taxes_cny)">{{ signedMoney(c.taxes_cny) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </NkCard>

      <NkCard class="ia-attr__section">
        <template #header>指标质量契约</template>
        <div class="ia-attr__table-wrap">
          <table class="ia-attr__table ia-attr__table--compact">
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
              <tr v-if="!metricRows.length">
                <td colspan="5" class="ia-attr__empty">暂无指标</td>
              </tr>
              <tr v-for="m in metricRows" :key="m.key">
                <td>{{ metricLabel(m.key) }}<div class="ia-attr__muted">{{ m.key }}</div></td>
                <td class="text-right">
                  <span v-if="m.metric.value == null" class="ia-attr__muted">N/A</span>
                  <span v-else>{{ signedMoney(m.metric.value) }}</span>
                </td>
                <td><NkTag :type="qualityTag(m.metric.data_quality)">{{ qualityLabel(m.metric.data_quality) }}</NkTag></td>
                <td class="ia-attr__wrap">
                  <span v-if="m.metric.na_reason" class="ia-negative">N/A：{{ m.metric.na_reason }}</span>
                  <span v-if="m.metric.warnings?.length">{{ m.metric.warnings.join('；') }}</span>
                  <span v-if="!m.metric.na_reason && !m.metric.warnings?.length" class="ia-attr__muted">—</span>
                </td>
                <td class="ia-attr__wrap ia-attr__muted">{{ m.metric.method }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="ia-attr__muted ia-attr__method">归因口径：{{ attr.method || '—' }}</div>
        <p v-if="attr.note" class="ia-attr__note">{{ attr.note }}</p>
      </NkCard>
    </template>
    <NkEmpty v-else description="暂无归因数据" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getAttribution } from '@/api/ia'
import type { AttributionMetric, AttributionResp } from '@/types/ia'
import AccountSelector from '../common/AccountSelector.vue'
import DateRangePicker from '../common/DateRangePicker.vue'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

const loading = ref(false)
const attr = ref<AttributionResp | null>(null)
const accountId = ref('')
const startDate = ref('')
const endDate = ref('')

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
const metricLabels: Record<string, string> = {
  total_pnl: '期间总损益',
  deposits: '期间投入',
  withdrawals: '期间取出',
  transfers_net: '划转净额',
  net_external_flow: '净外部资金流',
  dividends: '现金分红',
  realized: '已实现收益',
  unrealized: '未实现/其他变动',
  fx: '汇率（FX）影响',
  fees: '费用',
  taxes: '税费',
  residual: '残差',
}
const componentDefs: { key: keyof AttributionResp['components']; label: string }[] = [
  { key: 'dividends', label: '现金分红' },
  { key: 'realized', label: '已实现收益' },
  { key: 'unrealized', label: '未实现/其他变动' },
  { key: 'fx', label: '汇率（FX）影响' },
  { key: 'fees', label: '费用' },
  { key: 'taxes', label: '税费' },
  { key: 'residual', label: '残差' },
]

const componentCards = computed(() =>
  componentDefs.map((d) => ({ ...d, value: Number(attr.value?.components?.[d.key] || 0) })),
)
const componentSum = computed(() => componentCards.value.reduce((acc, c) => acc + c.value, 0))
const formulaDiff = computed(() => Math.abs(componentSum.value - Number(attr.value?.total_pnl_cny || 0)))
const metricRows = computed(() => {
  const metrics = attr.value?.metrics || {}
  return Object.keys(metrics).map((key) => ({ key, metric: metrics[key] as AttributionMetric }))
})

function qualityLabel(q?: string) {
  return q ? qualityLabels[q] || q : '-'
}
function qualityTag(q?: string) {
  return (q && qualityTags[q]) || 'info'
}
function metricLabel(key: string) {
  return metricLabels[key] || key
}
function dateOnly(value?: string) {
  return value ? String(value).slice(0, 10) : '-'
}
function number(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return Number(value).toLocaleString('zh-CN', { maximumFractionDigits: 4 })
}
function signedNumber(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  const n = Number(value)
  return `${n > 0 ? '+' : ''}${n.toLocaleString('zh-CN', { maximumFractionDigits: 4 })}`
}
function money(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return `¥${Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
function signedMoney(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  const n = Number(value)
  const formatted = Math.abs(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  if (n > 0) return `+¥${formatted}`
  if (n < 0) return `-¥${formatted}`
  return `¥0.00`
}
function rate(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return Number(value).toFixed(6)
}
function valueClass(value?: number | null) {
  if (value == null || Number(value) === 0) return ''
  return Number(value) > 0 ? 'ia-positive' : 'ia-negative'
}
function handleRangeChange(start: string, end: string) {
  startDate.value = start
  endDate.value = end
  load()
}

async function load() {
  loading.value = true
  try {
    const params: { account_id?: string; start?: string; end?: string } = {}
    if (accountId.value) params.account_id = accountId.value
    if (startDate.value) params.start = startDate.value
    if (endDate.value) params.end = endDate.value
    const res = await getAttribution(params)
    attr.value = res.data
  } catch {
    attr.value = null
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style lang="scss" scoped>
.ia-attr {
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
    flex-wrap: wrap;
  }
  &__account {
    width: 160px;
  }
  &__meta {
    display: flex;
    align-items: center;
    gap: $nk-spacing-sm $nk-spacing-md;
    flex-wrap: wrap;
    margin-bottom: $nk-spacing-md;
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
    white-space: normal;
  }
  &__cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: $nk-spacing-md;
    margin-bottom: $nk-spacing-md;
  }
  &__metric {
    display: flex;
    flex-direction: column;
    gap: 6px;
    &-value {
      font-size: $nk-font-size-2xl;
      font-weight: $nk-font-weight-bold;
      color: $nk-color-neutral-900;
    }
    &-hint {
      font-size: $nk-font-size-xs;
      color: $nk-color-neutral-500;
      line-height: 1.6;
    }
  }
  &__section {
    margin-bottom: $nk-spacing-md;
  }
  &__components {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: $nk-spacing-sm;
  }
  &__component {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    border-radius: $nk-radius-md;
    background: $nk-color-neutral-50;
    strong {
      font-size: $nk-font-size-lg;
      color: $nk-color-neutral-900;
    }
    &-label {
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-600;
    }
    &-key {
      font-size: 11px;
      color: $nk-color-neutral-400;
    }
  }
  &__formula {
    margin-top: $nk-spacing-md;
    padding: $nk-spacing-sm $nk-spacing-md;
    border-radius: $nk-radius-md;
    background: $nk-color-neutral-50;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-700;
  }
  &__table-wrap {
    overflow-x: auto;
  }
  &__table {
    width: 100%;
    border-collapse: collapse;
    th, td {
      padding: $nk-spacing-sm $nk-spacing-md;
      border-bottom: 1px solid $nk-color-neutral-100;
      text-align: left;
      vertical-align: top;
      white-space: nowrap;
    }
    th {
      background: $nk-color-neutral-50;
      font-weight: $nk-font-weight-medium;
      color: $nk-color-neutral-600;
      font-size: $nk-font-size-sm;
    }
    td {
      color: $nk-color-neutral-800;
      font-size: $nk-font-size-sm;
    }
    .text-right { text-align: right; }
    &--compact th, &--compact td {
      padding: 7px 10px;
      font-size: $nk-font-size-xs;
    }
  }
  &__empty {
    text-align: center !important;
    color: $nk-color-neutral-400 !important;
    padding: $nk-spacing-lg !important;
  }
  &__wrap {
    white-space: normal !important;
    min-width: 160px;
    max-width: 320px;
    line-height: 1.5;
  }
  &__muted {
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-500;
  }
  &__method {
    margin-top: $nk-spacing-sm;
  }
  &__note {
    margin-top: 6px;
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-500;
  }
}
.ia-positive { color: $nk-color-success; }
.ia-negative { color: $nk-color-error; }

@media (max-width: 640px) {
  .ia-attr__account { width: 100%; }
}
</style>
