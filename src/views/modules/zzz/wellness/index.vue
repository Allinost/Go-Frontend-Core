<template>
  <div class="wellness-page">
    <div class="wellness-header">
      <div>
        <h2 class="wellness-title">个人健康管理</h2>
        <div class="wellness-subtitle">独立业务模块 · 健康档案 / 医疗与长期照护预算 / 健康寿命情景 / 退休事件建议</div>
      </div>
      <div class="wellness-actions">
        <NkTag v-if="!canWrite" size="sm" type="info">只读视图</NkTag>
        <NkButton v-if="activeTab === 'profiles' && can('wellness', 'create')" size="sm" type="primary" @click="openProfile()">新建档案</NkButton>
        <NkButton size="sm" variant="ghost" :loading="loading" @click="loadAll">刷新</NkButton>
      </div>
    </div>

    <div class="wellness-notice">
      仅作为财务与退休规划假设/预算建议，不构成临床诊断或治疗建议；不保存病历/影像原文；退休方案不会自动采用健康假设，需用户显式确认。
    </div>

    <div class="wellness-stats">
      <NkCard class="wellness-stat">
        <div class="wellness-stat__label">健康档案</div>
        <div class="wellness-stat__value">{{ total }}</div>
        <div class="wellness-stat__hint">当前档案：{{ selectedProfile?.name || '未选择' }}</div>
      </NkCard>
      <NkCard class="wellness-stat">
        <div class="wellness-stat__label">当前档案年龄 / 性别</div>
        <div class="wellness-stat__value">{{ selectedAgeText }}</div>
        <div class="wellness-stat__hint">{{ selectedProfile ? genderLabel(selectedProfile.gender) : '—' }}</div>
      </NkCard>
      <NkCard class="wellness-stat">
        <div class="wellness-stat__label">医疗 / 长期照护月预算</div>
        <div class="wellness-stat__value wellness-stat__value--small">
          {{ latestBudget ? formatMoney(latestBudget.medical_expense_monthly) + ' / ' + formatMoney(latestBudget.long_term_care_monthly) : '—' }}
        </div>
        <div class="wellness-stat__hint">
          <template v-if="latestBudget">{{ latestBudget.name }} · {{ dataQualityLabel(latestBudget.data_quality) }} · 基准日 {{ latestBudget.as_of }}</template>
          <template v-else>暂无预算假设</template>
        </div>
      </NkCard>
      <NkCard class="wellness-stat">
        <div class="wellness-stat__label">健康寿命情景</div>
        <div class="wellness-stat__value">{{ enabledScenarios.length }} / {{ scenarios.length }}</div>
        <div class="wellness-stat__hint">
          <template v-if="defaultScenario">默认：{{ defaultScenario.name }} · 健康寿命 {{ defaultScenario.health_span_years }} 年 · 照护 {{ defaultScenario.care_duration_years }} 年</template>
          <template v-else>暂无启用情景</template>
        </div>
      </NkCard>
    </div>

    <ModuleSubTabs :model-value="activeTab" :items="tabs" @update:model-value="setActiveTab" />

    <NkCard v-if="activeTab !== 'profiles'" class="wellness-current-card">
      <div class="wellness-current">
        <div class="wellness-current__main">
          <div class="wellness-current__label">当前健康档案</div>
          <div class="wellness-current__name">{{ selectedProfile?.name || '未选择档案' }}</div>
          <div v-if="selectedProfile" class="wellness-current__meta">
            <span>{{ genderLabel(selectedProfile.gender) }}</span>
            <span v-if="selectedProfile.birth_year">{{ selectedProfile.birth_year }} 年生</span>
            <span v-if="selectedProfile.basic_coverage_note">保障备注：{{ selectedProfile.basic_coverage_note }}</span>
          </div>
        </div>
        <NkSelect
          :model-value="selectedProfileId || undefined"
          :options="profileSelectOptions"
          placeholder="切换健康档案"
          size="sm"
          filterable
          style="width: min(240px, 100%)"
          @update:model-value="onProfileSelect"
        />
      </div>
    </NkCard>

    <NkCard v-if="activeTab === 'profiles'">
      <template #header>
        <div class="wellness-card-head">
          <span>健康档案</span>
          <span class="wellness-muted">共 {{ total }} 个</span>
        </div>
      </template>
      <div class="wellness-toolbar">
        <NkInput
          v-model="profileKeyword"
          size="sm"
          placeholder="搜索档案名称/备注"
          clearable
          style="width: min(240px, 100%)"
          @keyup.enter="handleProfileSearch"
        />
        <NkButton size="sm" @click="handleProfileSearch">搜索</NkButton>
        <NkButton size="sm" variant="ghost" @click="resetProfileSearch">重置</NkButton>
        <span class="wellness-muted">当前搜索：{{ appliedKeyword || '全部' }}</span>
      </div>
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
                  <div class="wellness-inline">
                    <NkButton size="xs" @click="selectProfile(p)">查看明细</NkButton>
                    <NkButton v-if="can('wellness', 'update')" size="xs" variant="ghost" @click="openProfile(p)">编辑</NkButton>
                    <NkButton v-if="can('wellness', 'delete')" size="xs" variant="ghost" type="danger" @click="removeProfile(p)">删除</NkButton>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </NkCard>

    <NkCard v-if="activeTab === 'budgets'">
      <template #header>
        <div class="wellness-card-head">
          <span>医疗与长期照护预算{{ selectedProfile ? ' · ' + selectedProfile.name : '' }}</span>
          <div class="wellness-inline">
            <span class="wellness-muted">金额固定 4 位小数；来源与质量由健康档案维护</span>
            <NkButton v-if="selectedProfile && can('wellness', 'create')" size="sm" type="primary" @click="openBudget()">新建预算</NkButton>
          </div>
        </div>
      </template>
      <NkEmpty v-if="!selectedProfile" description="请先在健康档案中选择档案">
        <NkButton size="sm" @click="setActiveTab('profiles')">前往健康档案</NkButton>
      </NkEmpty>
      <NkLoading v-else-if="loadingDetail" />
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
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="budgets.length === 0">
              <td colspan="10" class="wellness-empty"><NkEmpty description="暂无预算假设" /></td>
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
              <td>
                <div class="wellness-inline">
                  <NkButton v-if="can('wellness', 'update')" size="xs" variant="ghost" @click="openBudget(b)">编辑</NkButton>
                  <NkButton v-if="can('wellness', 'delete')" size="xs" variant="ghost" type="danger" @click="removeBudget(b)">删除</NkButton>
                  <span v-if="!can('wellness', 'update') && !can('wellness', 'delete')" class="wellness-muted">—</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <NkCard v-if="activeTab === 'scenarios'">
      <template #header>
        <div class="wellness-card-head">
          <span>健康寿命情景{{ selectedProfile ? ' · ' + selectedProfile.name : '' }}</span>
          <div class="wellness-inline">
            <span class="wellness-muted">规划假设，非临床预测</span>
            <NkButton v-if="selectedProfile && can('wellness', 'create')" size="sm" type="primary" @click="openScenario()">新建情景</NkButton>
          </div>
        </div>
      </template>
      <NkEmpty v-if="!selectedProfile" description="请先在健康档案中选择档案">
        <NkButton size="sm" @click="setActiveTab('profiles')">前往健康档案</NkButton>
      </NkEmpty>
      <NkLoading v-else-if="loadingDetail" />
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
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="scenarios.length === 0">
              <td colspan="7" class="wellness-empty"><NkEmpty description="暂无健康寿命情景" /></td>
            </tr>
            <tr v-for="s in scenarios" :key="s.id">
              <td class="wellness-strong">{{ s.name }}</td>
              <td class="text-right">{{ s.health_span_years }}</td>
              <td class="text-right">{{ s.care_duration_years }}</td>
              <td><NkTag size="sm" :type="s.enabled ? 'success' : 'default'">{{ s.enabled ? '启用' : '停用' }}</NkTag></td>
              <td><NkTag v-if="s.is_default" size="sm" type="primary">默认</NkTag><span v-else>-</span></td>
              <td>{{ s.note || '-' }}</td>
              <td>
                <div class="wellness-inline">
                  <NkButton v-if="can('wellness', 'update')" size="xs" variant="ghost" @click="openScenario(s)">编辑</NkButton>
                  <NkButton v-if="can('wellness', 'delete')" size="xs" variant="ghost" type="danger" @click="removeScenario(s)">删除</NkButton>
                  <span v-if="!can('wellness', 'update') && !can('wellness', 'delete')" class="wellness-muted">—</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <NkCard v-if="activeTab === 'suggestions'">
      <template #header>
        <div class="wellness-card-head">
          <span>退休事件建议（只读）{{ selectedProfile ? ' · ' + selectedProfile.name : '' }}</span>
          <div class="wellness-inline">
            <NkInput
              v-model="suggestionStartMonth"
              type="month"
              size="sm"
              placeholder="起始月 YYYY-MM"
              style="width: 150px"
              @change="loadSuggestionsForSelected"
            />
            <router-link class="wellness-link" :to="{ path: '/modules/zzz/asset', query: { tab: 'retirement', sub: 'assets' } }">
              前往退休规划手工采用 →
            </router-link>
          </div>
        </div>
      </template>
      <NkEmpty v-if="!selectedProfile" description="请先在健康档案中选择档案">
        <NkButton size="sm" @click="setActiveTab('profiles')">前往健康档案</NkButton>
      </NkEmpty>
      <NkLoading v-else-if="loadingDetail" />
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

    <!-- 健康档案弹窗 -->
    <NkDialog
      v-model:visible="profileDialog"
      :title="profileForm.id ? '编辑健康档案' : '新建健康档案'"
      :width="560"
      :loading="saving"
      confirm-text="保存"
      @confirm="saveProfile"
    >
      <div class="wellness-form">
        <NkInput v-model="profileForm.name" label="档案名称" placeholder="如：本人 / 配偶" class="wellness-field--full" />
        <NkSelect v-model="profileForm.gender" :options="genderOptions" label="性别" />
        <NkInput v-model="profileForm.birth_year" type="number" label="出生年份" placeholder="可选，如 1990" />
        <NkInput
          v-model="profileForm.basic_coverage_note"
          label="基础保障备注"
          placeholder="可选，如：已有医保/商业医疗险；不填写病历原文"
          class="wellness-field--full"
        />
        <NkInput v-model="profileForm.note" label="备注" placeholder="可选" class="wellness-field--full" />
      </div>
    </NkDialog>

    <!-- 医疗/长期照护预算弹窗 -->
    <NkDialog
      v-model:visible="budgetDialog"
      :title="budgetForm.id ? '编辑预算假设' : '新建预算假设'"
      :width="640"
      :loading="saving"
      confirm-text="保存"
      @confirm="saveBudget"
    >
      <div class="wellness-form">
        <NkInput v-model="budgetForm.name" label="预算名称" placeholder="如：基准医疗与照护预算" class="wellness-field--full" />
        <NkInput v-model="budgetForm.medical_expense_monthly" label="医疗月预算（元）" placeholder="0.00" />
        <NkInput v-model="budgetForm.long_term_care_monthly" label="长期照护月预算（元）" placeholder="0.00" />
        <NkInput v-model="budgetForm.long_term_care_start_age" type="number" label="照护起始年龄" placeholder="0 表示未指定，18-120" />
        <NkInput v-model="budgetForm.as_of" label="基准日" placeholder="YYYY-MM-DD 或 YYYY-MM" />
        <NkInput v-model="budgetForm.medical_inflation_rate" type="number" step="0.001" label="医疗通胀率（小数）" placeholder="0.03" />
        <NkInput v-model="budgetForm.long_term_care_inflation_rate" type="number" step="0.001" label="照护通胀率（小数）" placeholder="0.03" />
        <NkSelect v-model="budgetForm.data_quality" :options="dataQualityOptions" label="数据质量" />
        <NkInput v-model="budgetForm.source" label="来源" placeholder="manual" />
        <NkInput v-model="budgetForm.note" label="备注" placeholder="可选" class="wellness-field--full" />
      </div>
    </NkDialog>

    <!-- 健康寿命情景弹窗 -->
    <NkDialog
      v-model:visible="scenarioDialog"
      :title="scenarioForm.id ? '编辑健康寿命情景' : '新建健康寿命情景'"
      :width="560"
      :loading="saving"
      confirm-text="保存"
      @confirm="saveScenario"
    >
      <div class="wellness-form">
        <NkInput v-model="scenarioForm.name" label="情景名称" placeholder="如：基准情景" class="wellness-field--full" />
        <NkInput v-model="scenarioForm.health_span_years" type="number" label="健康寿命年限" placeholder="20-120" />
        <NkInput v-model="scenarioForm.care_duration_years" type="number" label="失能/照护持续年数" placeholder="0-50" />
        <div class="wellness-field">
          <span class="wellness-field__label">启用</span>
          <label class="wellness-check"><NkSwitch v-model="scenarioForm.enabled" size="sm" /> 参与退休风险适配</label>
        </div>
        <div class="wellness-field">
          <span class="wellness-field__label">默认情景</span>
          <label class="wellness-check"><NkSwitch v-model="scenarioForm.is_default" size="sm" /> 设为该档案默认（自动清除其他默认）</label>
        </div>
        <NkInput v-model="scenarioForm.note" label="备注" placeholder="可选" class="wellness-field--full" />
      </div>
    </NkDialog>

    <div v-if="error" class="wellness-error">{{ error }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NKMessage } from '@nkui/vue'
