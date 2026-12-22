<template>
  <div class="budget-tab">
    <div v-if="!embedded" class="budget-tab__modes" role="tablist" aria-label="预算与规则页签">
      <button
        v-for="m in modes"
        :key="m.value"
        type="button"
        role="tab"
        class="budget-tab__mode"
        :aria-selected="mode === m.value"
        :class="{ 'budget-tab__mode--active': mode === m.value }"
        @click="setMode(m.value)"
      >{{ m.label }}</button>
    </div>

    <BudgetGroupsPanel v-if="mode === 'groups'" />
    <SpendingInsightsPanel v-else-if="mode === 'insights'" />

    <template v-if="mode === 'legacy'">
      <div class="asset-toolbar">
        <NkInput v-model="periodKey" size="sm" placeholder="2027-01" style="width: 120px" @change="loadProgress" />
        <NkButton size="sm" @click="loadProgress">刷新</NkButton>
        <div class="asset-toolbar__spacer" />
        <NkButton v-if="can('asset.budget', 'create')" size="sm" type="primary" @click="openBudget()">新建预算</NkButton>
      </div>
      <NkCard>
        <div class="asset-table-wrap">
          <table class="asset-table">
            <thead><tr><th>名称</th><th>分类</th><th>预算</th><th>已用</th><th>剩余</th><th>使用率</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="p in progress" :key="p.budget_id">
                <td>{{ p.name }}<div class="asset-muted">{{ p.period_key }}</div></td>
                <td>{{ p.category_name }}</td>
                <td>{{ moneyText(p.budget) }}</td>
                <td>{{ moneyText(p.spent) }}</td>
                <td :class="p.exceeded ? 'asset-danger' : ''">{{ moneyText(p.remaining) }}</td>
                <td>
                  <span :class="p.exceeded ? 'asset-danger' : ''">{{ p.usage_percent }}%</span>
                  <div class="asset-bar"><span :style="{ width: Math.min(100, Number(p.usage_percent)) + '%' }" :class="{ 'asset-bar__danger': p.exceeded }" /></div>
                </td>
                <td>
                  <NkButton v-if="can('asset.budget', 'update')" size="sm" variant="ghost" @click="openBudgetByProgress(p)">编辑</NkButton>
                  <NkButton v-if="can('asset.budget', 'delete')" size="sm" variant="ghost" type="danger" @click="removeBudget(p)">删除</NkButton>
                  <span v-if="!can('asset.budget', 'update') && !can('asset.budget', 'delete')" class="asset-muted">—</span>
                </td>
              </tr>
              <tr v-if="progress.length === 0"><td colspan="7" class="asset-empty"><NkEmpty description="暂无预算" /></td></tr>
            </tbody>
          </table>
        </div>
      </NkCard>

      <NkCard style="margin-top: 12px">
        <div class="asset-card__title asset-card__title--row">
          <span>分类规则</span>
          <NkButton v-if="can('asset.rule', 'create')" size="sm" type="primary" @click="openRule()">新建规则</NkButton>
        </div>
        <div class="asset-table-wrap">
          <table class="asset-table">
            <thead><tr><th>规则</th><th>匹配</th><th>分类</th><th>模式</th><th>命中</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="r in rules" :key="r.id">
                <td>{{ r.name }}<div class="asset-muted">P{{ r.priority }} · {{ r.entry_type || '全部类型' }}</div></td>
                <td>{{ ruleMatchLabel(r) }}</td>
                <td>{{ categoryName(r.category_id) }}</td>
                <td><NkTag size="sm" :type="r.mode === 'auto' ? 'success' : 'neutral'">{{ r.mode === 'auto' ? '自动' : '试跑' }}</NkTag></td>
                <td>{{ r.hit_count }}</td>
                <td>
                  <NkButton v-if="can('asset.rule', 'update')" size="sm" variant="ghost" @click="openRule(r)">编辑</NkButton>
                  <NkButton v-if="can('asset.rule', 'delete')" size="sm" variant="ghost" type="danger" @click="removeRule(r)">删除</NkButton>
                  <span v-if="!can('asset.rule', 'update') && !can('asset.rule', 'delete')" class="asset-muted">—</span>
                </td>
              </tr>
              <tr v-if="rules.length === 0"><td colspan="6" class="asset-empty"><NkEmpty description="暂无规则" /></td></tr>
            </tbody>
          </table>
        </div>
        <div class="asset-form" style="margin-top: 12px">
          <NkInput v-model="dryRun.vendor" placeholder="试跑商户" />
          <NkInput v-model="dryRun.note" placeholder="试跑备注" />
          <NkInput v-model="dryRun.amount" placeholder="金额" />
          <NkSelect v-model="dryRun.entry_type" :options="entryOptions" clearable placeholder="凭证类型" />
          <NkButton size="sm" @click="runDryRun">试跑</NkButton>
        </div>
        <div v-if="dryRunResult.length" class="asset-muted" style="margin-top: 8px">
          命中：{{ dryRunResult.map((r) => r.name).join('、') }}
        </div>
      </NkCard>
    </template>

    <NkDialog v-model:visible="budgetDialog" :title="budgetForm.id ? '编辑预算' : '新建预算'" :width="520" :loading="saving" confirm-text="保存" @confirm="saveBudget">
      <div class="asset-form">
        <NkInput v-model="budgetForm.name" label="预算名称" placeholder="请输入预算名称" class="asset-field--full" />
        <NkSelect v-model="budgetForm.category_id" :options="categoryOptions" label="分类" placeholder="不选为全部支出" />
        <NkInput v-model="budgetForm.period_key" label="周期" placeholder="2027-01 / 2027" />
        <NkInput v-model="budgetForm.amount" label="预算金额" placeholder="0" class="asset-field--full" />
        <NkInput v-model="budgetForm.note" label="备注" placeholder="可选" class="asset-field--full" />
      </div>
    </NkDialog>

    <NkDialog v-model:visible="ruleDialog" :title="ruleForm.id ? '编辑规则' : '新建规则'" :width="560" :loading="saving" confirm-text="保存" @confirm="saveRule">
      <div class="asset-form">
        <NkInput v-model="ruleForm.name" label="规则名称" placeholder="请输入规则名称" />
        <NkInput v-model.number="ruleForm.priority" type="number" label="优先级" placeholder="100" />
        <NkSelect v-model="ruleForm.entry_type" :options="entryOptions" clearable label="凭证类型" placeholder="全部类型" />
        <NkSelect v-model="ruleForm.category_id" :options="categoryOptions" label="目标分类" placeholder="请选择目标分类" />
        <NkSelect v-model="ruleForm.match_field" :options="matchFieldOptions" label="匹配字段" />
        <NkInput v-model="ruleForm.keyword" label="关键词" placeholder="可选" />
        <NkSelect v-model="ruleForm.mode" :options="modeOptions" label="触发模式" />
        <div class="asset-field">
          <span class="asset-field__label">状态</span>
          <label class="asset-check"><NkSwitch v-model="ruleForm.enabled" size="sm" /> 启用</label>
        </div>
        <NkInput v-model="ruleForm.note" label="备注" placeholder="可选" class="asset-field--full" />
      </div>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, reactive, ref, watch } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  createAssetBudget, createCategoryRule, deleteAssetBudget, deleteCategoryRule,
  dryRunCategoryRules, getBudgetProgress, listCategoryRules, updateAssetBudget, updateCategoryRule,
} from '@/api/asset'
import type { AssetCategory, BudgetProgress, CategoryRule } from '@/types/asset'
import BudgetGroupsPanel from './BudgetGroupsPanel.vue'
import SpendingInsightsPanel from './SpendingInsightsPanel.vue'

