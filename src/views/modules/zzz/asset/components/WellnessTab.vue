<template>
  <div class="wellness-page">
    <div class="wellness-header">
      <div>
        <h2 class="wellness-title">个人健康管理</h2>
        <div class="wellness-subtitle">健康档案 · 医疗/长期照护预算 · 健康寿命情景（只读视图）</div>
      </div>
      <div class="wellness-actions">
        <NkTag size="sm" type="info">只读视图</NkTag>
        <NkButton size="sm" variant="ghost" :loading="loading" @click="loadAll">刷新</NkButton>
      </div>
    </div>

    <div class="wellness-notice">
      仅作为财务与退休规划假设/预算建议，不构成临床诊断或治疗建议；不保存病历/影像原文；退休方案不会自动采用健康假设，需用户显式确认。
    </div>

    <NkCard>
      <template #header>
        <div class="wellness-card-head">
          <span>健康档案</span>
          <span class="wellness-muted">共 {{ total }} 个</span>
        </div>
      </template>
      <NkLoading v-if="loading && profiles.length === 0" />
      <template v-else>
        <div class="wellness-table-wrap">
          <table class="wellness-table">
            <thead>
              <tr>
                <th>档案</th>
                <th>出生年</th>
                <th>性别</th>
                <th>基础保障备注</th>
                <th>更新时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="profiles.length === 0">
                <td colspan="6" class="wellness-empty"><NkEmpty description="暂无健康档案" /></td>
              </tr>
              <tr
                v-for="p in profiles"
                :key="p.id"
                :class="{ 'wellness-row--active': p.id === selectedProfileId }"
              >
                <td>
                  <div class="wellness-strong">{{ p.name }}</div>
                  <div v-if="p.note" class="wellness-muted">{{ p.note }}</div>
                </td>
                <td>{{ p.birth_year || '-' }}</td>
                <td>{{ genderLabel(p.gender) }}</td>
                <td>{{ p.basic_coverage_note || '-' }}</td>
                <td>{{ formatTime(p.updated_at) }}</td>
                <td>
                  <NkButton size="xs" @click="selectProfile(p)">查看明细</NkButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </NkCard>

    <NkCard v-if="selectedProfile" style="margin-top: 16px">
      <template #header>
        <div class="wellness-card-head">
          <span>医疗与长期照护预算 · {{ selectedProfile.name }}</span>
          <span class="wellness-muted">金额固定 4 位小数；来源与质量由健康档案维护</span>
        </div>
      </template>
      <NkLoading v-if="loadingDetail" />
      <div v-else class="wellness-table-wrap">
        <table class="wellness-table">
          <thead>
            <tr>
              <th>预算</th>
              <th class="text-right">医疗月预算</th>
              <th class="text-right">长期照护月预算</th>
              <th class="text-right">照护起始年龄</th>
              <th class="text-right">医疗通胀</th>
              <th class="text-right">照护通胀</th>
              <th>基准日</th>
              <th>质量</th>
              <th>来源</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="budgets.length === 0">
              <td colspan="9" class="wellness-empty"><NkEmpty description="暂无预算假设" /></td>
            </tr>
            <tr v-for="b in budgets" :key="b.id">
              <td>
                <div class="wellness-strong">{{ b.name }}</div>
                <div v-if="b.note" class="wellness-muted">{{ b.note }}</div>
              </td>
              <td class="text-right">{{ formatMoney(b.medical_expense_monthly) }}</td>
              <td class="text-right">{{ formatMoney(b.long_term_care_monthly) }}</td>
              <td class="text-right">{{ b.long_term_care_start_age || '未指定' }}</td>
              <td class="text-right">{{ formatRate(b.medical_inflation_rate) }}</td>
              <td class="text-right">{{ formatRate(b.long_term_care_inflation_rate) }}</td>
              <td>{{ b.as_of }}</td>
              <td><NkTag size="sm" :type="dataQualityTag(b.data_quality)">{{ dataQualityLabel(b.data_quality) }}</NkTag></td>
              <td>{{ b.source }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <NkCard v-if="selectedProfile" style="margin-top: 16px">
      <template #header>
        <div class="wellness-card-head">
          <span>健康寿命情景 · {{ selectedProfile.name }}</span>
          <span class="wellness-muted">规划假设，非临床预测</span>
        </div>
      </template>
      <NkLoading v-if="loadingDetail" />
      <div v-else class="wellness-table-wrap">
        <table class="wellness-table">
          <thead>
            <tr>
              <th>情景</th>
              <th class="text-right">健康寿命（年）</th>
              <th class="text-right">失能/照护持续（年）</th>
              <th>状态</th>
              <th>默认</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="scenarios.length === 0">
              <td colspan="6" class="wellness-empty"><NkEmpty description="暂无健康寿命情景" /></td>
            </tr>
            <tr v-for="s in scenarios" :key="s.id">
              <td class="wellness-strong">{{ s.name }}</td>
              <td class="text-right">{{ s.health_span_years }}</td>
              <td class="text-right">{{ s.care_duration_years }}</td>
              <td><NkTag size="sm" :type="s.enabled ? 'success' : 'default'">{{ s.enabled ? '启用' : '停用' }}</NkTag></td>
              <td><NkTag v-if="s.is_default" size="sm" type="primary">默认</NkTag><span v-else>-</span></td>
              <td>{{ s.note || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <NkCard v-if="selectedProfile" style="margin-top: 16px">
      <template #header>
        <div class="wellness-card-head">
          <span>退休事件建议（只读） · {{ selectedProfile.name }}</span>
          <div class="wellness-inline">
            <span class="wellness-muted">起始月 {{ startMonth }}</span>
            <router-link class="wellness-link" :to="{ path: '/modules/zzz/asset', query: { tab: 'retirement' } }">
              前往退休方案手工采用 →
            </router-link>
          </div>
        </div>
      </template>
      <NkLoading v-if="loadingDetail" />
      <div v-else>
        <template v-if="suggestions">
          <div class="wellness-meta">
            <span>基准日 {{ suggestions.as_of }}</span>
            <span>来源 {{ suggestions.source || '-' }}</span>
            <span>质量 {{ dataQualityLabel(suggestions.data_quality) }}</span>
            <span v-if="suggestions.health_span_years">健康寿命 {{ suggestions.health_span_years }} 年</span>
            <span v-if="suggestions.care_duration_years">照护持续 {{ suggestions.care_duration_years }} 年</span>
          </div>
          <div class="wellness-table-wrap">
            <table class="wellness-table">
              <thead>
                <tr>
                  <th>事件类型</th>
                  <th>事件名称</th>
                  <th>起始月</th>
                  <th class="text-right">月金额</th>
                  <th>频率</th>
                  <th class="text-right">增长率</th>
                  <th>必要性</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="suggestions.suggested_events.length === 0">
                  <td colspan="8" class="wellness-empty"><NkEmpty description="暂无建议事件" /></td>
                </tr>
                <tr v-for="(ev, idx) in suggestions.suggested_events" :key="ev.event_type + '-' + idx">
                  <td><NkTag size="sm" type="info">{{ eventTypeLabel(ev.event_type) }}</NkTag></td>
                  <td class="wellness-strong">{{ ev.name }}</td>
                  <td>{{ ev.start_date }}</td>
                  <td class="text-right">{{ formatMoney(ev.amount) }}</td>
                  <td>{{ frequencyLabel(ev.frequency) }}</td>
                  <td class="text-right">{{ formatRate(ev.growth_rate) }}</td>
                  <td>{{ ev.essential ? '必要' : '可选' }}</td>
                  <td class="wellness-muted">{{ ev.note || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="suggestions.warnings?.length" class="wellness-warnings">
            <div v-for="(w, idx) in suggestions.warnings" :key="idx">· {{ w }}</div>
          </div>
          <div class="wellness-note">{{ suggestions.note }}</div>
        </template>
        <NkEmpty v-else description="当前无法获取退休事件建议" />
      </div>
    </NkCard>

    <div v-if="error" class="wellness-error">{{ error }}</div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  getWellnessRetirementSuggestions,
  listWellnessBudgets,
  listWellnessProfiles,
  listWellnessScenarios,
  type WellnessBudget,
  type WellnessProfile,
  type WellnessRetirementSuggestionResp,
  type WellnessScenario,
} from '@/api/wellness'

const now = new Date()
const startMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
const profiles = ref<WellnessProfile[]>([])
const total = ref(0)
const budgets = ref<WellnessBudget[]>([])
const scenarios = ref<WellnessScenario[]>([])
const suggestions = ref<WellnessRetirementSuggestionResp | null>(null)
const selectedProfileId = ref<number | null>(null)
const loading = ref(false)
const loadingDetail = ref(false)
const error = ref('')

const selectedProfile = ref<WellnessProfile | null>(null)

function eventTypeLabel(value: string): string {
  const map: Record<string, string> = { medical: '医疗支出', long_term_care: '长期照护' }
  return map[value] || value
}

function frequencyLabel(value: string): string {
  const map: Record<string, string> = { monthly: '每月', yearly: '每年', once: '一次性', quarterly: '每季度' }
  return map[value] || value
}

function genderLabel(gender: string): string {
  const map: Record<string, string> = { male: '男', female: '女', other: '其他', unspecified: '未指定' }
  return map[gender] || gender || '未指定'
}

function dataQualityLabel(value: string): string {
  const map: Record<string, string> = { user_confirmed: '已确认', estimated: '估算', unverified: '未核实' }
  return map[value] || value
}

function dataQualityTag(value: string): 'success' | 'warning' | 'danger' {
  if (value === 'user_confirmed') return 'success'
  if (value === 'estimated') return 'warning'
  return 'danger'
}

function formatMoney(value: string | number): string {
  const n = Number(value || 0)
  return Number.isFinite(n) ? n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : String(value)
}

function formatRate(value: number): string {
  const n = Number(value || 0)
  return Number.isFinite(n) ? `${(n * 100).toFixed(2)}%` : '-'
}

function formatTime(value: string): string {
  if (!value) return '-'
  return value.replace('T', ' ').slice(0, 19)
}

async function loadDetail(profileId: number) {
  loadingDetail.value = true
  try {
    const [budgetResp, scenarioResp] = await Promise.all([
      listWellnessBudgets({ profile_id: profileId, page: 1, page_size: 100 }),
      listWellnessScenarios({ profile_id: profileId, page: 1, page_size: 100 }),
    ])
    budgets.value = budgetResp.data?.items || []
    scenarios.value = scenarioResp.data?.items || []
    try {
      const suggestionResp = await getWellnessRetirementSuggestions(profileId, startMonth)
      suggestions.value = suggestionResp.data || null
    } catch {
      // 兼容尚未部署建议接口的旧后端：预算/情景明细保持可用。
      suggestions.value = null
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loadingDetail.value = false
  }
}

async function selectProfile(profile: WellnessProfile) {
  selectedProfile.value = profile
  selectedProfileId.value = profile.id
  error.value = ''
  await loadDetail(profile.id)
}

async function loadAll() {
  loading.value = true
  error.value = ''
  try {
    const resp = await listWellnessProfiles({ page: 1, page_size: 100 })
    profiles.value = resp.data?.items || []
    total.value = resp.data?.total || 0
    if (profiles.value.length > 0) {
      const current = profiles.value.find((p) => p.id === selectedProfileId.value) || profiles.value[0]
      selectedProfile.value = current
      selectedProfileId.value = current.id
      await loadDetail(current.id)
    } else {
      selectedProfile.value = null
      selectedProfileId.value = null
      budgets.value = []
      scenarios.value = []
      suggestions.value = null
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
}

onMounted(loadAll)
</script>

<style scoped lang="scss">
.wellness-page { display: flex; flex-direction: column; gap: 12px; }
.wellness-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.wellness-title { margin: 0 0 4px; font-size: 20px; font-weight: 600; }
.wellness-subtitle { font-size: 13px; color: $nk-color-neutral-500; }
.wellness-actions { display: flex; gap: 8px; align-items: center; }
.wellness-notice { padding: 10px 12px; border-radius: 10px; background: color-mix(in srgb, $nk-color-warning 12%, #fff); color: $nk-color-neutral-800; font-size: 12px; line-height: 1.6; }
.wellness-card-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.wellness-muted { color: $nk-color-neutral-500; font-size: 12px; }
.wellness-strong { font-weight: 600; color: $nk-color-neutral-900; }
.wellness-table-wrap { overflow-x: auto; }
.wellness-table { width: 100%; border-collapse: collapse; font-size: $nk-font-size-sm; }
.wellness-table th, .wellness-table td { padding: 10px 8px; border-bottom: 1px solid $nk-color-neutral-100; text-align: left; vertical-align: top; }
.wellness-table th { color: $nk-color-neutral-500; font-weight: 500; white-space: nowrap; }
.wellness-row--active { background: color-mix(in srgb, $nk-color-primary-500 6%, transparent); }
.wellness-empty { text-align: center; padding: 24px 0 !important; }
.wellness-error { color: $nk-color-error; font-size: 13px; }
.wellness-inline { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.wellness-link { color: $nk-color-primary-600; font-size: 12px; text-decoration: none; }
.wellness-link:hover { text-decoration: underline; }
.wellness-meta { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12px; color: $nk-color-neutral-500; margin-bottom: 10px; }
.wellness-warnings { margin-top: 10px; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, $nk-color-warning 10%, #fff); color: $nk-color-neutral-800; font-size: 12px; line-height: 1.7; }
.wellness-note { margin-top: 8px; font-size: 12px; color: $nk-color-neutral-500; line-height: 1.6; }
.text-right { text-align: right; }
@media (max-width: 768px) {
  .wellness-actions { width: 100%; justify-content: space-between; }
}
</style>