import { useAuthStore } from '@/stores/auth'
import {
  createWellnessBudget,
  createWellnessProfile,
  createWellnessScenario,
  deleteWellnessBudget,
  deleteWellnessProfile,
  deleteWellnessScenario,
  getWellnessRetirementSuggestions,
  listWellnessBudgets,
  listWellnessProfiles,
  listWellnessScenarios,
  updateWellnessBudget,
  updateWellnessProfile,
  updateWellnessScenario,
  type WellnessBudget,
  type WellnessProfile,
  type WellnessRetirementSuggestionResp,
  type WellnessScenario,
} from '@/api/wellness'
import ModuleSubTabs from '../shared/ModuleSubTabs.vue'

const route = useRoute()
const router = useRouter()

const tabs = [
  { label: '健康档案', value: 'profiles' },
  { label: '预算假设', value: 'budgets' },
  { label: '健康寿命情景', value: 'scenarios' },
  { label: '退休事件建议', value: 'suggestions' },
]
const activeTab = computed(() => {
  const raw = typeof route.query.tab === 'string' ? route.query.tab : ''
  if (tabs.some((t) => t.value === raw)) return raw
  const sub = typeof route.query.sub === 'string' ? route.query.sub : ''
  if (tabs.some((t) => t.value === sub)) return sub
  return 'profiles'
})
function setActiveTab(value: string) {
  if (!tabs.some((t) => t.value === value)) return
  const query: Record<string, any> = { ...route.query, tab: value }
  delete query.sub
  void router.replace({ query })
}

