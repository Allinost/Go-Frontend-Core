<template>
  <div class="goals-page">
    <div class="goals-header">
      <div>
        <h2 class="goals-title">理财目标</h2>
        <div class="goals-subtitle">目标金额 · 账户份额估值 · 三情景储蓄投影</div>
      </div>
      <div class="goals-actions">
        <NkButton size="sm" variant="ghost" :loading="loading" @click="loadGoals">刷新</NkButton>
        <NkButton v-if="can('goals', 'create')" size="sm" type="primary" @click="openCreate">新建目标</NkButton>
      </div>
    </div>

    <div class="goals-stats">
      <NkCard class="goals-stat">
        <div class="goals-stat__label">目标总数</div>
        <div class="goals-stat__value">{{ summary.goals }}</div>
        <div class="goals-stat__hint">进行中 {{ summary.active }} · 已达成 {{ summary.achieved }}</div>
      </NkCard>
      <NkCard class="goals-stat">
        <div class="goals-stat__label">目标总额（CNY）</div>
        <div class="goals-stat__value">{{ money(summary.total_target_amount) }}</div>
      </NkCard>
      <NkCard class="goals-stat">
        <div class="goals-stat__label">当前已配置价值</div>
        <div class="goals-stat__value goals-stat__value--primary">{{ money(summary.total_current_value) }}</div>
      </NkCard>
      <NkCard class="goals-stat">
        <div class="goals-stat__label">整体进度</div>
        <div class="goals-stat__value">{{ pct(summary.overall_progress_percent) }}</div>
        <div class="goals-progress goals-progress--sm">
          <span :style="{ width: clampPct(summary.overall_progress_percent) + '%' }" />
        </div>
      </NkCard>
    </div>

    <NkCard>
      <div class="goals-filters">
        <NkInput
          v-model="filters.keyword"
          size="sm"
          placeholder="搜索目标名称/描述"
          clearable
          style="width: min(240px, 100%)"
          @keyup.enter="handleSearch"
        />
        <NkSelect
          v-model="filters.status"
          :options="statusFilterOptions"
          size="sm"
          style="width: 150px"
          @change="handleSearch"
        />
        <NkButton size="sm" @click="handleSearch">搜索</NkButton>
        <NkButton size="sm" variant="ghost" @click="resetFilters">重置</NkButton>
      </div>

      <NkLoading v-if="loading" />
      <template v-else>
        <div class="goals-table-wrap">
          <table class="goals-table">
            <thead>
              <tr>
                <th>目标</th>
                <th>状态</th>
                <th class="text-right">目标金额</th>
                <th class="text-right">当前价值</th>
                <th>进度</th>
                <th class="text-right">剩余金额</th>
                <th>目标日期</th>
                <th class="text-right">关联账户</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="goals.length === 0">
                <td colspan="9" class="goals-empty"><NkEmpty description="暂无理财目标" /></td>
              </tr>
              <tr v-for="goal in goals" :key="goal.id">
                <td>
                  <div class="goals-name">{{ goal.name }}</div>
                  <div v-if="goal.description" class="goals-muted">{{ goal.description }}</div>
                  <div v-if="goal.warnings?.length" class="goals-warn-inline">⚠ {{ goal.warnings.join('；') }}</div>
                </td>
                <td><NkTag :type="statusTag(goal.status)">{{ statusLabel(goal.status) }}</NkTag></td>
                <td class="text-right">{{ money(goal.target_amount) }}</td>
                <td class="text-right">{{ money(goal.current_value) }}</td>
                <td class="goals-progress-cell">
                  <span>{{ pct(goal.progress_percent) }}</span>
                  <div class="goals-progress">
                    <span
                      :class="{ 'goals-progress__done': goal.progress_percent >= 100 }"
                      :style="{ width: clampPct(goal.progress_percent) + '%' }"
                    />
                  </div>
                </td>
                <td class="text-right">{{ money(goal.remaining_amount) }}</td>
                <td>
                  <div>{{ goal.target_date }}</div>
                  <div class="goals-muted">{{ goal.months_remaining }} 个月</div>
                </td>
                <td class="text-right">{{ goal.shares?.length || 0 }}</td>
                <td>
                  <div class="goals-row-actions">
                    <NkButton size="xs" @click="openDetail(goal)">详情 / 投影</NkButton>
                    <NkButton v-if="can('goals', 'update')" size="xs" variant="ghost" @click="openEdit(goal)">编辑</NkButton>
                    <NkButton v-if="can('goals', 'delete')" size="xs" variant="ghost" type="danger" @click="handleDelete(goal)">删除</NkButton>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <NkPagination
          v-if="total > pageSize"
          v-model="page"
          :total="total"
          :page-size="pageSize"
          @change="loadGoals"
        />
      </template>
    </NkCard>

    <!-- 新建/编辑目标 -->
    <NkDialog
      v-model:visible="formDialog"
      :title="goalForm.id ? '编辑理财目标' : '新建理财目标'"
      width="620px"
      :loading="saving"
      confirm-text="保存"
      @confirm="saveGoal"
    >
      <div class="goals-form">
        <div class="goals-field goals-field--full">
          <label class="goals-label">目标名称 *</label>
          <NkInput v-model="goalForm.name" placeholder="如：退休储备 / 购房首付" />
        </div>
        <div class="goals-field">
          <label class="goals-label">目标金额（CNY）*</label>
          <NkInput v-model.number="goalForm.target_amount" type="number" placeholder="0" />
        </div>
        <div class="goals-field">
          <label class="goals-label">目标日期 *</label>
          <NkInput v-model="goalForm.target_date" type="date" placeholder="YYYY-MM-DD" />
        </div>
        <div class="goals-field">
          <label class="goals-label">计划每月投入（CNY）</label>
          <NkInput v-model.number="goalForm.monthly_contribution" type="number" placeholder="0" />
        </div>
        <div class="goals-field">
          <label class="goals-label">目标类型</label>
          <NkInput v-model="goalForm.goal_type" placeholder="custom" />
        </div>
        <div class="goals-field">
          <label class="goals-label">保守情景年化（%）</label>
          <NkInput v-model.number="goalForm.conservativePct" type="number" placeholder="3" />
        </div>
        <div class="goals-field">
          <label class="goals-label">基准情景年化（%）</label>
          <NkInput v-model.number="goalForm.basePct" type="number" placeholder="5" />
        </div>
        <div class="goals-field">
          <label class="goals-label">乐观情景年化（%）</label>
          <NkInput v-model.number="goalForm.optimisticPct" type="number" placeholder="8" />
        </div>
        <div class="goals-field">
          <label class="goals-label">状态</label>
          <NkSelect v-model="goalForm.status" :options="statusOptions" />
        </div>
        <div class="goals-field">
          <label class="goals-label">关联财务主体</label>
          <NkSelect v-model="goalForm.subject_id" :options="subjectOptions" />
        </div>
        <div class="goals-field goals-field--full">
          <label class="goals-label">描述</label>
          <NkInput v-model="goalForm.description" placeholder="可选" />
        </div>
        <div class="goals-field goals-field--full">
          <label class="goals-label">备注</label>
          <NkTextarea v-model="goalForm.note" placeholder="可选" />
        </div>
        <div class="goals-field goals-field--full goals-hint">
          估值口径统一为 CNY；三情景年化需满足 保守 &lt;= 基准 &lt;= 乐观，取值范围 -50% 到 100%。
        </div>
      </div>
    </NkDialog>

    <!-- 目标详情与投影 -->
    <NkDialog
      v-model:visible="detailDialog"
      :title="detail ? `目标详情 · ${detail.name}` : '目标详情'"
      width="980px"
    >
      <NkLoading v-if="detailLoading" />
      <div v-else-if="detail" class="goals-detail">
        <div class="goals-detail__top">
          <div>
            <div class="goals-detail__name">
              {{ detail.name }}
              <NkTag :type="statusTag(detail.status)">{{ statusLabel(detail.status) }}</NkTag>
            </div>
            <div v-if="detail.description" class="goals-muted">{{ detail.description }}</div>
            <div v-if="detail.note" class="goals-muted">备注：{{ detail.note }}</div>
          </div>
          <div class="goals-detail__numbers">
            <div><span>目标金额</span><strong>{{ money(detail.target_amount) }}</strong></div>
            <div><span>当前价值</span><strong>{{ money(detail.current_value) }}</strong></div>
            <div><span>剩余金额</span><strong>{{ money(detail.remaining_amount) }}</strong></div>
            <div><span>目标日期</span><strong>{{ detail.target_date }}</strong><em>{{ detail.months_remaining }} 个月</em></div>
          </div>
        </div>

        <div class="goals-progress goals-progress--lg">
          <span
            :class="{ 'goals-progress__done': detail.progress_percent >= 100 }"
            :style="{ width: clampPct(detail.progress_percent) + '%' }"
          />
        </div>
        <div class="goals-detail__progress-label">当前进度 {{ pct(detail.progress_percent) }}</div>

        <div v-if="detail.warnings?.length" class="goals-warnings">
          <div v-for="(w, i) in detail.warnings" :key="i">⚠ {{ w }}</div>
        </div>

        <div class="goals-section">
          <div class="goals-section__title">账户份额与估值</div>
          <div class="goals-table-wrap">
            <table class="goals-table goals-table--compact">
              <thead>
                <tr>
                  <th>类型</th>
                  <th>账户</th>
                  <th class="text-right">账户价值（CNY）</th>
                  <th class="text-right">份额</th>
                  <th class="text-right">计入金额</th>
                  <th>提示</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!detail.share_breakdown?.length">
                  <td colspan="6" class="goals-empty">暂未关联账户份额</td>
                </tr>
                <tr v-for="b in detail.share_breakdown || []" :key="`${b.account_kind}-${b.account_id}`">
                  <td>{{ kindLabel(b.account_kind) }}</td>
                  <td>{{ b.account_name || b.account_id }} <span class="goals-muted">{{ b.currency }}</span></td>
                  <td class="text-right">{{ money(b.account_value_cny) }}</td>
                  <td class="text-right">{{ b.share_percent }}%</td>
                  <td class="text-right">{{ money(b.allocated_value) }}</td>
                  <td>
                    <span v-if="b.missing_rate || b.warning" class="goals-warn-inline">{{ b.warning || '缺少汇率' }}</span>
                    <span v-else class="goals-muted">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <template v-if="can('goals', 'update')">
            <div class="goals-share-editor">
              <div class="goals-share-editor__head">
                <span>编辑账户份额（同一账户跨目标合计不超过 100%）</span>
                <div class="goals-inline">
                  <NkButton size="xs" @click="addShareRow">添加账户</NkButton>
                  <NkButton size="xs" type="primary" :loading="savingShares" @click="saveShares">保存份额</NkButton>
                </div>
              </div>
              <div v-for="(row, index) in shareEdits" :key="index" class="goals-share-row">
                <NkSelect v-model="row.account_kind" :options="accountKindOptions" size="sm" style="width: 120px" />
                <NkSelect
                  v-model="row.account_id"
                  :options="accountOptionsFor(row.account_kind)"
                  size="sm"
                  filterable
                  placeholder="选择账户"
                  style="flex: 1; min-width: 200px"
                />
                <NkInput v-model.number="row.share_percent" type="number" size="sm" style="width: 110px" placeholder="份额 %" />
                <span class="goals-muted">%</span>
                <NkButton size="xs" variant="ghost" type="danger" @click="shareEdits.splice(index, 1)">移除</NkButton>
              </div>
              <div v-if="shareEdits.length === 0" class="goals-muted">暂无份额配置，点击「添加账户」选择资产账户或投资分析账户。</div>
            </div>
          </template>
        </div>

        <div v-if="detail.goal_type" class="goals-muted goals-detail__meta">
          类型：{{ detail.goal_type }} · 月投：{{ money(detail.monthly_contribution) }} · 情景年化：保守
          {{ ratePct(detail.conservative_return) }} / 基准 {{ ratePct(detail.base_return) }} / 乐观 {{ ratePct(detail.optimistic_return) }}
        </div>

        <div class="goals-section">
          <div class="goals-section__title goals-section__title--row">
            <span>储蓄投影</span>
            <div class="goals-inline">
              <NkInput v-model="projectionAsOf" type="date" size="sm" placeholder="估值日" style="width: 150px" />
              <NkInput v-model.number="projectionMonths" type="number" size="sm" placeholder="月数(可选)" style="width: 120px" />
              <NkButton size="sm" :loading="projectionLoading" @click="loadProjection">重新计算</NkButton>
              <NkButton size="sm" :loading="exporting" @click="handleExportCsv">导出 CSV</NkButton>
            </div>
          </div>

          <NkLoading v-if="projectionLoading" />
          <template v-else-if="projection">
            <div v-if="projection.warnings?.length" class="goals-warnings">
              <div v-for="(w, i) in projection.warnings" :key="i">⚠ {{ w }}</div>
            </div>

            <div class="goals-projection-meta">
              <div>
                <span>估值日</span>
                <strong>{{ projection.as_of }}</strong>
              </div>
              <div>
                <span>投影月数</span>
                <strong>{{ projection.horizon_months }} 个月</strong>
              </div>
              <div>
                <span>基准情景所需每月投入</span>
                <strong class="goals-primary">{{ money(projection.required_monthly_contribution) }}</strong>
              </div>
              <div>
                <span>当前月投入</span>
                <strong>{{ money(detail.monthly_contribution) }}</strong>
              </div>
            </div>

            <div class="goals-scenarios">
              <div v-for="s in projection.scenarios" :key="s.name" class="goals-scenario" :class="`goals-scenario--${s.name}`">
                <div class="goals-scenario__head">
                  <span>{{ scenarioLabel(s.name) }}</span>
                  <NkTag :type="s.on_track ? 'success' : 'warning'">{{ s.on_track ? '可达成' : '有缺口' }}</NkTag>
                </div>
                <div class="goals-scenario__value">{{ money(s.future_value) }}</div>
                <div class="goals-scenario__row"><span>年化收益率</span><span>{{ ratePct(s.annual_return) }}</span></div>
                <div class="goals-scenario__row">
                  <span>相对目标缺口</span>
                  <span :class="s.gap > 0 ? 'goals-danger' : 'goals-success'">{{ money(s.gap) }}</span>
                </div>
                <div class="goals-scenario__row">
                  <span>达成日期</span>
                  <span>{{ s.target_reached_date || (s.on_track ? '投影内' : '投影期内未达成') }}</span>
                </div>
              </div>
            </div>

            <div v-if="chart" class="goals-chart">
              <svg viewBox="0 0 760 240" preserveAspectRatio="none" role="img" aria-label="三情景储蓄投影曲线">
                <line x1="44" y1="212" x2="736" y2="212" class="goals-chart__axis" />
                <line x1="44" y1="16" x2="44" y2="212" class="goals-chart__axis" />
                <line x1="44" :y1="chart.targetY" x2="736" :y2="chart.targetY" class="goals-chart__target" />
                <polyline :points="chart.conservative" class="goals-chart__line goals-chart__line--conservative" />
                <polyline :points="chart.base" class="goals-chart__line goals-chart__line--base" />
                <polyline :points="chart.optimistic" class="goals-chart__line goals-chart__line--optimistic" />
              </svg>
              <div class="goals-chart__legend">
                <span><i class="goals-dot goals-dot--conservative" /> 保守（虚线）</span>
                <span><i class="goals-dot goals-dot--base" /> 基准</span>
                <span><i class="goals-dot goals-dot--optimistic" /> 乐观</span>
                <span><i class="goals-dot goals-dot--target" /> 目标金额 {{ money(projection.target_amount) }}</span>
              </div>
            </div>

            <div class="goals-milestones">
              <div v-for="m in projection.milestones" :key="m.percent" class="goals-milestone" :class="{ 'goals-milestone--done': m.achieved }">
                <div class="goals-milestone__label">{{ m.label }} · {{ money(m.target_value) }}</div>
                <div class="goals-milestone__status">
                  {{ m.achieved ? '已达成' : m.projected_date ? `预计 ${m.projected_date}（${m.months_from_now} 个月）` : '投影期内未达成' }}
                </div>
              </div>
            </div>

            <div class="goals-curve-wrap">
              <table class="goals-table goals-table--compact">
                <thead>
                  <tr>
                    <th>月份</th>
                    <th>日期</th>
                    <th class="text-right">保守</th>
                    <th class="text-right">基准</th>
                    <th class="text-right">乐观</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in projection.curve" :key="p.month">
                    <td>{{ p.month }}</td>
                    <td>{{ p.date }}</td>
                    <td class="text-right">{{ money(p.conservative) }}</td>
                    <td class="text-right">{{ money(p.base) }}</td>
                    <td class="text-right">{{ money(p.optimistic) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
          <NkEmpty v-else description="暂无投影数据" />
        </div>
      </div>
      <template #footer>
        <NkButton variant="outline" @click="detailDialog = false">关闭</NkButton>
      </template>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import { useAuthStore } from '@/stores/auth'
import {
  createGoal,
  deleteGoal,
  exportGoalProjectionCsv,
  getGoal,
  getGoalProjection,
  listGoals,
  replaceGoalShares,
  updateGoal,
} from '@/api/goals'
import { listAssetAccounts } from '@/api/asset'
import { listAssetSubjects } from '@/api/asset'
import { listAccounts as listIAAccounts } from '@/api/ia'
import type {
  CreateGoalReq,
  GoalShareItem,
  GoalProjection,
  GoalSummary,
  GoalView,
  ProjectionPoint,
} from '@/types/goals'
import type { AssetAccount, AssetSubject } from '@/types/asset'
import type { Account as IAAccount } from '@/types/ia'

const auth = useAuthStore()
const can = (resource: string, action: string) => auth.hasPermission(resource, action)

const loading = ref(false)
const saving = ref(false)
const goals = ref<GoalView[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 12
const summary = ref<GoalSummary>({
  goals: 0,
  active: 0,
  achieved: 0,
  total_target_amount: 0,
  total_current_value: 0,
  overall_progress_percent: 0,
})

const filters = reactive({ keyword: '', status: '' })

const statusFilterOptions = [
  { label: '全部状态', value: '' },
  { label: '进行中', value: 'active' },
  { label: '已暂停', value: 'paused' },
  { label: '已归档', value: 'archived' },
]
const statusOptions = statusFilterOptions.slice(1)
const statusMap: Record<string, string> = { active: '进行中', paused: '已暂停', archived: '已归档' }
const statusTagMap: Record<string, any> = { active: 'success', paused: 'warning', archived: 'info' }
const kindMap: Record<string, string> = { asset: '资产账户', ia: '投资账户' }
const scenarioMap: Record<string, string> = { conservative: '保守情景', base: '基准情景', optimistic: '乐观情景' }

function statusLabel(status: string) {
  return statusMap[status] || status
}
function statusTag(status: string) {
  return statusTagMap[status] || 'info'
}
function kindLabel(kind: string) {
  return kindMap[kind] || kind
}
function scenarioLabel(name: string) {
  return scenarioMap[name] || name
}
function money(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return `¥${Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
function pct(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '0.00%'
  return `${Number(value).toFixed(2)}%`
}
function ratePct(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return `${(Number(value) * 100).toFixed(2)}%`
}
function clampPct(value?: number | null) {
  const n = Number(value || 0)
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.min(100, n))
}

// ==================== 列表 ====================
async function loadGoals() {
  loading.value = true
  try {
    const res = await listGoals({
      page: page.value,
      page_size: pageSize,
      keyword: filters.keyword.trim() || undefined,
      status: filters.status || undefined,
    })
    goals.value = res.data?.items || []
    total.value = res.data?.total || 0
    summary.value = res.data?.summary || {
      goals: 0, active: 0, achieved: 0, total_target_amount: 0,
      total_current_value: 0, overall_progress_percent: 0,
    }
  } catch (e: any) {
    goals.value = []
    total.value = 0
    NKMessage.error(e?.message || '加载理财目标失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  loadGoals()
}

function resetFilters() {
  filters.keyword = ''
  filters.status = ''
  page.value = 1
  loadGoals()
}

// ==================== 新建/编辑 ====================
interface GoalFormState {
  id: number
  name: string
  description: string
  goal_type: string
  target_amount: number
  target_date: string
  monthly_contribution: number
  conservativePct: number
  basePct: number
  optimisticPct: number
  status: string
  note: string
  subject_id: number
}

const formDialog = ref(false)
const subjects = ref<AssetSubject[]>([])
const subjectOptions = computed(() => [
  { label: '不关联主体', value: 0 },
  ...subjects.value.map((s) => ({ label: s.name, value: s.id })),
])

function defaultTargetDate() {
  const d = new Date()
  d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().slice(0, 10)
}

const goalForm = reactive<GoalFormState>({
  id: 0,
  name: '',
  description: '',
  goal_type: 'custom',
  target_amount: 0,
  target_date: defaultTargetDate(),
  monthly_contribution: 0,
  conservativePct: 3,
  basePct: 5,
  optimisticPct: 8,
  status: 'active',
  note: '',
  subject_id: 0,
})

function resetGoalForm() {
  Object.assign(goalForm, {
    id: 0,
    name: '',
    description: '',
    goal_type: 'custom',
    target_amount: 0,
    target_date: defaultTargetDate(),
    monthly_contribution: 0,
    conservativePct: 3,
    basePct: 5,
    optimisticPct: 8,
    status: 'active',
    note: '',
    subject_id: 0,
  })
}

function openCreate() {
  resetGoalForm()
  formDialog.value = true
}

function openEdit(goal: GoalView) {
  Object.assign(goalForm, {
    id: goal.id,
    name: goal.name,
    description: goal.description || '',
    goal_type: goal.goal_type || 'custom',
    target_amount: goal.target_amount,
    target_date: goal.target_date,
    monthly_contribution: goal.monthly_contribution || 0,
    conservativePct: Number((Number(goal.conservative_return || 0) * 100).toFixed(4)),
    basePct: Number((Number(goal.base_return || 0) * 100).toFixed(4)),
    optimisticPct: Number((Number(goal.optimistic_return || 0) * 100).toFixed(4)),
    status: goal.status || 'active',
    note: goal.note || '',
    subject_id: goal.subject_id || 0,
  })
  formDialog.value = true
}

async function saveGoal() {
  if (!goalForm.name.trim()) {
    NKMessage.error('请填写目标名称')
    return
  }
  if (!(Number(goalForm.target_amount) > 0)) {
    NKMessage.error('目标金额必须大于 0')
    return
  }
  if (!goalForm.target_date) {
    NKMessage.error('请选择目标日期')
    return
  }
  const conservative = Number(goalForm.conservativePct || 0) / 100
  const base = Number(goalForm.basePct || 0) / 100
  const optimistic = Number(goalForm.optimisticPct || 0) / 100
  if (!(conservative <= base && base <= optimistic)) {
    NKMessage.error('三情景年化需满足 保守 <= 基准 <= 乐观')
    return
  }
  const payload: CreateGoalReq = {
    name: goalForm.name.trim(),
    description: goalForm.description.trim(),
    goal_type: goalForm.goal_type.trim() || 'custom',
    target_amount: Number(goalForm.target_amount),
    target_date: goalForm.target_date,
    currency: 'CNY',
    monthly_contribution: Number(goalForm.monthly_contribution || 0),
    conservative_return: conservative,
    base_return: base,
    optimistic_return: optimistic,
    status: goalForm.status,
    note: goalForm.note.trim(),
    subject_id: goalForm.subject_id > 0 ? goalForm.subject_id : 0,
  }
  saving.value = true
  try {
    if (goalForm.id) {
      const res = await updateGoal(goalForm.id, payload)
      NKMessage.success('目标已更新')
      formDialog.value = false
      if (detail.value?.id === goalForm.id) {
        detail.value = res.data
        loadProjection()
      }
    } else {
      await createGoal(payload)
      NKMessage.success('目标已创建')
      formDialog.value = false
    }
    await loadGoals()
  } catch (e: any) {
    NKMessage.error(e?.message || '保存目标失败')
  } finally {
    saving.value = false
  }
}

async function handleDelete(goal: GoalView) {
  if (!window.confirm(`确定删除理财目标「${goal.name}」？`)) return
  try {
    await deleteGoal(goal.id)
    NKMessage.success('目标已删除')
    if (detailDialog.value && detail.value?.id === goal.id) {
      detailDialog.value = false
      detail.value = null
    }
    await loadGoals()
  } catch (e: any) {
    NKMessage.error(e?.message || '删除目标失败')
  }
}

// ==================== 详情 / 份额 ====================
const detailDialog = ref(false)
const detailLoading = ref(false)
const detail = ref<GoalView | null>(null)
const shareEdits = ref<GoalShareItem[]>([])
const savingShares = ref(false)
const assetAccounts = ref<AssetAccount[]>([])
const iaAccounts = ref<IAAccount[]>([])

const accountKindOptions = [
  { label: '资产账户', value: 'asset' },
  { label: '投资账户', value: 'ia' },
]

const assetAccountOptions = computed(() =>
  assetAccounts.value.map((a) => ({
    label: `${a.name}${a.currency ? `（${a.currency}）` : ''}`,
    value: String(a.id),
  })),
)
const iaAccountOptions = computed(() =>
  iaAccounts.value.map((a) => ({
    label: `${a.name}${a.currency ? `（${a.currency}）` : ''}`,
    value: a.id,
  })),
)

function accountOptionsFor(kind: string) {
  return kind === 'ia' ? iaAccountOptions.value : assetAccountOptions.value
}

async function loadReferenceAccounts() {
  try {
    const [assetRes, iaRes] = await Promise.all([
      listAssetAccounts().catch(() => null),
      listIAAccounts({ page: 1, page_size: 100 }).catch(() => null),
      listAssetSubjects().then((res) => { subjects.value = res.data || [] }).catch(() => null),
    ])
    if (assetRes?.data) assetAccounts.value = assetRes.data
    if (iaRes?.data?.items) iaAccounts.value = iaRes.data.items
  } catch {
    // 参考数据加载失败不影响目标列表与详情主流程
  }
}

async function openDetail(goal: GoalView) {
  detail.value = goal
  detailDialog.value = true
  await Promise.all([loadDetail(goal.id), loadProjection()])
  if (!assetAccounts.value.length && !iaAccounts.value.length) {
    loadReferenceAccounts()
  }
}

async function loadDetail(id = detail.value?.id) {
  if (!id) return
  detailLoading.value = true
  try {
    const res = await getGoal(id)
    detail.value = res.data
    shareEdits.value = (res.data?.shares || []).map((s) => ({
      account_kind: s.account_kind,
      account_id: s.account_id,
      share_percent: s.share_percent,
    }))
  } catch (e: any) {
    NKMessage.error(e?.message || '加载目标详情失败')
  } finally {
    detailLoading.value = false
  }
}

function addShareRow() {
  shareEdits.value.push({ account_kind: 'asset', account_id: '', share_percent: 100 })
}

async function saveShares() {
  if (!detail.value) return
  const items: GoalShareItem[] = []
  for (const row of shareEdits.value) {
    if (!row.account_id) {
      NKMessage.error('请为每一行份额选择账户')
      return
    }
    const percent = Number(row.share_percent)
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      NKMessage.error('份额百分比需在 0 到 100 之间')
      return
    }
    items.push({ account_kind: row.account_kind, account_id: row.account_id, share_percent: percent })
  }
  savingShares.value = true
  try {
    const res = await replaceGoalShares(detail.value.id, { items })
    detail.value = res.data
    shareEdits.value = (res.data?.shares || []).map((s) => ({
      account_kind: s.account_kind,
      account_id: s.account_id,
      share_percent: s.share_percent,
    }))
    NKMessage.success('账户份额已保存')
    await Promise.all([loadGoals(), loadProjection()])
  } catch (e: any) {
    NKMessage.error(e?.message || '保存份额失败')
  } finally {
    savingShares.value = false
  }
}

// ==================== 投影 ====================
const projection = ref<GoalProjection | null>(null)
const projectionLoading = ref(false)
const projectionAsOf = ref('')
const projectionMonths = ref<number>(0)
const exporting = ref(false)

function projectionParams() {
  const params: { as_of?: string; months?: number } = {}
  if (projectionAsOf.value) params.as_of = projectionAsOf.value
  if (Number(projectionMonths.value) > 0) params.months = Number(projectionMonths.value)
  return params
}

async function loadProjection() {
  if (!detail.value) return
  projectionLoading.value = true
  try {
    const res = await getGoalProjection(detail.value.id, projectionParams())
    projection.value = res.data
  } catch (e: any) {
    projection.value = null
    NKMessage.error(e?.message || '加载投影失败')
  } finally {
    projectionLoading.value = false
  }
}

const chart = computed(() => {
  const curve = projection.value?.curve || []
  if (curve.length < 2) return null
  const width = 760
  const height = 240
  const left = 44
  const right = 736
  const top = 16
  const bottom = 212
  const maxVal = Math.max(
    projection.value?.target_amount || 0,
    ...curve.map((p) => Math.max(p.conservative, p.base, p.optimistic, 0)),
    1,
  )
  const x = (index: number) => left + (index / (curve.length - 1)) * (right - left)
  const y = (value: number) => bottom - (Math.max(value, 0) / maxVal) * (bottom - top)
  const points = (key: keyof Pick<ProjectionPoint, 'conservative' | 'base' | 'optimistic'>) =>
    curve.map((p, index) => `${x(index).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ')
  return {
    conservative: points('conservative'),
    base: points('base'),
    optimistic: points('optimistic'),
    targetY: y(projection.value?.target_amount || 0).toFixed(1),
  }
})

async function handleExportCsv() {
  if (!detail.value) return
  exporting.value = true
  try {
    const blob = await exportGoalProjectionCsv(detail.value.id, projectionParams())
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `goal-${detail.value.id}-projection.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    NKMessage.success('已导出投影 CSV')
  } catch (e: any) {
    NKMessage.error(e?.message || '导出失败')
  } finally {
    exporting.value = false
  }
}

onMounted(() => {
  loadGoals()
  loadReferenceAccounts()
})
</script>

<style lang="scss" scoped>
.goals-page {
  padding: $nk-spacing-lg;
}
.goals-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-lg;
}
.goals-title {
  margin: 0;
  font-size: $nk-font-size-xl;
  font-weight: $nk-font-weight-semibold;
  color: $nk-color-neutral-900;
}
.goals-subtitle {
  margin-top: 4px;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-500;
}
.goals-actions {
  display: flex;
  gap: $nk-spacing-sm;
  flex-shrink: 0;
}
.goals-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-lg;
}
.goals-stat {
  &__label {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }
  &__value {
    margin-top: 6px;
    font-size: 22px;
    font-weight: 700;
    color: $nk-color-neutral-900;
    &--primary { color: $nk-color-primary-600; }
  }
  &__hint {
    margin-top: 4px;
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-400;
  }
}
.goals-filters {
  display: flex;
  flex-wrap: wrap;
  gap: $nk-spacing-sm;
  align-items: center;
  margin-bottom: $nk-spacing-md;
}
.goals-table-wrap {
  overflow-x: auto;
}
.goals-table {
  width: 100%;
  border-collapse: collapse;
  th, td {
    padding: $nk-spacing-sm $nk-spacing-md;
    border-bottom: 1px solid $nk-color-neutral-100;
    text-align: left;
    vertical-align: middle;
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
.goals-empty {
  text-align: center !important;
  color: $nk-color-neutral-400 !important;
  padding: $nk-spacing-lg !important;
  white-space: normal !important;
}
.goals-name {
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-900;
  white-space: normal;
  min-width: 140px;
}
.goals-muted {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
  white-space: normal;
}
.goals-warn-inline {
  font-size: $nk-font-size-xs;
  color: $nk-color-warning;
  white-space: normal;
}
.goals-row-actions {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.goals-progress-cell {
  min-width: 130px;
}
.goals-progress {
  height: 6px;
  margin-top: 4px;
  border-radius: 999px;
  background: $nk-color-neutral-100;
  overflow: hidden;
  span {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: $nk-color-primary-500;
    transition: width 0.2s;
  }
  &__done { background: $nk-color-success !important; }
  &--sm { margin-top: 8px; }
  &--lg { height: 10px; margin-top: $nk-spacing-sm; }
}
.goals-form {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: $nk-spacing-md;
}
.goals-field {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-xs;
  min-width: 0;
  &--full { grid-column: 1 / -1; }
}
.goals-label {
  font-size: $nk-font-size-sm;
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-600;
}
.goals-hint {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-400;
}
.goals-detail {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-md;
  max-height: 70vh;
  overflow-y: auto;
  padding-right: 4px;
}
.goals-detail__top {
  display: flex;
  justify-content: space-between;
  gap: $nk-spacing-lg;
  flex-wrap: wrap;
}
.goals-detail__name {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  font-size: $nk-font-size-lg;
  font-weight: 600;
  color: $nk-color-neutral-900;
}
.goals-detail__numbers {
  display: grid;
  grid-template-columns: repeat(4, minmax(110px, 1fr));
  gap: $nk-spacing-md;
  > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
    span { font-size: $nk-font-size-xs; color: $nk-color-neutral-500; }
    strong { font-size: $nk-font-size-base; color: $nk-color-neutral-900; }
    em { font-style: normal; font-size: $nk-font-size-xs; color: $nk-color-neutral-400; }
  }
}
.goals-detail__progress-label,
.goals-detail__meta {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
}
.goals-warnings {
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: color-mix(in srgb, $nk-color-warning 12%, transparent);
  color: $nk-color-warning;
  font-size: $nk-font-size-sm;
  line-height: 1.6;
  white-space: normal;
}
.goals-section {
  padding-top: $nk-spacing-sm;
  border-top: 1px solid $nk-color-neutral-100;
}
.goals-section__title {
  font-size: $nk-font-size-base;
  font-weight: 600;
  color: $nk-color-neutral-900;
  margin-bottom: $nk-spacing-sm;
  &--row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }
}
.goals-inline {
  display: flex;
  align-items: center;
  gap: $nk-spacing-xs;
  flex-wrap: wrap;
}
.goals-share-editor {
  margin-top: $nk-spacing-md;
  padding: $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
}
.goals-share-editor__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
  margin-bottom: $nk-spacing-sm;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-600;
}
.goals-share-row {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  margin-bottom: $nk-spacing-sm;
  flex-wrap: wrap;
}
.goals-projection-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
  > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 10px 12px;
    border-radius: $nk-radius-md;
    background: $nk-color-neutral-50;
    span { font-size: $nk-font-size-xs; color: $nk-color-neutral-500; }
    strong { font-size: $nk-font-size-base; color: $nk-color-neutral-900; }
  }
}
.goals-primary { color: $nk-color-primary-600 !important; }
.goals-scenarios {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
}
.goals-scenario {
  padding: $nk-spacing-md;
  border: 1px solid $nk-color-neutral-200;
  border-radius: $nk-radius-lg;
  background: $nk-color-neutral-0;
  &--conservative { border-top: 3px solid #64748b; }
  &--base { border-top: 3px solid $nk-color-primary-500; }
  &--optimistic { border-top: 3px solid $nk-color-success; }
  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $nk-spacing-xs;
    font-size: $nk-font-size-sm;
    font-weight: 600;
    color: $nk-color-neutral-800;
  }
  &__value {
    margin: 8px 0;
    font-size: 20px;
    font-weight: 700;
    color: $nk-color-neutral-900;
  }
  &__row {
    display: flex;
    justify-content: space-between;
    gap: $nk-spacing-sm;
    padding: 4px 0;
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-500;
    span:last-child { color: $nk-color-neutral-800; }
  }
}
.goals-success { color: $nk-color-success !important; }
.goals-danger { color: $nk-color-error !important; }
.goals-chart {
  margin-bottom: $nk-spacing-md;
  svg {
    width: 100%;
    height: 240px;
    border-radius: $nk-radius-md;
    background: $nk-color-neutral-50;
  }
  &__axis { stroke: $nk-color-neutral-300; stroke-width: 1; }
  &__target { stroke: $nk-color-neutral-500; stroke-width: 1.2; stroke-dasharray: 6 4; }
  &__line {
    fill: none;
    stroke-width: 2.2;
    stroke-linejoin: round;
    stroke-linecap: round;
    &--conservative { stroke: #64748b; stroke-dasharray: 5 4; }
    &--base { stroke: $nk-color-primary-500; }
    &--optimistic { stroke: $nk-color-success; }
  }
  &__legend {
    display: flex;
    gap: $nk-spacing-md;
    flex-wrap: wrap;
    margin-top: 6px;
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-500;
  }
}
.goals-dot {
  display: inline-block;
  width: 10px;
  height: 3px;
  margin-right: 4px;
  vertical-align: middle;
  border-radius: 2px;
  &--conservative { background: #64748b; }
  &--base { background: $nk-color-primary-500; }
  &--optimistic { background: $nk-color-success; }
  &--target { background: $nk-color-neutral-500; }
}
.goals-milestones {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: $nk-spacing-sm;
  margin-bottom: $nk-spacing-md;
}
.goals-milestone {
  padding: 10px 12px;
  border: 1px solid $nk-color-neutral-200;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-0;
  &--done {
    border-color: color-mix(in srgb, $nk-color-success 45%, transparent);
    background: color-mix(in srgb, $nk-color-success 8%, transparent);
  }
  &__label {
    font-size: $nk-font-size-sm;
    font-weight: 600;
    color: $nk-color-neutral-800;
  }
  &__status {
    margin-top: 3px;
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-500;
  }
}
.goals-curve-wrap {
  max-height: 260px;
  overflow: auto;
  border: 1px solid $nk-color-neutral-100;
  border-radius: $nk-radius-md;
}
@media (max-width: 900px) {
  .goals-scenarios { grid-template-columns: 1fr; }
  .goals-milestones { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .goals-detail__numbers { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .goals-form { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
  .goals-page { padding: $nk-spacing-md; }
  .goals-header { flex-direction: column; }
  .goals-form { grid-template-columns: 1fr; }
  .goals-milestones { grid-template-columns: 1fr; }
  .goals-detail__numbers { grid-template-columns: 1fr 1fr; }
  .goals-chart svg { height: 180px; }
}
</style>
