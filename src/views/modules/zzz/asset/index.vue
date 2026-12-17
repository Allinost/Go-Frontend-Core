<template>
  <div class="asset-page">
    <div class="asset-header">
      <div>
        <h2 class="asset-title">资产管理</h2>
        <div class="asset-subtitle">账户 · 储值续费 · 收支账单 · 资产统计 · 提前退休</div>
      </div>
      <div class="asset-actions">
        <NkButton size="sm" variant="ghost" :loading="loading" @click="loadAll">刷新</NkButton>
        <NkButton v-if="can('asset.fx', 'update')" size="sm" variant="ghost" :loading="fxSyncing" @click="syncFx">同步汇率</NkButton>
        <NkButton v-if="can('asset.report', 'update')" size="sm" @click="snapshot">生成快照</NkButton>
      </div>
    </div>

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
        <div class="asset-stat__value">{{ accounts.length }} / {{ items.length }}</div>
      </NkCard>
    </div>

    <div class="asset-tab-shell">
      <aside class="asset-tab-nav">
        <div v-for="group in navGroups" :key="group.label" class="asset-tab-group">
          <div class="asset-tab-group__label">{{ group.label }}</div>
          <button
            v-for="tab in group.items"
            :key="tab.value"
            type="button"
            class="asset-tab-item"
            :class="{ 'asset-tab-item--active': activeTab === tab.value }"
            @click="selectTab(tab.value)"
          >{{ tab.label }}</button>
        </div>
      </aside>

      <div class="asset-tab-content">
        <NkLoading v-if="loading && !embeddedTabs.includes(activeTab)" />
        <template v-else>
          <template v-if="activeTab === 'overview'"><OverviewTab /></template>
          <WealthPage v-else-if="activeTab === 'wealth'" />
          <FinanceHealthPage v-else-if="activeTab === 'financehealth'" />
          <GoalsPage v-else-if="activeTab === 'goals'" />
          <RebalancePage v-else-if="activeTab === 'rebalance'" />
          <SubjectsTab v-else-if="activeTab === 'subjects'" />
          <AccountsTab v-else-if="activeTab === 'accounts'" />
          <ItemsTab v-else-if="activeTab === 'stored'" kind="stored_value" />
          <ItemsTab v-else-if="activeTab === 'renewal'" kind="renewal" />
          <ItemsTab v-else-if="activeTab === 'fixed'" kind="fixed" />
          <LedgerTab v-else-if="activeTab === 'ledger'" />
          <BillsTab v-else-if="activeTab === 'bills'" />
          <RetirementTab v-else-if="activeTab === 'retirement'" />
          <JournalsTab v-else-if="activeTab === 'journals'" />
          <BudgetTab v-else-if="activeTab === 'budget'" />
          <ReportTab v-else-if="activeTab === 'report'" />
          <ReminderTab v-else-if="activeTab === 'reminders'" />
          <InsuranceTab v-else-if="activeTab === 'insurance'" />
          <TrashTab v-else-if="activeTab === 'trash'" />
        </template>
      </div>
    </div>

    <!-- 账户弹窗 -->
    <NkDialog v-model:visible="accountDialog" :title="accountForm.id ? '编辑账户' : '新建账户'" :width="600" :loading="saving" confirm-text="保存" @confirm="saveAccount">
      <div class="asset-form">
        <NkInput v-model="accountForm.name" label="账户名称" placeholder="请输入账户名称" />
        <NkSelect v-model="accountForm.account_type" :options="accountTypeOptions" label="账户类型" />
        <NkInput v-model="accountForm.institution" label="机构" placeholder="银行 / 券商等机构名称" />
        <NkSelect v-model="accountForm.currency" :options="currencyOptions" label="币种" />
        <NkInput v-model.number="accountForm.balance" type="number" label="余额" placeholder="0" />
        <NkSelect v-model="accountForm.liquidity_class" :options="liquidityOptions" label="流动性分类" />
        <NkSelect v-model="accountForm.subject_id" :options="subjectOptions" label="所属财务主体" />
        <NkSelect v-model="accountForm.ownership" :options="ownershipOptions" label="归属类型" />
        <NkSelect v-model="accountForm.share_scope" :options="shareScopeOptions" label="共享范围" />
        <NkSelect v-model="accountForm.linked_account_id" :options="linkedAccountOptions" label="资金链主账户" />
        <NkSelect v-if="accountForm.account_type === 'credit_card'" v-model="accountForm.bill_currency" :options="currencyOptions" label="账单币种" />
        <NkSelect v-model="accountForm.ia_account_id" :options="iaAccountOptions" label="关联投资分析账户" />
        <div class="asset-field asset-field--full">
          <span class="asset-field__label">统计与资产</span>
          <div class="asset-inline-checks">
            <label class="asset-check"><NkSwitch v-model="accountForm.include_in_stats" size="sm" /> 计入统计</label>
            <label class="asset-check"><NkSwitch v-model="accountForm.include_in_assets" size="sm" /> 计入资产</label>
          </div>
        </div>
        <div v-if="accountForm.id && accountForm.ia_account_id" class="asset-ia-box asset-field--full">
          <div class="asset-muted">关联 ia 账户估值</div>
          <div v-if="iaValuation && !iaValuation.missing" class="asset-ia-box__values">
            <span>市值 {{ money(iaValuation.total_value) }}</span>
            <span>成本 {{ money(iaValuation.total_cost) }}</span>
            <span>盈亏 {{ money(iaValuation.total_pnl) }}</span>
            <span>持仓 {{ iaValuation.positions }}</span>
          </div>
          <div v-else-if="iaValuation?.missing" class="asset-warn">ia 账户暂无估值数据</div>
          <div class="food-inline">
            <NkButton size="sm" variant="ghost" :loading="iaValuationLoading" @click="loadIAValuation(accountForm.id)">读取 ia 估值</NkButton>
            <NkButton v-if="iaValuation && !iaValuation.missing" size="sm" @click="applyIAValuation">同步到余额</NkButton>
          </div>
        </div>
        <NkInput v-model="accountForm.note" label="备注" placeholder="可选" class="asset-field--full" />
      </div>
    </NkDialog>

    <!-- 主体弹窗 -->
    <NkDialog v-model:visible="subjectDialog" :title="subjectForm.id ? '编辑主体' : '新建主体'" :width="520" :loading="saving" confirm-text="保存" @confirm="saveSubject">
      <div class="asset-form">
        <NkInput v-model="subjectForm.name" label="主体名称" placeholder="请输入主体名称" />
        <NkSelect v-model="subjectForm.subject_type" :options="subjectTypeOptions" label="主体类型" />
        <NkSelect v-model="subjectForm.parent_id" :options="subjectParentOptions" label="父主体" />
        <NkSelect v-model="subjectForm.currency" :options="currencyOptions" label="币种" />
        <div class="asset-field">
          <span class="asset-field__label">统计</span>
          <label class="asset-check"><NkSwitch v-model="subjectForm.include_in_stats" size="sm" /> 计入统计</label>
        </div>
        <NkInput v-model="subjectForm.note" label="备注" placeholder="可选" />
      </div>
    </NkDialog>

    <!-- 主体成员弹窗 -->
    <NkDialog v-model:visible="memberDialog" :title="`成员 · ${memberSubject?.name || ''}`" :width="520">
      <div class="asset-form">
        <div class="asset-muted">主体有成员后，账户级鉴权自动生效。</div>
        <div v-if="can('asset.subject', 'update')" class="food-inline">
          <NkSelect v-model="memberForm.user_id" :options="memberUserOptions" placeholder="选择用户（ID + 用户名）" filterable size="sm" style="width: 260px" />
          <NkSelect v-model="memberForm.role" :options="subjectRoleOptions" size="sm" />
          <NkButton size="sm" @click="saveMember">添加</NkButton>
        </div>
      </div>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>用户</th><th>角色</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="m in members" :key="m.id">
              <td>{{ memberLabel(m) }}</td>
              <td><NkTag size="sm">{{ subjectRoleLabel(m.role) }}</NkTag></td>
              <td><NkButton v-if="can('asset.subject', 'update')" size="sm" variant="ghost" type="danger" @click="removeMember(m)">移除</NkButton></td>
            </tr>
            <tr v-if="members.length === 0"><td colspan="3" class="asset-empty"><NkEmpty description="暂无成员" /></td></tr>
          </tbody>
        </table>
      </div>
      <template #footer><NkButton variant="outline" @click="memberDialog = false">关闭</NkButton></template>
    </NkDialog>

    <!-- 条目弹窗 -->
    <NkDialog v-model:visible="itemDialog" :title="(itemForm.id ? '编辑' : '新建') + (itemForm.item_type === 'renewal' ? '续费' : itemForm.item_type === 'fixed' ? '固定资产' : '储值')" :width="560" :loading="saving" confirm-text="保存" @confirm="saveItem">
      <div class="asset-form">
        <NkInput v-model="itemForm.name" label="条目名称" placeholder="请输入条目名称" />
        <NkSelect v-model="itemForm.currency" :options="currencyOptions" label="计费币种" placeholder="请选择币种" />
        <NkSelect v-if="itemForm.item_type === 'renewal'" v-model="itemForm.category_id" :options="renewalCategoryOptions" clearable label="续费分类" placeholder="请选择分类" />
        <NkInput v-model="itemForm.vendor" label="供应商" placeholder="可选" />
        <NkSelect
          v-if="itemForm.item_type === 'stored_value'"
          v-model="itemForm.food_card_id"
          :options="foodCardOptions"
          clearable
          filterable
          label="关联美食储值卡"
          placeholder="关联美食储值卡（可选）"
          @change="onFoodCardChange"
        />
        <NkInput
          v-model.number="itemForm.amount"
          type="number"
          :label="itemForm.item_type === 'renewal' ? '每期续费金额' : itemForm.item_type === 'fixed' ? '资产金额' : '充值/购买金额'"
          placeholder="0"
        />
        <NkInput
          v-if="itemForm.item_type === 'stored_value'"
          v-model.number="itemForm.balance"
          type="number"
          label="当前余额"
          placeholder="0"
          :disabled="!!itemForm.food_card_id"
        />
        <NkSelect v-if="itemForm.item_type !== 'fixed'" v-model="fundingKey" :options="fundingOptions" label="付款来源" placeholder="银行卡 / 信用卡 / 储值" filterable />
        <NkSelect v-if="itemForm.item_type === 'renewal'" v-model="itemForm.cycle" :options="cycleOptions" label="续费周期" placeholder="请选择周期" />
        <NkInput v-if="itemForm.item_type === 'renewal'" v-model="itemForm.next_renew_at" type="date" label="下次续费" placeholder="下次续费" />
        <NkInput v-if="itemForm.item_type === 'renewal'" v-model="itemForm.expire_at" type="date" label="续费截止期" placeholder="留空=长期" />
        <div v-if="itemForm.item_type !== 'renewal'" class="asset-field">
          <span class="asset-field__label">资产统计</span>
          <label class="asset-check"><NkSwitch v-model="itemForm.include_in_assets" size="sm" /> 计入资产</label>
        </div>
        <NkInput v-model="itemForm.note" label="备注" placeholder="可选" />
        <div v-if="itemForm.item_type === 'renewal'" class="asset-muted" style="grid-column: 1 / -1">
          续费按消费处理，不计入资产；请选择实际扣款的银行卡、信用卡或储值来源。
        </div>
        <div v-else-if="itemForm.item_type === 'fixed'" class="asset-muted" style="grid-column: 1 / -1">
          固定资产可自行选择是否计入总资产。
        </div>
        <div v-else-if="itemForm.food_card_id" class="asset-muted" style="grid-column: 1 / -1">
          已关联美食储值卡，可在美食管理和资产管理两边查看、充值、消费。
        </div>
        <div v-else class="asset-muted" style="grid-column: 1 / -1">
          储值默认作为消费记录；勾选「计入资产」后，剩余余额会计入资产总览。
        </div>
      </div>
    </NkDialog>

    <!-- 储值条目充值/消费 -->
    <NkDialog v-model:visible="itemTxnDialog" :title="`储值操作 · ${itemTxnTarget?.name || ''}`" :width="480" :loading="saving" confirm-text="提交" @confirm="saveItemTxn">
      <div class="asset-form">
        <NkSelect v-model="itemTxnForm.txn_type" :options="itemTxnOptions" label="操作类型" />
        <NkInput v-model.number="itemTxnForm.amount" type="number" label="金额" placeholder="0" />
        <NkInput v-model="itemTxnForm.note" label="备注" placeholder="可选" class="asset-field--full" />
      </div>
      <div class="asset-muted" style="margin-top: 10px">
        <template v-if="itemTxnTarget?.food_card_id">该条目已关联美食储值卡，操作会同步到美食管理。</template>
        <template v-else>加油卡、运营商预付费等资产储值只更新资产余额。</template>
      </div>
    </NkDialog>

    <!-- 流水弹窗 -->
    <NkDialog v-model:visible="ledgerDialog" title="记一笔" :width="520" :loading="saving" confirm-text="保存" @confirm="saveLedger">
      <div class="asset-form">
        <NkSelect v-model="ledgerForm.entry_type" :options="entryOptions" label="类型" />
        <NkInput v-model.number="ledgerForm.amount" type="number" label="金额" placeholder="0" />
        <NkSelect v-model="ledgerForm.category_id" :options="categoryOptions" clearable label="分类" placeholder="请选择分类" />
        <NkInput v-model="ledgerForm.occurred_at" label="发生时间" placeholder="YYYY-MM-DD HH:mm:ss" />
        <NkInput v-model="ledgerForm.note" label="备注" placeholder="可选" class="asset-field--full" />
      </div>
    </NkDialog>

    <!-- 退休弹窗 -->
    <NkDialog v-model:visible="planDialog" :title="planForm.id ? '编辑退休方案' : '新建退休方案'" :width="580" :loading="saving" confirm-text="保存并模拟" @confirm="savePlan">
      <div class="asset-form">
        <NkInput v-model="planForm.name" label="方案名称" placeholder="请输入方案名称" />
        <NkInput v-model.number="planForm.current_age" type="number" label="当前年龄" placeholder="0" />
        <NkInput v-model.number="planForm.retire_age" type="number" label="退休年龄" placeholder="0" />
        <NkInput v-model.number="planForm.net_worth" type="number" label="当前净资产" placeholder="0" />
        <NkInput v-model.number="planForm.monthly_expense" type="number" label="月支出" placeholder="0" />
        <NkInput v-model.number="planForm.monthly_saving" type="number" label="月储蓄" placeholder="0" />
        <NkInput v-model.number="planForm.expected_return" type="number" label="预期收益率" placeholder="如 0.05" />
        <NkInput v-model.number="planForm.inflation" type="number" label="通胀率" placeholder="如 0.03" />
        <NkInput v-model.number="planForm.pension" type="number" label="月养老金" placeholder="0" class="asset-field--full" />
      </div>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, provide, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NKMessage } from '@nkui/vue'
