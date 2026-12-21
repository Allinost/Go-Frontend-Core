<template>
  <div class="ia-review">
    <div class="ia-review__header">
      <div>
        <h2 v-if="!embedded" class="ia-review__title">导入待复核</h2>
        <p class="ia-review__hint">导入时解析/校验失败的行会进入待复核队列，可确认导入、忽略或修正后重新导入</p>
      </div>
      <div class="ia-review__actions">
        <NkButton :loading="exporting" @click="exportCsv">导出 CSV</NkButton>
        <NkButton :loading="loadingBatches || loadingRows" @click="refreshAll">刷新</NkButton>
      </div>
    </div>

    <div class="ia-stat-grid">
      <div class="ia-stat-card">
        <span>{{ selectedBatch ? '当前批次待复核' : '待复核总数' }}</span>
        <strong>{{ pendingDisplay }}</strong>
        <em v-if="selectedBatch">批次 #{{ selectedBatch.id }}</em>
        <em v-else>全部批次</em>
      </div>
      <div class="ia-stat-card">
        <span>当前列表行数</span>
        <strong>{{ rowsResp?.total ?? 0 }}</strong>
      </div>
      <div class="ia-stat-card">
        <span>批次总数</span>
        <strong>{{ batchesResp?.total ?? 0 }}</strong>
      </div>
      <div class="ia-stat-card">
        <span>待复核批次</span>
        <strong>{{ pendingBatchCount }}</strong>
      </div>
    </div>

    <NkCard class="ia-review__section">
      <template #header>
        <div class="ia-review__section-head">
          <span>导入批次</span>
          <span v-if="selectedBatch" class="ia-review__selected">
            已选批次 #{{ selectedBatch.id }}（{{ selectedBatch.filename || selectedBatch.source }}）
            <NkButton size="xs" variant="ghost" @click="clearBatch">查看全部</NkButton>
          </span>
        </div>
      </template>
      <div class="ia-review__filters">
        <AccountSelector v-model="accountId" @change="handleAccountChange" />
        <NkSelect v-model="batchStatus" :options="batchStatusOptions" clearable placeholder="批次状态" @change="handleBatchStatusChange" />
      </div>
      <div class="ia-review__table-wrap">
        <table class="ia-review__table">
          <thead>
            <tr>
              <th>批次</th>
              <th>账户</th>
              <th>来源</th>
              <th>文件</th>
              <th>状态</th>
              <th class="text-right">总行数</th>
              <th class="text-right">已导入</th>
              <th class="text-right">重复</th>
              <th class="text-right">待复核</th>
              <th class="text-right">已确认</th>
              <th class="text-right">已忽略</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!batches.length">
              <td colspan="13" class="ia-review__empty-cell">暂无导入批次</td>
            </tr>
            <tr
              v-for="batch in batches"
              :key="batch.id"
              :class="{ 'ia-review__row--selected': batch.id === selectedBatchId }"
            >
              <td>#{{ batch.id }}</td>
              <td>{{ batch.account_id }}</td>
              <td>{{ sourceLabel(batch.source) }}</td>
              <td>{{ batch.filename || '-' }}</td>
              <td><NkTag :type="batch.status === 'pending_review' ? 'warning' : 'success'">{{ batchStatusLabel(batch.status) }}</NkTag></td>
              <td class="text-right">{{ batch.total_rows }}</td>
              <td class="text-right">{{ batch.imported_rows }}</td>
              <td class="text-right">{{ batch.duplicate_rows }}</td>
              <td class="text-right">{{ batch.pending_review_rows }}</td>
              <td class="text-right">{{ batch.confirmed_rows }}</td>
              <td class="text-right">{{ batch.ignored_rows }}</td>
              <td>{{ formatTime(batch.created_at) }}</td>
              <td><NkButton size="xs" @click="selectBatch(batch)">查看明细</NkButton></td>
            </tr>
          </tbody>
        </table>
      </div>
      <NkPagination
        v-if="(batchesResp?.total ?? 0) > batchPageSize"
        v-model="batchPage"
        :total="batchesResp?.total ?? 0"
        :page-size="batchPageSize"
        @change="loadBatches"
      />
    </NkCard>

    <NkCard class="ia-review__section">
      <template #header>
        <div class="ia-review__section-head">
          <span>复核明细</span>
          <div v-if="selectedRows.length" class="ia-review__batch-actions">
            <span class="ia-review__selected">已选 {{ selectedRows.length }} 行</span>
            <NkButton size="xs" type="primary" :loading="batchSaving" @click="submitBatch('confirm')">批量确认导入</NkButton>
            <NkButton size="xs" :loading="batchSaving" @click="submitBatch('ignore')">批量忽略</NkButton>
            <NkButton size="xs" variant="ghost" @click="selectedRowIds = []">清空选择</NkButton>
          </div>
        </div>
      </template>
      <div class="ia-review__filters">
        <NkSelect v-model="rowStatus" :options="rowStatusOptions" @change="handleRowStatusChange" />
      </div>
      <NkLoading v-if="loadingRows" />
      <template v-else>
        <div class="ia-review__table-wrap">
          <table class="ia-review__table">
            <thead>
              <tr>
                <th style="width: 34px">
                  <input
                    type="checkbox"
                    :checked="allSelectableSelected"
                    :disabled="selectableRows.length === 0"
                    @change="toggleAllRows"
                  />
                </th>
                <th>批次/行号</th>
                <th>状态</th>
                <th>日期</th>
                <th>类型</th>
                <th>代码 / 名称</th>
                <th class="text-right">份额</th>
                <th class="text-right">价格</th>
                <th class="text-right">金额</th>
                <th class="text-right">费用/税</th>
                <th>提示 / 错误</th>
                <th>复核信息</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!rows.length">
                <td colspan="13" class="ia-review__empty-cell">暂无待复核记录</td>
              </tr>
              <tr v-for="row in rows" :key="row.id">
                <td>
                  <input
                    v-if="row.status === 'needs_review'"
                    type="checkbox"
                    :checked="selectedRowIds.includes(row.id)"
                    @change="toggleRow(row.id, $event)"
                  />
                  <span v-else class="ia-review__muted">-</span>
                </td>
                <td>#{{ row.batch_id }} / L{{ row.line_no }}</td>
                <td><NkTag :type="rowStatusTag(row.status)">{{ rowStatusLabel(row.status) }}</NkTag></td>
                <td>{{ row.parsed?.trade_date || '-' }}</td>
                <td>{{ tradeTypeLabel(row.parsed?.trade_type) }}</td>
                <td>
                  <span v-if="row.parsed?.code">{{ row.parsed.code }}</span>
                  <span v-else>-</span>
                  <span v-if="row.parsed?.name"> {{ row.parsed.name }}</span>
                </td>
                <td class="text-right">{{ formatNumber(row.parsed?.shares) }}</td>
                <td class="text-right">{{ formatPrice(row.parsed?.price) }}</td>
                <td class="text-right">{{ formatNumber(row.parsed?.amount) }}</td>
                <td class="text-right">{{ formatNumber((row.parsed?.fee ?? 0) + (row.parsed?.tax ?? 0)) }}</td>
                <td class="ia-review__messages">
                  <div v-for="(err, i) in row.errors" :key="`e${i}`" class="ia-review__message--error">{{ err }}</div>
                  <div v-for="(warn, i) in row.warnings" :key="`w${i}`" class="ia-review__message--warning">{{ warn }}</div>
                  <span v-if="!row.errors?.length && !row.warnings?.length">-</span>
                </td>
                <td class="ia-review__reviewed">
                  <div v-if="row.reviewed_by">{{ row.reviewed_by }} · {{ formatTime(row.reviewed_at) }}</div>
                  <div v-if="row.review_note">备注：{{ row.review_note }}</div>
                  <span v-if="!row.reviewed_by && !row.review_note">-</span>
                </td>
                <td>
                  <div class="ia-review__row-actions">
                    <NkButton
                      v-if="row.status === 'needs_review'"
                      size="xs"
                      type="primary"
                      @click="openAction(row, 'confirm')"
                    >确认导入</NkButton>
                    <NkButton
                      v-if="row.status === 'needs_review'"
                      size="xs"
                      @click="openAction(row, 'ignore')"
                    >忽略</NkButton>
                    <NkButton
                      v-if="row.status === 'needs_review' || row.status === 'ignored'"
                      size="xs"
                      @click="openAction(row, 'reimport')"
                    >修正重导</NkButton>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <NkPagination
          v-if="(rowsResp?.total ?? 0) > rowPageSize"
          v-model="rowPage"
          :total="rowsResp?.total ?? 0"
          :page-size="rowPageSize"
          @change="loadRows"
        />
      </template>
    </NkCard>

    <NkDialog
      v-model:visible="actionDialogVisible"
      :title="actionTitle"
      width="560px"
      :loading="actionSaving"
      :confirm-text="actionConfirmText"
      @confirm="submitAction"
    >
      <template v-if="actionRow">
        <div class="ia-review__dialog-summary">
          <span>批次 #{{ actionRow.batch_id }} / 第 {{ actionRow.line_no }} 行</span>
          <span>{{ actionRow.parsed?.code || '-' }} {{ actionRow.parsed?.name || '' }}</span>
        </div>
        <div v-if="actionRow.errors?.length" class="ia-review__dialog-errors">
          <div v-for="(err, i) in actionRow.errors" :key="i">{{ err }}</div>
        </div>

        <div v-if="actionMode === 'reimport'" class="ia-review__form">
          <div class="ia-review__row">
            <div class="ia-review__field">
              <label class="ia-review__label">交易日期 *</label>
              <NkInput v-model="reimportForm.trade_date" placeholder="YYYY-MM-DD" />
            </div>
            <div class="ia-review__field">
              <label class="ia-review__label">交易类型 *</label>
              <NkSelect v-model="reimportForm.trade_type" :options="tradeTypeOptions" />
            </div>
          </div>
          <div class="ia-review__row">
            <div class="ia-review__field">
              <label class="ia-review__label">代码 *</label>
              <NkInput v-model="reimportForm.code" placeholder="如 600519" />
            </div>
            <div class="ia-review__field">
              <label class="ia-review__label">名称</label>
              <NkInput v-model="reimportForm.name" />
            </div>
          </div>
          <div class="ia-review__row">
            <div class="ia-review__field">
              <label class="ia-review__label">市场</label>
              <NkInput v-model="reimportForm.market" placeholder="如 CN-SH / CN-SZ" />
            </div>
            <div class="ia-review__field">
              <label class="ia-review__label">资产类型</label>
              <NkInput v-model="reimportForm.asset_type" placeholder="如 stock / etf / fund" />
            </div>
          </div>
          <div class="ia-review__row">
            <div class="ia-review__field">
              <label class="ia-review__label">份额</label>
              <NkInput v-model.number="reimportForm.shares" type="number" />
            </div>
            <div class="ia-review__field">
              <label class="ia-review__label">价格</label>
              <NkInput v-model.number="reimportForm.price" type="number" />
            </div>
            <div class="ia-review__field">
              <label class="ia-review__label">金额</label>
              <NkInput v-model.number="reimportForm.amount" type="number" />
            </div>
          </div>
          <div class="ia-review__row">
            <div class="ia-review__field">
              <label class="ia-review__label">费用</label>
              <NkInput v-model.number="reimportForm.fee" type="number" />
            </div>
            <div class="ia-review__field">
              <label class="ia-review__label">税费</label>
              <NkInput v-model.number="reimportForm.tax" type="number" />
            </div>
            <div class="ia-review__field">
              <label class="ia-review__label">结算日</label>
              <NkInput v-model="reimportForm.settle_date" placeholder="YYYY-MM-DD" />
            </div>
          </div>
          <div class="ia-review__field">
            <label class="ia-review__label">备注</label>
            <NkInput v-model="reimportForm.remark" />
          </div>
        </div>

        <div v-else class="ia-review__form">
          <div class="ia-review__field">
            <label class="ia-review__label">复核备注</label>
            <NkTextarea v-model="actionNote" placeholder="可选，记录复核原因或处理说明" />
          </div>
        </div>
      </template>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  batchReviewImportRows,
  confirmImportRow,
  exportImportReviewRowsCsv,
  ignoreImportRow,
  listImportBatches,
  listImportReviewRows,
  reimportImportRow,
} from '@/api/ia'
import type {
  ImportBatch,
  ImportBatchListResp,
  ImportReviewRow,
  ImportReviewRowListResp,
  ImportTransactionItem,
} from '@/types/ia'
import AccountSelector from '../common/AccountSelector.vue'
import { formatPrice } from '../common/price'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

