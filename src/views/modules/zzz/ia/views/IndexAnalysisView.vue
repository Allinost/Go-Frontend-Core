<template>
  <div class="ia-index">
    <div class="ia-index__header" :class="{ 'ia-index__header--embedded': embedded }">
      <h2 v-if="!embedded" class="ia-index__title">指数分析</h2>
      <div class="ia-index__filters">
        <NkSelect v-model="selectedIndexes" :options="indexOptions" multiple placeholder="选择指数" class="ia-index__select" />
      </div>
    </div>
    <div class="ia-index__meta">
      <span v-if="data?.generated_at">快照时间: {{ formatTime(data.generated_at) }} | 回看 {{ data.years || 3 }} 年</span>
      <span v-else-if="data?.status === 'pending'" class="ia-index__pending">暂无快照：每日 {{ scheduleLabel(data.schedule) }} 自动生成，也可在“数据与任务 → 任务触发”中手动刷新。</span>
      <span v-if="data?.error" class="ia-index__error-inline">上次生成失败：{{ data.error }}</span>
      <span class="ia-index__hint">仅本地筛选已生成快照，不会重新请求外部行情</span>
    </div>
    <NkLoading v-if="loading" />
    <div v-else-if="data" class="ia-index__grid">
      <NkCard v-for="item in displayedItems" :key="item.secid || item.name">
        <template #header>{{ item.name }} <NkTag v-if="item.secid" size="sm" type="info">{{ item.secid }}</NkTag></template>
        <div v-if="item.error" class="ia-index__error">{{ friendlyError(item.error) }}</div>
        <div v-else class="ia-index__card-body">
          <div class="ia-index__metric">
            <span class="ia-index__metric-label">最新点位</span>
            <span class="ia-index__metric-value">{{ item.latest?.toFixed(2) }}</span>
          </div>
          <div class="ia-index__metric">
            <span class="ia-index__metric-label">年初至今</span>
            <PnLBadge :value="item.change_ytd / 100" />
          </div>
          <div class="ia-index__metric">
            <span class="ia-index__metric-label">趋势</span>
            <NkTag :type="item.trend === '上升' ? 'success' : item.trend === '下降' ? 'danger' : 'info'">{{ item.trend }}</NkTag>
          </div>
          <div class="ia-index__ma">
            <span :class="item.above_ma20 ? 'ia-ma--up' : 'ia-ma--down'">MA20 {{ item.above_ma20 ? '↑' : '↓' }}</span>
            <span :class="item.above_ma60 ? 'ia-ma--up' : 'ia-ma--down'">MA60 {{ item.above_ma60 ? '↑' : '↓' }}</span>
            <span :class="item.above_ma120 ? 'ia-ma--up' : 'ia-ma--down'">MA120 {{ item.above_ma120 ? '↑' : '↓' }}</span>
            <span :class="item.above_ma250 ? 'ia-ma--up' : 'ia-ma--down'">MA250 {{ item.above_ma250 ? '↑' : '↓' }}</span>
          </div>
          <div class="ia-index__metric">
            <span class="ia-index__metric-label">分位</span>
            <div class="ia-index__progress">
              <div class="ia-index__progress-bar" :style="{ width: (item.percentile * 100) + '%' }" />
            </div>
            <span>{{ (item.percentile * 100).toFixed(0) }}%</span>
          </div>
          <div class="ia-index__metric">
            <span class="ia-index__metric-label">年化收益</span>
            <PnLBadge :value="item.ann_return" />
          </div>
          <div class="ia-index__metric">
            <span class="ia-index__metric-label">年化波动</span>
            <span>{{ (item.ann_vol * 100).toFixed(2) }}%</span>
          </div>
          <div class="ia-index__metric">
            <span class="ia-index__metric-label">最大回撤</span>
            <span class="ia-negative">{{ (item.max_drawdown * 100).toFixed(2) }}%</span>
          </div>
          <div v-if="item.samples" class="ia-index__metric">
            <span class="ia-index__metric-label">样本数</span>
            <span>{{ item.samples }}</span>
          </div>
        </div>
      </NkCard>
    </div>
    <NkEmpty v-if="!loading && data && displayedItems.length === 0" description="请选择至少一个指数" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { getIndexAnalysis } from '@/api/ia'
