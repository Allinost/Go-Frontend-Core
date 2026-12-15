<template>
  <div class="ia-equity">
    <div class="ia-equity__header" :class="{ 'ia-equity__header--embedded': embedded }">
      <div v-if="!embedded">
        <h2 class="ia-equity__title">收益曲线</h2>
        <p class="ia-equity__subtitle">组合净值与基准归一化对比，快速识别超额收益。</p>
      </div>
      <div class="ia-equity__filters">
        <AccountSelector v-model="accountId" class="ia-equity__account" @change="load" />
        <NkSelect v-model="benchmark" :options="benchmarkOptions" class="ia-equity__benchmark" @change="load" />
        <DateRangePicker @change="handleRangeChange" />
        <NkButton size="sm" @click="load">刷新</NkButton>
      </div>
    </div>

    <NkLoading v-if="loading" />
    <template v-else-if="curve">
      <div class="ia-equity__stats">
        <div class="ia-equity__stat">
          <span>最新资产</span>
          <strong>{{ formatMoney(latestPoint?.value) }}</strong>
          <em>{{ latestPoint?.date || '-' }}</em>
        </div>
        <div class="ia-equity__stat">
          <span>累计盈亏</span>
          <strong :class="pnlClass(latestPoint?.pnl)">{{ formatMoney(latestPoint?.pnl) }}</strong>
          <em>收益率 {{ formatRatio(latestPoint?.pnl_ratio) }}</em>
        </div>
        <div class="ia-equity__stat">
          <span>持仓成本</span>
          <strong>{{ formatMoney(latestPoint?.cost) }}</strong>
          <em>快照 {{ points.length }} 份</em>
        </div>
        <div class="ia-equity__stat">
          <span>基准</span>
          <strong>{{ benchmarkLabel }}</strong>
          <em>{{ benchmarkPoints.length }} 个可比数据点</em>
        </div>
      </div>

      <div class="ia-equity__panel">
        <div class="ia-equity__panel-head">
          <div>
            <div class="ia-equity__panel-title">净值走势</div>
            <div class="ia-equity__panel-sub">起点 = 100，组合与基准按同一比例归一化</div>
          </div>
          <div class="ia-equity__panel-meta">
            <NkTag v-if="benchmarkLoading" type="info">基准加载中…</NkTag>
            <NkTag type="info">{{ points.length ? `${points[0].date} ~ ${points[points.length - 1].date}` : '暂无区间' }}</NkTag>
          </div>
        </div>
        <LineChart
          :labels="chartLabels"
          :series="chartSeries"
          :height="320"
          :value-formatter="formatNormalized"
          empty-text="暂无有效净值数据（快照为空或资产为 0）"
          aria-label="组合净值与基准走势图"
        />
      </div>
    </template>
    <NkEmpty v-else description="暂无收益曲线数据" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getEquityCurve } from '@/api/ia'
import type { EquityCurvePoint, EquityCurveResp } from '@/types/ia'
import AccountSelector from '../common/AccountSelector.vue'
import DateRangePicker from '../common/DateRangePicker.vue'
import LineChart from '../common/LineChart.vue'
import type { ChartSeries } from '../common/LineChart.vue'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

const loading = ref(false)
const benchmarkLoading = ref(false)
const curve = ref<EquityCurveResp | null>(null)
const accountId = ref('')
let loadSeq = 0
const benchmark = ref('CSI300')
const startDate = ref('')
const endDate = ref('')

const benchmarkOptions = [
  { label: '沪深300', value: 'CSI300' },
  { label: '中证500', value: 'CSI500' },
  { label: '中证1000', value: 'CSI1000' },
  { label: '上证指数', value: 'SSE' },
  { label: '深证成指', value: 'SZSE' },
  { label: '创业板指', value: 'GEM' },
  { label: '纳斯达克100', value: 'NASDAQ100' },
  { label: '纳斯达克综合', value: 'NASDAQ' },
  { label: '标普500', value: 'SP500' },
  { label: '科创50', value: 'STAR50' },
]