type ActionMode = 'confirm' | 'ignore' | 'reimport'

const loadingBatches = ref(false)
const loadingRows = ref(false)
const exporting = ref(false)
const batchesResp = ref<ImportBatchListResp | null>(null)
const rowsResp = ref<ImportReviewRowListResp | null>(null)

const accountId = ref('')
const batchStatus = ref('')
const rowStatus = ref('needs_review')
const selectedBatch = ref<ImportBatch | null>(null)
const selectedBatchId = computed(() => selectedBatch.value?.id ?? 0)
const pendingTotal = ref(0)

const batchPage = ref(1)
const batchPageSize = 10
const rowPage = ref(1)
const rowPageSize = 20

const batches = computed(() => batchesResp.value?.items || [])
const rows = computed(() => rowsResp.value?.items || [])
const selectedRowIds = ref<number[]>([])
const batchSaving = ref(false)
const selectableRows = computed(() => rows.value.filter((r) => r.status === 'needs_review'))
const selectedRows = computed(() => selectableRows.value.filter((r) => selectedRowIds.value.includes(r.id)))
const allSelectableSelected = computed(
  () => selectableRows.value.length > 0 && selectableRows.value.every((r) => selectedRowIds.value.includes(r.id)),
)
function toggleRow(id: number, event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  if (checked) {
    if (!selectedRowIds.value.includes(id)) selectedRowIds.value.push(id)
  } else {
    selectedRowIds.value = selectedRowIds.value.filter((v) => v !== id)
  }
}
function toggleAllRows(event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  selectedRowIds.value = checked ? selectableRows.value.map((r) => r.id) : []
}
async function submitBatch(action: 'confirm' | 'ignore') {
  const ids = selectedRows.value.map((r) => r.id)
  if (!ids.length) return
  const label = action === 'confirm' ? '确认导入' : '忽略'
  if (!confirm(`确定批量${label} ${ids.length} 行待复核记录？`)) return
  batchSaving.value = true
  try {
    const res = await batchReviewImportRows({ ids, action })
    const data = res.data
    if (!data) return
    if (data.failed > 0) {
      NKMessage.warning(`${label}完成：成功 ${data.succeeded} 行，失败 ${data.failed} 行`)
    } else {
      NKMessage.success(`已批量${label} ${data.succeeded} 行`)
    }
    selectedRowIds.value = []
    refreshAll()
  } catch (e: any) {
    NKMessage.error(e?.message || '批量复核失败')
    refreshAll()
  } finally {
    batchSaving.value = false
  }
}
const pendingBatchCount = computed(() => batches.value.filter((b) => b.status === 'pending_review').length)
const pendingDisplay = computed(() => {
  if (selectedBatch.value) return selectedBatch.value.pending_review_rows
  if (rowStatus.value === 'needs_review') return rowsResp.value?.total ?? pendingTotal.value
  return pendingTotal.value
})

