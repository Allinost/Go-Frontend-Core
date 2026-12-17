<template>
  <div class="ia-fx">
    <div class="ia-fx__header">
      <div>
        <h2 class="ia-fx__title">汇率与趋势</h2>
        <p class="ia-fx__subtitle">观察主要币种对走势，支持切换区间与自定义日期。</p>
      </div>
      <div class="ia-fx__actions">
        <NkButton @click="router.push({ path: '/modules/zzz/ia', query: { tab: 'data-tools', sub: 'marketdata' } })">数据源与解析</NkButton>
        <NkButton @click="runRefresh" :loading="refreshing">拉取最新汇率</NkButton>
        <NkButton type="primary" @click="openCreate">录入/更新汇率</NkButton>
      </div>
    </div>

    <NkLoading v-if="loadingPairs && !pairs.length" />

    <template v-else>
      <div v-if="pairs.length" class="ia-fx__pairs">
        <button
          v-for="pair in pairs"
          :key="pair.key"
          type="button"
          class="ia-fx__pair"
          :class="{ 'ia-fx__pair--active': pair.key === pairKey }"
          @click="selectPair(pair.key)"
        >
          <div class="ia-fx__pair-top">
            <span class="ia-fx__pair-code">{{ pair.quote }} / {{ pair.base }}</span>
            <span class="ia-fx__pair-change" :class="changeClass(pair.changePct)">
              {{ formatChangePct(pair.changePct) }}
            </span>
          </div>
          <div class="ia-fx__pair-body">
            <div class="ia-fx__pair-rate">{{ formatRate(pair.latest.rate) }}</div>
            <svg class="ia-fx__spark" viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true">
              <path :d="sparkPath(pair.sparkline)" />
            </svg>
          </div>
          <div class="ia-fx__pair-hint">1 {{ pair.quote }} = {{ formatRate(pair.latest.rate) }} {{ pair.base }}</div>
          <div class="ia-fx__pair-meta">{{ formatRateDate(pair.latest.rate_date) }} · {{ sourceLabel(pair.latest.source) }}</div>
        </button>
      </div>
      <NkEmpty v-else description="暂无汇率数据，请先拉取或录入" />

      <template v-if="selectedPair">
        <div class="ia-fx__panel" :class="{ 'ia-fx__panel--loading': loadingHistory }">
          <div class="ia-fx__panel-head">
            <div>
              <div class="ia-fx__panel-title">{{ pairTitle }} 走势</div>
              <div class="ia-fx__panel-sub">数据截至 {{ formatRateDate(selectedPair.latest.rate_date) }}，共 {{ stats?.points || 0 }} 个数据点</div>
            </div>
            <div class="ia-fx__ranges">
              <button
                v-for="item in rangeOptions"
                :key="item.value"
                type="button"
                class="ia-fx__range"
                :class="{ 'ia-fx__range--active': range === item.value }"
                @click="selectRange(item.value)"
              >
                {{ item.label }}
              </button>
            </div>
          </div>

          <div class="ia-fx__toolbar">
            <NkSelect v-model="pairKey" :options="pairOptions" size="sm" style="width: 180px" @change="selectPair" />
            <span class="ia-fx__toolbar-sep" />
            <NkInput v-model="customStart" type="date" size="sm" style="width: 140px" @change="onCustomRange" />
            <span class="ia-fx__toolbar-text">至</span>
            <NkInput v-model="customEnd" type="date" size="sm" style="width: 140px" @change="onCustomRange" />
            <NkButton size="sm" @click="onCustomRange">刷新</NkButton>
          </div>

          <div class="ia-fx__summary">
            <div class="ia-fx__summary-item">
              <span>最新汇率</span>
              <strong>{{ formatRate(selectedPair.latest.rate) }}</strong>
            </div>
            <div class="ia-fx__summary-item">
              <span>区间涨跌</span>
              <strong :class="changeClass(stats?.changePct ?? null)">{{ formatChangePct(stats?.changePct ?? null) }}</strong>
            </div>
            <div class="ia-fx__summary-item">
              <span>区间最高</span>
              <strong>{{ stats ? formatRate(stats.high) : '-' }}</strong>
            </div>
            <div class="ia-fx__summary-item">
              <span>区间最低</span>
              <strong>{{ stats ? formatRate(stats.low) : '-' }}</strong>
            </div>
            <div class="ia-fx__summary-item">
              <span>数据点</span>
              <strong>{{ stats?.points ?? 0 }}</strong>
            </div>
          </div>

          <LineChart
            :labels="chartLabels"
            :series="chartSeries"
            :height="300"
            :value-formatter="formatRate"
            empty-text="当前区间暂无汇率记录"
            aria-label="汇率走势折线图"
          />
        </div>

        <div class="ia-fx__panel">
          <div class="ia-fx__panel-head">
            <div>
              <div class="ia-fx__panel-title">历史记录</div>
              <div class="ia-fx__panel-sub">{{ pairTitle }} · {{ historyRows.length }} 条</div>
            </div>
            <NkTag v-if="selectedPair.latest.source" type="info">{{ sourceLabel(selectedPair.latest.source) }}</NkTag>
          </div>
          <div class="ia-fx__table-wrap">
            <table class="ia-fx__table">
              <thead>
                <tr>
                  <th>日期</th>
                  <th class="text-right">汇率</th>
                  <th class="text-right">较前一日</th>
                  <th>来源</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in historyRows" :key="r.id">
                  <td>{{ formatRateDate(r.rate_date) }}</td>
                  <td class="text-right">{{ formatRate(r.rate) }}</td>
                  <td class="text-right" :class="changeClass(r.changePct)">
                    {{ formatChangePct(r.changePct) }}
                  </td>
                  <td><NkTag :type="isAutoSource(r.source) ? 'success' : 'neutral'">{{ sourceLabel(r.source) }}</NkTag></td>
                </tr>
              </tbody>
            </table>
            <NkEmpty v-if="!loadingHistory && historyRows.length === 0" description="当前区间暂无记录" />
          </div>
        </div>
      </template>
      <NkEmpty v-else-if="pairs.length" description="请选择一个币种对查看趋势" />
    </template>

    <NkDialog v-model:visible="dialogVisible" title="录入/更新汇率" width="440px" :loading="saving" confirm-text="保存" @confirm="handleSave">
      <div class="ia-fx__form">
        <div class="ia-fx__row">
          <div class="ia-fx__field">
            <label class="ia-fx__label">基准币种 *</label>
            <NkInput v-model="form.base_ccy" placeholder="CNY" />
          </div>
          <div class="ia-fx__field">
            <label class="ia-fx__label">报价币种 *</label>
            <NkInput v-model="form.quote_ccy" placeholder="USD" />
          </div>
        </div>
        <div class="ia-fx__field">
          <label class="ia-fx__label">汇率 *</label>
          <NkInput v-model.number="form.rate" type="number" placeholder="1 USD = 7.16 CNY 则填 7.16" />
        </div>
        <div class="ia-fx__field">
          <label class="ia-fx__label">日期</label>
          <NkInput v-model="form.rate_date" type="date" />
        </div>
        <div class="ia-fx__field">
          <label class="ia-fx__label">来源</label>
          <NkSelect v-model="form.source" :options="sourceOptions" label="" />
        </div>
      </div>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { listFxRates, upsertFxRate, runRefreshFx } from '@/api/ia'