const auth = useAuthStore()
const can = (resource: string, action: string) => auth.hasPermission(resource, action)
const canWrite = computed(
  () => can('wellness', 'create') || can('wellness', 'update') || can('wellness', 'delete'),
)

const now = new Date()
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
const startMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
const profiles = ref<WellnessProfile[]>([])
const total = ref(0)
const budgets = ref<WellnessBudget[]>([])
const scenarios = ref<WellnessScenario[]>([])
const suggestions = ref<WellnessRetirementSuggestionResp | null>(null)
const selectedProfileId = ref<number | null>(null)
const selectedProfile = ref<WellnessProfile | null>(null)
const loading = ref(false)
const loadingDetail = ref(false)
const saving = ref(false)
const error = ref('')
const profileKeyword = ref('')
const appliedKeyword = ref('')
const suggestionStartMonth = ref(startMonth)

const profileSelectOptions = computed(() =>
  profiles.value.map((p) => ({ label: `${p.name} (#${p.id})`, value: p.id })),
)
const latestBudget = computed(() => budgets.value[0] || null)
const enabledScenarios = computed(() => scenarios.value.filter((s) => s.enabled))
const defaultScenario = computed(() => scenarios.value.find((s) => s.is_default) || enabledScenarios.value[0] || null)
const selectedAgeText = computed(() => {
  const birth = Number(selectedProfile.value?.birth_year || 0)
  if (!birth) return '—'
  const age = now.getFullYear() - birth
  return age >= 0 ? `${age} 岁` : '—'
})