const points = computed<EquityCurvePoint[]>(() => {
  const map = new Map<string, EquityCurvePoint>()
  for (const item of curve.value?.points || []) {
    const date = String(item.date || '').slice(0, 10)
    if (date) map.set(date, { ...item, date })
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
})
const latestPoint = computed(() => points.value[points.value.length - 1] || null)
const benchmarkLabel = computed(() => benchmarkOptions.find((item) => item.value === benchmark.value)?.label || benchmark.value)
const benchmarkPoints = computed(() => {
  const map = new Map<string, { date: string; index: number }>()
  for (const item of curve.value?.benchmark || []) {
    const date = String(item.date || '').slice(0, 10)
    if (date) map.set(date, { ...item, date })
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
})

const chartLabels = computed(() => points.value.map((item) => item.date))

const chartSeries = computed<ChartSeries[]>(() => {
  const baseValue = points.value.find((item) => item.value > 0)?.value || 0
  const portfolio = points.value.map((item) => (baseValue > 0 ? (item.value / baseValue) * 100 : null))
  const benchmarkMap = new Map(benchmarkPoints.value.map((item) => [item.date, item.index]))
  const benchBase = benchmarkPoints.value.find((item) => item.index > 0)?.index || 0
  const benchmarkSeries = points.value.map((item) => {
    const value = benchmarkMap.get(item.date)
    return value != null && benchBase > 0 ? (value / benchBase) * 100 : null
  })
  const list: ChartSeries[] = [
    { name: '组合', values: portfolio, color: '#1677ff', area: true },
  ]
  if (benchmarkSeries.some((item) => item != null)) {
    list.push({ name: benchmarkLabel.value, values: benchmarkSeries, color: '#fa8c16', dashed: true })
  }
  return list
})

function handleRangeChange(start: string, end: string) {
  startDate.value = start
  endDate.value = end
  load()
}

function formatMoney(value: number | null | undefined) {
  if (value == null) return '-'
  return Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatRatio(value: number | null | undefined) {
  if (value == null) return '-'
  return `${value >= 0 ? '+' : ''}${(value * 100).toFixed(2)}%`
}

function formatNormalized(value: number) {
  return value.toFixed(2)
}

function pnlClass(value: number | null | undefined) {
  if (value == null || value === 0) return 'ia-equity__flat'
  return value > 0 ? 'ia-equity__up' : 'ia-equity__down'
}

async function load() {
  const seq = ++loadSeq
  loading.value = true
  benchmarkLoading.value = false
  try {
    const params: any = {}
    if (accountId.value) params.account_id = accountId.value
    if (startDate.value) params.start = startDate.value
    if (endDate.value) params.end = endDate.value
    // 先渲染组合曲线；基准指数需要外部行情，放到后台加载，避免整页等待。
    const res = await getEquityCurve(params)
    if (seq !== loadSeq) return
    curve.value = res.data
    loading.value = false

    if (benchmark.value) {
      benchmarkLoading.value = true
      try {
        const bench = await getEquityCurve({ ...params, benchmark: benchmark.value })
        if (seq !== loadSeq) return
        if (bench.data) curve.value = bench.data
      } catch (e) {
        // 基准失败不阻塞组合曲线。
      } finally {
        if (seq === loadSeq) benchmarkLoading.value = false
      }
    }
  } catch (e) {
    if (seq === loadSeq) curve.value = null
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

onMounted(load)
</script>

<style lang="scss" scoped>
.ia-equity {
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: $nk-spacing-lg;
    flex-wrap: wrap;
    gap: $nk-spacing-sm;

    &--embedded {
      justify-content: flex-end;
    }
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
  &__filters {
    display: flex;
    flex-wrap: wrap;
    gap: $nk-spacing-sm;
    align-items: center;
  }
  &__account {
    width: 160px;
    flex: 0 0 160px;
  }
  &__benchmark {
    width: 140px;
    flex: 0 0 140px;
  }
  &__stats {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: $nk-spacing-md;
    margin-bottom: $nk-spacing-lg;
  }
  &__stat {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-lg;
    background: $nk-color-neutral-0;

    span {
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-500;
    }

    strong {
      font-size: $nk-font-size-xl;
      color: $nk-color-neutral-900;
    }

    em {
      font-style: normal;
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-400;
    }
  }
  &__panel {
    padding: 16px;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-lg;
    background: $nk-color-neutral-0;
    box-shadow: 0 4px 18px color-mix(in srgb, #0f172a 4%, transparent);
  }
  &__panel-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: $nk-spacing-md;
    margin-bottom: 10px;
  }
  &__panel-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: flex-end;
  }
  &__panel-title {
    font-size: $nk-font-size-lg;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }
  &__panel-sub {
    margin-top: 3px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }
  &__up { color: $nk-color-success; }
  &__down { color: $nk-color-error; }
  &__flat { color: $nk-color-neutral-500; }
}

@media (max-width: 640px) {
  .ia-equity {
    &__panel { padding: 12px; }
    &__filters { width: 100%; }
    &__account,
    &__benchmark { width: 100%; flex: 1 1 100%; }
  }
}
</style>