import type { FxRate, UpsertFxRateReq } from '@/types/ia'
import { NKMessage } from '@nkui/vue'
import LineChart from '../common/LineChart.vue'
import type { ChartSeries } from '../common/LineChart.vue'

const router = useRouter()

interface FxPairSummary {
  key: string
  base: string
  quote: string
  latest: FxRate
  previous?: FxRate
  changePct: number | null
  sparkline: number[]
}

interface RangeStats {
  points: number
  high: number
  low: number
  changePct: number | null
}

type RangeKey = '7d' | '30d' | '90d' | '1y' | 'all' | 'custom'

const loadingPairs = ref(false)
const loadingHistory = ref(false)
const saving = ref(false)
const refreshing = ref(false)
const allRates = ref<FxRate[]>([])
const history = ref<FxRate[]>([])
const pairKey = ref('')
const range = ref<RangeKey>('90d')
const customStart = ref('')
const customEnd = ref('')

const rangeOptions: Array<{ label: string; value: RangeKey }> = [
  { label: '近7天', value: '7d' },
  { label: '近30天', value: '30d' },
  { label: '近90天', value: '90d' },
  { label: '近1年', value: '1y' },
  { label: '全部', value: 'all' },
  { label: '自定义', value: 'custom' },
]

const sourceOptions = [
  { label: '手工', value: 'manual' },
  { label: '自动', value: 'auto' },
]

const dialogVisible = ref(false)
const form = reactive<UpsertFxRateReq>({
  base_ccy: 'CNY',
  quote_ccy: 'USD',
  rate: 0,
  rate_date: '',
  source: 'manual',
})