const profileDialog = ref(false)
const budgetDialog = ref(false)
const scenarioDialog = ref(false)

const profileForm = reactive<Record<string, any>>({
  id: 0, name: '', gender: 'unspecified', birth_year: '', basic_coverage_note: '', note: '',
})
const budgetForm = reactive<Record<string, any>>({
  id: 0,
  name: '',
  medical_expense_monthly: '0',
  long_term_care_monthly: '0',
  long_term_care_start_age: 0,
  medical_inflation_rate: 0.03,
  long_term_care_inflation_rate: 0.03,
  as_of: today,
  data_quality: 'estimated',
  source: 'manual',
  note: '',
})
const scenarioForm = reactive<Record<string, any>>({
  id: 0,
  name: '',
  health_span_years: 80,
  care_duration_years: 5,
  enabled: true,
  is_default: false,
  note: '',
})

const genderOptions = [
  { label: '未指定', value: 'unspecified' },
  { label: '男', value: 'male' },
  { label: '女', value: 'female' },
  { label: '其他', value: 'other' },
]
const dataQualityOptions = [
  { label: '已确认', value: 'user_confirmed' },
  { label: '估算', value: 'estimated' },
  { label: '未核实', value: 'unverified' },
]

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

function numberOrZero(value: any): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function openProfile(p?: WellnessProfile) {
  Object.assign(profileForm, p
    ? {
        id: p.id,
        name: p.name || '',
        gender: p.gender || 'unspecified',
        birth_year: p.birth_year ?? '',
        basic_coverage_note: p.basic_coverage_note || '',
        note: p.note || '',
      }
    : { id: 0, name: '', gender: 'unspecified', birth_year: '', basic_coverage_note: '', note: '' })
  profileDialog.value = true
}

