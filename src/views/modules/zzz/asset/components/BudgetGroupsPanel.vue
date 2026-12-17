<template>
  <div class="bg-panel">
    <div class="asset-toolbar">
      <NkInput v-model="periodKey" size="sm" placeholder="YYYY-MM" style="width: 130px" @change="loadPlan" />
      <NkButton size="sm" @click="reloadAll">刷新</NkButton>
      <div class="asset-toolbar__spacer" />
      <NkButton v-if="can('asset.budget', 'create')" size="sm" type="primary" @click="openGroupDialog()">新建预算组</NkButton>
    </div>

    <NkCard>
      <div class="asset-card__title asset-card__title--row">
        <span>预算组</span>
        <span class="asset-muted">共 {{ groups.length }} 个预算组</span>
      </div>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead>
            <tr>
              <th>名称</th>
              <th>主体</th>
              <th>币种</th>
              <th>默认结转</th>
              <th>状态</th>
              <th class="text-right">分类项</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="g in groups"
              :key="g.id"
              :class="{ 'bg-row--active': g.id === selectedGroupId }"
            >
              <td>
                <div class="bg-strong">{{ g.name }}</div>
                <div v-if="g.note" class="asset-muted">{{ g.note }}</div>
              </td>
              <td>{{ subjectName(g.subject_id) }}</td>
              <td>{{ g.currency }}</td>
              <td><NkTag size="sm" :type="g.rollover_default ? 'success' : 'neutral'">{{ g.rollover_default ? '开启' : '关闭' }}</NkTag></td>
              <td><NkTag size="sm" :type="statusTag(g.status)">{{ statusLabel(g.status) }}</NkTag></td>
              <td class="text-right">{{ g.items?.length || 0 }}</td>
              <td>{{ dateTime(g.updated_at) }}</td>
              <td>
                <div class="bg-actions">
                  <NkButton size="sm" variant="ghost" @click="selectGroup(g)">查看计划</NkButton>
                  <NkButton v-if="can('asset.budget', 'update')" size="sm" variant="ghost" @click="openGroupDialog(g)">编辑</NkButton>
                  <NkButton v-if="can('asset.budget', 'delete')" size="sm" variant="ghost" type="danger" @click="removeGroup(g)">删除</NkButton>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && groups.length === 0">
              <td colspan="8" class="asset-empty"><NkEmpty description="暂无预算组" /></td>
            </tr>
          </tbody>
        </table>
        <NkLoading v-if="loading" />
      </div>
    </NkCard>

    <NkCard v-if="selectedGroup" class="bg-plan-card">
      <div class="asset-card__title asset-card__title--row">
        <div>
          <span>月度计划 · {{ selectedGroup.name }}</span>
          <span class="asset-muted bg-plan-meta">{{ periodKey }} · {{ selectedGroup.currency }} · 默认结转{{ selectedGroup.rollover_default ? '开启' : '关闭' }}</span>
        </div>
        <div class="bg-actions">
          <NkButton v-if="can('asset.budget', 'update')" size="sm" @click="openItemsDialog">配置分类项</NkButton>
          <NkButton v-if="can('asset.budget', 'update')" size="sm" @click="openOverridesDialog">单月覆盖</NkButton>
          <NkButton v-if="can('asset.budget', 'update')" size="sm" variant="ghost" @click="clearOverrides">清除该月覆盖</NkButton>
          <NkButton v-if="can('asset.budget', 'update')" size="sm" variant="ghost" @click="openCopyDialog">复制月份</NkButton>
        </div>
      </div>

      <NkLoading v-if="planLoading" />
      <template v-else-if="plan">
        <div class="bg-plan-summary">
          <div class="asset-stat">
            <div class="bg-muted">有效预算合计</div>
            <div class="bg-strong-lg">{{ moneyText(plan.total_budget) }}</div>
          </div>
          <div class="asset-stat">
            <div class="bg-muted">已支出</div>
            <div class="bg-strong-lg">{{ moneyText(plan.total_spent) }}</div>
          </div>
          <div class="asset-stat">
            <div class="bg-muted">剩余</div>
            <div class="bg-strong-lg" :class="Number(plan.total_remaining) < 0 ? 'asset-danger' : ''">{{ moneyText(plan.total_remaining) }}</div>
          </div>
        </div>

        <div class="asset-table-wrap">
          <table class="asset-table">
            <thead>
              <tr>
                <th>分类 / 项目</th>
                <th class="text-right">默认月预算</th>
                <th class="text-right">单月覆盖</th>
                <th class="text-right">结转转入</th>
                <th class="text-right">有效预算</th>
                <th class="text-right">已支出</th>
                <th class="text-right">剩余</th>
                <th>使用率</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in plan.items" :key="item.item_id">
                <td>
                  <div class="bg-strong">{{ item.name }}</div>
                  <div class="asset-muted">{{ item.category_name || '全部支出' }} · 结转{{ item.rollover ? '开启' : '关闭' }}</div>
                </td>
                <td class="text-right">{{ moneyText(item.default_monthly_amount) }}</td>
                <td class="text-right">
                  <NkTag v-if="item.has_override" size="sm" type="warning">{{ moneyText(item.override_amount) }}</NkTag>
                  <span v-else class="asset-muted">—</span>
                </td>
                <td class="text-right">{{ moneyText(item.rollover_carry_in) }}</td>
                <td class="text-right bg-strong">{{ moneyText(item.effective_budget) }}</td>
                <td class="text-right">{{ moneyText(item.spent) }}</td>
                <td class="text-right" :class="item.exceeded ? 'asset-danger' : ''">{{ moneyText(item.remaining) }}</td>
                <td class="bg-usage-cell">
                  <span :class="item.exceeded ? 'asset-danger' : ''">{{ item.usage_percent }}%</span>
                  <div class="asset-bar"><span :style="{ width: Math.min(100, Number(item.usage_percent || 0)) + '%' }" :class="{ 'asset-bar__danger': item.exceeded }" /></div>
                </td>
              </tr>
              <tr v-if="plan.items.length === 0">
                <td colspan="8" class="asset-empty"><NkEmpty description="该预算组暂无分类项，请先配置分类项" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </NkCard>

    <!-- 预算组新建/编辑 -->
    <NkDialog
      v-model:visible="groupDialog"
      :title="groupForm.id ? '编辑预算组' : '新建预算组'"
      :width="520"
      :loading="saving"
      confirm-text="保存"
      @confirm="saveGroup"
    >
      <div class="asset-form">
        <NkInput v-model="groupForm.name" label="预算组名称" placeholder="如：家庭月度预算" class="asset-field--full" />
        <NkSelect v-model="groupForm.subject_id" :options="subjectOptions" label="所属主体" />
        <NkSelect v-model="groupForm.status" :options="statusOptions" label="状态" />
        <NkInput v-model="groupForm.currency" label="币种" placeholder="CNY" />
        <div class="asset-field">
          <span class="asset-field__label">默认结转</span>
          <label class="asset-check"><NkSwitch v-model="groupForm.rollover_default" size="sm" /> 新分类项默认开启结转</label>
        </div>
        <NkInput v-model="groupForm.note" label="备注" placeholder="可选" class="asset-field--full" />
      </div>
    </NkDialog>

    <!-- 分类项配置 -->
    <NkDialog
      v-model:visible="itemsDialog"
      title="配置分类项"
      :width="820"
      :loading="saving"
      confirm-text="保存分类项"
      @confirm="saveItems"
    >
      <div class="bg-items-editor">
        <div class="asset-muted">全量替换分类项会清理旧单月覆盖；分类为空表示该分类项统计当月全部支出。</div>
        <div v-for="(item, index) in itemRows" :key="index" class="bg-item-row">
          <NkSelect
            v-model="item.category_id"
            :options="categoryOptions"
            size="sm"
            placeholder="分类（可空）"
            style="width: 160px"
          />
          <NkInput v-model="item.name" size="sm" placeholder="项目名称" style="width: 130px" />
          <NkInput v-model="item.default_monthly_amount" size="sm" placeholder="默认月预算" style="width: 110px" />
          <label class="asset-check"><NkSwitch v-model="item.rollover" size="sm" /> 结转</label>
          <label class="asset-check"><NkSwitch v-model="item.include_in_stats" size="sm" /> 计入统计</label>
          <NkInput v-model.number="item.sort_order" type="number" size="sm" placeholder="排序" style="width: 70px" />
          <NkButton size="sm" variant="ghost" type="danger" @click="itemRows.splice(index, 1)">移除</NkButton>
        </div>
        <NkButton size="sm" @click="addItemRow">添加分类项</NkButton>
      </div>
    </NkDialog>

    <!-- 单月覆盖 -->
    <NkDialog
      v-model:visible="overridesDialog"
      :title="`单月覆盖 · ${periodKey}`"
      :width="680"
      :loading="saving"
      confirm-text="保存覆盖"
      @confirm="saveOverrides"
    >
      <div class="bg-items-editor">
        <div class="asset-muted">留空表示该分类项本月不使用覆盖金额（沿用默认月预算）。</div>
        <div v-for="row in overrideRows" :key="row.item_id" class="bg-override-row">
          <div class="bg-override-name">
            <div class="bg-strong">{{ row.name }}</div>
            <div class="asset-muted">默认 {{ moneyText(row.default_monthly_amount) }}</div>
          </div>
          <NkInput v-model="row.amount" size="sm" placeholder="覆盖金额（留空不覆盖）" style="width: 160px" />
          <NkInput v-model="row.note" size="sm" placeholder="备注" style="flex: 1; min-width: 140px" />
        </div>
        <div v-if="overrideRows.length === 0" class="asset-muted">当前预算组暂无分类项。</div>
      </div>
    </NkDialog>

    <!-- 复制月份 -->
    <NkDialog
      v-model:visible="copyDialog"
      title="复制月份覆盖"
      :width="440"
      :loading="saving"
      confirm-text="复制"
      @confirm="saveCopy"
    >
      <div class="asset-form">
        <NkInput v-model="copyForm.from_period_key" label="源月份" placeholder="YYYY-MM" />
        <NkInput v-model="copyForm.to_period_key" label="目标月份" placeholder="YYYY-MM" />
        <div class="asset-muted asset-field--full">复制会先清空目标月已有覆盖，再写入源月覆盖记录。</div>
      </div>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, reactive, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  clearBudgetGroupOverrides,
  copyBudgetMonth,
  createBudgetGroup,
  deleteBudgetGroup,
  getBudgetGroupPlan,
  listBudgetGroups,
  replaceBudgetGroupItems,
  replaceBudgetGroupOverrides,
  updateBudgetGroup,
} from '@/api/asset'
import type {
  BudgetGroupItemReq,
  BudgetGroupPlanResp,
  BudgetGroupView,
  BudgetOverrideItemReq,
} from '@/types/asset'

