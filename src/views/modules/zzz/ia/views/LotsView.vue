<template>
  <div class="ia-lots">
    <div class="ia-lots__header">
      <div v-if="!embedded">
        <h2 class="ia-lots__title">成本批次</h2>
        <p class="ia-lots__hint">FIFO / LIFO / HIFO 批次开仓、剩余份额与成本、已实现收益</p>
      </div>
      <div class="ia-lots__actions">
        <NkButton @click="load">刷新</NkButton>
        <NkButton v-if="canBackfill" type="primary" :loading="backfilling" @click="handleBackfill">回填并校验批次</NkButton>
      </div>
    </div>

    <div class="ia-lots__filters">
      <AccountSelector v-model="accountId" class="ia-lots__account" />
      <NkSelect v-model="methodFilter" :options="methodOptions" class="ia-lots__filter" />
      <NkSelect v-model="statusFilter" :options="statusOptions" class="ia-lots__filter" />
    </div>

    <NkLoading v-if="loading" />
    <template v-else>
      <div class="ia-stat-grid">
        <div class="ia-stat-card">
          <span>未平仓批次</span>
          <strong>{{ summary.open_lots }}</strong>
          <em>已平仓 {{ summary.closed_lots }}</em>
        </div>
        <div class="ia-stat-card">
          <span>未平仓份额</span>
          <strong>{{ formatShares(summary.open_shares) }}</strong>
        </div>
        <div class="ia-stat-card">
          <span>未平仓成本</span>
          <strong>{{ formatMoney(summary.open_cost) }}</strong>
        </div>
        <div class="ia-stat-card">
          <span>批次累计已实现收益</span>
          <strong :class="valueClass(summary.realized_pnl)">{{ formatMoney(summary.realized_pnl) }}</strong>
        </div>
      </div>

      <NkCard>
        <template #header>批次明细（共 {{ resp?.total ?? 0 }} 条）</template>
        <NkEmpty v-if="!rows.length" description="暂无成本批次数据" />
        <div v-else class="ia-lots__table-wrap">
          <table class="ia-lots__table">
            <thead>
              <tr>
                <th>账户</th>
                <th>标的</th>
                <th>成本法</th>
                <th>状态</th>
                <th>开仓日</th>
                <th class="text-right">原始份额</th>
                <th class="text-right">剩余份额</th>
                <th class="text-right">单位成本</th>
                <th class="text-right">原始成本</th>
                <th class="text-right">剩余成本</th>
                <th class="text-right">已实现收益</th>
                <th>平仓日</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.id">
                <td>{{ row.account_name || row.account_id }}</td>
                <td>
                  <span v-if="row.asset_code">{{ row.asset_code }} {{ row.asset_name }}</span>
                  <span v-else>{{ row.asset_id }}</span>
                </td>
                <td><NkTag>{{ methodLabel(row.method) }}</NkTag></td>
                <td><NkTag :type="row.status === 'open' ? 'success' : 'info'">{{ statusLabel(row.status) }}</NkTag></td>
                <td>{{ row.opened_at || '-' }}</td>
                <td class="text-right">{{ formatShares(row.original_shares) }}</td>
                <td class="text-right">{{ formatShares(row.remaining_shares) }}</td>
                <td class="text-right">{{ formatPrice(row.unit_cost) }}</td>
                <td class="text-right">{{ formatMoney(row.original_cost) }}</td>
                <td class="text-right">{{ formatMoney(row.remaining_cost) }}</td>
                <td class="text-right"><PnLBadge :value="row.realized_pnl" type="amount" /></td>
                <td>{{ row.closed_at || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="totalPages > 1" class="ia-lots__pager">
          <NkButton size="xs" :disabled="page <= 1" @click="changePage(page - 1)">上一页</NkButton>
          <span>{{ page }} / {{ totalPages }}</span>
          <NkButton size="xs" :disabled="page >= totalPages" @click="changePage(page + 1)">下一页</NkButton>
        </div>
      </NkCard>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { NKMessage } from '@nkui/vue'
import { backfillLots, listLots } from '@/api/ia'
import type { Lot, LotListResp } from '@/types/ia'
import { useAuthStore } from '@/stores/auth'
import AccountSelector from '../common/AccountSelector.vue'
import PnLBadge from '../common/PnLBadge.vue'
import { formatPrice } from '../common/price'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

const authStore = useAuthStore()
const canBackfill = computed(() => authStore.hasPermission('ia.lots', 'update'))

const loading = ref(false)
const backfilling = ref(false)
const resp = ref<LotListResp | null>(null)
const accountId = ref('')
const methodFilter = ref('')
const statusFilter = ref('')
const page = ref(1)
const pageSize = 20

const methodOptions = [
  { label: '全部成本法', value: '' },
  { label: 'FIFO 先进先出', value: 'fifo' },
  { label: 'LIFO 后进先出', value: 'lifo' },
  { label: 'HIFO 最高成本优先', value: 'hifo' },
]
const statusOptions = [
  { label: '全部状态', value: '' },
  { label: '未平仓', value: 'open' },
  { label: '已平仓', value: 'closed' },
]
const methodMap: Record<string, string> = { fifo: 'FIFO', lifo: 'LIFO', hifo: 'HIFO' }
const statusMap: Record<string, string> = { open: '未平仓', closed: '已平仓' }

const rows = computed<Lot[]>(() => resp.value?.items || [])
const summary = computed(() => resp.value?.summary || {
  open_lots: 0, closed_lots: 0, open_shares: 0, open_cost: 0, realized_pnl: 0,
})
const totalPages = computed(() => Math.max(1, Math.ceil((resp.value?.total || 0) / pageSize)))

function methodLabel(method: string) {
  return methodMap[method] || method.toUpperCase()
}
function statusLabel(status: string) {
  return statusMap[status] || status
}
function formatShares(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '-'
  return Number(value).toLocaleString('zh-CN', { maximumFractionDigits: 4 })
}
function formatMoney(value?: number | null, digits = 2) {
  if (value == null || !Number.isFinite(value)) return '-'
  return Number(value).toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}
function valueClass(value?: number | null) {
  if (value == null || value === 0) return ''
  return value > 0 ? 'ia-positive' : 'ia-negative'
}

async function load() {
  loading.value = true
  try {
    const res = await listLots({
      page: page.value,
      page_size: pageSize,
      account_id: accountId.value || undefined,
      method: methodFilter.value || undefined,
      status: statusFilter.value || undefined,
    })
    resp.value = res.data
  } catch (e: any) {
    resp.value = null
    NKMessage.error(e?.message || '加载成本批次失败')
  } finally {
    loading.value = false
  }
}

function changePage(next: number) {
  page.value = next
  load()
}

async function handleBackfill() {
  if (!window.confirm('将对全部 FIFO/LIFO/HIFO 账户重放流水并重建批次，是否继续？')) return
  backfilling.value = true
  try {
    const res = await backfillLots()
    const data = res.data
    if (data.validated) {
      NKMessage.success(`回填完成：处理 ${data.accounts_processed} 个账户、${data.lots} 个批次，校验通过`)
    } else {
      NKMessage.warning(`回填完成但校验存在差异：${data.errors?.join('；') || '请查看服务日志'}`)
    }
    await load()
  } catch (e: any) {
    NKMessage.error(e?.message || '批次回填失败')
  } finally {
    backfilling.value = false
  }
}

watch([accountId, methodFilter, statusFilter], () => {
  page.value = 1
  load()
})

onMounted(load)
</script>

<style lang="scss" scoped>
.ia-lots {
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: $nk-spacing-md;
    margin-bottom: $nk-spacing-lg;
  }
  &__title {
    font-size: $nk-font-size-xl;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }
  &__hint {
    margin-top: 4px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }
  &__actions {
    display: flex;
    gap: $nk-spacing-sm;
    flex-shrink: 0;
  }
  &__filters {
    display: flex;
    flex-wrap: wrap;
    gap: $nk-spacing-sm;
    margin-bottom: $nk-spacing-lg;
  }
  &__account { width: 200px; }
  &__filter { width: 160px; }
  &__table-wrap {
    overflow-x: auto;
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
  &__pager {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: $nk-spacing-sm;
    margin-top: $nk-spacing-md;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-600;
  }
}
.ia-positive { color: $nk-color-success; }
.ia-negative { color: $nk-color-error; }

@media (max-width: 640px) {
  .ia-lots__header { flex-direction: column; }
  .ia-lots__account, .ia-lots__filter { width: 100%; }
}
</style>