function openBudget(b?: WellnessBudget) {
  if (!selectedProfile.value) return
  Object.assign(budgetForm, b
    ? {
        id: b.id,
        name: b.name || '',
        medical_expense_monthly: b.medical_expense_monthly ?? '0',
        long_term_care_monthly: b.long_term_care_monthly ?? '0',
        long_term_care_start_age: b.long_term_care_start_age || 0,
        medical_inflation_rate: Number(b.medical_inflation_rate ?? 0.03),
        long_term_care_inflation_rate: Number(b.long_term_care_inflation_rate ?? 0.03),
        as_of: b.as_of || today,
        data_quality: b.data_quality || 'estimated',
        source: b.source || 'manual',
        note: b.note || '',
      }
    : {
        id: 0,
        name: '',
        medical_expense_monthly: '0',
        long_term_care_monthly: '0',
        long_term_care_start_age: 0,
        medical_inflation_rate: 0.03,
        long_term_care_inflation_rate: 0.03,
        as_of: today,
        data_quality: 'estimated',
        source: 'manual',
        note: '',
      })
  budgetDialog.value = true
}

function openScenario(s?: WellnessScenario) {
  if (!selectedProfile.value) return
  Object.assign(scenarioForm, s
    ? {
        id: s.id,
        name: s.name || '',
        health_span_years: s.health_span_years,
        care_duration_years: s.care_duration_years,
        enabled: !!s.enabled,
        is_default: !!s.is_default,
        note: s.note || '',
      }
    : {
        id: 0,
        name: '',
        health_span_years: 80,
        care_duration_years: 5,
        enabled: true,
        is_default: false,
        note: '',
      })
  scenarioDialog.value = true
}

