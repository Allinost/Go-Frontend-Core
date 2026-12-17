<template>
  <div class="ia-risk">
    <div class="ia-risk__header" :class="{ 'ia-risk__header--embedded': embedded }">
      <h2 v-if="!embedded" class="ia-risk__title">风险指标</h2>
      <div class="ia-risk__filters">
        <AccountSelector v-model="accountId" class="ia-risk__account" @change="load" />
      </div>
    </div>
    <NkLoading v-if="loading" />
      <div v-else-if="risk" class="ia-risk__content">
        <div class="ia-risk__cards">
          <NkCard>
            <template #header>最大回撤</template>
            <div v-if="metricUnavailable('max_drawdown')" class="ia-risk__metric">
              <span class="ia-risk__metric-value ia-risk__metric-value--na">N/A</span>
              <span class="ia-risk__metric-detail">{{ metricNaReason('max_drawdown') }}</span>
            </div>
            <div v-else class="ia-risk__metric">
              <span class="ia-risk__metric-value ia-risk__metric-value--error">{{ (risk.max_drawdown * 100).toFixed(2) }}%</span>
              <span class="ia-risk__metric-detail">{{ dateOnly(risk.mdd_peak_date) }} → {{ dateOnly(risk.mdd_trough_date) }}</span>
              <span class="ia-risk__metric-detail">样本 {{ risk.sample_days }} 个交易日</span>
            </div>
          </NkCard>
          <NkCard>
            <template #header>年化波动率</template>
            <div v-if="metricUnavailable('annual_volatility')" class="ia-risk__metric">
              <span class="ia-risk__metric-value ia-risk__metric-value--na">N/A</span>
              <span class="ia-risk__metric-detail">{{ metricNaReason('annual_volatility') }}</span>
            </div>
            <div v-else class="ia-risk__metric">
              <span class="ia-risk__metric-value">{{ (risk.annual_volatility * 100).toFixed(2) }}%</span>
              <span v-if="risk.annualized_window" class="ia-risk__metric-detail">
                窗口 {{ dateOnly(risk.annualized_window.start_date) }} ~ {{ dateOnly(risk.annualized_window.end_date) }}
                （{{ risk.annualized_window.days }} 天 / {{ risk.annualized_window.sample_days }} 个样本）
              </span>
            </div>
          </NkCard>
          <NkCard>
            <template #header>持仓集中度</template>
            <div v-if="metricUnavailable('top1_weight')" class="ia-risk__metric">
              <span class="ia-risk__metric-value ia-risk__metric-value--na">N/A</span>
              <span class="ia-risk__metric-detail">{{ metricNaReason('top1_weight') }}</span>
            </div>
            <div v-else class="ia-risk__metric">
              <div class="ia-risk__metric-row"><span>最大持仓占比</span><span>{{ (risk.top1_weight * 100).toFixed(2) }}%</span></div>
              <div class="ia-risk__metric-row"><span>前5持仓占比</span><span>{{ (risk.top5_weight * 100).toFixed(2) }}%</span></div>
              <div class="ia-risk__metric-row"><span>HHI指数</span><span>{{ risk.hhi?.toFixed(4) }}</span></div>
            </div>
          </NkCard>
        </div>

        <NkCard v-if="risk.drawdown_detail || risk.annualized_window" class="ia-risk__section">
          <template #header>回撤与年化窗口明细</template>
          <div class="ia-risk__detail-grid">
            <div v-if="risk.drawdown_detail" class="ia-risk__detail">
              <div class="ia-risk__detail-title">最大回撤明细</div>
              <div class="ia-risk__metric-row">
                <span>峰值日期 / 谷底日期</span>
                <span>{{ dateOnly(risk.drawdown_detail.peak_date) }} → {{ dateOnly(risk.drawdown_detail.trough_date) }}</span>
              </div>
              <div class="ia-risk__metric-row">
                <span>峰值 / 谷底资产（CNY）</span>
                <span>{{ formatMoney(risk.drawdown_detail.peak_value) }} → {{ formatMoney(risk.drawdown_detail.trough_value) }}</span>
              </div>
              <div class="ia-risk__metric-row">
                <span>回撤幅度 / 下跌天数</span>
                <span>{{ (risk.drawdown_detail.max_drawdown * 100).toFixed(2) }}% / {{ risk.drawdown_detail.decline_days }} 天</span>
              </div>
              <div class="ia-risk__metric-row">
                <span>恢复情况</span>
                <span v-if="risk.drawdown_detail.recovered">
                  已恢复：{{ dateOnly(risk.drawdown_detail.recovery_date) }}（{{ risk.drawdown_detail.recovery_days }} 天）
                </span>
                <span v-else>尚未恢复</span>
              </div>
            </div>
            <div v-if="risk.annualized_window" class="ia-risk__detail">
              <div class="ia-risk__detail-title">年化波动率窗口</div>
              <div class="ia-risk__metric-row">
                <span>快照区间</span>
                <span>{{ dateOnly(risk.annualized_window.start_date) }} ~ {{ dateOnly(risk.annualized_window.end_date) }}</span>
              </div>
              <div class="ia-risk__metric-row"><span>区间天数</span><span>{{ risk.annualized_window.days }} 天</span></div>
              <div class="ia-risk__metric-row"><span>样本数</span><span>{{ risk.annualized_window.sample_days }} 个</span></div>
            </div>
          </div>
        </NkCard>

        <NkCard>
          <template #header>持仓分布</template>
          <table class="ia-risk__table">
            <thead>
              <tr>
                <th>标的</th>
                <th class="text-right">占比</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in risk.concentration" :key="c.code">
                <td>{{ c.name }} ({{ c.code }})</td>
                <td class="text-right">{{ (c.weight * 100).toFixed(2) }}%</td>
                <td><NkTag :type="c.breach ? 'danger' : 'success'">{{ c.breach ? '超限' : '正常' }}</NkTag></td>
              </tr>
              <tr v-if="!risk.concentration?.length">
                <td colspan="3" class="ia-risk__empty">暂无持仓分布数据</td>
              </tr>
            </tbody>
          </table>
        </NkCard>
        <MetricQualityPanel
          title="风险指标质量与口径"
          :data-quality="risk.data_quality"
          :warnings="risk.warnings"
          :metrics="risk.metrics"
          :as-of="risk.as_of"
          :method="risk.method"
          :labels="metricLabels"
          :format="formatRiskMetric"
        />
      </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getRiskMetrics } from '@/api/ia'