const s: any = inject('assetTabState')
const can = s.can

function currentMonth() {
  return new Date().toISOString().slice(0, 7)
}
function nextMonth(key: string) {
  const m = /^(\d{4})-(\d{2})$/.exec(key || '')
  if (!m) return key
  const year = Number(m[1])
  const month = Number(m[2])
  if (month === 12) return `${year + 1}-01`
  return `${year}-${String(month + 1).padStart(2, '0')}`
}
function moneyText(v?: string | number | null) {
  const n = Number(v || 0)
  if (!Number.isFinite(n)) return '0.00'
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const groups = ref<BudgetGroupView[]>([])
const loading = ref(false)
const saving = ref(false)
const selectedGroupId = ref(0)
const periodKey = ref(currentMonth())
const plan = ref<BudgetGroupPlanResp | null>(null)
const planLoading = ref(false)

const selectedGroup = computed(() => groups.value.find((g) => g.id === selectedGroupId.value) || null)

const statusOptions = [
  { label: '启用', value: 'active' },
  { label: '暂停', value: 'paused' },
  { label: '归档', value: 'archived' },
]
const statusMap: Record<string, string> = { active: '启用', paused: '暂停', archived: '归档' }
const statusTagMap: Record<string, any> = { active: 'success', paused: 'warning', archived: 'neutral' }
function statusLabel(status: string) {
  return statusMap[status] || status
}
function statusTag(status: string) {
  return statusTagMap[status] || 'neutral'
}
function dateTime(value?: string) {
  if (!value) return '-'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('zh-CN')
}

const subjectOptions = computed(() => [
  { label: '不关联主体', value: 0 },
  ...((s.subjects || []).map((x: any) => ({ label: x.name, value: x.id }))),
])
function subjectName(id?: number | null) {
  if (!id) return '—'
  return (s.subjects || []).find((x: any) => x.id === id)?.name || `#${id}`
}

const categoryOptions = computed(() => {
  const categories: any[] = s.categories || []
  const opts: { label: string; value: number }[] = [{ label: '全部支出', value: 0 }]
  for (const c of categories) {
    if (c.kind === 'expense' || !c.kind) opts.push({ label: `${c.name} (${c.kind || 'expense'})`, value: c.id })
  }
  return opts
})

async function loadGroups() {
  loading.value = true
  try {
    const res = await listBudgetGroups()
    groups.value = res.data?.items || []
    if (!groups.value.some((g) => g.id === selectedGroupId.value)) {
      selectedGroupId.value = groups.value[0]?.id || 0
      plan.value = null
    }
  } catch (e: any) {
    groups.value = []
    NKMessage.error(e?.message || '加载预算组失败')
  } finally {
    loading.value = false
  }
}

async function loadPlan() {
  if (!selectedGroupId.value) {
    plan.value = null
    return
  }
  planLoading.value = true
  try {
    const res = await getBudgetGroupPlan(selectedGroupId.value, periodKey.value)
    plan.value = res.data
  } catch (e: any) {
    plan.value = null
    NKMessage.error(e?.message || '加载月度计划失败')
  } finally {
    planLoading.value = false
  }
}

async function reloadAll() {
  await loadGroups()
  await loadPlan()
}

async function selectGroup(g: BudgetGroupView) {
  selectedGroupId.value = g.id
  await loadPlan()
}

// ==================== 预算组 CRUD ====================
const groupDialog = ref(false)
const groupForm = reactive({
  id: 0,
  name: '',
  subject_id: 0,
  currency: 'CNY',
  rollover_default: true,
  status: 'active',
  note: '',
})

function openGroupDialog(g?: BudgetGroupView) {
  Object.assign(groupForm, g
    ? {
        id: g.id,
        name: g.name,
        subject_id: g.subject_id || 0,
        currency: g.currency || 'CNY',
        rollover_default: g.rollover_default,
        status: g.status || 'active',
        note: g.note || '',
      }
    : { id: 0, name: '', subject_id: 0, currency: 'CNY', rollover_default: true, status: 'active', note: '' })
  groupDialog.value = true
}

async function saveGroup() {
  if (!groupForm.name.trim()) {
    NKMessage.error('请填写预算组名称')
    return
  }
  saving.value = true
  try {
    const payload = {
      subject_id: groupForm.subject_id > 0 ? groupForm.subject_id : null,
      name: groupForm.name.trim(),
      currency: groupForm.currency.trim() || 'CNY',
      rollover_default: groupForm.rollover_default,
      status: groupForm.status,
      note: groupForm.note.trim(),
    }
    let saved: BudgetGroupView | null = null
    if (groupForm.id) {
      const res = await updateBudgetGroup(groupForm.id, payload)
      saved = res.data
    } else {
      const res = await createBudgetGroup(payload)
      saved = res.data
    }
    NKMessage.success(groupForm.id ? '预算组已更新' : '预算组已创建')
    groupDialog.value = false
    if (saved?.id) selectedGroupId.value = saved.id
    await reloadAll()
  } catch (e: any) {
    NKMessage.error(e?.message || '保存预算组失败')
  } finally {
    saving.value = false
  }
}

async function removeGroup(g: BudgetGroupView) {
  if (!confirm(`删除预算组「${g.name}」？该操作会软删除预算组及其分类项。`)) return
  try {
    await deleteBudgetGroup(g.id)
    if (selectedGroupId.value === g.id) {
      selectedGroupId.value = 0
      plan.value = null
    }
    NKMessage.success('预算组已删除')
    await loadGroups()
    if (selectedGroupId.value) await loadPlan()
  } catch (e: any) {
    NKMessage.error(e?.message || '删除预算组失败')
  }
}

// ==================== 分类项配置 ====================
const itemsDialog = ref(false)
const itemRows = ref<BudgetGroupItemReq[]>([])

function addItemRow() {
  itemRows.value.push({
    category_id: 0,
    name: '',
    default_monthly_amount: '0',
    rollover: selectedGroup.value?.rollover_default ?? true,
    include_in_stats: true,
    sort_order: itemRows.value.length + 1,
    status: 'active',
    note: '',
  })
}

function openItemsDialog() {
  if (!selectedGroup.value) return
  itemRows.value = (selectedGroup.value.items || []).map((item, index) => ({
    category_id: item.category_id || 0,
    name: item.name,
    default_monthly_amount: item.default_monthly_amount || '0',
    rollover: item.rollover,
    include_in_stats: item.include_in_stats,
    sort_order: item.sort_order || index + 1,
    status: item.status || 'active',
    note: item.note || '',
  }))
  itemsDialog.value = true
}

async function saveItems() {
  if (!selectedGroup.value) return
  const payloadItems: BudgetGroupItemReq[] = []
  for (const row of itemRows.value) {
    if (!String(row.name || '').trim()) {
      NKMessage.error('请为每个分类项填写名称')
      return
    }
    const amount = String(row.default_monthly_amount ?? '').trim()
    if (amount === '' || !Number.isFinite(Number(amount)) || Number(amount) < 0) {
      NKMessage.error(`分类项「${row.name}」的默认月预算需为非负数字`)
      return
    }
    payloadItems.push({
      category_id: row.category_id ? row.category_id : null,
      name: String(row.name).trim(),
      default_monthly_amount: amount,
      rollover: !!row.rollover,
      include_in_stats: row.include_in_stats !== false,
      sort_order: Number(row.sort_order) || payloadItems.length + 1,
      status: row.status || 'active',
      note: row.note || '',
    })
  }
  saving.value = true
  try {
    await replaceBudgetGroupItems(selectedGroup.value.id, payloadItems)
    NKMessage.success('分类项已保存')
    itemsDialog.value = false
    await reloadAll()
  } catch (e: any) {
    NKMessage.error(e?.message || '保存分类项失败')
  } finally {
    saving.value = false
  }
}

// ==================== 单月覆盖 ====================
const overridesDialog = ref(false)
const overrideRows = ref<{ item_id: number; name: string; default_monthly_amount: string; amount: string; note: string }[]>([])

function openOverridesDialog() {
  if (!plan.value) return
  overrideRows.value = plan.value.items.map((item) => ({
    item_id: item.item_id,
    name: item.name,
    default_monthly_amount: item.default_monthly_amount,
    amount: item.has_override ? String(item.override_amount ?? '') : '',
    note: '',
  }))
  overridesDialog.value = true
}

async function saveOverrides() {
  if (!selectedGroup.value) return
  const items: BudgetOverrideItemReq[] = []
  for (const row of overrideRows.value) {
    const amount = String(row.amount ?? '').trim()
    if (amount === '') continue
    if (!Number.isFinite(Number(amount)) || Number(amount) < 0) {
      NKMessage.error(`分类项「${row.name}」的覆盖金额需为非负数字`)
      return
    }
    items.push({ item_id: row.item_id, amount, note: row.note.trim() })
  }
  saving.value = true
  try {
    if (items.length === 0) {
      await clearBudgetGroupOverrides(selectedGroup.value.id, periodKey.value)
      NKMessage.success('已清除该月全部覆盖')
    } else {
      await replaceBudgetGroupOverrides(selectedGroup.value.id, periodKey.value, items)
      NKMessage.success('单月覆盖已保存')
    }
    overridesDialog.value = false
    await loadPlan()
  } catch (e: any) {
    NKMessage.error(e?.message || '保存单月覆盖失败')
  } finally {
    saving.value = false
  }
}

async function clearOverrides() {
  if (!selectedGroup.value) return
  if (!confirm(`清除 ${periodKey.value} 全部单月覆盖？`)) return
  try {
    await clearBudgetGroupOverrides(selectedGroup.value.id, periodKey.value)
    NKMessage.success('已清除该月全部覆盖')
    await loadPlan()
  } catch (e: any) {
    NKMessage.error(e?.message || '清除覆盖失败')
  }
}

// ==================== 复制月份 ====================
const copyDialog = ref(false)
const copyForm = reactive({ from_period_key: '', to_period_key: '' })

function openCopyDialog() {
  copyForm.from_period_key = periodKey.value
  copyForm.to_period_key = nextMonth(periodKey.value)
  copyDialog.value = true
}

async function saveCopy() {
  if (!selectedGroup.value) return
  if (!/^\d{4}-\d{2}$/.test(copyForm.from_period_key) || !/^\d{4}-\d{2}$/.test(copyForm.to_period_key)) {
    NKMessage.error('月份格式应为 YYYY-MM')
    return
  }
  saving.value = true
  try {
    const res = await copyBudgetMonth(selectedGroup.value.id, { ...copyForm })
    NKMessage.success(`已复制 ${res.data?.copied ?? 0} 条单月覆盖`)
    copyDialog.value = false
    periodKey.value = copyForm.to_period_key
    await loadPlan()
  } catch (e: any) {
    NKMessage.error(e?.message || '复制月份失败')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await loadGroups()
  if (selectedGroupId.value) await loadPlan()
})
</script>

<style lang="scss" scoped>
.bg-panel {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-md;
}
.bg-strong {
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-900;
}
.bg-strong-lg {
  font-size: 20px;
  font-weight: 700;
  color: $nk-color-neutral-900;
}
.bg-muted {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
}
.bg-actions {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.bg-row--active td {
  background: color-mix(in srgb, $nk-color-primary-500 6%, $nk-color-neutral-0);
}
.bg-plan-card {
  margin-top: 0;
}
.bg-plan-meta {
  margin-left: 8px;
}
.bg-plan-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
}
.bg-usage-cell {
  min-width: 130px;
}
.bg-items-editor {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-sm;
  max-height: 60vh;
  overflow-y: auto;
}
.bg-item-row {
  display: flex;
  align-items: center;
  gap: $nk-spacing-xs;
  flex-wrap: wrap;
  padding-bottom: $nk-spacing-xs;
  border-bottom: 1px dashed $nk-color-neutral-100;
}
.bg-override-row {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  padding-bottom: $nk-spacing-xs;
  border-bottom: 1px dashed $nk-color-neutral-100;
  flex-wrap: wrap;
}
.bg-override-name {
  width: 180px;
}
</style>
