<template>
  <div class="md-page">
    <div class="md-header" :class="{ 'md-header--embedded': embedded }">
      <div v-if="!embedded">
        <h2 class="md-title">市场数据源</h2>
        <div class="md-subtitle">FX / 行情 Provider 优先级、启用与熔断健康；历史/反向/传递 FX 解析与 GBp/GBX 归一化</div>
      </div>
      <div class="md-actions">
        <NkButton size="sm" :loading="loadingProviders" @click="loadProviders">刷新 Provider</NkButton>
      </div>
    </div>

    <!-- FX Providers -->
    <NkCard class="md-section">
      <template #header>
        <div class="md-card-head">
          <span>FX Provider（{{ fxProviders.length }}）</span>
          <span class="md-muted">按优先级数值从小到大尝试；每个 Provider 独立熔断</span>
        </div>
      </template>
      <NkLoading v-if="loadingProviders && !fxProviders.length" />
      <div v-else class="md-table-wrap">
        <table class="md-table">
          <thead>
            <tr>
              <th>Provider</th>
              <th class="text-right">优先级</th>
              <th>启用</th>
              <th>熔断状态</th>
              <th class="text-right">连续失败 / 阈值</th>
              <th class="text-right">成功 / 失败</th>
              <th>最近成功</th>
              <th>最近错误</th>
              <th>冷却（秒）</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!fxProviders.length">
              <td colspan="10" class="md-empty">暂无 FX Provider</td>
            </tr>
            <tr v-for="p in fxProviders" :key="p.name">
              <td>
                <div class="md-strong">{{ p.name }}</div>
                <div class="md-muted">{{ p.kind }}</div>
              </td>
              <td class="text-right">{{ p.priority }}</td>
              <td><NkTag :type="p.enabled ? 'success' : 'info'">{{ p.enabled ? '启用' : '禁用' }}</NkTag></td>
              <td><NkTag :type="circuitTag(p.circuit_state)">{{ circuitLabel(p.circuit_state) }}</NkTag></td>
              <td class="text-right">{{ p.consecutive_failures }} / {{ p.failure_threshold }}</td>
              <td class="text-right">{{ p.successes }} / {{ p.failures }}</td>
              <td>{{ formatTime(p.last_success_at) }}</td>
              <td class="md-wrap">
                <span v-if="p.last_error" class="md-danger">{{ p.last_error }}</span>
                <span v-else class="md-muted">—</span>
                <div v-if="p.last_error_at" class="md-muted">{{ formatTime(p.last_error_at) }}</div>
              </td>
              <td>
                {{ Number(p.cooldown_seconds || 0).toFixed(0) }}
                <div v-if="p.open_until" class="md-muted">至 {{ formatTime(p.open_until) }}</div>
              </td>
              <td>
                <NkButton v-if="canUpdateFx" size="xs" @click="openProviderDialog(p)">调整</NkButton>
                <span v-else class="md-muted">只读</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <!-- Quote Providers -->
    <NkCard class="md-section">
      <template #header>
        <div class="md-card-head">
          <span>行情 Provider（{{ quoteProviders.length }}）</span>
          <span class="md-muted">投资分析实时行情 fallback 与健康状态（只读）</span>
        </div>
      </template>
      <NkLoading v-if="loadingProviders && !quoteProviders.length" />
      <div v-else class="md-table-wrap">
        <table class="md-table md-table--compact">
          <thead>
            <tr>
              <th>Provider</th>
              <th class="text-right">优先级</th>
              <th>启用</th>
              <th>熔断状态</th>
              <th class="text-right">连续失败 / 阈值</th>
              <th class="text-right">成功 / 失败</th>
              <th>最近成功</th>
              <th>最近错误</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!quoteProviders.length">
              <td colspan="8" class="md-empty">暂无行情 Provider</td>
            </tr>
            <tr v-for="p in quoteProviders" :key="p.name">
              <td class="md-strong">{{ p.name }}</td>
              <td class="text-right">{{ p.priority }}</td>
              <td><NkTag :type="p.enabled ? 'success' : 'info'">{{ p.enabled ? '启用' : '禁用' }}</NkTag></td>
              <td><NkTag :type="circuitTag(p.circuit_state)">{{ circuitLabel(p.circuit_state) }}</NkTag></td>
              <td class="text-right">{{ p.consecutive_failures }} / {{ p.failure_threshold }}</td>
              <td class="text-right">{{ p.successes }} / {{ p.failures }}</td>
              <td>{{ formatTime(p.last_success_at) }}</td>
              <td class="md-wrap">
                <span v-if="p.last_error" class="md-danger">{{ p.last_error }}</span>
                <span v-else class="md-muted">—</span>
                <div v-if="p.last_error_at" class="md-muted">{{ formatTime(p.last_error_at) }}</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <!-- FX Resolver -->
    <NkCard class="md-section">
      <template #header>
        <div class="md-card-head">
          <span>FX 解析器</span>
          <span class="md-muted">支持历史最近可用、直接/反向/传递推导、GBp/GBX 归一化、过期标记</span>
        </div>
      </template>
      <div class="md-resolve-form">
        <div class="md-field">
          <label class="md-label">基准币种 *</label>
          <NkInput v-model="resolveForm.base" size="sm" placeholder="如 USD / GBX / CNY" />
        </div>
        <div class="md-field">
          <label class="md-label">报价币种 *</label>
          <NkInput v-model="resolveForm.quote" size="sm" placeholder="如 CNY / USD" />
        </div>
        <div class="md-field">
          <label class="md-label">查询日期</label>
          <NkInput v-model="resolveForm.date" type="date" size="sm" />
        </div>
        <div class="md-field md-field--sm">
          <label class="md-label">最大过期天数</label>
          <NkInput v-model.number="resolveForm.max_stale_days" type="number" size="sm" placeholder="7" />
        </div>
        <NkButton size="sm" type="primary" :loading="resolving" @click="handleResolve">解析汇率</NkButton>
      </div>
      <div v-if="resolveError" class="md-error-box">{{ resolveError }}</div>
      <template v-if="resolved">
        <div class="md-resolve-result">
          <div class="md-result-main">
            <span class="md-result-rate">{{ formatRate(resolved.rate) }}</span>
            <span class="md-muted">
              1 {{ resolved.base_currency }} = {{ formatRate(resolved.rate) }} {{ resolved.quote_currency }}
            </span>
            <div class="md-result-tags">
              <NkTag :type="derivationTag(resolved.derivation)">{{ derivationLabel(resolved.derivation) }}</NkTag>
              <NkTag :type="resolved.stale ? 'warning' : 'success'">{{ resolved.stale ? '已过期' : '数据新鲜' }}</NkTag>
              <NkTag v-if="resolved.requested_base !== resolved.base_currency || resolved.requested_quote !== resolved.quote_currency" type="info">
                请求 {{ resolved.requested_base }} → {{ resolved.requested_quote }}
              </NkTag>
            </div>
          </div>
          <table class="md-table md-table--compact md-result-table">
            <tbody>
              <tr>
                <td class="md-result-label">汇率日期 / 来源</td>
                <td>{{ resolved.rate_date || '—' }} · {{ resolved.source || '—' }}</td>
              </tr>
              <tr>
                <td class="md-result-label">推导路径</td>
                <td>{{ resolved.path?.length ? resolved.path.join(' → ') : '—' }}（{{ resolved.derivation || '—' }}）</td>
              </tr>
              <tr>
                <td class="md-result-label">数据时效</td>
                <td>{{ resolved.age_days }} 天前 / 最大允许 {{ resolved.max_stale_days }} 天</td>
              </tr>
            </tbody>
          </table>
          <div v-if="resolved.warnings?.length" class="md-warnings">
            <div v-for="(w, i) in resolved.warnings" :key="i">⚠ {{ w }}</div>
          </div>
        </div>
      </template>
      <div v-else-if="!resolveError" class="md-muted md-resolve-hint">输入币种对并点击「解析汇率」查看推导结果与来源。</div>
    </NkCard>

    <!-- 调整 FX Provider -->
    <NkDialog
      v-model:visible="providerDialog"
      :title="`调整 FX Provider · ${providerForm.name}`"
      width="420px"
      :loading="savingProvider"
      confirm-text="保存"
      @confirm="saveProvider"
    >
      <div class="md-form">
        <div class="md-field">
          <label class="md-label">优先级（数值越小越优先）</label>
          <NkInput v-model.number="providerForm.priority" type="number" />
        </div>
        <div class="md-field">
          <label class="md-label">启用状态</label>
          <label class="md-check"><NkSwitch v-model="providerForm.enabled" size="sm" /> 启用该 Provider</label>
        </div>
        <div class="md-muted">Provider 启用与优先级保存到配置中心 system_config，重启后仍生效；配置中心不可用时仅当前进程生效。</div>
      </div>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import { useAuthStore } from '@/stores/auth'