const batchStatusOptions = [
  { label: '待复核', value: 'pending_review' },
  { label: '已完成', value: 'completed' },
]
const rowStatusOptions = [
  { label: '待复核', value: 'needs_review' },
  { label: '已导入', value: 'imported' },
  { label: '重复', value: 'duplicate' },
  { label: '已确认', value: 'confirmed' },
  { label: '已忽略', value: 'ignored' },
  { label: '全部', value: 'all' },
]
const tradeTypeOptions = [
  { label: '买入', value: 'buy' },
  { label: '卖出', value: 'sell' },
  { label: '现金分红', value: 'dividend_cash' },
  { label: '红利再投', value: 'dividend_reinvest' },
  { label: '利息', value: 'interest' },
  { label: '送股/转增', value: 'bonus_shares' },
  { label: '配股', value: 'rights_issue' },
  { label: '拆股', value: 'stock_split' },
]
const tradeTypeMap: Record<string, string> = {
  buy: '买入',
  sell: '卖出',
  dividend_cash: '现金分红',
  dividend_reinvest: '红利再投',
  interest: '利息',
  bonus_shares: '送股/转增',
  rights_issue: '配股',
  stock_split: '拆股',
  transfer_in: '转入',
  transfer_out: '转出',
}
const batchStatusMap: Record<string, string> = { pending_review: '待复核', completed: '已完成' }
const rowStatusMap: Record<string, string> = {
  needs_review: '待复核',
  imported: '已导入',
  duplicate: '重复',
  confirmed: '已确认',
  ignored: '已忽略',
}
const rowStatusTagMap: Record<string, any> = {
  needs_review: 'warning',
  imported: 'success',
  duplicate: 'info',
  confirmed: 'success',
  ignored: 'info',
}
const sourceMap: Record<string, string> = { csv: 'CSV 文本', json: 'JSON', statement: '券商对账单' }