import { useAuthStore } from '@/stores/auth'
import GoalsPage from '../goals/index.vue'
import WealthPage from '../wealth/index.vue'
import FinanceHealthPage from '../financehealth/index.vue'
import RebalancePage from '../rebalance/index.vue'
import OverviewTab from './components/OverviewTab.vue'
import SubjectsTab from './components/SubjectsTab.vue'
import AccountsTab from './components/AccountsTab.vue'
import ItemsTab from './components/ItemsTab.vue'
import LedgerTab from './components/LedgerTab.vue'
import BillsTab from './components/BillsTab.vue'
import RetirementTab from './components/RetirementTab.vue'
import JournalsTab from './components/JournalsTab.vue'
import BudgetTab from './components/BudgetTab.vue'
import ReportTab from './components/ReportTab.vue'
import ReminderTab from './components/ReminderTab.vue'
import InsuranceTab from './components/InsuranceTab.vue'
import TrashTab from './components/TrashTab.vue'
import {
  addAssetSubjectMember, createAssetAccount, createAssetItem, createAssetLedger, createAssetSubject,
  createRetirementPlan,
  deleteAssetAccount, deleteAssetItem, deleteAssetJournal, deleteAssetLedger, deleteAssetSubject,
  deleteRetirementPlan,
  exportAssetLedger, generateSnapshot, getAssetAccountIAValuation, getAssetOverview,
  getAssetReconciliation, getChartTrend, getFxRateStatus, getMonthlyBill,
  listAssetAccounts, listAssetCategories, listAssetItems, listAssetJournals, listAssetLedger,
  listAssetSubjectMembers, listAssetSubjects, listAssetTrash, listRetirementPlans,
  purgeAssetTrash, removeAssetSubjectMember, restoreAssetJournal,
  simulateRetirementPlan, syncAssetFxRates, updateAssetAccount, updateAssetItem, updateAssetSubject,
  updateRetirementPlan, createAssetItemStoredValueTxn,
} from '@/api/asset'
import { listAccounts as listIAAccounts } from '@/api/ia'
import { listStoredValues } from '@/api/food'
import type { StoredValue as FoodStoredValue } from '@/types/food'
import { listUsers } from '@/api/auth'
import type { UserInfo } from '@/types/api'
import type {
  AssetAccount, AssetCategory, AssetItem, AssetLedger, AssetOverview, BillSummary, BillCategory,
  AssetIAValuation, AssetJournal, AssetReconciliation, AssetSubject, AssetSubjectMember,
  AssetTrashEntry, ChartTrend, FxRateStatus, RetirementPlan, RetirementSimulation,
} from '@/types/asset'

