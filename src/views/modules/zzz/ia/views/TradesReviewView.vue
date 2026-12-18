<template>
  <div class="ia-trades-review">
    <div class="ia-trades-review__header" :class="{ 'ia-trades-review__header--embedded': embedded }">
      <h2 v-if="!embedded" class="ia-trades-review__title">交易复盘</h2>
      <div class="ia-trades-review__filters">
        <AccountSelector v-model="accountId" class="ia-trades-review__account" @change="load" />
      </div>
    </div>
    <NkLoading v-if="loading" />
    <template v-else-if="review">
      <div class="ia-stat-grid">
        <div class="ia-stat-card">
          <span>加仓 / 减持次数</span>
          <strong>{{ review.summary.total_buys }} / {{ review.summary.total_sells }}</strong>
        </div>
        <div class="ia-stat-card">
          <span>减持胜率</span>
          <strong>{{ formatPct(review.summary.win_rate) }}</strong>
          <em>{{ review.summary.wins }} 盈 / {{ review.summary.losses }} 亏</em>
        </div>
        <div class="ia-stat-card">
          <span>盈亏比</span>
          <strong>{{ review.summary.profit_factor ? review.summary.profit_factor.toFixed(2) : '-' }}</strong>
          <em>平均盈利 {{ formatPct(review.summary.avg_win_return) }}</em>
        </div>
        <div class="ia-stat-card">
          <span>已实现盈亏</span>
          <strong :class="valueClass(review.summary.total_realized)">{{ formatMoney(review.summary.total_realized) }}</strong>
        </div>
      </div>

      <NkEmpty v-if="!sellRows.length && !buyRows.length" description="暂无可复盘的加仓或减持记录" />

      <template v-else>
        <NkCard v-if="sellRows.length" class="ia-trades-review__block">
          <template #header>减持复盘</template>
          <div class="ia-trades-review__table-wrap">
            <table class="ia-trades-review__table">
              <thead>
                <tr>
                  <th>标的</th>
                  <th>日期</th>
                  <th class="text-right">卖出价</th>
                  <th class="text-right">份额</th>
                  <th class="text-right">已实现盈亏</th>
                  <th class="text-right">收益率</th>
                  <th class="text-right">卖出后表现</th>
                  <th>结果</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in sellRows" :key="`sell-${item.asset_id}-${item.tx_id}`">
                  <td>{{ item.name }} ({{ item.code }})</td>
                  <td>{{ dateOnly(item.date) }}</td>
                  <td class="text-right">{{ formatPrice(item.price) }}</td>
                  <td class="text-right">{{ item.shares }}</td>
                  <td class="text-right"><PnLBadge :value="item.net_pnl" type="amount" /></td>
                  <td class="text-right"><PnLBadge :value="item.return_rate" /></td>
                  <td class="text-right"><PnLBadge :value="item.opportunity_gap" /></td>
                  <td><NkTag :type="item.win ? 'success' : 'danger'">{{ item.win ? '盈利' : '亏损' }}</NkTag></td>
                </tr>
              </tbody>
            </table>
          </div>
        </NkCard>

        <NkCard v-if="buyRows.length" class="ia-trades-review__block">
          <template #header>加仓复盘</template>
          <div class="ia-trades-review__table-wrap">
            <table class="ia-trades-review__table">
              <thead>
                <tr>
                  <th>标的</th>
                  <th>日期</th>
                  <th class="text-right">买入价</th>
                  <th class="text-right">份额</th>
                  <th class="text-right">金额</th>
                  <th class="text-right">均价变化</th>
                  <th class="text-right">摊薄比例</th>
                  <th class="text-right">买入后表现</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in buyRows" :key="`buy-${item.asset_id}-${item.tx_id}`">
                  <td>{{ item.name }} ({{ item.code }})</td>
                  <td>{{ dateOnly(item.date) }}</td>
                  <td class="text-right">{{ formatPrice(item.price) }}</td>
                  <td class="text-right">{{ item.shares }}</td>
                  <td class="text-right">{{ formatMoney(item.amount) }}</td>
                  <td class="text-right">{{ formatPrice(item.avg_before) }} → {{ formatPrice(item.avg_after) }}</td>
                  <td class="text-right"><PnLBadge :value="item.dilution_ratio" /></td>
                  <td class="text-right"><PnLBadge :value="item.perf_since" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </NkCard>
      </template>
    </template>
    <NkEmpty v-else description="暂无交易复盘数据" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { getTradesReview } from '@/api/ia'
import type { TradesReviewResp } from '@/types/ia'
import AccountSelector from '../common/AccountSelector.vue'
import PnLBadge from '../common/PnLBadge.vue'
import { formatPrice } from '../common/price'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

const loading = ref(false)
const review = ref<TradesReviewResp | null>(null)
const accountId = ref('')

const sellRows = computed(() => (review.value?.assets || []).flatMap((asset) => (asset.sells || []).map((item) => ({
  ...item,
  asset_id: asset.asset_id,
  code: asset.code,
  name: asset.name,
}))))

const buyRows = computed(() => (review.value?.assets || []).flatMap((asset) => (asset.buys || []).map((item) => ({
  ...item,
  asset_id: asset.asset_id,
  code: asset.code,
  name: asset.name,
}))))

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
    const res = await getTradesReview(params)
    review.value = res.data
  } catch (e) {
    review.value = null
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style lang="scss" scoped>
.ia-trades-review {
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
  &__filters {
    display: flex;
    gap: $nk-spacing-sm;
  }
  &__account { width: 160px; }
  &__block + &__block {
    margin-top: $nk-spacing-lg;
  }
  &__table-wrap {
    overflow-x: auto;
  }
  &__stats {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: $nk-spacing-lg;
    margin-bottom: $nk-spacing-lg;
  }
  &__stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: $nk-spacing-xs;
    &-label { font-size: $nk-font-size-sm; color: $nk-color-neutral-500; }
    &-value { font-size: $nk-font-size-2xl; font-weight: $nk-font-weight-bold; color: $nk-color-neutral-900; }
  }
  &__table {
    width: 100%;
    border-collapse: collapse;
    th, td {
      padding: $nk-spacing-sm $nk-spacing-md;
      border-bottom: 1px solid $nk-color-neutral-200;
      text-align: left;
      white-space: nowrap;
    }
    th {
      background: $nk-color-neutral-50;
      font-weight: $nk-font-weight-medium;
      color: $nk-color-neutral-600;
      font-size: $nk-font-size-sm;
    }
    td { color: $nk-color-neutral-800; }
    .text-right { text-align: right; }
  }
}
.ia-positive { color: $nk-color-success; }
.ia-negative { color: $nk-color-error; }

@media (max-width: 640px) {
  .ia-trades-review__account { width: 100%; }
}
</style>