const props = defineProps<{ sub?: string; embedded?: boolean }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const s: any = inject('assetTabState')
const can = s.can
type BudgetMode = 'groups' | 'insights' | 'legacy'
const modes: { label: string; value: BudgetMode }[] = [
  { label: '预算组计划', value: 'groups' },
  { label: '支出洞察', value: 'insights' },
  { label: '预算与分类规则', value: 'legacy' },
]
function normalizeMode(value?: string): BudgetMode {
  return modes.some((m) => m.value === value) ? (value as BudgetMode) : 'groups'
}
const mode = ref<BudgetMode>(normalizeMode(props.sub))
function setMode(value: BudgetMode) {
  mode.value = value
  emit('update:sub', value)
}
watch(() => props.sub, (value) => {
  const next = normalizeMode(value)
  if (next !== mode.value) mode.value = next
})
const progress = ref<BudgetProgress[]>([])
const rules = ref<CategoryRule[]>([])
const periodKey = ref(new Date().toISOString().slice(0, 7))
const dryRun = reactive({ vendor: '', note: '', amount: '', entry_type: '' })
const dryRunResult = ref<CategoryRule[]>([])
const saving = ref(false)
const budgetDialog = ref(false)
const ruleDialog = ref(false)
const budgetForm = reactive<any>({ id: 0, name: '', category_id: 0, period_type: 'month', period_key: periodKey.value, amount: '', note: '' })
const ruleForm = reactive<any>({ id: 0, name: '', priority: 100, entry_type: '', category_id: 0, match_field: 'any', keyword: '', mode: 'dry_run', enabled: true, note: '' })