import type { IndexAnalysisResp } from '@/types/ia'
import PnLBadge from '../common/PnLBadge.vue'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

const loading = ref(false)
const data = ref<IndexAnalysisResp | null>(null)
const selectedIndexes = ref(['NASDAQ100', 'NASDAQ', 'SP500', 'STAR50', 'CSI300'])

const indexOptions = [
  { label: '纳斯达克100', value: 'NASDAQ100', secid: '100.NDX' },
  { label: '纳斯达克综合', value: 'NASDAQ', secid: '100.IXIC' },
  { label: '标普500', value: 'SP500', secid: '100.SPX' },
  { label: '科创50', value: 'STAR50', secid: '1.000688' },
  { label: '沪深300', value: 'CSI300', secid: '1.000300' },
  { label: '中证500', value: 'CSI500', secid: '1.000905' },
  { label: '中证1000', value: 'CSI1000', secid: '1.000852' },
  { label: '上证指数', value: 'SSE', secid: '1.000001' },
  { label: '深证成指', value: 'SZSE', secid: '0.399001' },
  { label: '创业板指', value: 'GEM', secid: '0.399006' },
]

const displayedItems = computed(() => {
  const selected = new Set(selectedIndexes.value)
  const secids = new Set(indexOptions.filter((o) => selected.has(o.value)).map((o) => o.secid))
  return (data.value?.items || []).filter((item) => secids.has(item.secid))
})

function scheduleLabel(schedule?: string) {
  const parts = (schedule || '').trim().split(/\s+/)
  if (parts.length === 6) return `${parts[2].padStart(2, '0')}:${parts[1].padStart(2, '0')}`
  return schedule || '定时'
}

function formatTime(s?: string) {
  if (!s) return ''
  return new Date(s).toLocaleString('zh-CN')
}

async function load() {
  loading.value = true
  try {
    const res = await getIndexAnalysis()
    data.value = res.data
  } catch (e) {
    data.value = null
  } finally {
    loading.value = false
  }
}

function friendlyError(msg: string) {
  if (!msg) return '-'
  if (msg.includes('断路器') || msg.includes('熔断') || msg.includes('circuit')) {
    return '上游行情数据源暂时不可用，请稍后重试'
  }
  if (msg.includes('timeout') || msg.includes('超时')) {
    return '上游行情数据源响应超时，请稍后重试'
  }
  return msg
}

onMounted(load)
</script>

<style lang="scss" scoped>
.ia-index {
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
    flex-wrap: wrap;
    gap: $nk-spacing-sm;
    align-items: center;
  }
  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
    margin-bottom: $nk-spacing-md;
  }
  &__pending { color: $nk-color-warning; }
  &__error-inline { color: $nk-color-error; }
  &__hint { color: $nk-color-neutral-400; font-size: 12px; }
  &__select { width: 320px; max-width: 100%; }
  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: $nk-spacing-lg;
  }
  &__card-body {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-sm;
  }
  &__error {
    color: $nk-color-error;
    font-size: $nk-font-size-sm;
    padding: $nk-spacing-md;
    background: color-mix(in srgb, $nk-color-error 6%, transparent);
    border-radius: $nk-radius-sm;
  }
  &__metric {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: $nk-font-size-sm;
    &-label { color: $nk-color-neutral-500; }
    &-value { font-size: $nk-font-size-lg; font-weight: $nk-font-weight-semibold; color: $nk-color-neutral-900; }
  }
  &__ma {
    display: flex;
    gap: $nk-spacing-md;
    font-size: $nk-font-size-sm;
    flex-wrap: wrap;
  }
  &__progress {
    flex: 1;
    max-width: 120px;
    height: 6px;
    background: $nk-color-neutral-200;
    border-radius: 3px;
    overflow: hidden;
    &-bar {
      height: 100%;
      background: $nk-color-primary-500;
      border-radius: 3px;
    }
  }
}
.ia-ma--up { color: $nk-color-success; }
.ia-ma--down { color: $nk-color-error; }
.ia-negative { color: $nk-color-error; }
</style>