async function loadSuggestionsForSelected() {
  if (!selectedProfile.value) {
    suggestions.value = null
    return
  }
  try {
    const suggestionResp = await getWellnessRetirementSuggestions(
      selectedProfile.value.id,
      suggestionStartMonth.value || startMonth,
    )
    suggestions.value = suggestionResp.data || null
  } catch {
    // 兼容尚未部署建议接口的旧后端：预算/情景明细保持可用。
    suggestions.value = null
  }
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
    await loadSuggestionsForSelected()
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loadingDetail.value = false
  }
}

async function selectProfile(profile: WellnessProfile, switchTab = true) {
  selectedProfile.value = profile
  selectedProfileId.value = profile.id
  error.value = ''
  await loadDetail(profile.id)
  if (switchTab) setActiveTab('budgets')
}

async function onProfileSelect(value: number | string) {
  const profile = profiles.value.find((p) => p.id === Number(value))
  if (!profile) return
  await selectProfile(profile, false)
}

async function loadAll() {
  loading.value = true
  error.value = ''
  try {
    const resp = await listWellnessProfiles({
      page: 1,
      page_size: 100,
      keyword: appliedKeyword.value.trim() || undefined,
    })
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

async function handleProfileSearch() {
  appliedKeyword.value = profileKeyword.value
  await loadAll()
}

async function resetProfileSearch() {
  profileKeyword.value = ''
  appliedKeyword.value = ''
  await loadAll()
}

async function saveProfile() {
  if (!profileForm.name || !String(profileForm.name).trim()) {
    NKMessage.warning('请填写健康档案名称')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: String(profileForm.name).trim(),
      gender: profileForm.gender || 'unspecified',
      birth_year: profileForm.birth_year === '' || profileForm.birth_year == null ? 0 : numberOrZero(profileForm.birth_year),
      basic_coverage_note: profileForm.basic_coverage_note || '',
      note: profileForm.note || '',
    }
    if (profileForm.id) {
      await updateWellnessProfile(profileForm.id, payload)
    } else {
      const created = await createWellnessProfile(payload)
      if (created.data?.id) selectedProfileId.value = created.data.id
    }
    profileDialog.value = false
    await loadAll()
    NKMessage.success('档案已保存')
  } catch (e: any) {
    NKMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function removeProfile(p: WellnessProfile) {
  if (!confirm(`删除健康档案「${p.name}」？将级联软删除其预算与情景。`)) return
  try {
    await deleteWellnessProfile(p.id)
    if (selectedProfileId.value === p.id) {
      selectedProfileId.value = null
      selectedProfile.value = null
    }
    await loadAll()
    NKMessage.success('档案已删除')
  } catch (e: any) {
    NKMessage.error(e?.message || '删除失败')
  }
}

async function saveBudget() {
  if (!selectedProfile.value) return
  saving.value = true
  try {
    const payload = {
      name: String(budgetForm.name || '').trim() || '医疗与长期照护预算',
      medical_expense_monthly: String(budgetForm.medical_expense_monthly ?? '0').trim() || '0',
      long_term_care_monthly: String(budgetForm.long_term_care_monthly ?? '0').trim() || '0',
      long_term_care_start_age: numberOrZero(budgetForm.long_term_care_start_age),
      medical_inflation_rate: numberOrZero(budgetForm.medical_inflation_rate),
      long_term_care_inflation_rate: numberOrZero(budgetForm.long_term_care_inflation_rate),
      as_of: budgetForm.as_of || today,
      data_quality: budgetForm.data_quality || 'estimated',
      source: budgetForm.source || 'manual',
      note: budgetForm.note || '',
    }
    if (budgetForm.id) await updateWellnessBudget(budgetForm.id, payload)
    else await createWellnessBudget({ ...payload, profile_id: selectedProfile.value.id })
    budgetDialog.value = false
    await loadDetail(selectedProfile.value.id)
    NKMessage.success('预算已保存')
  } catch (e: any) {
    NKMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function removeBudget(b: WellnessBudget) {
  if (!selectedProfile.value) return
  if (!confirm(`删除预算「${b.name}」？`)) return
  try {
    await deleteWellnessBudget(b.id)
    await loadDetail(selectedProfile.value.id)
    NKMessage.success('预算已删除')
  } catch (e: any) {
    NKMessage.error(e?.message || '删除失败')
  }
}

async function saveScenario() {
  if (!selectedProfile.value) return
  if (!scenarioForm.name || !String(scenarioForm.name).trim()) {
    NKMessage.warning('请填写情景名称')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: String(scenarioForm.name).trim(),
      health_span_years: numberOrZero(scenarioForm.health_span_years),
      care_duration_years: numberOrZero(scenarioForm.care_duration_years),
      enabled: !!scenarioForm.enabled,
      is_default: !!scenarioForm.is_default,
      note: scenarioForm.note || '',
    }
    if (scenarioForm.id) await updateWellnessScenario(scenarioForm.id, payload)
    else await createWellnessScenario({ ...payload, profile_id: selectedProfile.value.id })
    scenarioDialog.value = false
    await loadDetail(selectedProfile.value.id)
    NKMessage.success('情景已保存')
  } catch (e: any) {
    NKMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function removeScenario(s: WellnessScenario) {
  if (!selectedProfile.value) return
  if (!confirm(`删除健康寿命情景「${s.name}」？`)) return
  try {
    await deleteWellnessScenario(s.id)
    await loadDetail(selectedProfile.value.id)
    NKMessage.success('情景已删除')
  } catch (e: any) {
    NKMessage.error(e?.message || '删除失败')
  }
}

onMounted(() => {
  const query: Record<string, any> = { ...route.query, tab: activeTab.value }
  delete query.sub
  if (route.query.tab !== activeTab.value || route.query.sub !== undefined) {
    void router.replace({ query })
  }
  void loadAll()
})
</script>

<style scoped lang="scss">
.wellness-page { display: flex; flex-direction: column; gap: 12px; }
.wellness-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.wellness-title { margin: 0 0 4px; font-size: 20px; font-weight: 600; }
.wellness-subtitle { font-size: 13px; color: $nk-color-neutral-500; }
.wellness-actions { display: flex; gap: 8px; align-items: center; }
.wellness-notice { padding: 10px 12px; border-radius: 10px; background: color-mix(in srgb, $nk-color-warning 12%, #fff); color: $nk-color-neutral-800; font-size: 12px; line-height: 1.6; }
.wellness-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.wellness-stat { padding: 14px; display: flex; flex-direction: column; gap: 4px; }
.wellness-stat__label { color: $nk-color-neutral-500; font-size: 12px; }
.wellness-stat__value { color: $nk-color-neutral-900; font-size: 22px; font-weight: 600; line-height: 1.25; }
.wellness-stat__value--small { font-size: 17px; }
.wellness-stat__hint { color: $nk-color-neutral-500; font-size: 12px; line-height: 1.5; word-break: break-word; }
.wellness-current-card { padding: 12px 14px; }
.wellness-current { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.wellness-current__main { min-width: 0; }
.wellness-current__label { color: $nk-color-neutral-500; font-size: 12px; }
.wellness-current__name { margin-top: 2px; color: $nk-color-neutral-900; font-weight: 600; font-size: 15px; }
.wellness-current__meta { margin-top: 4px; display: flex; gap: 12px; flex-wrap: wrap; color: $nk-color-neutral-500; font-size: 12px; }
.wellness-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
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
.wellness-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 12px; }
.wellness-field { display: flex; flex-direction: column; gap: 4px; }
.wellness-field--full { grid-column: 1 / -1; }
.wellness-field__label { font-size: 12px; color: $nk-color-neutral-600; }
.wellness-check { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: $nk-color-neutral-800; min-height: 32px; }
.text-right { text-align: right; }
@media (max-width: 1100px) {
  .wellness-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 768px) {
  .wellness-actions { width: 100%; justify-content: space-between; }
  .wellness-form { grid-template-columns: 1fr; }
  .wellness-stats { grid-template-columns: 1fr; }
  .wellness-current { align-items: flex-start; }
}
</style>
