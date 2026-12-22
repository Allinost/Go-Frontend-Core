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
      <div class="asset-card__title">ia 对账</div>
      <div v-if="!reconciliation?.linked_count" class="asset-muted">
        暂无关联 ia 的账户
        <template v-if="reconciliation?.unlinked_ia_accounts?.length">
          （存在 {{ reconciliation.unlinked_ia_accounts.length }} 个未关联资产账户的 IA 账户）
        </template>
      </div>
      <template v-else>
        <div class="asset-bill-stats">
          <div><span>已关联</span><strong>{{ reconciliation.linked_count }}</strong></div>
          <div><span>一致</span><strong>{{ reconciliation.matched_count }}</strong></div>
          <div><span>差异</span><strong :class="reconciliation.diff_count ? 'asset-danger' : ''">{{ reconciliation.diff_count }}</strong></div>
          <div><span>缺失</span><strong>{{ reconciliation.missing_count }}</strong></div>
        </div>
        <div class="asset-table-wrap">
          <table class="asset-table">
            <thead><tr><th>资产账户</th><th>ia 账户</th><th>资产余额</th><th>ia 市值</th><th>差异</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="r in reconciliation.items" :key="r.asset_account_id">
                <td>{{ r.asset_name }}</td>
                <td>{{ r.ia_account_name || shortId(r.ia_account_id) }}</td>
                <td>{{ money(r.asset_balance) }}</td>
                <td>{{ money(r.ia_value) }}</td>
                <td :class="r.status === 'diff' ? 'asset-danger' : ''">{{ money(r.difference) }}</td>
                <td><NkTag size="sm" :type="r.status === 'ok' ? 'success' : r.status === 'diff' ? 'danger' : 'neutral'">{{ reconStatusLabel(r.status) }}</NkTag></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <MetricQualityPanel
        v-if="reconciliation?.metrics"
        title="IA 对账指标质量"
        :data-quality="reconciliation.data_quality"
        :warnings="reconciliation.warnings"
        :metrics="reconciliation.metrics"
        :as-of="reconciliation.as_of"
        :method="reconciliation.method"
        :labels="reconMetricLabels"
        :format="formatReconMetric"
      />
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
import MetricQualityPanel from '../../ia/common/MetricQualityPanel.vue'

const s: any = inject('assetTabState')
const overview = computed(() => s.overview)
const accounts = computed(() => s.accounts)
const items = computed(() => s.items)
const reconciliation = computed(() => s.reconciliation)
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

function shortId(id?: string) {
  if (!id) return '-'
  return id.length > 8 ? id.slice(0, 8) + '…' : id
}

const reconMetricLabels: Record<string, string> = {
  linked_count: '已关联账户数',
  matched_count: '一致账户数',
  diff_count: '差异账户数',
  missing_count: '缺失 IA 估值账户数',
  asset_total: '关联资产余额合计（CNY）',
  ia_total: '关联 IA 市值合计（CNY）',
  difference: '差额（资产 − IA，CNY）',
}
const countMetricKeys = new Set(['linked_count', 'matched_count', 'diff_count', 'missing_count'])
function formatReconMetric(key: string, value: number | null) {
  if (value == null) return 'N/A'
  if (countMetricKeys.has(key)) return String(Math.round(Number(value)))
  return money(value)
}

function reconStatusLabel(status: string) {
  return ({ ok: '一致', diff: '差异', missing: '缺失' } as Record<string, string>)[status] || status
}
</script>