const pairs = computed<FxPairSummary[]>(() => {
  const grouped = new Map<string, FxRate[]>()
  for (const rate of allRates.value) {
    const key = `${rate.base_ccy}|${rate.quote_ccy}`
    const list = grouped.get(key) || []
    list.push(rate)
    grouped.set(key, list)
  }
  const summaries: FxPairSummary[] = []
  for (const [key, list] of grouped) {
    list.sort(compareRateDesc)
    const latest = list[0]
    const previous = list.find((item) => item.rate_date < latest.rate_date)
    const changePct = previous && previous.rate ? ((latest.rate - previous.rate) / previous.rate) * 100 : null
    const sparkline = list.slice(0, 30).reverse().map((item) => item.rate)
    summaries.push({ key, base: latest.base_ccy, quote: latest.quote_ccy, latest, previous, changePct, sparkline })
  }
  return summaries.sort((a, b) => {
    const aUSD = a.quote === 'USD' || a.base === 'USD' ? 0 : 1
    const bUSD = b.quote === 'USD' || b.base === 'USD' ? 0 : 1
    if (aUSD !== bUSD) return aUSD - bUSD
    return `${a.base}${a.quote}`.localeCompare(`${b.base}${b.quote}`)
  })
})

const selectedPair = computed(() => pairs.value.find((item) => item.key === pairKey.value) || pairs.value[0])
const pairOptions = computed(() => pairs.value.map((pair) => ({ label: `${pair.quote} / ${pair.base}`, value: pair.key })))
const pairTitle = computed(() => selectedPair.value ? `${selectedPair.value.quote} / ${selectedPair.value.base}` : '汇率')

const historyAsc = computed(() => [...history.value].sort(compareRateAsc))
const chartLabels = computed(() => historyAsc.value.map((item) => item.rate_date))
const chartSeries = computed<ChartSeries[]>(() => [
  {
    name: `${pairTitle.value} 汇率`,
    values: historyAsc.value.map((item) => item.rate),
    color: '#1677ff',
    area: true,
  },
])

const stats = computed<RangeStats | null>(() => {
  const rows = historyAsc.value
  if (!rows.length) return null
  const rates = rows.map((item) => item.rate)
  const first = rows[0].rate
  const last = rows[rows.length - 1].rate
  return {
    points: rows.length,
    high: Math.max(...rates),
    low: Math.min(...rates),
    changePct: first ? ((last - first) / first) * 100 : null,
  }
})

const historyRows = computed(() => {
  const sorted = [...history.value].sort(compareRateDesc)
  return sorted.map((item, index) => {
    const previous = sorted[index + 1]
    const changePct = previous && previous.rate ? ((item.rate - previous.rate) / previous.rate) * 100 : null
    return { ...item, changePct }
  })
})

function normalizeRate(item: FxRate): FxRate {
  return { ...item, rate_date: String(item.rate_date || '').slice(0, 10) }
}

function compareRateDesc(a: FxRate, b: FxRate) {
  return b.rate_date.localeCompare(a.rate_date) || b.id - a.id
}

function compareRateAsc(a: FxRate, b: FxRate) {
  return a.rate_date.localeCompare(b.rate_date) || a.id - b.id
}

function formatRate(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return '-'
  return Number(value).toFixed(4)
}

function formatChangePct(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return '-'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

function changeClass(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value) || value === 0) return 'ia-fx__flat'
  return value > 0 ? 'ia-fx__up' : 'ia-fx__down'
}

function isAutoSource(source?: string) {
  return source === 'auto' || source === 'er-api'
}

function sourceLabel(source?: string) {
  if (isAutoSource(source)) return '自动'
  if (source === 'manual') return '手工'
  return source || '-'
}

function sparkPath(values: number[]) {
  if (values.length < 2) return ''
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  return values.map((value, index) => {
    const x = 2 + (index / (values.length - 1)) * 116
    const y = 31 - ((value - min) / span) * 27
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
  }).join(' ')
}

function formatRateDate(s?: string) {
  if (!s) return '-'
  const d = new Date(s)
  if (isNaN(d.getTime())) return String(s).slice(0, 10)
  return d.toLocaleDateString('zh-CN')
}