const navGroups = [
  {
    label: '总览与规划',
    items: [
      { label: '资产总览', value: 'overview' },
      { label: '财富总览', value: 'wealth' },
      { label: '财务健康', value: 'financehealth' },
      { label: '理财目标', value: 'goals' },
      { label: '资产再平衡', value: 'rebalance' },
    ],
  },
  {
    label: '账户与资产',
    items: [
      { label: '主体', value: 'subjects' },
      { label: '账户', value: 'accounts' },
      { label: '储值', value: 'stored' },
      { label: '续费', value: 'renewal' },
      { label: '固定资产', value: 'fixed' },
      { label: '退休', value: 'retirement' },
    ],
  },
  {
    label: '账务与预算',
    items: [
      { label: '流水', value: 'ledger' },
      { label: '凭证', value: 'journals' },
      { label: '预算与规则', value: 'budget' },
      { label: '账单', value: 'bills' },
      { label: '报表', value: 'report' },
      { label: '回收站', value: 'trash' },
    ],
  },
  {
    label: '保障与提醒',
    items: [
      { label: '保险', value: 'insurance' },
      { label: '提醒', value: 'reminders' },
    ],
  },
]
const validTabs = new Set(navGroups.flatMap((group) => group.items.map((item) => item.value)))
const embeddedTabs = ['wealth', 'financehealth', 'goals', 'rebalance']
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const can = (resource: string, action: string) => auth.hasPermission(resource, action)
const initialTab = typeof route.query.tab === 'string' && validTabs.has(route.query.tab) ? route.query.tab : 'overview'
const activeTab = ref(initialTab)
watch(
  () => route.query.tab,
  (value) => {
    if (typeof value === 'string' && validTabs.has(value) && value !== activeTab.value) activeTab.value = value
  },
)
function selectTab(value: string) {
  if (!validTabs.has(value)) return
  activeTab.value = value
  if (route.query.tab !== value) router.replace({ query: { ...route.query, tab: value } })
}
const loading = ref(false)
const saving = ref(false)
const overview = ref<AssetOverview | null>(null)
const accounts = ref<AssetAccount[]>([])
const items = ref<AssetItem[]>([])
const foodCards = ref<FoodStoredValue[]>([])
const categories = ref<AssetCategory[]>([])
const subjects = ref<AssetSubject[]>([])
const fxSyncing = ref(false)
const fxStatus = ref<FxRateStatus[]>([])
const ledger = ref<AssetLedger[]>([])
const ledgerTotal = ref(0)
const journals = ref<AssetJournal[]>([])
const journalTotal = ref(0)
const trash = ref<AssetTrashEntry[]>([])
const ledgerPage = ref(1)
const ledgerMonth = ref(new Date().toISOString().slice(0, 7))
const ledgerCategoryID = ref<number | null>(null)
const accountKeyword = ref('')
const itemKeyword = ref('')
const bill = ref<BillSummary | null>(null)
const trend = ref<ChartTrend | null>(null)
const plans = ref<RetirementPlan[]>([])
const sim = ref<RetirementSimulation | null>(null)

const accountTypeOptions = [
  { label: '银行卡', value: 'bank_card' }, { label: '信用卡', value: 'credit_card' },
  { label: '现金', value: 'cash' }, { label: '投资', value: 'investment' },
  { label: '储值', value: 'stored_value' }, { label: '其他', value: 'other' },
]
const liquidityOptions = [
  { label: '流动性', value: 'liquid' }, { label: '短期活钱', value: 'short_term' },
  { label: '长线投资', value: 'long_term' }, { label: '固定资产', value: 'fixed' },
  { label: '负债', value: 'liability' },
]
const currencyOptions = [{ label: 'CNY', value: 'CNY' }, { label: 'USD', value: 'USD' }]
const ownershipOptions = [
  { label: '自有', value: 'own' }, { label: '家庭共同', value: 'joint' },
  { label: '代管', value: 'managed' }, { label: '第三方', value: 'third_party' },
]
const shareScopeOptions = [
  { label: '私有', value: 'private' }, { label: '家庭可见', value: 'household' },
  { label: '自定义', value: 'custom' },
]
const subjectOptions = computed(() => [
  { label: '不归属主体', value: 0 },
  ...subjects.value.map((s) => ({ label: s.name, value: s.id })),
])
const linkedAccountOptions = computed(() => [
  { label: '不关联', value: 0 },
  ...accounts.value
    .filter((a) => a.id !== accountForm.id && a.name !== '期初余额科目' && a.account_type !== 'expense' && a.account_type !== 'revenue')
    .map((a) => ({ label: a.name, value: a.id })),
])
const itemTypeOptions = [
  { label: '储值', value: 'stored_value' }, { label: '续费', value: 'renewal' }, { label: '固定资产', value: 'fixed' },
]
const cycleOptions = [
  { label: '每月', value: 'monthly' }, { label: '每季', value: 'quarterly' },
  { label: '每年', value: 'yearly' }, { label: '一次', value: 'once' },
]
const entryOptions = [
  { label: '收入', value: 'income' }, { label: '支出', value: 'expense' },
  { label: '转账', value: 'transfer' }, { label: '调整', value: 'revalue' },
  { label: '费用', value: 'fee' }, { label: '利息', value: 'interest' },
]
const categoryOptions = computed(() => categories.value.map((c) => ({ label: `${c.name} (${c.kind})`, value: c.id })))
const renewalCategoryOptions = computed(() => categories.value.filter((c) => c.kind === 'renewal').map((c) => ({ label: c.name, value: c.id })))