import {
  listFxProviders,
  listQuoteProviders,
  resolveFxRate,
  updateFxProvider,
} from '@/api/marketdata'
import type { ProviderHealth, ResolvedRate } from '@/types/marketdata'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })

const auth = useAuthStore()
const canUpdateFx = computed(() => auth.hasPermission('asset.fx', 'update'))

const loadingProviders = ref(false)
const fxProviders = ref<ProviderHealth[]>([])
const quoteProviders = ref<ProviderHealth[]>([])

const circuitLabels: Record<string, string> = {
  closed: '正常（closed）',
  open: '熔断中（open）',
  half_open: '半开探测（half_open）',
  disabled: '禁用（disabled）',
}
const circuitTags: Record<string, any> = {
  closed: 'success',
  open: 'danger',
  half_open: 'warning',
  disabled: 'info',
}
const derivationLabels: Record<string, string> = {
  identity: '同币种',
  direct: '直接汇率',
  reverse: '反向推导',
  transitive: '传递推导',
}
const derivationTags: Record<string, any> = {
  identity: 'info',
  direct: 'success',
  reverse: 'warning',
  transitive: 'warning',
}

function circuitLabel(v: string) {
  return circuitLabels[v] || v
}
function circuitTag(v: string) {
  return circuitTags[v] || 'info'
}
function derivationLabel(v: string) {
  return derivationLabels[v] || v
}
function derivationTag(v: string) {
  return derivationTags[v] || 'info'
}
function formatTime(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('zh-CN')
}
function formatRate(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '-'
  return Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

async function loadProviders() {
  loadingProviders.value = true
  try {
    const results = await Promise.allSettled([listFxProviders(), listQuoteProviders()])
    if (results[0].status === 'fulfilled') {
      fxProviders.value = results[0].value.data || []
    } else {
      fxProviders.value = []
      NKMessage.error((results[0].reason as any)?.message || '加载 FX Provider 失败')
    }
    if (results[1].status === 'fulfilled') {
      quoteProviders.value = results[1].value.data || []
    } else {
      quoteProviders.value = []
    }
  } finally {
    loadingProviders.value = false
  }
}

// ==================== FX Provider 调整 ====================
const providerDialog = ref(false)
const savingProvider = ref(false)
const providerForm = reactive({ name: '', enabled: true, priority: 10 })

function openProviderDialog(p: ProviderHealth) {
  Object.assign(providerForm, { name: p.name, enabled: p.enabled, priority: p.priority })
  providerDialog.value = true
}

async function saveProvider() {
  const priority = Number(providerForm.priority)
  if (!Number.isFinite(priority) || priority < 0) {
    NKMessage.error('优先级需为非负整数')
    return
  }
  savingProvider.value = true
  try {
    const res = await updateFxProvider(providerForm.name, {
      enabled: providerForm.enabled,
      priority,
    })
    fxProviders.value = res.data || fxProviders.value
    NKMessage.success('FX Provider 配置已更新')
    providerDialog.value = false
  } catch (e: any) {
    NKMessage.error(e?.message || '更新 FX Provider 失败')
  } finally {
    savingProvider.value = false
  }
}

// ==================== FX 解析 ====================
const resolving = ref(false)
const resolved = ref<ResolvedRate | null>(null)
const resolveError = ref('')
const resolveForm = reactive({
  base: 'USD',
  quote: 'CNY',
  date: '',
  max_stale_days: 7,
})

async function handleResolve() {
  const base = String(resolveForm.base || '').trim()
  const quote = String(resolveForm.quote || '').trim()
  if (!base || !quote) {
    NKMessage.error('请填写基准币种和报价币种')
    return
  }
  const maxStale = Number(resolveForm.max_stale_days) || undefined
  if (maxStale != null && (!Number.isInteger(maxStale) || maxStale <= 0)) {
    NKMessage.error('最大过期天数必须为正整数')
    return
  }
  resolving.value = true
  resolveError.value = ''
  try {
    const res = await resolveFxRate({
      base,
      quote,
      date: resolveForm.date || undefined,
      max_stale_days: maxStale,
    })
    resolved.value = res.data
  } catch (e: any) {
    resolved.value = null
    resolveError.value = e?.message || '汇率解析失败'
  } finally {
    resolving.value = false
  }
}

onMounted(loadProviders)
</script>

<style lang="scss" scoped>
.md-page {
  padding: $nk-spacing-lg;
}
.md-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-lg;
  flex-wrap: wrap;
}
.md-title {
  margin: 0;
  font-size: $nk-font-size-xl;
  font-weight: $nk-font-weight-semibold;
  color: $nk-color-neutral-900;
}
.md-header--embedded { justify-content: flex-end; }
.md-subtitle {
  margin-top: 4px;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-500;
}
.md-section {
  margin-bottom: $nk-spacing-md;
}
.md-card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.md-table-wrap {
  overflow-x: auto;
}
.md-table {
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
  .text-right { text-align: right; }
  &--compact th, &--compact td {
    padding: 7px 10px;
    font-size: $nk-font-size-xs;
  }
}
.md-empty {
  text-align: center !important;
  color: $nk-color-neutral-400 !important;
  padding: $nk-spacing-lg !important;
}
.md-wrap {
  white-space: normal !important;
  min-width: 180px;
  max-width: 320px;
  line-height: 1.5;
}
.md-strong {
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-900;
}
.md-muted {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
  white-space: normal;
}
.md-danger { color: $nk-color-error; }
.md-resolve-form {
  display: flex;
  align-items: flex-end;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
  margin-bottom: $nk-spacing-md;
}
.md-field {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-xs;
  min-width: 150px;
  &--sm { min-width: 110px; width: 110px; }
}
.md-label {
  font-size: $nk-font-size-xs;
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-600;
}
.md-form {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-md;
}
.md-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-700;
}
.md-error-box {
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: color-mix(in srgb, $nk-color-error 10%, transparent);
  color: $nk-color-error;
  font-size: $nk-font-size-sm;
  white-space: normal;
}
.md-warnings {
  margin-top: $nk-spacing-sm;
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: color-mix(in srgb, $nk-color-warning 12%, transparent);
  color: $nk-color-warning;
  font-size: $nk-font-size-sm;
  line-height: 1.6;
}
.md-resolve-result {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-md;
}
.md-result-main {
  display: flex;
  align-items: baseline;
  gap: $nk-spacing-md;
  flex-wrap: wrap;
}
.md-result-rate {
  font-size: $nk-font-size-2xl;
  font-weight: 700;
  color: $nk-color-neutral-900;
}
.md-result-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.md-result-table {
  max-width: 720px;
}
.md-result-label {
  width: 160px;
  color: $nk-color-neutral-500 !important;
}
.md-resolve-hint {
  margin-top: $nk-spacing-sm;
}
@media (max-width: 640px) {
  .md-page { padding: $nk-spacing-md; }
  .md-field { flex: 1 1 100%; width: 100%; }
}
</style>
