<template>
  <div class="wealth-page" :class="{ 'wealth-page--embedded': embedded }">
    <div class="wealth-header">
      <div v-if="!embedded">
        <h2 class="wealth-title">综合财富总览</h2>
        <div class="wealth-subtitle">资产账户 + 投资分析账户 · CNY 统一口径 · 关联包装账户去重与对账</div>
      </div>
      <div class="wealth-actions">
        <NkSelect v-model="subjectId" :options="subjectOptions" size="sm" style="width: 180px" @change="load" />
        <NkButton size="sm" :loading="loading" @click="load">刷新</NkButton>
      </div>
    </div>

    <NkLoading v-if="loading && !overview" />
    <template v-else-if="overview">
      <div class="wealth-quality">
        <div class="wealth-quality__left">
          <NkTag :type="qualityTag(overview.data_quality)">{{ qualityLabel(overview.data_quality) }}</NkTag>
          <span class="wealth-muted">估值日 {{ overview.as_of }} · 币种 {{ overview.currency }}</span>
        </div>
        <div class="wealth-muted">口径：{{ overview.method }}</div>
      </div>

      <div v-if="overview.warnings?.length" class="wealth-warnings">
        <div v-for="(w, i) in overview.warnings" :key="i">⚠ {{ w }}</div>
      </div>

      <div v-if="!hideStats" class="wealth-stats">
        <NkCard class="wealth-stat">
          <div class="wealth-stat__label">总资产</div>
          <div class="wealth-stat__value">{{ money(overview.totals.total_assets) }}</div>
          <div class="wealth-stat__hint">资产部分 {{ money(overview.assets.total_assets) }} + 投资 {{ money(overview.totals.investment_value) }}</div>
        </NkCard>
        <NkCard class="wealth-stat">
          <div class="wealth-stat__label">总负债</div>
          <div class="wealth-stat__value wealth-stat__value--danger">{{ money(overview.totals.total_liabilities) }}</div>
        </NkCard>
        <NkCard class="wealth-stat">
          <div class="wealth-stat__label">净资产</div>
          <div class="wealth-stat__value wealth-stat__value--primary">{{ money(overview.totals.net_worth) }}</div>
        </NkCard>
        <NkCard class="wealth-stat">
          <div class="wealth-stat__label">流动资产</div>
          <div class="wealth-stat__value">{{ money(overview.totals.liquid_assets) }}</div>
          <div class="wealth-stat__hint">含投资现金 {{ money(overview.investments.cash_balance_cny) }}</div>
        </NkCard>
        <NkCard class="wealth-stat">
          <div class="wealth-stat__label">投资账户市值</div>
          <div class="wealth-stat__value">{{ money(overview.investments.total_value_cny) }}</div>
          <div class="wealth-stat__hint">成本 {{ money(overview.investments.cost_cny) }} · 浮盈 {{ money(overview.investments.unrealized_pnl) }}</div>
        </NkCard>
      </div>

      <div class="wealth-grid">
        <NkCard>
          <template #header>资产维度（不含已关联 IA 的包装账户）</template>
          <div class="wealth-split-grid">
            <div>
              <div class="wealth-mini-title">按流动性</div>
              <table class="wealth-table wealth-table--compact">
                <tbody>
                  <tr v-if="!overview.assets.by_liquidity?.length"><td class="wealth-empty">暂无数据</td></tr>
                  <tr v-for="row in overview.assets.by_liquidity || []" :key="row.key">
                    <td>{{ liquidityLabel(row.key) }}</td>
                    <td class="text-right">{{ money(row.amount) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div>
              <div class="wealth-mini-title">按账户类型</div>
              <table class="wealth-table wealth-table--compact">
                <tbody>
                  <tr v-if="!overview.assets.by_account_type?.length"><td class="wealth-empty">暂无数据</td></tr>
                  <tr v-for="row in overview.assets.by_account_type || []" :key="row.key">
                    <td>{{ accountTypeLabel(row.key) }}</td>
                    <td class="text-right">{{ money(row.amount) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div>
              <div class="wealth-mini-title">按币种</div>
              <table class="wealth-table wealth-table--compact">
                <thead><tr><th>币种</th><th class="text-right">原币金额</th><th class="text-right">折合 CNY</th></tr></thead>
                <tbody>
                  <tr v-if="!overview.assets.by_currency?.length"><td colspan="3" class="wealth-empty">暂无数据</td></tr>
                  <tr v-for="row in overview.assets.by_currency || []" :key="row.currency">
                    <td>{{ row.currency }}</td>
                    <td class="text-right">{{ number(row.amount) }}</td>
                    <td class="text-right">{{ money(row.in_cny) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div v-if="overview.assets.missing_fx?.length" class="wealth-inline-warn">
            缺汇率币种：{{ overview.assets.missing_fx.join('、') }}
          </div>
        </NkCard>

        <NkCard>
          <template #header>关联对账（资产账户 ↔ IA 账户）</template>
          <div class="wealth-recon-summary">
            <span>关联 {{ overview.reconciliation.linked_count }}</span>
            <span class="wealth-success">一致 {{ overview.reconciliation.matched_count }}</span>
            <span class="wealth-warning">差异 {{ overview.reconciliation.diff_count }}</span>
            <span class="wealth-danger">缺失 {{ overview.reconciliation.missing_count }}</span>
          </div>
          <div class="wealth-table-wrap">
            <table class="wealth-table wealth-table--compact">
              <thead>
                <tr>
                  <th>资产账户</th>
                  <th>IA 账户</th>
                  <th class="text-right">资产余额 CNY</th>
                  <th class="text-right">IA 价值 CNY</th>
                  <th class="text-right">差异</th>
                  <th>状态</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!overview.reconciliation.items?.length">
                  <td colspan="7" class="wealth-empty">暂无关联账户</td>
                </tr>
                <tr v-for="item in overview.reconciliation.items || []" :key="`${item.asset_account_id}-${item.ia_account_id}`">
                  <td>{{ item.asset_name }}<div class="wealth-muted">#{{ item.asset_account_id }}</div></td>
                  <td>{{ item.ia_account_name || '—' }}<div class="wealth-muted">{{ item.ia_account_id || '无' }}</div></td>
                  <td class="text-right">{{ money(item.asset_balance_cny) }}</td>
                  <td class="text-right">{{ money(item.ia_value_cny) }}</td>
                  <td class="text-right" :class="item.difference ? 'wealth-warning' : ''">{{ money(item.difference) }}</td>
                  <td><NkTag :type="reconTag(item.status)">{{ reconLabel(item.status) }}</NkTag></td>
                  <td><NkButton size="xs" @click="showReconDetail(item)">下钻</NkButton></td>
                </tr>
              </tbody>
            </table>
          </div>
        </NkCard>
      </div>

      <NkCard class="wealth-section">
        <template #header>投资分析账户明细（共 {{ overview.investments.accounts }} 个账户）</template>
        <div class="wealth-table-wrap">
          <table class="wealth-table">
            <thead>
              <tr>
                <th>账户</th>
                <th>类型</th>
                <th>币种</th>
                <th class="text-right">持仓数</th>
                <th class="text-right">总价值 CNY</th>
                <th class="text-right">成本 CNY</th>
                <th class="text-right">现金 CNY</th>
                <th class="text-right">未实现收益</th>
                <th>告警</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!overview.investments.items?.length">
                <td colspan="10" class="wealth-empty">暂无投资分析账户</td>
              </tr>
              <tr v-for="acc in overview.investments.items || []" :key="acc.account_id">
                <td>
                  <div class="wealth-strong">{{ acc.account_name }}</div>
                  <div class="wealth-muted">{{ acc.account_id }}</div>
                </td>
                <td>{{ acc.account_type }}</td>
                <td>{{ acc.currency }}</td>
                <td class="text-right">{{ acc.positions }}</td>
                <td class="text-right">{{ money(acc.total_value_cny) }}</td>
                <td class="text-right">{{ money(acc.cost_cny) }}</td>
                <td class="text-right">{{ money(acc.cash_balance_cny) }}</td>
                <td class="text-right" :class="pnlClass(acc.unrealized_pnl)">{{ money(acc.unrealized_pnl) }}</td>
                <td class="wealth-wrap-cell">
                  <span v-if="acc.warnings?.length" class="wealth-warning">{{ acc.warnings.join('；') }}</span>
                  <span v-else class="wealth-muted">—</span>
                </td>
                <td><NkButton size="xs" @click="showInvestmentDetail(acc)">下钻</NkButton></td>
              </tr>
            </tbody>
          </table>
        </div>
      </NkCard>

      <NkCard class="wealth-section">
        <template #header>指标质量契约</template>
        <div class="wealth-table-wrap">
          <table class="wealth-table wealth-table--compact">
            <thead>
              <tr>
                <th>指标</th>
                <th class="text-right">值</th>
                <th>数据质量</th>
                <th>警告 / N/A 原因</th>
                <th>口径</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!metricRows.length">
                <td colspan="6" class="wealth-empty">暂无指标</td>
              </tr>
              <tr v-for="m in metricRows" :key="m.key">
                <td>{{ metricLabel(m.key) }}<div class="wealth-muted">{{ m.key }}</div></td>
                <td class="text-right">
                  <span v-if="m.metric.value == null" class="wealth-muted">N/A</span>
                  <span v-else>{{ money(m.metric.value) }}</span>
                </td>
                <td><NkTag :type="qualityTag(m.metric.data_quality)">{{ qualityLabel(m.metric.data_quality) }}</NkTag></td>
                <td class="wealth-wrap-cell">
                  <span v-if="m.metric.na_reason" class="wealth-warning">N/A：{{ m.metric.na_reason }}</span>
                  <span v-if="m.metric.warnings?.length">{{ m.metric.warnings.join('；') }}</span>
                  <span v-if="!m.metric.na_reason && !m.metric.warnings?.length" class="wealth-muted">—</span>
                </td>
                <td class="wealth-wrap-cell wealth-muted">{{ m.metric.method }}</td>
                <td><NkButton size="xs" @click="showMetricDetail(m.key, m.metric)">详情</NkButton></td>
              </tr>
            </tbody>
          </table>
        </div>
      </NkCard>
    </template>
    <NkEmpty v-else description="暂无财富总览数据" />

    <NkDialog v-model:visible="detailDialog" :title="detailTitle" width="560px">
      <table class="wealth-table wealth-table--compact">
        <tbody>
          <tr v-for="row in detailRows" :key="row.label">
            <td class="wealth-detail-label">{{ row.label }}</td>
            <td class="wealth-wrap-cell" :class="row.className">{{ row.value }}</td>
          </tr>
        </tbody>
      </table>
      <div v-if="detailWarnings.length" class="wealth-warnings" style="margin-top: 12px">
        <div v-for="(w, i) in detailWarnings" :key="i">⚠ {{ w }}</div>
      </div>
      <template #footer>
        <NkButton variant="outline" @click="detailDialog = false">关闭</NkButton>
      </template>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import { getWealthOverview } from '@/api/wealth'
import { listAssetSubjects } from '@/api/asset'
import type { AssetSubject } from '@/types/asset'
import type {
  MetricResult,
  WealthInvestmentAccount,
  WealthOverview,
  WealthReconciliationItem,
} from '@/types/wealth'

const props = withDefaults(defineProps<{ embedded?: boolean; hideStats?: boolean }>(), { embedded: false, hideStats: false })
const emit = defineEmits<{ loaded: [overview: WealthOverview | null] }>()
void props

const loading = ref(false)
const overview = ref<WealthOverview | null>(null)
const subjects = ref<AssetSubject[]>([])
const subjectId = ref(0)
const subjectOptions = computed(() => [
  { label: '全部主体', value: 0 },
  ...subjects.value.map((s) => ({ label: s.name, value: s.id })),
])

const qualityMap: Record<string, string> = {
  good: '质量良好',
  partial: '部分可用',
  stale: '数据过期',
  unavailable: '不可用',
}
const qualityTagMap: Record<string, any> = {
  good: 'success',
  partial: 'warning',
  stale: 'warning',
  unavailable: 'info',
}
const liquidityMap: Record<string, string> = {
  liquid: '流动资产',
  investment: '投资资产',
  fixed: '固定资产',
  liability: '负债',
  illiquid: '非流动',
}
const accountTypeMap: Record<string, string> = {
  bank: '银行账户',
  cash: '现金',
  broker: '券商账户',
  credit_card: '信用卡',
  receivable: '应收',
  payable: '应付',
  stored_value: '储值',
  fixed: '固定资产',
  expense: '支出',
  revenue: '收入',
  other: '其他',
}
const metricLabelMap: Record<string, string> = {
  asset_total_assets: '资产总资产',
  asset_total_liabilities: '资产总负债',
  asset_net_worth: '资产净资产',
  investment_value: '投资账户总价值',
  total_assets: '合并总资产',
  total_net_worth: '合并净资产',
  liquid_assets: '合并流动资产',
}
const reconMap: Record<string, string> = { ok: '一致', diff: '存在差异', missing: 'IA 账户缺失' }
const reconTagMap: Record<string, any> = { ok: 'success', diff: 'warning', missing: 'danger' }

function qualityLabel(q: string) {
  return qualityMap[q] || q || '-'
}
function qualityTag(q: string) {
  return qualityTagMap[q] || 'info'
}
function liquidityLabel(key: string) {
  return liquidityMap[key] || key || '未分类'
}
function accountTypeLabel(key: string) {
  return accountTypeMap[key] || key || '未分类'
}
function metricLabel(key: string) {
  return metricLabelMap[key] || key
}
function reconLabel(status: string) {
  return reconMap[status] || status
}
function reconTag(status: string) {
  return reconTagMap[status] || 'info'
}
function money(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return `¥${Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
function number(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return Number(value).toLocaleString('zh-CN', { maximumFractionDigits: 4 })
}
function pnlClass(value?: number | null) {
  if (!value) return ''
  return value > 0 ? 'wealth-success' : 'wealth-danger'
}

const metricRows = computed(() => {
  const metrics = overview.value?.metrics || {}
  return Object.keys(metrics).map((key) => ({ key, metric: metrics[key] }))
})

async function load() {
  loading.value = true
  try {
    const res = await getWealthOverview({ subject_id: subjectId.value > 0 ? subjectId.value : undefined })
    overview.value = res.data
    emit('loaded', overview.value)
  } catch (e: any) {
    overview.value = null
    emit('loaded', null)
    NKMessage.error(e?.message || '加载财富总览失败')
  } finally {
    loading.value = false
  }
}

async function loadSubjects() {
  try {
    const res = await listAssetSubjects()
    subjects.value = res.data || []
  } catch {
    // 无资产主体权限时保持「全部主体」
  }
}

// ==================== 下钻详情 ====================
interface DetailRow {
  label: string
  value: string
  className?: string
}

const detailDialog = ref(false)
const detailTitle = ref('')
const detailRows = ref<DetailRow[]>([])
const detailWarnings = ref<string[]>([])

function openDetail(title: string, rows: DetailRow[], warnings: string[] = []) {
  detailTitle.value = title
  detailRows.value = rows
  detailWarnings.value = warnings
  detailDialog.value = true
}

function showReconDetail(item: WealthReconciliationItem) {
  openDetail(`对账下钻 · ${item.asset_name}`, [
    { label: '资产账户', value: `${item.asset_name}（#${item.asset_account_id}）` },
    { label: 'IA 账户', value: item.ia_account_id ? `${item.ia_account_name || '未命名'}（${item.ia_account_id}）` : '未关联' },
    { label: '币种', value: item.currency || '-' },
    { label: '资产账户余额 CNY', value: money(item.asset_balance_cny) },
    { label: 'IA 账户价值 CNY', value: money(item.ia_value_cny) },
    { label: '差异 CNY', value: money(item.difference), className: item.difference ? 'wealth-warning' : 'wealth-success' },
    { label: '对账状态', value: reconLabel(item.status), className: item.status === 'ok' ? 'wealth-success' : 'wealth-warning' },
  ])
}

function showInvestmentDetail(acc: WealthInvestmentAccount) {
  openDetail(
    `投资账户下钻 · ${acc.account_name}`,
    [
      { label: '账户 ID', value: acc.account_id },
      { label: '账户类型', value: acc.account_type },
      { label: '币种', value: acc.currency },
      { label: '持仓数量', value: String(acc.positions) },
      { label: '总价值 CNY', value: money(acc.total_value_cny) },
      { label: '持仓成本 CNY', value: money(acc.cost_cny) },
      { label: '现金余额 CNY', value: money(acc.cash_balance_cny) },
      { label: '未实现收益 CNY', value: money(acc.unrealized_pnl), className: pnlClass(acc.unrealized_pnl) },
    ],
    acc.warnings || [],
  )
}

function showMetricDetail(key: string, metric: MetricResult) {
  openDetail(
    `指标详情 · ${metricLabel(key)}`,
    [
      { label: '指标键', value: key },
      { label: '值', value: metric.value == null ? 'N/A' : money(metric.value) },
      { label: '数据质量', value: qualityLabel(metric.data_quality) },
      { label: 'N/A 原因', value: metric.na_reason || '—' },
      { label: '估值日', value: metric.as_of || '-' },
      { label: '口径', value: metric.method || '-' },
    ],
    metric.warnings || [],
  )
}

onMounted(() => {
  loadSubjects()
  load()
})
</script>

<style lang="scss" scoped>
.wealth-page {
  padding: $nk-spacing-lg;
}
.wealth-page--embedded {
  padding: 0;
}
.wealth-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-lg;
  flex-wrap: wrap;
}
.wealth-title {
  margin: 0;
  font-size: $nk-font-size-xl;
  font-weight: $nk-font-weight-semibold;
  color: $nk-color-neutral-900;
}
.wealth-subtitle {
  margin-top: 4px;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-500;
}
.wealth-actions {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.wealth-quality {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
  margin-bottom: $nk-spacing-md;
  padding: 10px 14px;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
  font-size: $nk-font-size-sm;
  &__left {
    display: flex;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }
}
.wealth-warnings {
  margin-bottom: $nk-spacing-md;
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: color-mix(in srgb, $nk-color-warning 12%, transparent);
  color: $nk-color-warning;
  font-size: $nk-font-size-sm;
  line-height: 1.6;
  white-space: normal;
}
.wealth-inline-warn {
  margin-top: $nk-spacing-sm;
  font-size: $nk-font-size-sm;
  color: $nk-color-warning;
}
.wealth-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-lg;
}
.wealth-stat {
  &__label { font-size: $nk-font-size-sm; color: $nk-color-neutral-500; }
  &__value {
    margin-top: 6px;
    font-size: 22px;
    font-weight: 700;
    color: $nk-color-neutral-900;
    &--primary { color: $nk-color-primary-600; }
    &--danger { color: $nk-color-error; }
  }
  &__hint { margin-top: 4px; font-size: $nk-font-size-xs; color: $nk-color-neutral-400; }
}
.wealth-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
}
.wealth-section {
  margin-bottom: $nk-spacing-md;
}
.wealth-split-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: $nk-spacing-md;
}
.wealth-mini-title {
  font-size: $nk-font-size-sm;
  font-weight: $nk-font-weight-semibold;
  color: $nk-color-neutral-700;
  margin-bottom: 6px;
}
.wealth-recon-summary {
  display: flex;
  gap: $nk-spacing-md;
  flex-wrap: wrap;
  margin-bottom: $nk-spacing-sm;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-600;
}
.wealth-table-wrap {
  overflow-x: auto;
}
.wealth-table {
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
  td { color: $nk-color-neutral-800; font-size: $nk-font-size-sm; }
  .text-right { text-align: right; }
  &--compact th, &--compact td {
    padding: 7px 10px;
    font-size: $nk-font-size-xs;
  }
}
.wealth-empty {
  text-align: center !important;
  color: $nk-color-neutral-400 !important;
  padding: $nk-spacing-md !important;
  white-space: normal !important;
}
.wealth-wrap-cell {
  white-space: normal !important;
  min-width: 160px;
  max-width: 320px;
  font-size: $nk-font-size-xs;
  line-height: 1.5;
}
.wealth-detail-label {
  width: 140px;
  color: $nk-color-neutral-500 !important;
}
.wealth-strong {
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-900;
}
.wealth-muted {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
  white-space: normal;
}
.wealth-success { color: $nk-color-success !important; }
.wealth-warning { color: $nk-color-warning !important; }
.wealth-danger { color: $nk-color-error !important; }
@media (max-width: 1100px) {
  .wealth-grid { grid-template-columns: 1fr; }
  .wealth-split-grid { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .wealth-page { padding: $nk-spacing-md; }
}
</style>