const subjectDialog = ref(false)
const subjectForm = reactive<any>({ id: 0, name: '', subject_type: 'person', parent_id: 0, currency: 'CNY', include_in_stats: true, note: '' })
const subjectTypeOptions = [
  { label: '个人', value: 'person' }, { label: '家庭', value: 'family' }, { label: '组织', value: 'org' },
]
const subjectRoleOptions = [
  { label: '所有者', value: 'owner' }, { label: '编辑者', value: 'editor' }, { label: '只读', value: 'viewer' },
]
const subjectParentOptions = computed(() => [
  { label: '无父主体', value: 0 },
  ...subjects.value.filter((s) => s.id !== subjectForm.id).map((s) => ({ label: s.name, value: s.id })),
])
const memberDialog = ref(false)
const memberSubject = ref<AssetSubject | null>(null)
const members = ref<AssetSubjectMember[]>([])
const memberUsers = ref<UserInfo[]>([])
const memberForm = reactive({ user_id: 0, role: 'viewer' })
const memberUserOptions = computed(() =>
  memberUsers.value.map((u) => ({
    label: `#${u.id} ${u.username}${u.nickname && u.nickname !== u.username ? `（${u.nickname}）` : ''}`,
    value: u.id,
  })),
)

const accountDialog = ref(false)
const itemDialog = ref(false)
const ledgerDialog = ref(false)
const planDialog = ref(false)
const emptyAccountForm = {
  id: 0, name: '', account_type: 'bank_card', institution: '', currency: 'CNY', balance: 0,
  include_in_assets: true, liquidity_class: 'liquid', ia_account_id: '', subject_id: 0,
  ownership: 'own', include_in_stats: true, share_scope: 'private', linked_account_id: 0,
  bill_currency: 'CNY', note: '',
}
const accountForm = reactive<any>({ ...emptyAccountForm })
const iaAccounts = ref<{ id: string; name: string }[]>([])
const iaValuation = ref<AssetIAValuation | null>(null)
const iaValuationLoading = ref(false)
const reconciliation = ref<AssetReconciliation | null>(null)
const iaAccountOptions = computed(() => [
  { label: '不关联', value: '' },
  ...iaAccounts.value.map((a) => ({ label: a.name, value: a.id })),
])
const itemForm = reactive<any>({ id: 0, name: '', item_type: 'stored_value', category_id: null, currency: 'CNY', food_card_id: null, funding_type: '', funding_id: null, vendor: '', amount: 0, balance: 0, cycle: 'monthly', next_renew_at: '', expire_at: '', include_in_assets: true, note: '' })
const foodCardOptions = computed(() => foodCards.value.map((c) => ({
  label: `${c.card_name} · ${c.merchant_name || '未知店铺'} · ${c.currency} ${c.balance}`,
  value: c.id,
})))
const fundingOptions = computed(() => [
  ...accounts.value.filter((a) => a.account_type !== 'expense' && a.account_type !== 'revenue' && a.name !== '期初余额科目').map((a) => ({
    label: `${accountTypeLabel(a.account_type)} · ${a.name}`,
    value: `account:${a.id}`,
  })),
  ...items.value.filter((i) => i.item_type === 'stored_value').map((i) => ({
    label: `资产储值 · ${i.name}`,
    value: `asset_item:${i.id}`,
  })),
  ...foodCards.value.map((c) => ({
    label: `美食储值 · ${c.card_name} · ${c.merchant_name || ''}`,
    value: `food_card:${c.id}`,
  })),
])
const fundingKey = computed({
  get: () => itemForm.funding_type && itemForm.funding_id ? `${itemForm.funding_type}:${itemForm.funding_id}` : '',
  set: (v: string) => {
    if (!v) { itemForm.funding_type = ''; itemForm.funding_id = null; return }
    const [type, id] = v.split(':')
    itemForm.funding_type = type
    itemForm.funding_id = Number(id) || null
  },
})
const itemTxnDialog = ref(false)
const itemTxnTarget = ref<AssetItem | null>(null)
const itemTxnForm = reactive({ txn_type: 'recharge', amount: 0, note: '' })
const itemTxnOptions = [
  { label: '充值', value: 'recharge' },
  { label: '赠金', value: 'bonus' },
  { label: '消费', value: 'consume' },
  { label: '退款', value: 'refund' },
  { label: '退卡', value: 'withdraw' },
  { label: '调整', value: 'adjust' },
]
const ledgerForm = reactive<any>({ entry_type: 'expense', amount: 0, category_id: null, occurred_at: '', note: '' })
const planForm = reactive<any>({ id: 0, name: '基准方案', current_age: 30, retire_age: 60, net_worth: 1000000, monthly_expense: 8000, monthly_saving: 10000, expected_return: 0.05, inflation: 0.03, pension: 3000, scenario: 'base', note: '' })

async function loadAll() {
  loading.value = true
  try {
    const [ov, acc, it, cat, pl, subj] = await Promise.all([
      getAssetOverview(), listAssetAccounts(), listAssetItems(), listAssetCategories(),
      listRetirementPlans(), listAssetSubjects(),
    ])
    overview.value = ov.data
    accounts.value = acc.data || []
    items.value = it.data || []
    categories.value = cat.data || []
    plans.value = pl.data || []
    subjects.value = subj.data || []
    if (plans.value.length && !sim.value) void selectPlan(plans.value[0])
    void loadIAAccounts()
    void loadFoodCards()
    void loadReconciliation()
    void loadFxStatus()
    await Promise.all([loadLedger(), loadBill(), loadTrend(), loadJournals(), loadTrash()])
  } catch (e: any) {
    NKMessage.error(e.message || '加载资产失败')
  } finally {
    loading.value = false
  }
}