const categories = computed<AssetCategory[]>(() => s.categories || [])
const categoryOptions = computed(() => categories.value.map((c) => ({ label: `${c.name} (${c.kind})`, value: c.id })))
const entryOptions = [
  { label: '收入', value: 'income' }, { label: '支出', value: 'expense' },
  { label: '转账', value: 'transfer' }, { label: '退款', value: 'refund' },
]
const matchFieldOptions = [
  { label: '全部文本', value: 'any' }, { label: '商户', value: 'vendor' }, { label: '备注', value: 'note' },
]
const modeOptions = [{ label: '试跑', value: 'dry_run' }, { label: '自动', value: 'auto' }]

function moneyText(v?: string) {
  const n = Number(v || 0)
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function categoryName(id?: number | null) {
  return categories.value.find((c) => c.id === id)?.name || '全部支出'
}
function ruleMatchLabel(r: CategoryRule) {
  const field = matchFieldOptions.find((o) => o.value === r.match_field)?.label || r.match_field
  const range = r.min_amount || r.max_amount ? ` ${r.min_amount || '0'}~${r.max_amount || '∞'}` : ''
  return `${field}：${r.keyword || '任意'}${range}`
}

async function loadProgress() {
  try {
    const [p, r] = await Promise.all([
      getBudgetProgress({ period_type: 'month', period_key: periodKey.value }),
      listCategoryRules(),
    ])
    progress.value = p.data || []
    rules.value = r.data || []
  } catch (e: any) { NKMessage.error(e.message) }
}
function openBudget(b?: any) {
  Object.assign(budgetForm, b
    ? { id: b.budget_id, name: b.name, category_id: b.category_id || 0, period_type: b.period_type, period_key: b.period_key, amount: b.budget, note: '' }
    : { id: 0, name: '', category_id: 0, period_type: 'month', period_key: periodKey.value, amount: '', note: '' })
  budgetDialog.value = true
}
function openBudgetByProgress(p: BudgetProgress) {
  openBudget(p)
}
async function saveBudget() {
  saving.value = true
  try {
    const payload = { ...budgetForm, category_id: budgetForm.category_id || null }
    if (budgetForm.id) await updateAssetBudget(budgetForm.id, payload)
    else await createAssetBudget(payload)
    budgetDialog.value = false
    await loadProgress()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
async function removeBudget(p: BudgetProgress) {
  if (!confirm(`删除预算 ${p.name}？`)) return
  try { await deleteAssetBudget(p.budget_id); await loadProgress(); NKMessage.success('已删除') } catch (e: any) { NKMessage.error(e.message) }
}
function openRule(r?: CategoryRule) {
  Object.assign(ruleForm, r
    ? { ...r, category_id: r.category_id || 0 }
    : { id: 0, name: '', priority: 100, entry_type: '', category_id: 0, match_field: 'any', keyword: '', mode: 'dry_run', enabled: true, note: '' })
  ruleDialog.value = true
}
async function saveRule() {
  saving.value = true
  try {
    if (ruleForm.id) await updateCategoryRule(ruleForm.id, ruleForm)
    else await createCategoryRule(ruleForm)
    ruleDialog.value = false
    await loadProgress()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
async function removeRule(r: CategoryRule) {
  if (!confirm(`删除规则 ${r.name}？`)) return
  try { await deleteCategoryRule(r.id); await loadProgress(); NKMessage.success('已删除') } catch (e: any) { NKMessage.error(e.message) }
}
async function runDryRun() {
  try {
    dryRunResult.value = (await dryRunCategoryRules({ ...dryRun })).data || []
    if (!dryRunResult.value.length) NKMessage.info('没有命中规则')
  } catch (e: any) { NKMessage.error(e.message) }
}

// 预算与分类规则仅在选中对应子页签时加载；深链直达时也立即加载。
watch(mode, (value) => {
  if (value === 'legacy' && progress.value.length === 0 && rules.value.length === 0) {
    void loadProgress()
  }
}, { immediate: true })
</script>

<style lang="scss" scoped>
.budget-tab {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-md;
  &__modes {
    display: inline-flex;
    gap: 4px;
    padding: 4px;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-lg;
    background: $nk-color-neutral-50;
    align-self: flex-start;
    flex-wrap: wrap;
  }
  &__mode {
    border: 0;
    background: transparent;
    padding: 7px 14px;
    border-radius: $nk-radius-md;
    color: $nk-color-neutral-600;
    font-size: $nk-font-size-sm;
    cursor: pointer;
    transition: all 0.15s;
    &:hover { color: $nk-color-neutral-900; }
    &--active {
      background: $nk-color-neutral-0;
      color: $nk-color-primary-600;
      font-weight: $nk-font-weight-semibold;
      box-shadow: 0 2px 8px color-mix(in srgb, #0f172a 8%, transparent);
    }
  }
}
</style>