function formatDate(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function rangeBounds(key: RangeKey): { start: string; end: string } {
  if (key === 'all') return { start: '', end: '' }
  if (key === 'custom') return { start: customStart.value, end: customEnd.value }
  const anchorValue = selectedPair.value?.latest.rate_date
  const anchor = anchorValue ? new Date(`${anchorValue}T00:00:00`) : new Date()
  const start = new Date(anchor)
  const offsets: Record<Exclude<RangeKey, 'all' | 'custom'>, number> = {
    '7d': 6,
    '30d': 29,
    '90d': 89,
    '1y': 364,
  }
  start.setDate(anchor.getDate() - offsets[key])
  return { start: formatDate(start), end: formatDate(anchor) }
}

function syncCustomRange() {
  if (range.value === 'custom') return
  const bounds = rangeBounds(range.value)
  customStart.value = bounds.start
  customEnd.value = bounds.end
}

async function loadPairs() {
  loadingPairs.value = true
  try {
    const res = await listFxRates()
    allRates.value = (res.data || []).map(normalizeRate)
    if (!pairs.value.some((pair) => pair.key === pairKey.value)) {
      pairKey.value = pairs.value[0]?.key || ''
    }
    syncCustomRange()
    await loadHistory()
  } catch (e: any) {
    allRates.value = []
    NKMessage.error(e.message || '汇率加载失败')
  } finally {
    loadingPairs.value = false
  }
}

async function loadHistory() {
  const pair = selectedPair.value
  if (!pair) {
    history.value = []
    return
  }
  if (range.value !== 'custom') syncCustomRange()
  if (customRangeInvalid()) {
    history.value = []
    return
  }
  const bounds = rangeBounds(range.value)
  loadingHistory.value = true
  try {
    const res = await listFxRates({
      base_ccy: pair.base,
      quote_ccy: pair.quote,
      start: bounds.start || undefined,
      end: bounds.end || undefined,
    })
    history.value = (res.data || []).map(normalizeRate)
  } catch (e: any) {
    history.value = []
    NKMessage.error(e.message || '汇率历史加载失败')
  } finally {
    loadingHistory.value = false
  }
}

function customRangeInvalid() {
  return range.value === 'custom'
    && Boolean(customStart.value)
    && Boolean(customEnd.value)
    && customStart.value > customEnd.value
}

function selectPair(key: string) {
  pairKey.value = key
  if (range.value !== 'custom') syncCustomRange()
  loadHistory()
}

function selectRange(key: RangeKey) {
  range.value = key
  if (customRangeInvalid()) {
    NKMessage.warning('开始日期不能晚于结束日期')
    return
  }
  syncCustomRange()
  loadHistory()
}

function onCustomRange() {
  range.value = 'custom'
  if (customRangeInvalid()) {
    NKMessage.warning('开始日期不能晚于结束日期')
    return
  }
  loadHistory()
}

function openCreate() {
  Object.assign(form, {
    base_ccy: selectedPair.value?.base || 'CNY',
    quote_ccy: selectedPair.value?.quote || 'USD',
    rate: selectedPair.value?.latest.rate || 0,
    rate_date: selectedPair.value?.latest.rate_date || formatDate(new Date()),
    source: 'manual',
  })
  dialogVisible.value = true
}

async function handleSave() {
  if (!form.base_ccy || !form.quote_ccy || !form.rate) {
    NKMessage.error('请填写必填项')
    return
  }
  saving.value = true
  try {
    await upsertFxRate(form)
    NKMessage.success('已保存')
    dialogVisible.value = false
    pairKey.value = `${form.base_ccy.toUpperCase()}|${form.quote_ccy.toUpperCase()}`
    await loadPairs()
  } catch (e: any) {
    NKMessage.error(e.message || '操作失败')
  } finally {
    saving.value = false
  }
}

async function runRefresh() {
  refreshing.value = true
  try {
    const res = await runRefreshFx()
    const r = res.data
    if (r?.updated?.length) NKMessage.success(`已更新 ${r.updated.length} 条汇率`)
    else NKMessage.success('已刷新')
    await loadPairs()
  } catch (e: any) {
    NKMessage.error(e.message || '刷新失败')
  } finally {
    refreshing.value = false
  }
}

onMounted(loadPairs)
</script>

<style lang="scss" scoped>
.ia-fx {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-lg;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: $nk-spacing-md;
    flex-wrap: wrap;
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

  &__actions {
    display: flex;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }

  &__pairs {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: $nk-spacing-md;
  }

  &__pair {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
    padding: 14px 16px;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-lg;
    background: $nk-color-neutral-0;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;

    &:hover {
      border-color: color-mix(in srgb, $nk-color-primary-400 65%, $nk-color-neutral-200);
      box-shadow: 0 6px 18px color-mix(in srgb, #0f172a 7%, transparent);
      transform: translateY(-1px);
    }

    &--active {
      border-color: $nk-color-primary-500;
      box-shadow: 0 0 0 3px color-mix(in srgb, $nk-color-primary-500 12%, transparent);
    }
  }

  &__pair-top {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  &__pair-code {
    font-size: $nk-font-size-sm;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-700;
    letter-spacing: 0.02em;
  }

  &__pair-body {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
  }

  &__pair-rate {
    font-size: $nk-font-size-2xl;
    font-weight: $nk-font-weight-bold;
    color: $nk-color-neutral-900;
    line-height: 1.2;
  }

  &__pair-hint,
  &__pair-meta {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }

  &__spark {
    width: 104px;
    height: 34px;
    flex-shrink: 0;

    path {
      fill: none;
      stroke: color-mix(in srgb, $nk-color-primary-500 75%, transparent);
      stroke-width: 1.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  }

  &__pair-change {
    font-size: $nk-font-size-sm;
    font-weight: $nk-font-weight-semibold;
  }

  &__panel {
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-lg;
    background: $nk-color-neutral-0;
    padding: 16px;
    box-shadow: 0 4px 18px color-mix(in srgb, #0f172a 4%, transparent);

    &--loading {
      opacity: 0.75;
    }
  }

  &__panel-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: $nk-spacing-md;
    flex-wrap: wrap;
    margin-bottom: 12px;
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

  &__ranges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__range {
    padding: 5px 10px;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-full;
    background: $nk-color-neutral-0;
    color: $nk-color-neutral-600;
    font-size: $nk-font-size-sm;
    cursor: pointer;
    transition: all 0.15s;

    &:hover {
      border-color: $nk-color-primary-400;
      color: $nk-color-primary-600;
    }

    &--active {
      border-color: $nk-color-primary-500;
      background: color-mix(in srgb, $nk-color-primary-500 9%, $nk-color-neutral-0);
      color: $nk-color-primary-600;
      font-weight: $nk-font-weight-semibold;
    }
  }

  &__toolbar {
    display: flex;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
    margin-bottom: 14px;
    padding: 10px;
    border-radius: $nk-radius-md;
    background: $nk-color-neutral-50;
  }

  &__toolbar-sep {
    width: 1px;
    height: 18px;
    background: $nk-color-neutral-200;
    margin: 0 2px;
  }

  &__toolbar-text {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }

  &__summary {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    gap: $nk-spacing-sm;
    margin-bottom: 12px;
  }

  &__summary-item {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 10px 12px;
    border: 1px solid $nk-color-neutral-100;
    border-radius: $nk-radius-md;
    background: color-mix(in srgb, $nk-color-neutral-50 70%, $nk-color-neutral-0);

    span {
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-500;
    }

    strong {
      font-size: $nk-font-size-lg;
      color: $nk-color-neutral-900;
    }
  }

  &__table-wrap {
    overflow-x: auto;
  }

  &__table {
    width: 100%;
    border-collapse: collapse;
    th,
    td {
      padding: 9px 10px;
      border-bottom: 1px solid $nk-color-neutral-100;
      text-align: left;
      white-space: nowrap;
    }

    th {
      color: $nk-color-neutral-500;
      font-size: $nk-font-size-sm;
      font-weight: $nk-font-weight-medium;
      background: $nk-color-neutral-50;
    }

    td {
      color: $nk-color-neutral-800;
      font-size: $nk-font-size-sm;
    }

    tbody tr:hover td {
      background: color-mix(in srgb, $nk-color-neutral-50 70%, transparent);
    }

    .text-right {
      text-align: right;
    }
  }

  &__up {
    color: $nk-color-success;
  }

  &__down {
    color: $nk-color-error;
  }

  &__flat {
    color: $nk-color-neutral-500;
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-md;
  }

  &__row {
    display: flex;
    gap: $nk-spacing-md;
    & > * { flex: 1; }
  }

  &__field {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-xs;
  }

  &__label {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-600;
    font-weight: $nk-font-weight-medium;
  }
}

@media (max-width: 640px) {
  .ia-fx {
    &__panel {
      padding: 12px;
    }

    &__toolbar {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: stretch;
    }

    &__toolbar :deep(.nk-input),
    &__toolbar :deep(.nk-select) {
      width: 100% !important;
    }

    &__toolbar :deep(.nk-select) {
      grid-column: 1 / -1;
    }

    &__toolbar :deep(.nk-btn) {
      grid-column: 1 / -1;
      width: 100%;
    }

    &__toolbar-sep,
    &__toolbar-text {
      display: none;
    }

    &__summary {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
}
</style>