import type { RiskMetricsResp } from '@/types/ia'
import AccountSelector from '../common/AccountSelector.vue'
import MetricQualityPanel from '../common/MetricQualityPanel.vue'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

const loading = ref(false)
const risk = ref<RiskMetricsResp | null>(null)
const accountId = ref('')

const metricLabels: Record<string, string> = {
  max_drawdown: '最大回撤',
  annual_volatility: '年化波动率',
  total_value: '持仓总市值（CNY）',
  top1_weight: '最大持仓占比',
  top5_weight: '前 5 持仓占比',
  hhi: 'HHI 集中度指数',
}
const ratioMetricKeys = new Set(['max_drawdown', 'annual_volatility', 'top1_weight', 'top5_weight'])
function metricUnavailable(key: string) {
  const m = risk.value?.metrics?.[key]
  return !!m && m.value == null
}
function metricNaReason(key: string) {
  return risk.value?.metrics?.[key]?.na_reason || '数据不足，暂不可用'
}
function formatMoney(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return `¥${Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
function formatRiskMetric(key: string, value: number | null) {
  if (value == null) return 'N/A'
  if (ratioMetricKeys.has(key)) return `${(Number(value) * 100).toFixed(2)}%`
  if (key === 'hhi') return Number(value).toFixed(4)
  return formatMoney(value)
}

function dateOnly(value?: string) {
  return value ? String(value).slice(0, 10) : '-'
}

async function load() {
  loading.value = true
  try {
    const params: any = {}
    if (accountId.value) params.account_id = accountId.value
    const res = await getRiskMetrics(params)
    risk.value = res.data
  } catch (e) {
    risk.value = null
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style lang="scss" scoped>
.ia-risk {
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: $nk-spacing-lg;

    &--embedded {
      justify-content: flex-end;
    }
  }
  &__title {
    font-size: $nk-font-size-xl;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }
  &__account { width: 160px; }
  &__cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: $nk-spacing-lg;
    margin-bottom: $nk-spacing-lg;
  }
  &__metric {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-sm;
    &-value {
      font-size: $nk-font-size-2xl;
      font-weight: $nk-font-weight-bold;
      color: $nk-color-neutral-900;
      &--error { color: $nk-color-error; }
      &--na { color: $nk-color-warning; }
    }
    &-detail {
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-500;
    }
    &-row {
      display: flex;
      justify-content: space-between;
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-700;
    }
  }
  &__section {
    margin-bottom: $nk-spacing-lg;
  }
  &__detail-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: $nk-spacing-lg;
  }
  &__detail {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-xs;
  }
  &__detail-title {
    font-size: $nk-font-size-sm;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-800;
    margin-bottom: 4px;
  }
  &__table {
    width: 100%;
    border-collapse: collapse;
    th, td {
      padding: $nk-spacing-sm $nk-spacing-md;
      border-bottom: 1px solid $nk-color-neutral-200;
      text-align: left;
    }
    th {
      background: $nk-color-neutral-50;
      font-weight: $nk-font-weight-medium;
      color: $nk-color-neutral-600;
      font-size: $nk-font-size-sm;
    }
    .text-right { text-align: right; }
  }
  &__empty {
    text-align: center;
    color: $nk-color-neutral-400;
    padding: $nk-spacing-lg;
  }
}

@media (max-width: 640px) {
  .ia-risk__account { width: 100%; }
}
</style>
