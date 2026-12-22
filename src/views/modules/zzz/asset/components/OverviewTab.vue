<template>
  <div class="asset-overview">
    <div class="asset-stats">
      <NkCard class="asset-stat">
        <div class="asset-stat__label">总资产</div>
        <div class="asset-stat__value">{{ money(overview?.total_assets) }}</div>
      </NkCard>
      <NkCard class="asset-stat">
        <div class="asset-stat__label">总负债</div>
        <div class="asset-stat__value asset-stat__value--danger">{{ money(overview?.total_liabilities) }}</div>
      </NkCard>
      <NkCard class="asset-stat">
        <div class="asset-stat__label">净资产</div>
        <div class="asset-stat__value asset-stat__value--primary">{{ money(overview?.net_worth) }}</div>
      </NkCard>
      <NkCard class="asset-stat">
        <div class="asset-stat__label">账户 / 条目</div>
        <div class="asset-stat__value">{{ (accounts || []).length }} / {{ (items || []).length }}</div>
      </NkCard>
    </div>

    <div class="asset-grid asset-grid--overview">
      <NkCard class="asset-card">
      <div class="asset-card__title">流动性</div>
      <div class="asset-donut-wrap">
        <div class="asset-donut" :style="{ background: liquidityDonut }">
          <div class="asset-donut__hole">
            <span>净资产</span>
            <strong>{{ money(overview?.net_worth) }}</strong>
          </div>
        </div>
        <div class="asset-donut__legend">
          <div v-for="row in overview?.by_liquidity || []" :key="row.class" class="asset-legend-row">
            <i :style="{ background: liquidityColor(row.class) }" />
            <span>{{ liquidityLabel(row.class) }}</span>
            <strong>{{ money(row.amount) }}</strong>
          </div>
        </div>
      </div>
    </NkCard>

    <NkCard class="asset-card">
      <div class="asset-card__title">账户类型</div>
      <div class="asset-stack">
        <span
          v-for="row in accountStack"
          :key="row.key"
          :style="{ width: row.percent + '%', background: row.color }"
          :title="`${row.name} ${money(row.amount)}`"
        />
      </div>
      <div class="asset-stack__legend">
        <div v-for="row in accountStack" :key="row.key" class="asset-legend-row">
          <i :style="{ background: row.color }" />
          <span>{{ row.name }}</span>
          <strong>{{ money(row.amount) }}</strong>
        </div>
      </div>
      <div v-for="row in overview?.by_account_type || []" :key="row.key" class="asset-bar-row">
        <span class="asset-bar-row__label">{{ row.name || row.key }}</span>
        <div class="asset-bar"><span :style="{ width: barWidth(row.amount, overview?.total_assets || 0) }" /></div>
        <span class="asset-bar-row__value">{{ money(row.amount) }}</span>
      </div>
    </NkCard>

    <NkCard class="asset-card">
      <div class="asset-card__title">币种</div>
      <div v-for="row in overview?.by_currency || []" :key="row.currency" class="asset-currency-row">
        <span>{{ row.currency }}</span>
        <span>{{ money(row.amount) }} → {{ money(row.in_cny) }} CNY</span>
      </div>
      <div v-if="overview?.missing_fx?.length" class="asset-warn">缺少汇率：{{ overview?.missing_fx?.join('、') }}</div>
      <div v-if="staleFx.length" class="asset-warn">
        汇率已过期：{{ staleFxText }}，请点击顶部“同步汇率”
      </div>
    </NkCard>

    <NkCard class="asset-card asset-card--wide">
      <div class="asset-card__title asset-card__title--row">
        <span>近 12 个月趋势</span>
        <NkButton v-if="trend?.points?.length" size="sm" variant="ghost" @click="exportTrendChart">导出 SVG</NkButton>
      </div>
      <div class="asset-trend">
        <div v-for="p in trend?.points || []" :key="p.period" class="asset-trend__item">
          <div class="asset-trend__bars">
            <span class="asset-trend__bar asset-trend__bar--asset" :style="{ height: trendHeight(p.net_worth) }" :title="`净资产 ${money(p.net_worth)}`" />
            <span class="asset-trend__bar asset-trend__bar--expense" :style="{ height: trendHeight(p.expense) }" :title="`支出 ${money(p.expense)}`" />
          </div>
          <div class="asset-trend__label">{{ p.period.slice(5) }}</div>
        </div>
      </div>
      <div class="asset-legend"><span class="asset-legend__asset" /> 净资产 <span class="asset-legend__expense" /> 支出</div>
    </NkCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

const s: any = inject('assetTabState')
const overview = computed(() => s.overview)
const accounts = computed(() => s.accounts)
const items = computed(() => s.items)
const trend = computed(() => s.trend)
const staleFx = computed(() => (s.fxStatus || []).filter((x: any) => x.stale))
const staleFxText = computed(() => staleFx.value.map((x: any) => `${x.currency} ${x.age_hours}h`).join('、'))
const liquidityDonut = computed(() => s.liquidityDonut)
const accountStack = computed(() => s.accountStack)
const money = s.money
const liquidityColor = s.liquidityColor
const liquidityLabel = s.liquidityLabel
const barWidth = s.barWidth
const trendHeight = s.trendHeight
const exportTrendChart = s.exportTrendChart
</script>