function sourceLabel(source: string) {
  return sourceMap[source] || source
}
function batchStatusLabel(status: string) {
  return batchStatusMap[status] || status
}
function rowStatusLabel(status: string) {
  return rowStatusMap[status] || status
}
function rowStatusTag(status: string) {
  return rowStatusTagMap[status] ?? 'info'
}
function tradeTypeLabel(type?: string) {
  if (!type) return '-'
  return tradeTypeMap[type] || type
}
function formatNumber(value?: number | null, digits = 2) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return Number(value).toLocaleString('zh-CN', { maximumFractionDigits: digits })
}
function formatTime(value?: string) {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('zh-CN')
}

async function loadBatches() {
  loadingBatches.value = true
  try {
    const res = await listImportBatches({
      status: batchStatus.value || undefined,
      account_id: accountId.value || undefined,
      page: batchPage.value,
      page_size: batchPageSize,
    })
    batchesResp.value = res.data
    if (selectedBatch.value) {
      const updated = res.data?.items?.find((b) => b.id === selectedBatchId.value)
      if (updated) selectedBatch.value = updated
    }
  } catch (e: any) {
    batchesResp.value = null
    NKMessage.error(e?.message || '加载导入批次失败')
  } finally {
    loadingBatches.value = false
  }
}

async function loadRows() {
  loadingRows.value = true
  try {
    const res = await listImportReviewRows({
      batch_id: selectedBatchId.value || undefined,
      status: rowStatus.value || undefined,
      account_id: accountId.value || undefined,
      page: rowPage.value,
      page_size: rowPageSize,
    })
    rowsResp.value = res.data
    selectedRowIds.value = []
    if (!selectedBatch.value && rowStatus.value === 'needs_review') {
      pendingTotal.value = res.data?.total ?? 0
    }
  } catch (e: any) {
    rowsResp.value = null
    NKMessage.error(e?.message || '加载复核明细失败')
  } finally {
    loadingRows.value = false
  }
}

