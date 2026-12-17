<template>
  <div class="obs-page">
    <div class="obs-header">
      <div>
        <h2 class="obs-title">可观测性与告警</h2>
        <div class="obs-subtitle">财务健康 · 调度任务 · 备份任务 · 导入待复核 · Webhook 告警的统一状态与 Prometheus 指标</div>
      </div>
      <div class="obs-actions">
        <NkButton size="sm" :loading="loading" @click="loadAll">刷新</NkButton>
        <NkButton v-if="canScan" size="sm" type="primary" :loading="scanning" @click="handleScan">立即扫描告警</NkButton>
      </div>
    </div>

    <div v-if="scanResult" class="obs-scan-result" :class="scanResult.failed || scanResult.no_webhook_target ? 'obs-scan-result--warn' : 'obs-scan-result--ok'">
      <div class="obs-scan-result__head">
        <strong>最近一次手动扫描结果</strong>
        <NkButton size="xs" variant="ghost" @click="scanResult = null">关闭</NkButton>
      </div>
      <div class="obs-scan-result__stats">
        <span>扫描 {{ scanResult.scanned }}</span>
        <span>已发送 {{ scanResult.alerts_sent }}</span>
        <span>冷却跳过 {{ scanResult.skipped }}</span>
        <span :class="scanResult.failed ? 'obs-danger' : ''">失败 {{ scanResult.failed }}</span>
        <NkTag v-if="scanResult.no_webhook_target" type="warning">无 Webhook 目标（需配置标签 observability）</NkTag>
      </div>
      <div v-if="scanResult.errors?.length" class="obs-scan-result__errors">
        <div v-for="(err, i) in scanResult.errors" :key="i">{{ err }}</div>
      </div>
    </div>

    <NkLoading v-if="loading && !snapshot" />
    <template v-else-if="snapshot">
      <div class="obs-status-bar">
        <div class="obs-status-bar__left">
          <NkTag :type="snapshot.status === 'ok' ? 'success' : 'warning'">
            {{ snapshot.status === 'ok' ? '整体正常（ok）' : '存在异常（degraded）' }}
          </NkTag>
          <span class="obs-muted">生成时间：{{ formatTime(snapshot.generated_at) }}</span>
        </div>
        <span class="obs-muted">Prometheus 指标：/api/v1/zzz-observability/metrics</span>
      </div>

      <div v-if="snapshot.warnings?.length" class="obs-warnings">
        <div v-for="(w, i) in snapshot.warnings" :key="i">⚠ {{ w }}</div>
      </div>

      <div class="obs-grid">
        <NkCard class="obs-card">
          <template #header>
            <div class="obs-card-head">
              <span>财务健康</span>
              <NkTag :type="snapshot.finance_health.available ? 'success' : 'warning'">
                {{ snapshot.finance_health.available ? '可用' : '不可用' }}
              </NkTag>
            </div>
          </template>
          <div class="obs-metric-row"><span>待处理 / 总计</span><strong>{{ snapshot.finance_health.summary.open }} / {{ snapshot.finance_health.summary.total }}</strong></div>
          <div class="obs-metric-row"><span>严重 / 错误</span><strong :class="criticalErrorClass">{{ snapshot.finance_health.summary.critical }} / {{ snapshot.finance_health.summary.error }}</strong></div>
          <div class="obs-metric-row"><span>警告 / 提示</span><strong>{{ snapshot.finance_health.summary.warning }} / {{ snapshot.finance_health.summary.info }}</strong></div>
          <div class="obs-metric-row"><span>已忽略</span><strong>{{ snapshot.finance_health.summary.dismissed }}</strong></div>
          <div v-if="snapshot.finance_health.categories?.length" class="obs-muted obs-card-foot">
            分类：{{ snapshot.finance_health.categories.join('、') }}
          </div>
        </NkCard>

        <NkCard class="obs-card">
          <template #header>调度任务（近 24 小时）</template>
          <div class="obs-metric-row"><span>活跃 / 暂停任务</span><strong>{{ snapshot.scheduler.tasks_active }} / {{ snapshot.scheduler.tasks_paused }}</strong></div>
          <div class="obs-metric-row"><span>成功日志</span><strong class="obs-success">{{ snapshot.scheduler.logs_success_24h }}</strong></div>
          <div class="obs-metric-row"><span>失败 / 超时日志</span><strong :class="failedClass(snapshot.scheduler.logs_failed_24h + snapshot.scheduler.logs_timeout_24h)">{{ snapshot.scheduler.logs_failed_24h }} / {{ snapshot.scheduler.logs_timeout_24h }}</strong></div>
          <div class="obs-metric-row"><span>运行中</span><strong>{{ snapshot.scheduler.logs_running }}</strong></div>
        </NkCard>

        <NkCard class="obs-card">
          <template #header>备份任务（近 24 小时）</template>
          <div class="obs-metric-row"><span>成功 / 失败</span><strong :class="failedClass(snapshot.backups.failed)">{{ snapshot.backups.success }} / {{ snapshot.backups.failed }}</strong></div>
          <div class="obs-metric-row"><span>等待 / 运行中</span><strong>{{ snapshot.backups.pending }} / {{ snapshot.backups.running }}</strong></div>
          <div class="obs-card-foot">
            <div v-if="snapshot.backups.recent_failed?.length" class="obs-sub-list">
              <div v-for="job in snapshot.backups.recent_failed" :key="job.id" class="obs-sub-item">
                <span>#{{ job.id }} {{ job.type || 'backup' }}</span>
                <span>{{ formatTime(job.finished_at) }}</span>
                <div class="obs-danger">{{ job.error || '失败' }}</div>
              </div>
            </div>
            <span v-else class="obs-muted">近 24 小时无失败备份任务</span>
          </div>
        </NkCard>

        <NkCard class="obs-card">
          <template #header>导入待复核与告警</template>
          <div class="obs-metric-row"><span>待复核行数</span><strong :class="failedClass(snapshot.import_review.needs_review_rows)">{{ snapshot.import_review.needs_review_rows }}</strong></div>
          <div class="obs-metric-row"><span>涉及批次数</span><strong>{{ snapshot.import_review.batches }}</strong></div>
          <div class="obs-metric-row"><span>告警跟踪键</span><strong>{{ snapshot.alerts.tracked_keys }}</strong></div>
          <div class="obs-metric-row"><span>近 24h 已发送</span><strong>{{ snapshot.alerts.sent_24h }}</strong></div>
          <div class="obs-metric-row"><span>最近发送时间</span><strong class="obs-small">{{ formatTime(snapshot.alerts.last_sent_at) }}</strong></div>
        </NkCard>
      </div>

      <NkCard class="obs-section">
        <template #header>
          <div class="obs-card-head">
            <span>告警状态记录（{{ alerts.length }}）</span>
            <div class="obs-inline">
              <NkSelect v-model="alertLimit" :options="limitOptions" size="sm" style="width: 110px" @change="loadAlerts" />
              <NkButton size="sm" :loading="loadingAlerts" @click="loadAlerts">刷新告警</NkButton>
            </div>
          </div>
        </template>
        <div class="obs-table-wrap">
          <table class="obs-table">
            <thead>
              <tr>
                <th>级别</th>
                <th>告警键 / 标题</th>
                <th>消息</th>
                <th>发送状态</th>
                <th class="text-right">尝试次数</th>
                <th>最近发送</th>
                <th>最近错误</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="alerts.length === 0">
                <td colspan="8" class="obs-empty">暂无告警状态记录</td>
              </tr>
              <tr v-for="a in alerts" :key="a.id">
                <td><NkTag :type="severityTag(a.severity)">{{ a.severity || '-' }}</NkTag></td>
                <td class="obs-wrap">
                  <div class="obs-strong">{{ a.title || '-' }}</div>
                  <div class="obs-muted">{{ a.alert_key }}</div>
                </td>
                <td class="obs-wrap">{{ a.message || '—' }}</td>
                <td>
                  <NkTag :type="a.webhook_sent ? 'success' : 'warning'">{{ a.webhook_sent ? '已发送' : '未发送' }}</NkTag>
                </td>
                <td class="text-right">{{ a.attempts }}</td>
                <td>{{ formatTime(a.last_sent_at) }}</td>
                <td class="obs-wrap">
                  <span v-if="a.last_error" class="obs-danger">{{ a.last_error }}</span>
                  <span v-else class="obs-muted">—</span>
                </td>
                <td>{{ formatTime(a.updated_at) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </NkCard>

      <NkCard class="obs-section">
        <template #header>
          <div class="obs-card-head">
            <span>Prometheus 指标文本</span>
            <NkButton size="sm" :loading="loadingMetrics" @click="loadMetrics">重新采集</NkButton>
          </div>
        </template>
        <pre v-if="metricsText" class="obs-metrics">{{ metricsText }}</pre>
        <NkEmpty v-else description="暂无指标文本" />
      </NkCard>
    </template>
    <NkEmpty v-else description="暂无可观测性数据" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import { useAuthStore } from '@/stores/auth'
import {
  getObservabilityMetrics,
  getObservabilityStatus,
  listObservabilityAlerts,
  scanObservabilityAlerts,
} from '@/api/observability'
import type {
  AlertScanResult,
  ObservabilityAlertState,
  ObservabilitySnapshot,
} from '@/types/observability'

const auth = useAuthStore()
const canScan = computed(() => auth.hasPermission('observability', 'update'))

const loading = ref(false)
const scanResult = ref<AlertScanResult | null>(null)
const snapshot = ref<ObservabilitySnapshot | null>(null)
const alerts = ref<ObservabilityAlertState[]>([])
const alertLimit = ref(50)
const loadingAlerts = ref(false)
const scanning = ref(false)
const metricsText = ref('')
const loadingMetrics = ref(false)

const limitOptions = [
  { label: '最近 20 条', value: 20 },
  { label: '最近 50 条', value: 50 },
  { label: '最近 100 条', value: 100 },
  { label: '最近 200 条', value: 200 },
]
const severityTags: Record<string, any> = {
  critical: 'danger',
  error: 'danger',
  warning: 'warning',
  info: 'info',
}

const criticalErrorClass = computed(() => {
  const s = snapshot.value?.finance_health.summary
  if (!s) return ''
  return s.critical + s.error > 0 ? 'obs-danger' : ''
})

function severityTag(severity: string) {
  return severityTags[severity] || 'info'
}
function failedClass(n: number) {
  return n > 0 ? 'obs-danger' : ''
}
function formatTime(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('zh-CN')
}

async function loadStatus() {
  try {
    const res = await getObservabilityStatus()
    snapshot.value = res.data
  } catch (e: any) {
    snapshot.value = null
    NKMessage.error(e?.message || '加载可观测性状态失败')
  }
}

async function loadAlerts() {
  loadingAlerts.value = true
  try {
    const res = await listObservabilityAlerts(Number(alertLimit.value) || 50)
    alerts.value = res.data?.items || []
  } catch (e: any) {
    alerts.value = []
    NKMessage.error(e?.message || '加载告警状态失败')
  } finally {
    loadingAlerts.value = false
  }
}

async function loadMetrics() {
  loadingMetrics.value = true
  try {
    metricsText.value = await getObservabilityMetrics()
  } catch (e: any) {
    metricsText.value = ''
    NKMessage.error(e?.message || '加载 Prometheus 指标失败')
  } finally {
    loadingMetrics.value = false
  }
}

async function loadAll() {
  loading.value = true
  try {
    await Promise.allSettled([loadStatus(), loadAlerts(), loadMetrics()])
  } finally {
    loading.value = false
  }
}

async function handleScan() {
  scanning.value = true
  try {
    const res = await scanObservabilityAlerts()
    scanResult.value = res.data
    if (res.data?.no_webhook_target) {
      NKMessage.warning('扫描完成，但未配置标签 observability 的 Webhook 目标')
    } else if (res.data?.failed) {
      NKMessage.warning(`扫描完成，失败 ${res.data.failed} 条`)
    } else {
      NKMessage.success(`扫描完成，发送 ${res.data?.alerts_sent ?? 0} 条告警`)
    }
    await Promise.allSettled([loadStatus(), loadAlerts(), loadMetrics()])
  } catch (e: any) {
    NKMessage.error(e?.message || '告警扫描失败')
  } finally {
    scanning.value = false
  }
}

onMounted(loadAll)
</script>

<style lang="scss" scoped>
.obs-page {
  padding: $nk-spacing-lg;
}
.obs-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
  flex-wrap: wrap;
}
.obs-title {
  margin: 0;
  font-size: $nk-font-size-xl;
  font-weight: $nk-font-weight-semibold;
  color: $nk-color-neutral-900;
}
.obs-subtitle {
  margin-top: 4px;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-500;
}
.obs-actions {
  display: flex;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.obs-scan-result {
  margin-bottom: $nk-spacing-md;
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  font-size: $nk-font-size-sm;
  white-space: normal;
  &--ok { background: color-mix(in srgb, $nk-color-success 10%, transparent); }
  &--warn { background: color-mix(in srgb, $nk-color-warning 12%, transparent); }
  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }
  &__stats {
    display: flex;
    gap: $nk-spacing-md;
    align-items: center;
    flex-wrap: wrap;
    color: $nk-color-neutral-700;
  }
  &__errors {
    margin-top: 6px;
    color: $nk-color-error;
    line-height: 1.6;
  }
}
.obs-status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
  margin-bottom: $nk-spacing-md;
  padding: 10px 14px;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
  &__left {
    display: flex;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }
}
.obs-warnings {
  margin-bottom: $nk-spacing-md;
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: color-mix(in srgb, $nk-color-warning 12%, transparent);
  color: $nk-color-warning;
  font-size: $nk-font-size-sm;
  line-height: 1.6;
}
.obs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
}
.obs-card {
  &-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }
  &-foot {
    margin-top: $nk-spacing-sm;
    padding-top: $nk-spacing-sm;
    border-top: 1px dashed $nk-color-neutral-200;
  }
}
.obs-metric-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: $nk-spacing-sm;
  padding: 5px 0;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-600;
  strong {
    color: $nk-color-neutral-900;
    font-size: $nk-font-size-base;
  }
}
.obs-section {
  margin-bottom: $nk-spacing-md;
}
.obs-inline {
  display: flex;
  align-items: center;
  gap: $nk-spacing-xs;
  flex-wrap: wrap;
}
.obs-table-wrap {
  overflow-x: auto;
}
.obs-table {
  width: 100%;
  border-collapse: collapse;
  th, td {
    padding: $nk-spacing-sm $nk-spacing-md;
    border-bottom: 1px solid $nk-color-neutral-100;
    text-align: left;
    vertical-align: top;
    white-space: nowrap;
    font-size: $nk-font-size-sm;
  }
  th {
    background: $nk-color-neutral-50;
    font-weight: $nk-font-weight-medium;
    color: $nk-color-neutral-600;
  }
  td { color: $nk-color-neutral-800; }
  .text-right { text-align: right; }
}
.obs-empty {
  text-align: center !important;
  color: $nk-color-neutral-400 !important;
  padding: $nk-spacing-lg !important;
}
.obs-wrap {
  white-space: normal !important;
  min-width: 180px;
  max-width: 340px;
  line-height: 1.5;
}
.obs-strong {
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-900;
}
.obs-muted {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
  white-space: normal;
}
.obs-small {
  font-size: $nk-font-size-xs !important;
}
.obs-success { color: $nk-color-success !important; }
.obs-danger { color: $nk-color-error !important; }
.obs-sub-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.obs-sub-item {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-700;
}
.obs-metrics {
  margin: 0;
  max-height: 360px;
  overflow: auto;
  padding: $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre;
}
@media (max-width: 640px) {
  .obs-page { padding: $nk-spacing-md; }
}
</style>
