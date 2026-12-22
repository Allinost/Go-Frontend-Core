<template>
  <div class="fh-page">
    <div class="fh-header">
      <div>
        <h2 class="fh-title">财务健康中心</h2>
        <div class="fh-subtitle">跨资产复式账、投资分析、保险、美食储值、调度与认证的健康检查与安全修复</div>
      </div>
      <div class="fh-actions">
        <NkSelect v-model="category" :options="categoryOptions" size="sm" style="width: 150px" @change="load" />
        <NkButton size="sm" :loading="loading" @click="load">刷新</NkButton>
        <NkButton v-if="can('finance.health', 'update')" size="sm" type="primary" :loading="running" @click="runChecks">立即检查</NkButton>
      </div>
    </div>

    <NkLoading v-if="loading && !resp" />
    <template v-else-if="resp">
      <div class="fh-meta">
        <span>检查时间：{{ formatTime(resp.checked_at) }}</span>
        <span>耗时：{{ resp.duration_ms }} ms</span>
        <span>共 {{ resp.summary.total }} 项 · 未忽略 {{ resp.summary.open }} · 已忽略 {{ resp.summary.dismissed }}</span>
      </div>

      <div class="fh-stats">
        <NkCard class="fh-stat fh-stat--critical">
          <div class="fh-stat__label">严重（critical）</div>
          <div class="fh-stat__value">{{ resp.summary.critical }}</div>
        </NkCard>
        <NkCard class="fh-stat fh-stat--error">
          <div class="fh-stat__label">错误（error）</div>
          <div class="fh-stat__value">{{ resp.summary.error }}</div>
        </NkCard>
        <NkCard class="fh-stat fh-stat--warning">
          <div class="fh-stat__label">警告（warning）</div>
          <div class="fh-stat__value">{{ resp.summary.warning }}</div>
        </NkCard>
        <NkCard class="fh-stat">
          <div class="fh-stat__label">提示（info）</div>
          <div class="fh-stat__value">{{ resp.summary.info }}</div>
        </NkCard>
        <NkCard class="fh-stat">
          <div class="fh-stat__label">未忽略 / 已忽略</div>
          <div class="fh-stat__value">{{ resp.summary.open }} / {{ resp.summary.dismissed }}</div>
        </NkCard>
      </div>

      <NkCard class="fh-section">
        <template #header>
          <div class="fh-section__head">
            <span>检查结果</span>
            <div class="fh-inline">
              <NkSelect v-model="severityFilter" :options="severityFilterOptions" size="sm" style="width: 140px" />
              <label class="fh-check"><NkSwitch v-model="showDismissed" size="sm" /> 显示已忽略</label>
              <NkButton size="sm" variant="ghost" @click="loadDismissals">刷新忽略记录</NkButton>
            </div>
          </div>
        </template>
        <div class="fh-table-wrap">
          <table class="fh-table">
            <thead>
              <tr>
                <th>级别</th>
                <th>分类</th>
                <th>问题 / 实体</th>
                <th>详情</th>
                <th>忽略信息</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredFindings.length === 0">
                <td colspan="6" class="fh-empty"><NkEmpty description="暂无检查结果" /></td>
              </tr>
              <tr v-for="f in filteredFindings" :key="f.id || f.key" :class="{ 'fh-row--dismissed': f.dismissed }">
                <td><NkTag :type="severityTag(f.severity)">{{ severityLabel(f.severity) }}</NkTag></td>
                <td>{{ categoryLabel(f.category) }}<div class="fh-muted">{{ f.code }}</div></td>
                <td class="fh-wrap">
                  <div class="fh-strong">{{ f.message }}</div>
                  <div v-if="f.entity_type || f.entity_id" class="fh-muted">
                    {{ f.entity_type }}: {{ f.entity_name || f.entity_id }}
                  </div>
                </td>
                <td class="fh-wrap">
                  <div v-if="f.detail">{{ f.detail }}</div>
                  <div class="fh-muted">{{ f.key }}</div>
                </td>
                <td class="fh-wrap">
                  <template v-if="f.dismissed">
                    <NkTag size="sm" type="info">已忽略</NkTag>
                    <div class="fh-muted">{{ f.dismissed_by }} · {{ formatTime(f.dismissed_at) }}</div>
                    <div v-if="f.dismiss_note" class="fh-muted">备注：{{ f.dismiss_note }}</div>
                  </template>
                  <span v-else class="fh-muted">—</span>
                </td>
                <td>
                  <div class="fh-row-actions">
                    <NkButton
                      v-if="f.fix_action && !f.dismissed && can('finance.health', 'update')"
                      size="xs"
                      type="primary"
                      :loading="fixingKey === f.key"
                      @click="handleFix(f)"
                    >{{ f.fix_action.label || f.fix_action.id }}</NkButton>
                    <NkButton
                      v-if="!f.dismissed && can('finance.health', 'update')"
                      size="xs"
                      @click="openDismiss(f)"
                    >忽略</NkButton>
                    <router-link v-if="f.navigate_to" class="fh-link" :to="resolveNavigate(f.navigate_to)">跳转处理 →</router-link>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </NkCard>

      <NkCard class="fh-section">
        <template #header>忽略记录（{{ dismissals.length }}）</template>
        <div class="fh-table-wrap">
          <table class="fh-table fh-table--compact">
            <thead>
              <tr>
                <th>检查项</th>
                <th>实体</th>
                <th>备注</th>
                <th>操作人</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="dismissals.length === 0">
                <td colspan="5" class="fh-empty">暂无忽略记录</td>
              </tr>
              <tr v-for="d in dismissals" :key="d.id">
                <td class="fh-wrap">{{ d.code }}<div class="fh-muted">{{ d.finding_key }}</div></td>
                <td>{{ d.entity_type }}: {{ d.entity_id }}</td>
                <td class="fh-wrap">{{ d.note || '—' }}</td>
                <td>{{ d.dismissed_by || '—' }}</td>
                <td>{{ formatTime(d.updated_at) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </NkCard>
    </template>
    <NkEmpty v-else description="暂无财务健康数据" />

    <NkDialog
      v-model:visible="dismissDialog"
      title="忽略该检查项"
      width="460px"
      :loading="dismissSaving"
      confirm-text="确认忽略"
      @confirm="submitDismiss"
    >
      <div class="fh-form">
        <div class="fh-muted">数据发生变化后该忽略会自动失效，finding 将重新出现。</div>
        <div v-if="dismissTarget" class="fh-dismiss-target">
          <div class="fh-strong">{{ dismissTarget.message }}</div>
          <div class="fh-muted">{{ dismissTarget.key }}</div>
        </div>
        <div class="fh-field">
          <label class="fh-label">忽略备注</label>
          <NkTextarea v-model="dismissNote" placeholder="可选，记录忽略原因" />
        </div>
      </div>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import { useAuthStore } from '@/stores/auth'
import {
  dismissFinanceFinding,
  fixFinanceFinding,
  getFinanceHealthFindings,
  listFinanceHealthDismissals,
  runFinanceHealthChecks,
} from '@/api/financehealth'
import type { CheckResponse, Dismissal, Finding } from '@/types/financehealth'

const auth = useAuthStore()
const can = (resource: string, action: string) => auth.hasPermission(resource, action)

const loading = ref(false)
const running = ref(false)
const resp = ref<CheckResponse | null>(null)
const dismissals = ref<Dismissal[]>([])
const category = ref('')
const severityFilter = ref('')
const showDismissed = ref(false)

const categoryLabels: Record<string, string> = {
  ledger: '复式账',
  accounts: '账户',
  fx: '汇率',
  investments: '投资分析',
  food: '美食储值',
  insurance: '保险',
  retirement: '退休规划',
  wellness: '个人健康',
  goals: '理财目标',
  rebalance: '资产再平衡',
  budget: '预算执行',
  scheduler: '调度任务',
  auth: '认证与 API Key',
}
const severityLabels: Record<string, string> = {
  critical: '严重',
  error: '错误',
  warning: '警告',
  info: '提示',
}
const severityTags: Record<string, any> = {
  critical: 'danger',
  error: 'danger',
  warning: 'warning',
  info: 'info',
}
const categoryOptions = computed(() => {
  const categories = resp.value?.categories || []
  return [
    { label: '全部分类', value: '' },
    ...categories.map((c) => ({ label: categoryLabel(c), value: c })),
  ]
})
const severityFilterOptions = [
  { label: '全部级别', value: '' },
  { label: '严重', value: 'critical' },
  { label: '错误', value: 'error' },
  { label: '警告', value: 'warning' },
  { label: '提示', value: 'info' },
]

function categoryLabel(c: string) {
  return categoryLabels[c] || c
}
function severityLabel(s: string) {
  return severityLabels[s] || s
}
function severityTag(s: string) {
  return severityTags[s] || 'info'
}
function formatTime(v?: string) {
  if (!v) return '-'
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString('zh-CN')
}

// 后端 finding 的 navigate_to 使用旧短路径（如 /asset、/ia），映射到前端模块路由。
const navigateMap: Record<string, string> = {
  '/asset': '/modules/zzz/asset',
  '/asset?tab=retirement': '/modules/zzz/asset?tab=retirement',
  '/asset?tab=wellness': '/modules/zzz/wellness',
  '/wellness': '/modules/zzz/wellness',
  '/modules/zzz/wellness': '/modules/zzz/wellness',
  '/asset?tab=financehealth': '/modules/zzz/asset?tab=financehealth',
  '/asset?tab=goals': '/modules/zzz/asset?tab=goals',
  '/asset?tab=rebalance': '/modules/zzz/asset?tab=rebalance',
  '/asset?tab=budget': '/modules/zzz/asset?tab=budget',
  '/ia': '/modules/zzz/ia',
  '/goals': '/modules/zzz/asset?tab=goals',
  '/wealth': '/modules/zzz/asset?tab=wealth',
  '/rebalance': '/modules/zzz/asset?tab=rebalance',
  '/financehealth': '/modules/zzz/asset?tab=financehealth',
  '/food?tab=stored': '/modules/zzz/food?tab=stored',
  '/food?tab=offers': '/modules/zzz/food?tab=offers',
}
function resolveNavigate(path?: string) {
  if (!path) return '/dashboard'
  return navigateMap[path] || path
}

const filteredFindings = computed(() => {
  const items = resp.value?.findings || []
  return items.filter((f) => {
    if (!showDismissed.value && f.dismissed) return false
    if (severityFilter.value && f.severity !== severityFilter.value) return false
    return true
  })
})

async function load() {
  loading.value = true
  try {
    const res = await getFinanceHealthFindings(category.value || undefined)
    resp.value = res.data
  } catch (e: any) {
    resp.value = null
    NKMessage.error(e?.message || '加载财务健康检查失败')
  } finally {
    loading.value = false
  }
}

async function runChecks() {
  running.value = true
  try {
    const res = await runFinanceHealthChecks(category.value || undefined)
    resp.value = res.data
    NKMessage.success(`检查完成，发现 ${res.data?.summary?.open ?? 0} 项待处理`)
    await loadDismissals()
  } catch (e: any) {
    NKMessage.error(e?.message || '执行检查失败')
  } finally {
    running.value = false
  }
}

async function loadDismissals() {
  try {
    const res = await listFinanceHealthDismissals()
    dismissals.value = res.data || []
  } catch {
    dismissals.value = []
  }
}

// ==================== 忽略 ====================
const dismissDialog = ref(false)
const dismissTarget = ref<Finding | null>(null)
const dismissNote = ref('')
const dismissSaving = ref(false)

function openDismiss(f: Finding) {
  dismissTarget.value = f
  dismissNote.value = ''
  dismissDialog.value = true
}

async function submitDismiss() {
  if (!dismissTarget.value) return
  dismissSaving.value = true
  try {
    await dismissFinanceFinding({
      key: dismissTarget.value.key,
      data_hash: dismissTarget.value.data_hash,
      note: dismissNote.value.trim(),
    })
    NKMessage.success('已忽略该检查项')
    dismissDialog.value = false
    await Promise.all([load(), loadDismissals()])
  } catch (e: any) {
    NKMessage.error(e?.message || '忽略失败')
    // 数据可能已变化导致 hash 不一致，刷新最新检查结果。
    await load()
  } finally {
    dismissSaving.value = false
  }
}

// ==================== 自动修复 ====================
const fixingKey = ref('')

async function handleFix(f: Finding) {
  if (!f.fix_action) return
  if (!window.confirm(`执行安全修复「${f.fix_action.label || f.fix_action.id}」？`)) return
  fixingKey.value = f.key
  try {
    const res = await fixFinanceFinding({
      key: f.key,
      data_hash: f.data_hash,
      action: f.fix_action.id,
    })
    const result = res.data
    if (result?.status === 'success') {
      NKMessage.success(result.message || '修复完成')
    } else {
      NKMessage.warning(result?.message || '修复未成功，请查看日志')
    }
    await Promise.all([load(), loadDismissals()])
  } catch (e: any) {
    NKMessage.error(e?.message || '修复失败')
    await load()
  } finally {
    fixingKey.value = ''
  }
}

onMounted(() => {
  load()
  loadDismissals()
})
</script>

<style lang="scss" scoped>
.fh-page {
  padding: $nk-spacing-lg;
}
.fh-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
  flex-wrap: wrap;
}
.fh-title {
  margin: 0;
  font-size: $nk-font-size-xl;
  font-weight: $nk-font-weight-semibold;
  color: $nk-color-neutral-900;
}
.fh-subtitle {
  margin-top: 4px;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-500;
}
.fh-actions {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.fh-meta {
  display: flex;
  gap: $nk-spacing-lg;
  flex-wrap: wrap;
  margin-bottom: $nk-spacing-md;
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
}
.fh-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
}
.fh-stat {
  &__label { font-size: $nk-font-size-sm; color: $nk-color-neutral-500; }
  &__value { margin-top: 6px; font-size: 22px; font-weight: 700; color: $nk-color-neutral-900; }
  &--critical .fh-stat__value { color: $nk-color-error; }
  &--error .fh-stat__value { color: $nk-color-error; }
  &--warning .fh-stat__value { color: $nk-color-warning; }
}
.fh-section {
  margin-bottom: $nk-spacing-md;
  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }
}
.fh-inline {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.fh-check {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-600;
}
.fh-table-wrap {
  overflow-x: auto;
}
.fh-table {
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
  &--compact th, &--compact td {
    padding: 7px 10px;
    font-size: $nk-font-size-xs;
  }
}
.fh-row--dismissed td {
  background: $nk-color-neutral-50;
  color: $nk-color-neutral-500;
}
.fh-wrap {
  white-space: normal !important;
  min-width: 180px;
  max-width: 360px;
  line-height: 1.5;
}
.fh-empty {
  text-align: center !important;
  color: $nk-color-neutral-400 !important;
  padding: $nk-spacing-lg !important;
}
.fh-strong {
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-900;
}
.fh-muted {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
  white-space: normal;
}
.fh-row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.fh-link {
  font-size: $nk-font-size-xs;
  color: $nk-color-primary-600;
  text-decoration: none;
  white-space: nowrap;
  &:hover { text-decoration: underline; }
}
.fh-form {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-md;
}
.fh-field {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-xs;
}
.fh-label {
  font-size: $nk-font-size-sm;
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-600;
}
.fh-dismiss-target {
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
}
@media (max-width: 640px) {
  .fh-page { padding: $nk-spacing-md; }
}
</style>