async function loadAccounts() {
  try { accounts.value = (await listAssetAccounts({ keyword: accountKeyword.value })).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function loadIAAccounts() {
  try {
    const res = await listIAAccounts({ page: 1, page_size: 100 })
    iaAccounts.value = (res.data?.items || []).map((a: any) => ({ id: a.id, name: a.name }))
  } catch {
    iaAccounts.value = []
  }
}
async function loadFoodCards() {
  try {
    foodCards.value = (await listStoredValues()).data || []
  } catch {
    foodCards.value = []
  }
}
async function loadReconciliation() {
  try { reconciliation.value = (await getAssetReconciliation()).data } catch { reconciliation.value = null }
}
async function loadFxStatus() {
  try { fxStatus.value = (await getFxRateStatus()).data || [] } catch { fxStatus.value = [] }
}
async function loadIAValuation(accountID: number) {
  if (!accountID) return
  iaValuationLoading.value = true
  try { iaValuation.value = (await getAssetAccountIAValuation(accountID)).data } catch (e: any) { NKMessage.error(e.message) }
  finally { iaValuationLoading.value = false }
}
function applyIAValuation() {
  if (!iaValuation.value || iaValuation.value.missing) return
  accountForm.balance = iaValuation.value.total_value
  NKMessage.success('已填入 ia 市值，保存后生效')
}
async function loadItems() {
  try { items.value = (await listAssetItems({ keyword: itemKeyword.value })).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function loadJournals() {
  try {
    const res = await listAssetJournals({ page: 1, page_size: 20 })
    journals.value = res.data?.items || []
    journalTotal.value = res.data?.total || 0
  } catch (e: any) { NKMessage.error(e.message) }
}
async function loadTrash() {
  try { trash.value = (await listAssetTrash()).data || [] } catch { trash.value = [] }
}
function journalTypeLabel(v: string) {
  const map: Record<string, string> = {
    income: '收入', expense: '支出', transfer: '转账', refund: '退款',
    revalue: '调整', fee: '费用', interest: '利息',
  }
  return map[v] || v
}
function journalPostings(j: AssetJournal) {
  return (j.postings || []).map((p) => `${p.amount} ${p.currency}`).join(' / ') || '-'
}
async function removeJournal(j: AssetJournal) {
  if (!confirm(`删除凭证 #${j.id}？将进入回收站保留 30 天。`)) return
  try { await deleteAssetJournal(j.id); await loadAll(); NKMessage.success('已移入回收站') } catch (e: any) { NKMessage.error(e.message) }
}
async function restoreTrash(t: AssetTrashEntry) {
  try { await restoreAssetJournal(t.id); await loadAll(); NKMessage.success('已恢复') } catch (e: any) { NKMessage.error(e.message) }
}
async function purgeTrash() {
  try {
    const res = await purgeAssetTrash()
    const n = res.data?.purged || 0
    await loadTrash()
    NKMessage.success(n ? `已清理 ${n} 条` : '没有过期条目')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function loadLedger() {
  try {
    const [year, month] = ledgerMonth.value.split('-').map(Number)
    const from = `${ledgerMonth.value}-01`
    const to = new Date(year, month, 0).toISOString().slice(0, 10)
    const res = await listAssetLedger({ page: ledgerPage.value, page_size: 20, from, to, category_id: ledgerCategoryID.value || undefined })
    ledger.value = res.data.items || []
    ledgerTotal.value = res.data.total || 0
  } catch (e: any) { NKMessage.error(e.message) }
}
function drillCategory(row: BillCategory) {
  if (!row.category_id) { NKMessage.warning('该分类无法钻取'); return }
  ledgerCategoryID.value = row.category_id
  ledgerPage.value = 1
  activeTab.value = 'ledger'
  void loadLedger()
}
function clearLedgerCategory() {
  ledgerCategoryID.value = null
  ledgerPage.value = 1
  void loadLedger()
}
async function exportLedger() {
  try {
    const [year, month] = ledgerMonth.value.split('-').map(Number)
    const from = `${ledgerMonth.value}-01`
    const to = new Date(year, month, 0).toISOString().slice(0, 10)
    const blob = await exportAssetLedger({ from, to, category_id: ledgerCategoryID.value || undefined })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `asset-ledger-${ledgerMonth.value}.csv`
    a.click()
    URL.revokeObjectURL(url)
    NKMessage.success('已导出当前月份流水')
  } catch (e: any) { NKMessage.error(e.message) }
}
function downloadSvg(svg: string, filename: string) {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
function exportRetirementChart() {
  const el = document.querySelector('.asset-svg') as SVGSVGElement | null
  if (!el) { NKMessage.warning('暂无可导出的曲线'); return }
  const clone = el.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', '600')
  clone.setAttribute('height', '180')
  clone.style.background = '#ffffff'
  downloadSvg(new XMLSerializer().serializeToString(clone), `retirement-${Date.now()}.svg`)
  NKMessage.success('已导出退休曲线 SVG')
}
function exportTrendChart() {
  const points = trend.value?.points || []
  if (!points.length) { NKMessage.warning('暂无趋势数据'); return }
  const width = 720
  const height = 260
  const padding = 36
  const max = Math.max(1, ...points.map((p) => Math.max(p.net_worth, p.expense)))
  const step = (width - padding * 2) / Math.max(1, points.length)
  const barWidth = Math.min(18, step * 0.28)
  const bars = points.map((p, i) => {
    const x = padding + i * step + step / 2
    const netH = ((height - padding * 2) * Math.max(0, p.net_worth)) / max
    const expH = ((height - padding * 2) * Math.max(0, p.expense)) / max
    return `<rect x="${x - barWidth - 2}" y="${height - padding - netH}" width="${barWidth}" height="${netH}" fill="#1677ff"/>` +
      `<rect x="${x + 2}" y="${height - padding - expH}" width="${barWidth}" height="${expH}" fill="#ff7a45"/>` +
      `<text x="${x}" y="${height - 10}" font-size="10" text-anchor="middle" fill="#8c8c8c">${p.period.slice(5)}</text>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect width="100%" height="100%" fill="#ffffff"/>` +
    `<text x="${padding}" y="20" font-size="12" fill="#262626">净资产（蓝） / 支出（橙）</text>` +
    `<line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="#e5e5e5"/>` +
    bars + `</svg>`
  downloadSvg(svg, `asset-trend-${Date.now()}.svg`)
  NKMessage.success('已导出趋势图 SVG')
}
async function loadBill() {
  try {
    const [year, month] = ledgerMonth.value.split('-').map(Number)
    bill.value = (await getMonthlyBill(year, month)).data
  } catch (e: any) { NKMessage.error(e.message) }
}
async function loadTrend() {
  try { trend.value = (await getChartTrend(12)).data } catch (e: any) { NKMessage.error(e.message) }
}

function subjectTypeLabel(v: string) {
  return subjectTypeOptions.find((o) => o.value === v)?.label || v
}
function subjectRoleLabel(v: string) {
  return subjectRoleOptions.find((o) => o.value === v)?.label || v
}
function subjectParentName(id?: number | null) {
  if (!id) return '-'
  return subjects.value.find((s) => s.id === id)?.name || `#${id}`
}
function openSubject(s?: AssetSubject) {
  Object.assign(subjectForm, s
    ? { id: s.id, name: s.name, subject_type: s.subject_type, parent_id: s.parent_id || 0, currency: s.currency, include_in_stats: s.include_in_stats, note: s.note }
    : { id: 0, name: '', subject_type: 'person', parent_id: 0, currency: 'CNY', include_in_stats: true, note: '' })
  subjectDialog.value = true
}
async function saveSubject() {
  if (!subjectForm.name?.trim()) { NKMessage.warning('主体名称不能为空'); return }
  saving.value = true
  try {
    const payload = { ...subjectForm, parent_id: subjectForm.parent_id || 0 }
    if (subjectForm.id) await updateAssetSubject(subjectForm.id, payload)
    else await createAssetSubject(payload)
    subjectDialog.value = false
    await loadAll()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
async function removeSubject(s: AssetSubject) {
  if (!confirm(`删除主体 ${s.name}？有子主体或账户时会拒绝。`)) return
  try { await deleteAssetSubject(s.id); await loadAll(); NKMessage.success('已删除') } catch (e: any) { NKMessage.error(e.message) }
}
async function openMembers(s: AssetSubject) {
  memberSubject.value = s
  memberForm.user_id = 0
  memberForm.role = 'viewer'
  memberDialog.value = true
  await Promise.all([loadMembers(s.id), loadMemberUsers()])
}
async function loadMemberUsers() {
  try {
    const res = await listUsers({ page: 1, page_size: 200 })
    memberUsers.value = res.data?.data || []
  } catch {
    memberUsers.value = []
  }
}
function memberLabel(m: AssetSubjectMember) {
  const name = m.username || ''
  const nick = m.nickname && m.nickname !== m.username ? `（${m.nickname}）` : ''
  return name ? `#${m.user_id} ${name}${nick}` : `#${m.user_id}`
}
async function loadMembers(subjectID: number) {
  try { members.value = (await listAssetSubjectMembers(subjectID)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function saveMember() {
  if (!memberSubject.value) return
  if (!memberForm.user_id) { NKMessage.warning('请选择用户'); return }
  try {
    await addAssetSubjectMember(memberSubject.value.id, { ...memberForm })
    await loadMembers(memberSubject.value.id)
    memberForm.user_id = 0
    NKMessage.success('已添加')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function removeMember(m: AssetSubjectMember) {
  if (!memberSubject.value) return
  try {
    await removeAssetSubjectMember(memberSubject.value.id, m.user_id)
    await loadMembers(memberSubject.value.id)
    NKMessage.success('已移除')
  } catch (e: any) { NKMessage.error(e.message) }
}

function openAccount(a?: AssetAccount) {
  iaValuation.value = null
  Object.assign(accountForm, a
    ? {
        ...emptyAccountForm, ...a,
        ia_account_id: a.ia_account_id || '',
        subject_id: a.subject_id || 0,
        linked_account_id: a.linked_account_id || 0,
        ownership: a.ownership || 'own',
        share_scope: a.share_scope || 'private',
        bill_currency: a.bill_currency || a.currency || 'CNY',
        include_in_stats: a.include_in_stats !== false,
      }
    : { ...emptyAccountForm })
  accountDialog.value = true
  if (a?.id && a.ia_account_id) void loadIAValuation(a.id)
}
async function saveAccount() {
  saving.value = true
  try {
    const payload = {
      ...accountForm,
      ia_account_id: accountForm.ia_account_id || null,
      subject_id: accountForm.subject_id || 0,
      linked_account_id: accountForm.linked_account_id || 0,
      bill_currency: accountForm.bill_currency || accountForm.currency || 'CNY',
    }
    if (accountForm.id) await updateAssetAccount(accountForm.id, payload)
    else await createAssetAccount(payload)
    accountDialog.value = false
    await loadAll()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
async function removeAccount(a: AssetAccount) {
  if (!confirm(`删除账户 ${a.name}？`)) return
  try { await deleteAssetAccount(a.id); await loadAll() } catch (e: any) { NKMessage.error(e.message) }
}

function openItem(i?: AssetItem, kind: 'stored_value' | 'renewal' | 'fixed' = 'stored_value') {
  Object.assign(itemForm, i ? {
    ...i,
    food_card_id: i.food_card_id ?? null,
    funding_type: i.funding_type || '',
    funding_id: i.funding_id ?? null,
    next_renew_at: i.next_renew_at ? String(i.next_renew_at).slice(0, 10) : '',
    expire_at: i.expire_at ? String(i.expire_at).slice(0, 10) : '',
    include_in_assets: i.include_in_assets !== false,
  } : {
    id: 0, name: '', item_type: kind, category_id: null, currency: 'CNY', food_card_id: null,
    funding_type: '', funding_id: null, vendor: '', amount: 0, balance: 0,
    cycle: kind === 'renewal' ? 'monthly' : '', next_renew_at: '', expire_at: '',
    include_in_assets: kind !== 'renewal', note: '',
  })
  itemDialog.value = true
}
function onFoodCardChange(cardID?: number | null) {
  if (!cardID) return
  const card = foodCards.value.find((c) => c.id === cardID)
  if (!card) return
  itemForm.name = card.card_name
  itemForm.vendor = card.merchant_name || ''
  itemForm.currency = card.currency || 'CNY'
  itemForm.amount = card.principal ?? 0
  itemForm.balance = card.balance ?? 0
}
async function saveItem() {
  const needsFunding = itemForm.item_type === 'renewal' || (itemForm.item_type === 'stored_value' && !itemForm.food_card_id)
  if (needsFunding && (!itemForm.funding_type || !itemForm.funding_id)) {
    NKMessage.warning('请选择付款来源')
    return
  }
  if (itemForm.item_type === 'renewal' && !itemForm.cycle) {
    NKMessage.warning('请选择续费周期')
    return
  }
  saving.value = true
  try {
    const payload: any = { ...itemForm }
    payload.cycle = itemForm.item_type === 'renewal' ? itemForm.cycle : ''
    payload.next_renew_at = itemForm.item_type === 'renewal' ? itemForm.next_renew_at : ''
    payload.include_in_assets = itemForm.item_type === 'renewal' ? false : !!itemForm.include_in_assets
    if (itemForm.item_type === 'fixed') {
      payload.funding_type = ''
      payload.funding_id = null
    }
    if (itemForm.food_card_id) {
      payload.item_type = 'stored_value'
      delete payload.balance
    }
    if (itemForm.id) await updateAssetItem(itemForm.id, payload)
    else await createAssetItem(payload)
    itemDialog.value = false
    await loadAll()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
function openItemTxn(i: AssetItem) {
  itemTxnTarget.value = i
  Object.assign(itemTxnForm, { txn_type: 'recharge', amount: 0, note: '' })
  itemTxnDialog.value = true
}
async function saveItemTxn() {
  if (!itemTxnTarget.value) return
  if (!itemTxnForm.amount) { NKMessage.warning('请输入金额'); return }
  saving.value = true
  try {
    await createAssetItemStoredValueTxn(itemTxnTarget.value.id, { ...itemTxnForm })
    itemTxnDialog.value = false
    await loadAll()
    NKMessage.success('已提交')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
async function removeItem(i: AssetItem) {
  if (!confirm(`删除条目 ${i.name}？`)) return
  try { await deleteAssetItem(i.id); await loadAll() } catch (e: any) { NKMessage.error(e.message) }
}

function openLedger() {
  Object.assign(ledgerForm, { entry_type: 'expense', amount: 0, category_id: null, occurred_at: `${ledgerMonth.value}-01 12:00:00`, note: '' })
  ledgerDialog.value = true
}
async function saveLedger() {
  saving.value = true
  try {
    await createAssetLedger(ledgerForm)
    ledgerDialog.value = false
    await loadAll()
    NKMessage.success('已记录')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
async function removeLedger(l: AssetLedger) {
  if (!confirm('删除这条流水？')) return
  try { await deleteAssetLedger(l.id); await loadAll() } catch (e: any) { NKMessage.error(e.message) }
}

function openPlan(p?: RetirementPlan) {
  Object.assign(planForm, p ? {
    id: p.id, name: p.name, current_age: p.current_age, retire_age: p.retire_age,
    net_worth: p.net_worth, monthly_expense: p.monthly_expense, monthly_saving: p.monthly_saving,
    expected_return: p.expected_return, inflation: p.inflation, pension: p.pension,
    scenario: p.scenario, note: p.note,
  } : {
    id: 0, name: '基准方案', current_age: 30, retire_age: 60, net_worth: 1000000,
    monthly_expense: 8000, monthly_saving: 10000, expected_return: 0.05, inflation: 0.03,
    pension: 3000, scenario: 'base', note: '',
  })
  planDialog.value = true
}
async function savePlan() {
  saving.value = true
  try {
    const res = planForm.id
      ? await updateRetirementPlan(planForm.id, planForm)
      : await createRetirementPlan(planForm)
    planDialog.value = false
    if (planForm.id) {
      plans.value = plans.value.map((p) => (p.id === res.data.id ? res.data : p))
    } else {
      plans.value = [res.data, ...plans.value]
    }
    await selectPlan(res.data)
    NKMessage.success('已保存并模拟')
  } catch (e: any) { NKMessage.error(e.message) } finally { saving.value = false }
}
async function selectPlan(p: RetirementPlan) {
  try { sim.value = (await simulateRetirementPlan(p.id)).data } catch (e: any) { NKMessage.error(e.message) }
}
async function removePlan(p: RetirementPlan) {
  if (!confirm(`删除方案 ${p.name}？`)) return
  try {
    await deleteRetirementPlan(p.id)
    plans.value = plans.value.filter((x) => x.id !== p.id)
    if (sim.value?.plan_id === p.id) {
      sim.value = null
      if (plans.value.length) void selectPlan(plans.value[0])
    }
  } catch (e: any) { NKMessage.error(e.message) }
}

async function snapshot() {
  try { await generateSnapshot(); NKMessage.success('快照已生成'); await loadTrend() } catch (e: any) { NKMessage.error(e.message) }
}

async function syncFx() {
  fxSyncing.value = true
  try {
    const res = await syncAssetFxRates()
    const count = res.data?.length || 0
    NKMessage.success(`已同步 ${count} 个币种汇率`)
    await Promise.all([loadFxStatus(), loadAll()])
  } catch (e: any) { NKMessage.error(e.message) } finally { fxSyncing.value = false }
}

const LIQUIDITY_COLORS: Record<string, string> = {
  liquid: '#1677ff', short_term: '#52c41a', long_term: '#fa8c16', fixed: '#722ed1', liability: '#cf1322',
}
const ACCOUNT_COLORS = ['#1677ff', '#52c41a', '#fa8c16', '#722ed1', '#13c2c2', '#eb2f96', '#cf1322']

function liquidityColor(v: string) { return LIQUIDITY_COLORS[v] || '#8c8c8c' }

const liquidityDonut = computed(() => {
  const rows = overview.value?.by_liquidity || []
  const total = rows.reduce((sum, r) => sum + Math.max(0, r.amount), 0)
  if (total <= 0) return 'conic-gradient(#f0f0f0 0 100%)'
  let start = 0
  const parts: string[] = []
  for (const row of rows) {
    const percent = (Math.max(0, row.amount) / total) * 100
    const end = start + percent
    parts.push(`${liquidityColor(row.class)} ${start}% ${end}%`)
    start = end
  }
  return `conic-gradient(${parts.join(',')})`
})

const accountStack = computed(() => {
  const rows = overview.value?.by_account_type || []
  const total = rows.reduce((sum, r) => sum + Math.max(0, r.amount), 0)
  return rows.map((row, i) => ({
    ...row,
    percent: total > 0 ? (Math.max(0, row.amount) / total) * 100 : 0,
    color: ACCOUNT_COLORS[i % ACCOUNT_COLORS.length],
  }))
})

const retirePoints = computed(() => {
  if (!sim.value?.curve?.length) return ''
  const curve = sim.value.curve
  const max = Math.max(...curve.map((p) => Math.max(0, p.assets)), 1)
  return curve.map((p, i) => `${(i / Math.max(1, curve.length - 1)) * 600},${180 - (Math.max(0, p.assets) / max) * 170}`).join(' ')
})

function money(v?: number | null) {
  if (v == null) return '-'
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(v)
}
function dateOnly(v?: string | null) { return v ? v.slice(0, 10) : '-' }
function dateTime(v?: string) { return v ? v.replace('T', ' ').slice(0, 16) : '-' }
function barWidth(value: number, max: number) { return `${Math.min(100, max > 0 ? (value / max) * 100 : 0)}%` }
function trendHeight(value: number) {
  const max = Math.max(...(trend.value?.points || []).map((p) => Math.max(p.net_worth, p.expense)), 1)
  return `${Math.max(2, (Math.max(0, value) / max) * 100)}%`
}
function liquidityLabel(v: string) { return ({ liquid: '流动性', short_term: '短期活钱', long_term: '长线投资', fixed: '固定资产', liability: '负债' } as Record<string, string>)[v] || v }
function accountTypeLabel(v: string) { return ({ bank_card: '银行卡', credit_card: '信用卡', cash: '现金', investment: '投资', stored_value: '储值', other: '其他', expense: '费用科目', revenue: '收入科目' } as Record<string, string>)[v] || v }
function itemTypeLabel(v: string) { return ({ stored_value: '储值', renewal: '续费', fixed: '固定资产' } as Record<string, string>)[v] || v }
function fundingLabel(i: AssetItem) {
  if (!i.funding_type || !i.funding_id) return ''
  if (i.funding_type === 'account') {
    const a = accounts.value.find((x) => x.id === i.funding_id)
    return a ? `${accountTypeLabel(a.account_type)} · ${a.name}` : `账户 #${i.funding_id}`
  }
  if (i.funding_type === 'asset_item') {
    const item = items.value.find((x) => x.id === i.funding_id)
    return item ? `资产储值 · ${item.name}` : `资产储值 #${i.funding_id}`
  }
  if (i.funding_type === 'food_card') {
    const card = foodCards.value.find((x) => x.id === i.funding_id)
    return card ? `美食储值 · ${card.card_name}` : `美食储值 #${i.funding_id}`
  }
  return ''
}
function foodCardSummary(i: AssetItem) {
  if (!i.food_card_id) return ''
  const card = foodCards.value.find((c) => c.id === i.food_card_id)
  if (!card) return ''
  return `本金 ${card.principal} · 赠金 ${card.bonus} · 初始 ${card.principal + card.bonus}`
}
function cycleLabel(v: string) { return ({ monthly: '每月', quarterly: '每季', yearly: '每年', once: '一次' } as Record<string, string>)[v] || v }
function entryLabel(v: string) { return ({ income: '收入', expense: '支出', transfer: '转账', revalue: '调整', fee: '费用', interest: '利息' } as Record<string, string>)[v] || v }
function categoryName(id?: number | null) { return categories.value.find((c) => c.id === id)?.name || '-' }

onMounted(loadAll)
// 将 Tab 需要的状态与操作集中提供给子组件，壳只保留弹窗与生命周期。
provide('assetTabState', reactive({
  overview, accounts, items, categories, subjects, fxStatus, ledger, ledgerTotal, ledgerPage, ledgerMonth,
  ledgerCategoryID, accountKeyword, itemKeyword, bill, trend, plans, sim, journals, journalTotal, trash,
  reconciliation, liquidityDonut, accountStack, retirePoints, categoryOptions,
  money, dateOnly, dateTime, liquidityColor, liquidityLabel, accountTypeLabel, itemTypeLabel,
  entryLabel, categoryName, barWidth, trendHeight, cycleLabel, fundingLabel, openItemTxn, foodCardSummary,
  loadAll, loadAccounts, loadItems, loadLedger, loadBill, loadTrend, loadJournals, loadTrash,
  exportLedger, exportTrendChart, exportRetirementChart, drillCategory, clearLedgerCategory,
  can,
  openAccount, removeAccount, openItem, removeItem, openLedger, removeLedger,
  openPlan, removePlan, selectPlan, openSubject, removeSubject, openMembers,
  removeJournal, restoreTrash, purgeTrash,
  journalTypeLabel, journalPostings, subjectTypeLabel, subjectParentName,
}))
</script>

<style lang="scss">
.asset-page { display: flex; flex-direction: column; gap: 16px; }
.asset-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.asset-title { margin: 0; font-size: $nk-font-size-xl; font-weight: $nk-font-weight-semibold; color: $nk-color-neutral-900; }
.asset-subtitle { margin-top: 4px; color: $nk-color-neutral-500; font-size: $nk-font-size-sm; }
.asset-actions { display: flex; gap: 8px; }
.asset-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.asset-stat { padding: 14px; }
.asset-stat__label { color: $nk-color-neutral-500; font-size: $nk-font-size-sm; }
.asset-stat__value { margin-top: 6px; font-size: 24px; font-weight: $nk-font-weight-bold; color: $nk-color-neutral-900; }
.asset-stat__value--primary { color: $nk-color-primary-600; }
.asset-stat__value--danger, .asset-danger { color: $nk-color-error; }
.asset-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.asset-grid--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.asset-grid--overview { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.asset-card { padding: 14px; }
.asset-card--wide { grid-column: 1 / -1; }
.asset-card__title { margin-bottom: 12px; font-weight: $nk-font-weight-semibold; color: $nk-color-neutral-800; }
.asset-card__title--row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.asset-donut-wrap { display: flex; gap: 18px; align-items: center; flex-wrap: wrap; }
.asset-donut { width: 132px; height: 132px; border-radius: 50%; position: relative; flex-shrink: 0; }
.asset-donut__hole { position: absolute; inset: 22px; border-radius: 50%; background: $nk-color-neutral-0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
.asset-donut__hole span { color: $nk-color-neutral-500; font-size: 11px; }
.asset-donut__hole strong { font-size: 16px; }
.asset-donut__legend { flex: 1; min-width: 150px; display: flex; flex-direction: column; gap: 6px; }
.asset-stack { display: flex; height: 16px; border-radius: 8px; overflow: hidden; background: $nk-color-neutral-100; margin-bottom: 10px; }
.asset-stack span { display: block; height: 100%; }
.asset-stack__legend { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; }
.asset-legend-row { display: flex; align-items: center; gap: 6px; font-size: 12px; }
.asset-legend-row i { width: 10px; height: 10px; border-radius: 2px; flex-shrink: 0; }
.asset-legend-row strong { margin-left: auto; }
.asset-bar-row { display: grid; grid-template-columns: 90px 1fr 100px; gap: 8px; align-items: center; margin: 8px 0; font-size: $nk-font-size-sm; }
.asset-bar-row__label { color: $nk-color-neutral-600; }
.asset-bar-row__value { text-align: right; }
.asset-bar { height: 8px; border-radius: 999px; background: $nk-color-neutral-100; overflow: hidden; }
.asset-bar span { display: block; height: 100%; border-radius: 999px; background: $nk-color-primary-500; }
.asset-bar span.asset-bar__danger { background: $nk-color-error; }
.asset-currency-row, .asset-list-row { display: flex; justify-content: space-between; gap: 8px; padding: 6px 0; border-bottom: 1px dashed $nk-color-neutral-100; font-size: $nk-font-size-sm; }
.asset-list-row--click { cursor: pointer; border-radius: 6px; padding-left: 6px; padding-right: 6px; }
.asset-list-row--click:hover { background: $nk-color-neutral-50; }
.asset-link { color: $nk-color-primary-600; cursor: pointer; margin-left: 6px; text-decoration: underline; }
.asset-warn { margin-top: 8px; color: $nk-color-warning; font-size: $nk-font-size-sm; }
.asset-trend { display: flex; align-items: flex-end; gap: 6px; height: 140px; padding-top: 8px; }
.asset-trend__item { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; justify-content: flex-end; }
.asset-trend__bars { display: flex; align-items: flex-end; gap: 2px; width: 100%; height: 110px; }
.asset-trend__bar { flex: 1; border-radius: 3px 3px 0 0; min-height: 2px; }
.asset-trend__bar--asset { background: $nk-color-primary-500; }
.asset-trend__bar--expense { background: #ffa39e; }
.asset-trend__label { font-size: 11px; color: $nk-color-neutral-500; }
.asset-legend { display: flex; gap: 12px; align-items: center; margin-top: 8px; color: $nk-color-neutral-500; font-size: $nk-font-size-sm; }
.asset-legend__asset, .asset-legend__expense { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; }
.asset-legend__asset { background: $nk-color-primary-500; }
.asset-legend__expense { background: #ffa39e; margin-left: 8px; }
.asset-toolbar { display: flex; gap: 8px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.asset-toolbar__spacer { flex: 1; }
.asset-table-wrap { overflow-x: auto; }
.asset-table { width: 100%; border-collapse: collapse; font-size: $nk-font-size-sm; }
.asset-table th, .asset-table td { padding: 10px 8px; border-bottom: 1px solid $nk-color-neutral-100; text-align: left; vertical-align: top; }
.asset-table th { color: $nk-color-neutral-500; font-weight: $nk-font-weight-medium; white-space: nowrap; }
.asset-muted { color: $nk-color-neutral-500; font-size: 12px; margin-top: 2px; }
.asset-ia-box { border: 1px dashed $nk-color-neutral-200; border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
.asset-ia-box__values { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12px; color: $nk-color-neutral-700; }
.asset-empty { text-align: center; padding: 30px 0; }
.asset-pagination { margin-top: 12px; display: flex; justify-content: flex-end; }
.asset-bill-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.asset-bill-stats > div { padding: 10px; border-radius: 8px; background: $nk-color-neutral-50; display: flex; flex-direction: column; gap: 4px; }
.asset-bill-stats span { color: $nk-color-neutral-500; font-size: 12px; }
.asset-bill-stats strong { font-size: 18px; }
.asset-bill-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.asset-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 12px 10px; }
.asset-form--triple { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.asset-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.asset-field__label { font-size: $nk-font-size-sm; font-weight: $nk-font-weight-medium; line-height: 1.4; color: $nk-color-neutral-700; }
.asset-field--full { grid-column: 1 / -1; }
.asset-inline-checks { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 20px; min-height: 38px; }
.asset-attachments { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 6px; padding: 10px; border: 1px dashed $nk-color-neutral-200; border-radius: 8px; }
.asset-attachment { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: $nk-color-neutral-700; }
.asset-inline { display: flex; align-items: center; gap: 8px; font-size: $nk-font-size-sm; color: $nk-color-neutral-600; }
.asset-bar__danger { background: $nk-color-error; }
.asset-check { display: flex; align-items: center; gap: 8px; min-height: 38px; font-size: $nk-font-size-sm; color: $nk-color-neutral-600; cursor: pointer; }
.asset-plan { display: flex; justify-content: space-between; gap: 8px; padding: 10px; border: 1px solid $nk-color-neutral-100; border-radius: 8px; margin-bottom: 8px; cursor: pointer; }
.asset-plan--active { border-color: $nk-color-primary-500; background: rgba(22, 119, 255, 0.04); }
.asset-plan__right { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
.asset-retire { display: flex; flex-direction: column; gap: 8px; }
.asset-svg { width: 100%; height: 180px; background: $nk-color-neutral-50; border-radius: 8px; }
@media (max-width: 1100px) {
  .asset-grid--3, .asset-grid--overview { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 900px) {
  .asset-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .asset-grid, .asset-grid--3, .asset-grid--overview, .asset-bill-grid { grid-template-columns: 1fr; }
  .asset-form, .asset-form--triple { grid-template-columns: 1fr; }
}
.asset-tab-shell { display: flex; gap: 16px; align-items: flex-start; }
.asset-tab-nav { width: 168px; flex-shrink: 0; display: flex; flex-direction: column; gap: 12px; padding: 10px; border: 1px solid $nk-color-neutral-200; border-radius: 12px; background: $nk-color-neutral-0; }
.asset-tab-group { display: flex; flex-direction: column; gap: 2px; }
.asset-tab-group__label { padding: 2px 8px; font-size: 11px; font-weight: 600; color: $nk-color-neutral-400; letter-spacing: .02em; }
.asset-tab-item { display: block; width: 100%; text-align: left; border: 0; background: transparent; padding: 7px 10px; border-radius: 8px; font-size: 13px; color: $nk-color-neutral-600; cursor: pointer; transition: all .15s; white-space: nowrap; }
.asset-tab-item:hover { background: $nk-color-neutral-50; color: $nk-color-neutral-900; }
.asset-tab-item--active { background: color-mix(in srgb, $nk-color-primary-500 10%, transparent); color: $nk-color-primary-600; font-weight: 600; }
.asset-tab-content { flex: 1; min-width: 0; }
@media (max-width: 480px) {
  .asset-form { gap: 8px; }
}
@media (max-width: 900px) {
  .asset-tab-shell { flex-direction: column; gap: 10px; }
  .asset-tab-nav { width: 100%; flex-direction: row; overflow-x: auto; gap: 12px; padding: 8px; box-sizing: border-box; }
  .asset-tab-group { min-width: max-content; }
  .asset-tab-item { width: auto; padding: 6px 9px; }
  .asset-tab-content { width: 100%; }
}
</style>
