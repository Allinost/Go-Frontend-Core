<template>
  <div class="rb-page">
    <div class="rb-header">
      <div>
        <h2 class="rb-title">资产配置与再平衡</h2>
        <div class="rb-subtitle">配置模型 → 目标权重 → 再平衡工作表与草案</div>
      </div>
      <div class="rb-actions">
        <span v-if="selectedProfile" class="rb-current">
          当前模型：{{ selectedProfile.name }}（{{ selectedProfile.currency }}，容忍阈值
          {{ selectedProfile.drift_threshold_percent }}%）
        </span>
      </div>
    </div>

    <div class="rb-steps">
      <button
        v-for="s in steps"
        :key="s.value"
        type="button"
        class="rb-step"
        :class="{ 'rb-step--active': step === s.value }"
        @click="goStep(s.value)"
      >
        <span class="rb-step__no">{{ s.value }}</span>
        <span>{{ s.label }}</span>
      </button>
    </div>

    <!-- 步骤 1：配置模型 -->
    <template v-if="step === 1">
      <NkCard>
        <div class="rb-toolbar">
          <NkInput
            v-model="filters.keyword"
            size="sm"
            placeholder="搜索配置模型"
            clearable
            style="width: min(220px, 100%)"
            @keyup.enter="handleSearch"
          />
          <NkSelect v-model="filters.status" :options="statusFilterOptions" size="sm" style="width: 140px" @change="handleSearch" />
          <NkButton size="sm" @click="handleSearch">搜索</NkButton>
          <NkButton size="sm" variant="ghost" :loading="loadingProfiles" @click="loadProfiles">刷新</NkButton>
          <div class="rb-toolbar__spacer" />
          <NkButton v-if="can('rebalance', 'create')" size="sm" type="primary" @click="openProfileDialog()">新建配置模型</NkButton>
        </div>

        <NkLoading v-if="loadingProfiles" />
        <template v-else>
          <div class="rb-table-wrap">
            <table class="rb-table">
              <thead>
                <tr>
                  <th>模型</th>
                  <th>主体</th>
                  <th>币种</th>
                  <th class="text-right">容忍阈值</th>
                  <th>状态</th>
                  <th class="text-right">目标分类数</th>
                  <th class="text-right">目标合计</th>
                  <th>更新时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="profiles.length === 0">
                  <td colspan="9" class="rb-empty"><NkEmpty description="暂无配置模型" /></td>
                </tr>
                <tr
                  v-for="p in profiles"
                  :key="p.id"
                  :class="{ 'rb-row--active': p.id === selectedProfileId }"
                >
                  <td>
                    <div class="rb-strong">{{ p.name }}</div>
                    <div v-if="p.note" class="rb-muted">{{ p.note }}</div>
                  </td>
                  <td>{{ subjectName(p.subject_id) }}</td>
                  <td>{{ p.currency }}</td>
                  <td class="text-right">{{ Number(p.drift_threshold_percent || 0).toFixed(2) }}%</td>
                  <td><NkTag :type="statusTag(p.status)">{{ statusLabel(p.status) }}</NkTag></td>
                  <td class="text-right">{{ p.targets?.length || 0 }}</td>
                  <td class="text-right">{{ targetSumText(p.targets) }}</td>
                  <td>{{ formatTime(p.updated_at) }}</td>
                  <td>
                    <div class="rb-row-actions">
                      <NkButton size="xs" @click="enterTargets(p)">目标权重</NkButton>
                      <NkButton size="xs" @click="enterWorksheet(p)">工作表</NkButton>
                      <NkButton v-if="can('rebalance', 'update')" size="xs" variant="ghost" @click="openProfileDialog(p)">编辑</NkButton>
                      <NkButton v-if="can('rebalance', 'delete')" size="xs" variant="ghost" type="danger" @click="removeProfile(p)">删除</NkButton>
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
            @change="loadProfiles"
          />
        </template>
      </NkCard>
    </template>

    <!-- 步骤 2：目标权重 -->
    <template v-else-if="step === 2">
      <NkEmpty v-if="!selectedProfile" description="请先在步骤 1 选择或创建配置模型" />
      <NkCard v-else>
        <template #header>
          <div class="rb-card-head">
            <span>目标权重 · {{ selectedProfile.name }}</span>
            <span class="rb-muted">目标比例合计需等于 100%；容忍阈值填 0 时使用模型默认 {{ selectedProfile.drift_threshold_percent }}%</span>
          </div>
        </template>
        <div class="rb-table-wrap">
          <table class="rb-table">
            <thead>
              <tr>
                <th>资产分类（asset_class）</th>
                <th class="text-right">目标比例（%）</th>
                <th class="text-right">容忍阈值（百分点，0=默认）</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="targetRows.length === 0">
                <td colspan="4" class="rb-empty">暂无目标权重，请添加资产分类</td>
              </tr>
              <tr v-for="(row, index) in targetRows" :key="index">
                <td>
                  <NkInput v-model="row.asset_class" size="sm" placeholder="如 cash / fixed_income / equity / etf" />
                </td>
                <td class="text-right">
                  <NkInput
                    v-model.number="row.target_percent"
                    type="number"
                    size="sm"
                    placeholder="0"
                    style="width: 130px; margin-left: auto"
                  />
                </td>
                <td class="text-right">
                  <NkInput
                    v-model.number="row.tolerance_percent"
                    type="number"
                    size="sm"
                    placeholder="0"
                    style="width: 150px; margin-left: auto"
                  />
                </td>
                <td>
                  <NkButton
                    v-if="can('rebalance', 'update')"
                    size="xs"
                    variant="ghost"
                    type="danger"
                    @click="targetRows.splice(index, 1)"
                  >移除</NkButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="rb-target-footer">
          <div class="rb-target-sum" :class="targetSumValid ? 'rb-success' : 'rb-danger'">
            目标比例合计：{{ Number(targetTotal || 0).toFixed(2) }}%
            <span v-if="!targetSumValid">（需等于 100%）</span>
          </div>
          <div class="rb-row-actions">
            <NkButton v-if="can('rebalance', 'update')" size="sm" @click="addTargetRow">添加分类</NkButton>
            <NkButton v-if="can('rebalance', 'update')" size="sm" type="primary" :loading="savingTargets" @click="saveTargets">
              保存目标权重
            </NkButton>
            <NkButton size="sm" @click="step = 3; ensureWorksheetLoaded()">下一步：工作表</NkButton>
          </div>
        </div>
        <div class="rb-muted rb-hint">
          建议分类：cash（现金）、fixed_income（固收）、equity（权益）、etf、fund（基金）、real_estate（房产）、commodity（商品）、other（其他）。
          资产账户/条目的 asset_class 可在资产管理对应编辑弹窗中维护。
        </div>
      </NkCard>
    </template>

    <!-- 步骤 3：工作表与草案 -->
    <template v-else>
      <NkEmpty v-if="!selectedProfile" description="请先在步骤 1 选择或创建配置模型" />
      <template v-else>
        <NkCard class="rb-section">
          <template #header>
            <div class="rb-card-head">
              <span>再平衡工作表 · {{ selectedProfile.name }}</span>
              <div class="rb-row-actions">
                <NkInput v-model="workSheetAsOf" type="date" size="sm" placeholder="估值日" style="width: 150px" />
                <NkButton size="sm" :loading="loadingWorksheet" @click="loadWorksheet">计算工作表</NkButton>
                <NkButton size="sm" :loading="exporting" @click="handleExportCsv">导出 CSV</NkButton>
              </div>
            </div>
          </template>

          <NkLoading v-if="loadingWorksheet" />
          <template v-else-if="worksheet">
            <div v-if="worksheet.warnings?.length" class="rb-warnings">
              <div v-for="(w, i) in worksheet.warnings" :key="i">⚠ {{ w }}</div>
            </div>
            <div class="rb-muted rb-hint" style="margin-top: 0; margin-bottom: 10px">
              估值日非今日时仅作为估值日标签，历史日期不会回溯重算，当前值仍按最新价格/余额计算；存在缺失汇率等警告时数据质量会标记为 partial（部分可用）。
            </div>

            <div class="rb-stats">
              <div class="rb-stat">
                <span>估值日</span>
                <strong>{{ worksheet.as_of }}</strong>
              </div>
              <div class="rb-stat">
                <span>总资产（CNY）</span>
                <strong>{{ money(worksheet.total_value_cny) }}</strong>
              </div>
              <div class="rb-stat">
                <span>触发偏离分类数</span>
                <strong :class="breachCount > 0 ? 'rb-warning' : ''">{{ breachCount }}</strong>
              </div>
              <div class="rb-stat">
                <span>建议交易总额</span>
                <strong>{{ money(tradeTotal) }}</strong>
              </div>
              <div class="rb-stat">
                <span>数据质量</span>
                <strong>
                  <NkTag :type="qualityTag(worksheet.data_quality)">{{ qualityLabel(worksheet.data_quality) }}</NkTag>
                </strong>
              </div>
            </div>

            <div class="rb-table-wrap">
              <table class="rb-table">
                <thead>
                  <tr>
                    <th>资产分类</th>
                    <th class="text-right">当前金额 CNY</th>
                    <th class="text-right">当前占比</th>
                    <th class="text-right">目标占比</th>
                    <th class="text-right">偏离（百分点）</th>
                    <th class="text-right">容忍阈值</th>
                    <th>是否触发</th>
                    <th class="text-right">差额 CNY</th>
                    <th>建议动作</th>
                    <th class="text-right">建议金额 CNY</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!worksheet.rows?.length">
                    <td colspan="10" class="rb-empty"><NkEmpty description="暂无工作表数据" /></td>
                  </tr>
                  <tr v-for="row in worksheet.rows || []" :key="row.asset_class" :class="{ 'rb-row--breach': row.breach }">
                    <td>
                      <div class="rb-strong">{{ assetClassLabel(row.asset_class) }}</div>
                      <div class="rb-muted">{{ row.asset_class }}</div>
                    </td>
                    <td class="text-right">{{ money(row.current_value_cny) }}</td>
                    <td class="text-right">{{ Number(row.current_percent || 0).toFixed(2) }}%</td>
                    <td class="text-right">{{ Number(row.target_percent || 0).toFixed(2) }}%</td>
                    <td class="text-right" :class="deviationClass(row.deviation_percent)">
                      {{ Number(row.deviation_percent || 0) >= 0 ? '+' : '' }}{{ Number(row.deviation_percent || 0).toFixed(2) }}%
                    </td>
                    <td class="text-right">{{ Number(row.tolerance_percent || 0).toFixed(2) }}%</td>
                    <td><NkTag :type="row.breach ? 'warning' : 'success'">{{ row.breach ? '触发' : '容忍内' }}</NkTag></td>
                    <td class="text-right">{{ money(row.difference_value_cny) }}</td>
                    <td><NkTag :type="actionTag(row.action)">{{ actionLabel(row.action) }}</NkTag></td>
                    <td class="text-right">{{ money(row.trade_amount_cny) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="rb-muted rb-hint">口径：{{ worksheet.method || '—' }}</div>
          </template>
          <NkEmpty v-else description="暂无工作表数据，点击「计算工作表」生成" />
        </NkCard>

        <NkCard class="rb-section">
          <template #header>
            <div class="rb-card-head">
              <span>工作表草案（{{ drafts.length }}）</span>
              <div class="rb-row-actions" v-if="can('rebalance', 'update')">
                <NkInput v-model="draftName" size="sm" placeholder="草案名称，如 2026-12 再平衡" style="width: 220px" />
                <NkButton size="sm" type="primary" :loading="savingDraft" @click="handleCreateDraft">保存当前草案</NkButton>
              </div>
            </div>
          </template>
          <NkLoading v-if="loadingDrafts" />
          <div v-else class="rb-table-wrap">
            <table class="rb-table rb-table--compact">
              <thead>
                <tr>
                  <th>草案名称</th>
                  <th>估值日</th>
                  <th>创建人</th>
                  <th>创建时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="drafts.length === 0">
                  <td colspan="5" class="rb-empty">暂无草案</td>
                </tr>
                <tr v-for="d in drafts" :key="d.id">
                  <td class="rb-strong">{{ d.name }}</td>
                  <td>{{ d.as_of }}</td>
                  <td>{{ d.created_by || '—' }}</td>
                  <td>{{ formatTime(d.created_at) }}</td>
                  <td>
                    <div class="rb-row-actions">
                      <NkButton size="xs" @click="showDraft(d)">查看</NkButton>
                      <NkButton v-if="can('rebalance', 'update')" size="xs" variant="ghost" type="danger" @click="removeDraft(d)">删除</NkButton>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </NkCard>
      </template>
    </template>

    <!-- 配置模型新建/编辑 -->
    <NkDialog
      v-model:visible="profileDialog"
      :title="profileForm.id ? '编辑配置模型' : '新建配置模型'"
      width="520px"
      :loading="savingProfile"
      confirm-text="保存"
      @confirm="saveProfile"
    >
      <div class="rb-form">
        <div class="rb-field rb-field--full">
          <label class="rb-label">模型名称 *</label>
          <NkInput v-model="profileForm.name" placeholder="如：稳健配置 / 退休组合" />
        </div>
        <div class="rb-field">
          <label class="rb-label">关联主体</label>
          <NkSelect v-model="profileForm.subject_id" :options="subjectOptions" />
        </div>
        <div class="rb-field">
          <label class="rb-label">状态</label>
          <NkSelect v-model="profileForm.status" :options="statusOptions" />
        </div>
        <div class="rb-field">
          <label class="rb-label">币种</label>
          <NkInput v-model="profileForm.currency" placeholder="CNY" />
        </div>
        <div class="rb-field">
          <label class="rb-label">默认偏离容忍阈值（百分点）</label>
          <NkInput v-model.number="profileForm.drift_threshold_percent" type="number" placeholder="5" />
        </div>
        <div class="rb-field rb-field--full">
          <label class="rb-label">备注</label>
          <NkTextarea v-model="profileForm.note" placeholder="可选" />
        </div>
      </div>
    </NkDialog>

    <!-- 草案详情 -->
    <NkDialog v-model:visible="draftDialog" :title="draftDetail ? `草案快照 · ${draftDetail.name}` : '草案快照'" width="900px">
      <template v-if="draftDetail">
        <div class="rb-draft-meta">
          <span>模型：{{ draftDetail.profile_id }}</span>
          <span>估值日：{{ draftDetail.as_of }}</span>
          <span>创建人：{{ draftDetail.created_by || '—' }}</span>
          <span>创建时间：{{ formatTime(draftDetail.created_at) }}</span>
        </div>
        <template v-if="draftPayload?.rows">
          <div v-if="draftPayload.warnings?.length" class="rb-warnings">
            <div v-for="(w, i) in draftPayload.warnings" :key="i">⚠ {{ w }}</div>
          </div>
          <div class="rb-stats">
            <div class="rb-stat">
              <span>总资产（CNY）</span>
              <strong>{{ money(draftPayload.total_value_cny) }}</strong>
            </div>
            <div class="rb-stat">
              <span>数据质量</span>
              <NkTag :type="qualityTag(draftPayload.data_quality)">{{ qualityLabel(draftPayload.data_quality) }}</NkTag>
            </div>
          </div>
          <div class="rb-table-wrap">
            <table class="rb-table rb-table--compact">
              <thead>
                <tr>
                  <th>资产分类</th>
                  <th class="text-right">当前金额 CNY</th>
                  <th class="text-right">当前占比</th>
                  <th class="text-right">目标占比</th>
                  <th class="text-right">偏离</th>
                  <th>触发</th>
                  <th>动作</th>
                  <th class="text-right">建议金额 CNY</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in draftPayload.rows || []" :key="row.asset_class">
                  <td>{{ assetClassLabel(row.asset_class) }} <span class="rb-muted">{{ row.asset_class }}</span></td>
                  <td class="text-right">{{ money(row.current_value_cny) }}</td>
                  <td class="text-right">{{ Number(row.current_percent || 0).toFixed(2) }}%</td>
                  <td class="text-right">{{ Number(row.target_percent || 0).toFixed(2) }}%</td>
                  <td class="text-right">{{ Number(row.deviation_percent || 0).toFixed(2) }}%</td>
                  <td>{{ row.breach ? '是' : '否' }}</td>
                  <td>{{ actionLabel(row.action) }}</td>
                  <td class="text-right">{{ money(row.trade_amount_cny) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
        <pre v-else class="rb-json">{{ JSON.stringify(draftPayload ?? {}, null, 2) }}</pre>
      </template>
      <template #footer>
        <NkButton variant="outline" @click="draftDialog = false">关闭</NkButton>
      </template>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { NKMessage } from '@nkui/vue'
import { useAuthStore } from '@/stores/auth'
import { listAssetSubjects } from '@/api/asset'
import {
  createRebalanceDraft,
  createRebalanceProfile,
  deleteRebalanceDraft,
  deleteRebalanceProfile,
  exportRebalanceWorksheetCsv,
  getRebalanceDraft,
  getRebalanceWorksheet,
  listRebalanceDrafts,
  listRebalanceProfiles,
  replaceRebalanceTargets,
  updateRebalanceProfile,
} from '@/api/rebalance'
import type {
  CreateProfileReq,
  RebalanceDraft,
  RebalanceProfileView,
  TargetItem,
  WorksheetResp,
} from '@/types/rebalance'
import type { AssetSubject } from '@/types/asset'

const auth = useAuthStore()
const can = (resource: string, action: string) => auth.hasPermission(resource, action)

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

type StepValue = 1 | 2 | 3
const step = ref<StepValue>(1)
const steps: { value: StepValue; label: string }[] = [
  { value: 1, label: '配置模型' },
  { value: 2, label: '目标权重' },
  { value: 3, label: '工作表与草案' },
]
const stepSubMap: Record<StepValue, string> = { 1: 'profiles', 2: 'targets', 3: 'worksheet' }
function stepFromSub(value?: string): StepValue {
  if (value === 'targets' || value === '2') return 2
  if (value === 'worksheet' || value === '3') return 3
  return 1
}
step.value = stepFromSub(props.sub)
watch(() => props.sub, (value) => {
  const next = stepFromSub(value)
  if (next !== step.value) goStep(next)
})

const assetClassLabels: Record<string, string> = {
  cash: '现金',
  fixed_income: '固定收益',
  equity: '权益/股票',
  etf: 'ETF',
  fund: '基金',
  real_estate: '房产',
  commodity: '商品',
  other: '其他',
}
const statusLabels: Record<string, string> = { active: '启用', paused: '暂停', archived: '归档' }
const statusTags: Record<string, any> = { active: 'success', paused: 'warning', archived: 'info' }
const qualityLabels: Record<string, string> = { good: '质量良好', partial: '部分可用', stale: '数据过期', unavailable: '不可用' }
const qualityTags: Record<string, any> = { good: 'success', partial: 'warning', stale: 'warning', unavailable: 'info' }
const actionLabels: Record<string, string> = { buy: '买入/加仓', sell: '卖出/减仓', hold: '持有' }
const actionTags: Record<string, any> = { buy: 'success', sell: 'warning', hold: 'info' }

function assetClassLabel(v: string) {
  return assetClassLabels[v] || v || '未分类'
}
function statusLabel(v: string) {
  return statusLabels[v] || v
}
function statusTag(v: string) {
  return statusTags[v] || 'info'
}
function qualityLabel(v?: string) {
  return v ? qualityLabels[v] || v : '—'
}
function qualityTag(v?: string) {
  return (v && qualityTags[v]) || 'info'
}
function actionLabel(v: string) {
  return actionLabels[v] || v
}
function actionTag(v: string) {
  return actionTags[v] || 'info'
}
function money(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return `¥${Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
function formatTime(value?: string) {
  if (!value) return '-'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('zh-CN')
}
function deviationClass(v?: number) {
  if (v == null || !Number.isFinite(Number(v)) || Number(v) === 0) return ''
  return Number(v) > 0 ? 'rb-warning' : 'rb-danger'
}
function targetSumText(targets?: { target_percent: number }[]) {
  if (!targets?.length) return '—'
  const sum = targets.reduce((acc, t) => acc + Number(t.target_percent || 0), 0)
  return `${sum.toFixed(2)}%`
}

// ==================== 配置模型 ====================
const loadingProfiles = ref(false)
const profiles = ref<RebalanceProfileView[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 12
const filters = reactive({ keyword: '', status: '' })
const subjects = ref<AssetSubject[]>([])
const selectedProfile = ref<RebalanceProfileView | null>(null)
const selectedProfileId = computed(() => selectedProfile.value?.id || 0)

const statusOptions = [
  { label: '启用', value: 'active' },
  { label: '暂停', value: 'paused' },
  { label: '归档', value: 'archived' },
]
const statusFilterOptions = [{ label: '全部状态', value: '' }, ...statusOptions]
const subjectOptions = computed(() => [
  { label: '不关联主体', value: 0 },
  ...subjects.value.map((s) => ({ label: s.name, value: s.id })),
])

function subjectName(id?: number | null) {
  if (!id) return '—'
  return subjects.value.find((s) => s.id === id)?.name || `#${id}`
}

async function loadSubjects() {
  try {
    const res = await listAssetSubjects()
    subjects.value = res.data || []
  } catch {
    subjects.value = []
  }
}

async function loadProfiles() {
  loadingProfiles.value = true
  try {
    const res = await listRebalanceProfiles({
      page: page.value,
      page_size: pageSize,
      keyword: filters.keyword.trim() || undefined,
      status: filters.status || undefined,
    })
    profiles.value = res.data?.items || []
    total.value = res.data?.total || 0
    if (selectedProfile.value) {
      const updated = profiles.value.find((p) => p.id === selectedProfileId.value)
      if (updated) selectedProfile.value = updated
    }
  } catch (e: any) {
    profiles.value = []
    total.value = 0
    NKMessage.error(e?.message || '加载配置模型失败')
  } finally {
    loadingProfiles.value = false
  }
}

function handleSearch() {
  page.value = 1
  loadProfiles()
}

const profileDialog = ref(false)
const savingProfile = ref(false)
const profileForm = reactive({
  id: 0,
  name: '',
  subject_id: 0,
  currency: 'CNY',
  drift_threshold_percent: 5,
  status: 'active',
  note: '',
})

function openProfileDialog(p?: RebalanceProfileView) {
  Object.assign(profileForm, p
    ? {
        id: p.id,
        name: p.name,
        subject_id: p.subject_id || 0,
        currency: p.currency || 'CNY',
        drift_threshold_percent: p.drift_threshold_percent ?? 5,
        status: p.status || 'active',
        note: p.note || '',
      }
    : { id: 0, name: '', subject_id: 0, currency: 'CNY', drift_threshold_percent: 5, status: 'active', note: '' })
  profileDialog.value = true
}

async function saveProfile() {
  if (!profileForm.name.trim()) {
    NKMessage.error('请填写配置模型名称')
    return
  }
  const drift = Number(profileForm.drift_threshold_percent)
  if (!Number.isFinite(drift) || drift < 0 || drift > 100) {
    NKMessage.error('默认偏离容忍阈值需在 0 到 100 之间')
    return
  }
  savingProfile.value = true
  try {
    const payload: CreateProfileReq = {
      subject_id: profileForm.subject_id > 0 ? profileForm.subject_id : null,
      name: profileForm.name.trim(),
      currency: profileForm.currency.trim() || 'CNY',
      drift_threshold_percent: drift,
      status: profileForm.status,
      note: profileForm.note.trim(),
    }
    let saved: RebalanceProfileView | null = null
    if (profileForm.id) {
      const res = await updateRebalanceProfile(profileForm.id, payload)
      saved = res.data
      NKMessage.success('配置模型已更新')
    } else {
      const res = await createRebalanceProfile(payload)
      saved = res.data
      NKMessage.success('配置模型已创建')
    }
    profileDialog.value = false
    if (saved?.id) {
      selectedProfile.value = saved
      loadTargetRows(saved)
    }
    await loadProfiles()
  } catch (e: any) {
    NKMessage.error(e?.message || '保存配置模型失败')
  } finally {
    savingProfile.value = false
  }
}

async function removeProfile(p: RebalanceProfileView) {
  if (!window.confirm(`确定删除配置模型「${p.name}」？关联目标权重将不再可见。`)) return
  try {
    await deleteRebalanceProfile(p.id)
    if (selectedProfileId.value === p.id) {
      selectedProfile.value = null
      targetRows.value = []
      worksheet.value = null
      drafts.value = []
    }
    NKMessage.success('配置模型已删除')
    await loadProfiles()
  } catch (e: any) {
    NKMessage.error(e?.message || '删除配置模型失败')
  }
}

// ==================== 目标权重 ====================
const targetRows = ref<TargetItem[]>([])
const savingTargets = ref(false)

function loadTargetRows(p: RebalanceProfileView) {
  targetRows.value = (p.targets || []).map((t) => ({
    asset_class: t.asset_class,
    target_percent: t.target_percent,
    tolerance_percent: t.tolerance_percent,
  }))
}

const targetTotal = computed(() =>
  targetRows.value.reduce((acc, row) => acc + Number(row.target_percent || 0), 0),
)
const targetSumValid = computed(() => targetRows.value.length > 0 && Math.abs(targetTotal.value - 100) <= 0.01)

function addTargetRow() {
  targetRows.value.push({ asset_class: '', target_percent: 0, tolerance_percent: 0 })
}

function enterTargets(p: RebalanceProfileView) {
  selectedProfile.value = p
  loadTargetRows(p)
  goStep(2)
}

async function saveTargets() {
  if (!selectedProfile.value) return
  if (targetRows.value.length === 0) {
    NKMessage.error('请至少添加一个目标分类')
    return
  }
  const seen = new Set<string>()
  const items: TargetItem[] = []
  for (const row of targetRows.value) {
    const assetClass = String(row.asset_class || '').trim().toLowerCase()
    if (!assetClass) {
      NKMessage.error('资产分类不能为空')
      return
    }
    if (seen.has(assetClass)) {
      NKMessage.error(`资产分类重复：${assetClass}`)
      return
    }
    seen.add(assetClass)
    const target = Number(row.target_percent)
    const tolerance = Number(row.tolerance_percent || 0)
    if (!Number.isFinite(target) || target < 0 || target > 100) {
      NKMessage.error(`分类 ${assetClass} 的目标比例需在 0 到 100 之间`)
      return
    }
    if (!Number.isFinite(tolerance) || tolerance < 0 || tolerance > 100) {
      NKMessage.error(`分类 ${assetClass} 的容忍阈值需在 0 到 100 之间`)
      return
    }
    items.push({ asset_class: assetClass, target_percent: target, tolerance_percent: tolerance })
  }
  if (Math.abs(items.reduce((acc, i) => acc + i.target_percent, 0) - 100) > 0.01) {
    NKMessage.error('目标比例合计必须等于 100%（容差 0.01%）')
    return
  }
  savingTargets.value = true
  try {
    const res = await replaceRebalanceTargets(selectedProfile.value.id, items)
    selectedProfile.value = res.data
    loadTargetRows(res.data)
    NKMessage.success('目标权重已保存')
    const listRes = await listRebalanceProfiles({ page: page.value, page_size: pageSize, status: filters.status || undefined, keyword: filters.keyword.trim() || undefined })
    profiles.value = listRes.data?.items || profiles.value
  } catch (e: any) {
    NKMessage.error(e?.message || '保存目标权重失败')
  } finally {
    savingTargets.value = false
  }
}

// ==================== 工作表与草案 ====================
const workSheetAsOf = ref('')
const loadingWorksheet = ref(false)
const worksheet = ref<WorksheetResp | null>(null)
const exporting = ref(false)
const loadingDrafts = ref(false)
const drafts = ref<RebalanceDraft[]>([])
const draftName = ref('')
const savingDraft = ref(false)

const breachCount = computed(() => (worksheet.value?.rows || []).filter((r) => r.breach).length)
const tradeTotal = computed(() =>
  (worksheet.value?.rows || []).reduce((acc, r) => acc + Number(r.trade_amount_cny || 0), 0),
)

function enterWorksheet(p: RebalanceProfileView) {
  selectedProfile.value = p
  loadTargetRows(p)
  worksheet.value = null
  goStep(3)
}

async function loadWorksheet() {
  if (!selectedProfile.value) return
  loadingWorksheet.value = true
  try {
    const params = workSheetAsOf.value ? { as_of: workSheetAsOf.value } : undefined
    const res = await getRebalanceWorksheet(selectedProfile.value.id, params)
    worksheet.value = res.data
  } catch (e: any) {
    worksheet.value = null
    NKMessage.error(e?.message || '计算再平衡工作表失败')
  } finally {
    loadingWorksheet.value = false
  }
}

async function loadDrafts() {
  if (!selectedProfile.value) return
  loadingDrafts.value = true
  try {
    const res = await listRebalanceDrafts(selectedProfile.value.id)
    drafts.value = res.data?.items || []
  } catch (e: any) {
    drafts.value = []
    NKMessage.error(e?.message || '加载草案列表失败')
  } finally {
    loadingDrafts.value = false
  }
}

function ensureWorksheetLoaded() {
  if (!selectedProfile.value) return
  if (!worksheet.value) loadWorksheet()
  loadDrafts()
}

async function handleExportCsv() {
  if (!selectedProfile.value) return
  exporting.value = true
  try {
    const blob = await exportRebalanceWorksheetCsv(
      selectedProfile.value.id,
      workSheetAsOf.value ? { as_of: workSheetAsOf.value } : undefined,
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rebalance-${selectedProfile.value.id}-worksheet.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    NKMessage.success('已导出工作表 CSV')
  } catch (e: any) {
    NKMessage.error(e?.message || '导出工作表失败')
  } finally {
    exporting.value = false
  }
}

async function handleCreateDraft() {
  if (!selectedProfile.value) return
  if (!draftName.value.trim()) {
    NKMessage.error('请填写草案名称')
    return
  }
  savingDraft.value = true
  try {
    const res = await createRebalanceDraft(selectedProfile.value.id, {
      name: draftName.value.trim(),
      as_of: workSheetAsOf.value || undefined,
    })
    NKMessage.success('草案已保存')
    draftName.value = ''
    await loadDrafts()
    if (res.data?.payload) {
      worksheet.value = parseDraftPayload(res.data.payload) as WorksheetResp
    }
  } catch (e: any) {
    NKMessage.error(e?.message || '保存草案失败')
  } finally {
    savingDraft.value = false
  }
}

function parseDraftPayload(payload: any): any {
  if (typeof payload === 'string') {
    try {
      return JSON.parse(payload)
    } catch {
      return payload
    }
  }
  return payload
}

const draftDialog = ref(false)
const draftDetail = ref<RebalanceDraft | null>(null)
const draftPayload = computed(() => {
  if (!draftDetail.value) return null
  const payload = parseDraftPayload(draftDetail.value.payload)
  return payload && typeof payload === 'object' ? payload : null
})

async function showDraft(d: RebalanceDraft) {
  try {
    const res = await getRebalanceDraft(d.id)
    draftDetail.value = res.data
    draftDialog.value = true
  } catch (e: any) {
    NKMessage.error(e?.message || '加载草案详情失败')
  }
}

async function removeDraft(d: RebalanceDraft) {
  if (!window.confirm(`确定删除草案「${d.name}」？`)) return
  try {
    await deleteRebalanceDraft(d.id)
    NKMessage.success('草案已删除')
    await loadDrafts()
  } catch (e: any) {
    NKMessage.error(e?.message || '删除草案失败')
  }
}

function goStep(value: StepValue) {
  step.value = value
  emit('update:sub', stepSubMap[value])
  if (value === 2 && selectedProfile.value && targetRows.value.length === 0 && selectedProfile.value.targets?.length) {
    loadTargetRows(selectedProfile.value)
  }
  if (value === 3 && selectedProfile.value) {
    ensureWorksheetLoaded()
  }
}

watch(step, (value) => {
  if (value === 2 && selectedProfile.value && targetRows.value.length === 0 && selectedProfile.value.targets?.length) {
    loadTargetRows(selectedProfile.value)
  }
  if (value === 3 && selectedProfile.value) {
    ensureWorksheetLoaded()
  }
})

onMounted(async () => {
  loadSubjects()
  await loadProfiles()
})
</script>

<style lang="scss" scoped>
.rb-page {
  padding: $nk-spacing-lg;
}
.rb-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
  flex-wrap: wrap;
}
.rb-title {
  margin: 0;
  font-size: $nk-font-size-xl;
  font-weight: $nk-font-weight-semibold;
  color: $nk-color-neutral-900;
}
.rb-subtitle {
  margin-top: 4px;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-500;
}
.rb-actions {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.rb-current {
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-600;
}
.rb-steps {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  margin-bottom: $nk-spacing-md;
  border: 1px solid $nk-color-neutral-200;
  border-radius: $nk-radius-lg;
  background: $nk-color-neutral-50;
  flex-wrap: wrap;
}
.rb-step {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  padding: 7px 14px;
  border-radius: $nk-radius-md;
  color: $nk-color-neutral-600;
  font-size: $nk-font-size-sm;
  cursor: pointer;
  &--active {
    background: $nk-color-neutral-0;
    color: $nk-color-primary-600;
    font-weight: $nk-font-weight-semibold;
    box-shadow: 0 2px 8px color-mix(in srgb, #0f172a 8%, transparent);
  }
  &__no {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 999px;
    background: $nk-color-primary-100;
    color: $nk-color-primary-700;
    font-size: 11px;
    font-weight: 700;
  }
}
.rb-toolbar {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
  margin-bottom: $nk-spacing-md;
  &__spacer { flex: 1; }
}
.rb-card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.rb-table-wrap {
  overflow-x: auto;
}
.rb-table {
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
.rb-row--active td {
  background: color-mix(in srgb, $nk-color-primary-500 6%, $nk-color-neutral-0);
}
.rb-row--breach td {
  background: color-mix(in srgb, $nk-color-warning 7%, $nk-color-neutral-0);
}
.rb-empty {
  text-align: center !important;
  color: $nk-color-neutral-400 !important;
  padding: $nk-spacing-lg !important;
}
.rb-strong {
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-900;
}
.rb-muted {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
  white-space: normal;
}
.rb-hint {
  margin-top: $nk-spacing-sm;
  line-height: 1.6;
}
.rb-row-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.rb-target-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
  margin-top: $nk-spacing-md;
}
.rb-target-sum {
  font-size: $nk-font-size-sm;
  font-weight: 600;
}
.rb-success { color: $nk-color-success !important; }
.rb-warning { color: $nk-color-warning !important; }
.rb-danger { color: $nk-color-error !important; }
.rb-section {
  margin-bottom: $nk-spacing-md;
}
.rb-warnings {
  margin-bottom: $nk-spacing-md;
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: color-mix(in srgb, $nk-color-warning 12%, transparent);
  color: $nk-color-warning;
  font-size: $nk-font-size-sm;
  line-height: 1.6;
}
.rb-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
}
.rb-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
  span {
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-500;
  }
  strong {
    font-size: $nk-font-size-base;
    color: $nk-color-neutral-900;
  }
}
.rb-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: $nk-spacing-md;
}
.rb-field {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-xs;
  min-width: 0;
  &--full { grid-column: 1 / -1; }
}
.rb-label {
  font-size: $nk-font-size-sm;
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-600;
}
.rb-draft-meta {
  display: flex;
  gap: $nk-spacing-md;
  flex-wrap: wrap;
  margin-bottom: $nk-spacing-md;
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
}
.rb-json {
  max-height: 360px;
  overflow: auto;
  padding: $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
  font-size: $nk-font-size-xs;
}
@media (max-width: 640px) {
  .rb-page { padding: $nk-spacing-md; }
  .rb-form { grid-template-columns: 1fr; }
}
</style>