function refreshAll() {
  loadBatches()
  loadRows()
}

async function exportCsv() {
  exporting.value = true
  try {
    const blob = await exportImportReviewRowsCsv({
      batch_id: selectedBatchId.value || undefined,
      status: rowStatus.value || undefined,
      account_id: accountId.value || undefined,
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ia-import-review-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    NKMessage.success('复核行 CSV 已导出')
  } catch (e: any) {
    NKMessage.error(e?.message || '导出 CSV 失败')
  } finally {
    exporting.value = false
  }
}

function handleAccountChange() {
  batchPage.value = 1
  rowPage.value = 1
  if (selectedBatch.value && accountId.value && selectedBatch.value.account_id !== accountId.value) {
    selectedBatch.value = null
  }
  refreshAll()
}

function handleBatchStatusChange() {
  batchPage.value = 1
  loadBatches()
}

function handleRowStatusChange() {
  rowPage.value = 1
  loadRows()
}

function selectBatch(batch: ImportBatch) {
  selectedBatch.value = batch
  rowPage.value = 1
  loadRows()
}

function clearBatch() {
  selectedBatch.value = null
  rowPage.value = 1
  loadRows()
}

// ==================== 复核操作 ====================
const actionDialogVisible = ref(false)
const actionMode = ref<ActionMode>('confirm')
const actionRow = ref<ImportReviewRow | null>(null)
const actionNote = ref('')
const actionSaving = ref(false)
const reimportForm = reactive<ImportTransactionItem>({
  trade_date: '',
  trade_type: 'buy',
  code: '',
  market: '',
  name: '',
  asset_type: '',
  shares: 0,
  price: 0,
  amount: 0,
  fee: 0,
  tax: 0,
  settle_date: '',
  remark: '',
})

const actionTitle = computed(() => {
  if (actionMode.value === 'confirm') return '确认导入'
  if (actionMode.value === 'ignore') return '忽略该行'
  return '修正重导'
})
const actionConfirmText = computed(() => {
  if (actionMode.value === 'confirm') return '确认导入'
  if (actionMode.value === 'ignore') return '确认忽略'
  return '重新导入'
})

function openAction(row: ImportReviewRow, mode: ActionMode) {
  actionRow.value = row
  actionMode.value = mode
  actionNote.value = ''
  if (mode === 'reimport') {
    const parsed = row.parsed || ({} as ImportTransactionItem)
    Object.assign(reimportForm, {
      trade_date: parsed.trade_date || '',
      trade_type: parsed.trade_type || 'buy',
      code: parsed.code || '',
      market: parsed.market || '',
      name: parsed.name || '',
      asset_type: parsed.asset_type || '',
      shares: parsed.shares ?? 0,
      price: parsed.price ?? 0,
      amount: parsed.amount ?? 0,
      fee: parsed.fee ?? 0,
      tax: parsed.tax ?? 0,
      settle_date: parsed.settle_date || '',
      remark: parsed.remark || '',
    })
  }
  actionDialogVisible.value = true
}

async function submitAction() {
  const row = actionRow.value
  if (!row) return
  if (actionMode.value === 'reimport') {
    if (!String(reimportForm.trade_date || '').trim() || !String(reimportForm.trade_type || '').trim() || !String(reimportForm.code || '').trim()) {
      NKMessage.error('请填写交易日期、交易类型和代码')
      return
    }
  }
  actionSaving.value = true
  try {
    if (actionMode.value === 'confirm') {
      const res = await confirmImportRow(row.id, actionNote.value.trim())
      const status = res.data?.row?.status
      if (status === 'duplicate') {
        NKMessage.warning('确认完成：该行被识别为重复交易，未新增流水')
      } else {
        NKMessage.success('已确认导入')
      }
    } else if (actionMode.value === 'ignore') {
      await ignoreImportRow(row.id, actionNote.value.trim())
      NKMessage.success('已忽略该行')
    } else {
      await reimportImportRow(row.id, { ...reimportForm })
      NKMessage.success('已修正并重新导入')
    }
    actionDialogVisible.value = false
    refreshAll()
  } catch (e: any) {
    NKMessage.error(e?.message || '操作失败')
    // 确认失败时后端可能已写回该行错误信息，刷新列表与批次统计。
    refreshAll()
  } finally {
    actionSaving.value = false
  }
}

onMounted(refreshAll)
</script>

<style lang="scss" scoped>
.ia-review {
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
  &__section {
    margin-bottom: $nk-spacing-lg;
  }
  &__section-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }
  &__selected {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-600;
  }
  &__batch-actions {
    display: inline-flex;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }
  &__muted {
    color: $nk-color-neutral-400;
  }
  &__filters {
    display: flex;
    flex-wrap: wrap;
    gap: $nk-spacing-sm;
    margin-bottom: $nk-spacing-md;
  }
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
      vertical-align: top;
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
  &__row--selected td {
    background: color-mix(in srgb, $nk-color-primary-500 6%, $nk-color-neutral-0);
  }
  &__empty-cell {
    text-align: center !important;
    color: $nk-color-neutral-400 !important;
    padding: $nk-spacing-lg !important;
  }
  &__messages {
    white-space: normal;
    min-width: 220px;
    max-width: 340px;
    font-size: $nk-font-size-xs;
  }
  &__message--error { color: $nk-color-error; }
  &__message--warning { color: $nk-color-warning; }
  &__reviewed {
    white-space: normal;
    min-width: 140px;
    max-width: 220px;
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-600;
  }
  &__row-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  &__dialog-summary {
    display: flex;
    justify-content: space-between;
    gap: $nk-spacing-md;
    padding: $nk-spacing-sm $nk-spacing-md;
    margin-bottom: $nk-spacing-md;
    border-radius: $nk-radius-md;
    background: $nk-color-neutral-50;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-700;
  }
  &__dialog-errors {
    margin-bottom: $nk-spacing-md;
    padding: $nk-spacing-sm $nk-spacing-md;
    border-radius: $nk-radius-md;
    background: color-mix(in srgb, $nk-color-error 8%, transparent);
    color: $nk-color-error;
    font-size: $nk-font-size-sm;
    line-height: 1.6;
    white-space: normal;
  }
  &__form {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-md;
  }
  &__row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: $nk-spacing-sm;
  }
  &__field {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-xs;
    min-width: 0;
  }
  &__label {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-600;
    font-weight: $nk-font-weight-medium;
  }
}

@media (max-width: 640px) {
  .ia-review__header { flex-direction: column; }
  .ia-review__row { grid-template-columns: 1fr; }
  .ia-review__dialog-summary { flex-direction: column; gap: 4px; }
}
</style>
