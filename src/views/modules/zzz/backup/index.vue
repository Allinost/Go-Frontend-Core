<template>
  <div class="bk-page">
    <div class="bk-header">
      <div>
        <h2 class="bk-title">备份与恢复演练</h2>
        <div class="bk-subtitle">模块化导出（manifest / checksum / 异步任务）与只读恢复 dry-run 校验</div>
      </div>
      <div class="bk-actions">
        <NkButton v-if="canRead" size="sm" :loading="loadingJobs" @click="loadJobs">刷新任务</NkButton>
      </div>
    </div>

    <NkEmpty v-if="!canRead" description="需要 ops.backup.read 权限（默认仅管理员）" />

    <template v-else>
      <!-- 模块目录与创建导出 -->
      <NkCard class="bk-section">
        <template #header>
          <div class="bk-card-head">
            <span>新建导出任务</span>
            <span class="bk-muted">不选择模块表示全量导出；导出为异步任务，可在任务列表刷新状态</span>
          </div>
        </template>
        <NkLoading v-if="loadingModules && !modules.length" />
        <template v-else>
          <div class="bk-chips">
            <button
              v-for="m in modules"
              :key="m.name"
              type="button"
              class="bk-chip"
              :class="{ 'bk-chip--active': selectedModules.includes(m.name) }"
              @click="toggleModule(m.name)"
            >
              {{ m.name }}
              <span class="bk-chip__count">{{ m.tables.length }} 表</span>
            </button>
            <NkButton size="xs" variant="ghost" @click="selectedModules = []">清空选择（全量）</NkButton>
          </div>
          <div class="bk-module-tables">
            已选：{{ selectedModules.length ? selectedModules.join('、') : '全量（全部模块）' }}
          </div>
          <div class="bk-form-row" style="margin-top: 10px">
            <div class="bk-field bk-field--grow">
              <label class="bk-label">加密口令（可选，至少 8 个字符）</label>
              <NkInput
                v-model="exportPassword"
                type="password"
                size="sm"
                placeholder="留空则明文归档；加密备份恢复时需同一口令"
              />
            </div>
          </div>
          <div class="bk-inline">
            <NkButton
              v-if="canExecute"
              size="sm"
              type="primary"
              :loading="creating"
              :disabled="modules.length === 0"
              @click="handleCreateExport"
            >创建导出任务</NkButton>
            <span v-else class="bk-muted">当前账号无 ops.backup.execute 权限</span>
            <span v-if="modules.length" class="bk-muted">可选模块 {{ modules.length }} 个 / 表 {{ totalModuleTables }} 张</span>
          </div>
        </template>
      </NkCard>

      <!-- 任务列表 -->
      <NkCard class="bk-section">
        <template #header>
          <div class="bk-card-head">
            <span>备份任务（共 {{ jobsTotal }}）</span>
            <div class="bk-inline">
              <NkSelect v-model="filters.type" :options="typeFilterOptions" size="sm" style="width: 140px" @change="handleFilter" />
              <NkSelect v-model="filters.status" :options="statusFilterOptions" size="sm" style="width: 130px" @change="handleFilter" />
              <NkButton size="sm" :loading="loadingJobs" @click="loadJobs">刷新</NkButton>
            </div>
          </div>
        </template>
        <NkLoading v-if="loadingJobs && !jobs.length" />
        <template v-else>
          <div class="bk-table-wrap">
            <table class="bk-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>类型</th>
                  <th>状态</th>
                  <th>模块</th>
                  <th class="text-right">表 / 行</th>
                  <th class="text-right">大小</th>
                  <th>创建人 / 时间</th>
                  <th>完成时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="jobs.length === 0">
                  <td colspan="9" class="bk-empty">暂无备份任务</td>
                </tr>
                <tr v-for="job in jobs" :key="job.id">
                  <td>#{{ job.id }}</td>
                  <td>
                    <NkTag :type="job.type === 'export' ? 'info' : 'warning'">{{ typeLabel(job.type) }}</NkTag>
                    <NkTag v-if="job.encrypted" type="success" style="margin-left: 4px">加密</NkTag>
                  </td>
                  <td><NkTag :type="statusTag(job.status)">{{ statusLabel(job.status) }}</NkTag></td>
                  <td class="bk-wrap">{{ job.modules?.length ? job.modules.join('、') : '全量' }}</td>
                  <td class="text-right">{{ job.total_tables }} / {{ job.total_rows }}</td>
                  <td class="text-right">{{ formatSize(job.total_size) }}</td>
                  <td>
                    <div>{{ job.created_by || '—' }}</div>
                    <div class="bk-muted">{{ formatTime(job.created_at) }}</div>
                  </td>
                  <td>
                    {{ formatTime(job.finished_at) }}
                    <div v-if="job.error" class="bk-danger bk-wrap">{{ job.error }}</div>
                  </td>
                  <td>
                    <div class="bk-row-actions">
                      <NkButton size="xs" @click="showJob(job)">详情</NkButton>
                      <NkButton
                        v-if="job.type === 'export' && job.status === 'success'"
                        size="xs"
                        @click="useForDryRun(job)"
                      >用于演练</NkButton>
                      <NkButton
                        v-if="job.type === 'export' && job.status === 'success' && job.manifest_key"
                        size="xs"
                        @click="showArtifact(job, 'manifest')"
                      >清单地址</NkButton>
                      <NkButton
                        v-if="job.type === 'export' && job.status === 'success' && job.data_key"
                        size="xs"
                        @click="showArtifact(job, 'data')"
                      >数据地址</NkButton>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <NkPagination
            v-if="jobsTotal > pageSize"
            v-model="page"
            :total="jobsTotal"
            :page-size="pageSize"
            @change="loadJobs"
          />
        </template>
      </NkCard>

      <!-- 恢复 dry-run -->
      <NkCard class="bk-section">
        <template #header>
          <div class="bk-card-head">
            <span>只读恢复 dry-run</span>
            <span class="bk-muted">校验 manifest/归档 checksum、逐表行数与字段、目标库迁移版本；不写入业务数据</span>
          </div>
        </template>
        <div class="bk-form-row">
          <div class="bk-field bk-field--grow">
            <label class="bk-label">manifest_key *</label>
            <NkInput v-model="dryRunForm.manifest_key" size="sm" placeholder="backup/exports/1/manifest.json" />
          </div>
          <div class="bk-field">
            <label class="bk-label">口令（加密备份必填）</label>
            <NkInput v-model="dryRunForm.password" type="password" size="sm" placeholder="未加密备份可留空" />
          </div>
          <NkButton
            v-if="canExecute"
            size="sm"
            type="primary"
            :loading="dryRunning"
            :disabled="!dryRunForm.manifest_key.trim()"
            @click="handleDryRun"
          >执行恢复演练</NkButton>
          <span v-else class="bk-muted">无 ops.backup.execute 权限</span>
        </div>

        <template v-if="dryRunReport">
          <div class="bk-report">
            <div class="bk-report-head">
              <NkTag :type="dryRunReport.ok ? 'success' : 'danger'">{{ dryRunReport.ok ? '演练通过（ok）' : '演练存在问题' }}</NkTag>
              <span class="bk-muted">校验时间：{{ formatTime(dryRunReport.verified_at) }}</span>
            </div>
            <div class="bk-report-grid">
              <div>
                <span>checksum 校验</span>
                <NkTag :type="dryRunReport.checksum_verified ? 'success' : 'danger'">{{ dryRunReport.checksum_verified ? '通过' : '失败' }}</NkTag>
              </div>
              <div>
                <span>manifest 签名校验</span>
                <NkTag :type="dryRunReport.signature_verified ? 'success' : 'info'">
                  {{ dryRunReport.signature_verified ? '已验签' : '未验签（旧备份或未配置签名密钥）' }}
                </NkTag>
              </div>
              <div>
                <span>迁移版本兼容</span>
                <NkTag :type="dryRunReport.migration_compatible ? 'success' : 'danger'">{{ dryRunReport.migration_compatible ? '兼容' : '不兼容' }}</NkTag>
                <em>备份 {{ dryRunReport.backup_migration_version }} / 目标 {{ dryRunReport.target_migration_version }}</em>
              </div>
              <div>
                <span>表 / 行</span>
                <strong>{{ dryRunReport.total_tables }} / {{ dryRunReport.total_rows }}</strong>
              </div>
              <div>
                <span>归档大小</span>
                <strong>{{ formatSize(dryRunReport.archive_size) }}</strong>
              </div>
            </div>
            <div class="bk-report-lines">
              <div><b>manifest_key：</b>{{ dryRunReport.manifest_key }}</div>
              <div><b>data_key：</b>{{ dryRunReport.data_key }}</div>
              <div><b>archive_sha256：</b><code>{{ dryRunReport.archive_sha256 }}</code></div>
              <div><b>模块：</b>{{ dryRunReport.modules?.join('、') || '—' }}</div>
              <div><b>备份创建时间：</b>{{ formatTime(dryRunReport.backup_created_at) }}</div>
            </div>
            <div v-if="dryRunReport.missing_tables?.length" class="bk-report-issues">
              <b>目标库缺失表：</b>{{ dryRunReport.missing_tables.join('、') }}
            </div>
            <div v-if="dryRunReport.column_diffs?.length" class="bk-table-wrap">
              <table class="bk-table bk-table--compact">
                <thead>
                  <tr><th>字段差异表</th><th>目标库缺失列</th><th>目标库额外列</th></tr>
                </thead>
                <tbody>
                  <tr v-for="d in dryRunReport.column_diffs" :key="d.table">
                    <td>{{ d.table }}</td>
                    <td class="bk-wrap">{{ d.missing_in_target?.join('、') || '—' }}</td>
                    <td class="bk-wrap">{{ d.extra_in_target?.join('、') || '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-if="dryRunReport.warnings?.length" class="bk-warnings">
              <div v-for="(w, i) in dryRunReport.warnings" :key="i">⚠ {{ w }}</div>
            </div>
            <div v-if="dryRunReport.issues?.length" class="bk-report-issues">
              <div v-for="(issue, i) in dryRunReport.issues" :key="i">✖ {{ issue }}</div>
            </div>
          </div>
        </template>
      </NkCard>
    </template>

    <!-- 任务详情 -->
    <NkDialog v-model:visible="jobDialog" :title="jobDetail ? `任务详情 · #${jobDetail.id}` : '任务详情'" width="760px">
      <NkLoading v-if="loadingDetail" />
      <template v-else-if="jobDetail">
        <div class="bk-detail-grid">
          <div><span>类型 / 状态</span><strong>{{ typeLabel(jobDetail.type) }} · {{ statusLabel(jobDetail.status) }}</strong></div>
          <div><span>表 / 行 / 大小</span><strong>{{ jobDetail.total_tables }} / {{ jobDetail.total_rows }} / {{ formatSize(jobDetail.total_size) }}</strong></div>
          <div><span>创建人</span><strong>{{ jobDetail.created_by || '—' }}</strong></div>
          <div><span>创建时间</span><strong>{{ formatTime(jobDetail.created_at) }}</strong></div>
          <div><span>完成时间</span><strong>{{ formatTime(jobDetail.finished_at) }}</strong></div>
          <div><span>checksum</span><strong class="bk-break">{{ jobDetail.checksum || '—' }}</strong></div>
          <div><span>manifest_key</span><strong class="bk-break">{{ jobDetail.manifest_key || '—' }}</strong></div>
          <div><span>data_key</span><strong class="bk-break">{{ jobDetail.data_key || '—' }}</strong></div>
        </div>
        <div v-if="jobDetail.error" class="bk-report-issues">错误：{{ jobDetail.error }}</div>
        <div class="bk-detail-section-title">任务报告（report）</div>
        <pre class="bk-json">{{ prettyReport(jobDetail.report) }}</pre>
        <div v-if="jobDetail.type === 'export' && jobDetail.status === 'success'" class="bk-inline">
          <NkButton size="sm" @click="useForDryRun(jobDetail)">填入恢复演练</NkButton>
          <NkButton v-if="jobDetail.manifest_key" size="sm" @click="showArtifact(jobDetail, 'manifest')">清单下载地址</NkButton>
          <NkButton v-if="jobDetail.data_key" size="sm" @click="showArtifact(jobDetail, 'data')">数据下载地址</NkButton>
        </div>
      </template>
      <template #footer>
        <NkButton variant="outline" @click="jobDialog = false">关闭</NkButton>
      </template>
    </NkDialog>

    <!-- 产物临时地址 -->
    <NkDialog v-model:visible="artifactDialog" title="导出产物下载地址" width="620px">
      <NkLoading v-if="loadingArtifact" />
      <template v-else-if="artifact">
        <div class="bk-detail-grid">
          <div><span>对象 Key</span><strong class="bk-break">{{ artifact.key }}</strong></div>
          <div><span>有效期</span><strong>{{ artifact.expire_seconds }} 秒</strong></div>
        </div>
        <div class="bk-detail-section-title">临时下载地址</div>
        <div class="bk-url">{{ artifact.url }}</div>
        <div class="bk-inline bk-artifact-actions">
          <a :href="artifact.url" target="_blank" rel="noopener noreferrer" class="bk-link">在新窗口打开地址</a>
          <NkButton size="sm" @click="copyArtifactUrl">复制地址</NkButton>
        </div>
      </template>
      <template #footer>
        <NkButton variant="outline" @click="artifactDialog = false">关闭</NkButton>
      </template>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import { useAuthStore } from '@/stores/auth'
import {
  createBackupExport,
  dryRunBackupRestore,
  getBackupArtifact,
  getBackupJob,
  listBackupJobs,
  listBackupModules,
} from '@/api/backup'
import type {
  BackupArtifactResp,
  BackupJob,
  BackupModuleCatalog,
  RestoreDryRunReport,
} from '@/types/backup'

const auth = useAuthStore()
const canRead = computed(() => auth.hasPermission('ops.backup', 'read'))
const canExecute = computed(() => auth.hasPermission('ops.backup', 'execute'))

const loadingModules = ref(false)
const modules = ref<BackupModuleCatalog[]>([])
const selectedModules = ref<string[]>([])
const exportPassword = ref('')
const creating = ref(false)
const totalModuleTables = computed(() => modules.value.reduce((acc, m) => acc + (m.tables?.length || 0), 0))

const loadingJobs = ref(false)
const jobs = ref<BackupJob[]>([])
const jobsTotal = ref(0)
const page = ref(1)
const pageSize = 15
const filters = reactive({ type: '', status: '' })

const typeLabels: Record<string, string> = { export: '导出', restore_dry_run: '恢复演练' }
const statusLabels: Record<string, string> = {
  pending: '等待中',
  running: '执行中',
  success: '成功',
  failed: '失败',
}
const statusTags: Record<string, any> = {
  pending: 'info',
  running: 'warning',
  success: 'success',
  failed: 'danger',
}
const typeFilterOptions = [
  { label: '全部类型', value: '' },
  { label: '导出', value: 'export' },
  { label: '恢复演练', value: 'restore_dry_run' },
]
const statusFilterOptions = [
  { label: '全部状态', value: '' },
  { label: '等待中', value: 'pending' },
  { label: '执行中', value: 'running' },
  { label: '成功', value: 'success' },
  { label: '失败', value: 'failed' },
]

function typeLabel(v: string) {
  return typeLabels[v] || v
}
function statusLabel(v: string) {
  return statusLabels[v] || v
}
function statusTag(v: string) {
  return statusTags[v] || 'info'
}
function formatTime(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('zh-CN')
}
function formatSize(value?: number | null) {
  const n = Number(value || 0)
  if (!Number.isFinite(n) || n <= 0) return '0 B'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

function toggleModule(name: string) {
  const index = selectedModules.value.indexOf(name)
  if (index >= 0) selectedModules.value.splice(index, 1)
  else selectedModules.value.push(name)
}

async function loadModules() {
  loadingModules.value = true
  try {
    const res = await listBackupModules()
    modules.value = res.data?.modules || []
  } catch (e: any) {
    modules.value = []
    NKMessage.error(e?.message || '加载备份模块目录失败')
  } finally {
    loadingModules.value = false
  }
}

async function loadJobs() {
  loadingJobs.value = true
  try {
    const res = await listBackupJobs({
      page: page.value,
      page_size: pageSize,
      type: filters.type || undefined,
      status: filters.status || undefined,
    })
    jobs.value = res.data?.items || []
    jobsTotal.value = res.data?.total || 0
  } catch (e: any) {
    jobs.value = []
    jobsTotal.value = 0
    NKMessage.error(e?.message || '加载备份任务失败')
  } finally {
    loadingJobs.value = false
  }
}

function handleFilter() {
  page.value = 1
  loadJobs()
}

async function handleCreateExport() {
  creating.value = true
  try {
    const res = await createBackupExport([...selectedModules.value], exportPassword.value.trim() || undefined)
    exportPassword.value = ''
    NKMessage.success(`导出任务 #${res.data?.id ?? ''} 已创建`)
    await loadJobs()
  } catch (e: any) {
    NKMessage.error(e?.message || '创建导出任务失败')
  } finally {
    creating.value = false
  }
}

// ==================== 任务详情 ====================
const jobDialog = ref(false)
const jobDetail = ref<BackupJob | null>(null)
const loadingDetail = ref(false)

async function showJob(job: BackupJob) {
  jobDialog.value = true
  jobDetail.value = job
  loadingDetail.value = true
  try {
    const res = await getBackupJob(job.id)
    jobDetail.value = res.data
  } catch (e: any) {
    NKMessage.error(e?.message || '加载任务详情失败')
  } finally {
    loadingDetail.value = false
  }
}

function prettyReport(report: any) {
  if (report == null || report === '') return '—'
  if (typeof report === 'string') {
    try {
      return JSON.stringify(JSON.parse(report), null, 2)
    } catch {
      return report
    }
  }
  return JSON.stringify(report, null, 2)
}

// ==================== 产物下载 ====================
const artifactDialog = ref(false)
const artifact = ref<BackupArtifactResp | null>(null)
const loadingArtifact = ref(false)

async function showArtifact(job: BackupJob, part: 'manifest' | 'data') {
  artifactDialog.value = true
  artifact.value = null
  loadingArtifact.value = true
  try {
    const res = await getBackupArtifact(job.id, part)
    artifact.value = res.data
  } catch (e: any) {
    NKMessage.error(e?.message || '获取产物下载地址失败')
    artifactDialog.value = false
  } finally {
    loadingArtifact.value = false
  }
}

async function copyArtifactUrl() {
  if (!artifact.value?.url) return
  try {
    await navigator.clipboard.writeText(artifact.value.url)
    NKMessage.success('已复制下载地址')
  } catch {
    NKMessage.warning('复制失败，请手动复制')
  }
}

// ==================== 恢复 dry-run ====================
const dryRunning = ref(false)
const dryRunReport = ref<RestoreDryRunReport | null>(null)
const dryRunForm = reactive({ manifest_key: '', password: '' })

function useForDryRun(job: BackupJob) {
  if (!job.manifest_key) {
    NKMessage.warning('该任务没有 manifest_key')
    return
  }
  dryRunForm.manifest_key = job.manifest_key
  jobDialog.value = false
  NKMessage.success(`已填入任务 #${job.id} 的 manifest_key`)
}

async function handleDryRun() {
  if (!dryRunForm.manifest_key.trim()) {
    NKMessage.error('请填写 manifest_key')
    return
  }
  dryRunning.value = true
  try {
    const res = await dryRunBackupRestore({
      manifest_key: dryRunForm.manifest_key.trim(),
      password: dryRunForm.password || undefined,
    })
    dryRunReport.value = res.data?.report || null
    if (res.data?.report?.ok) {
      NKMessage.success('恢复演练通过，校验项全部正常')
    } else {
      NKMessage.warning('恢复演练完成，但存在校验问题，请查看报告')
    }
    await loadJobs()
  } catch (e: any) {
    NKMessage.error(e?.message || '执行恢复演练失败')
    await loadJobs()
  } finally {
    dryRunning.value = false
  }
}

onMounted(() => {
  if (!canRead.value) return
  loadModules()
  loadJobs()
})
</script>

<style lang="scss" scoped>
.bk-page {
  padding: $nk-spacing-lg;
}
.bk-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: $nk-spacing-md;
  margin-bottom: $nk-spacing-md;
  flex-wrap: wrap;
}
.bk-title {
  margin: 0;
  font-size: $nk-font-size-xl;
  font-weight: $nk-font-weight-semibold;
  color: $nk-color-neutral-900;
}
.bk-subtitle {
  margin-top: 4px;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-500;
}
.bk-actions {
  display: flex;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.bk-section {
  margin-bottom: $nk-spacing-md;
}
.bk-card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.bk-chips {
  display: flex;
  flex-wrap: wrap;
  gap: $nk-spacing-xs;
  align-items: center;
  margin-bottom: $nk-spacing-sm;
}
.bk-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border: 1px solid $nk-color-neutral-200;
  border-radius: 999px;
  background: $nk-color-neutral-0;
  color: $nk-color-neutral-700;
  font-size: $nk-font-size-xs;
  cursor: pointer;
  &--active {
    border-color: $nk-color-primary-500;
    background: color-mix(in srgb, $nk-color-primary-500 10%, transparent);
    color: $nk-color-primary-700;
    font-weight: 600;
  }
  &__count {
    color: $nk-color-neutral-400;
    font-size: 11px;
  }
}
.bk-module-tables {
  margin-bottom: $nk-spacing-sm;
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
  white-space: normal;
}
.bk-inline {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.bk-table-wrap {
  overflow-x: auto;
}
.bk-table {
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
  &--compact th, &--compact td {
    padding: 6px 8px;
    font-size: $nk-font-size-xs;
  }
}
.bk-empty {
  text-align: center !important;
  color: $nk-color-neutral-400 !important;
  padding: $nk-spacing-lg !important;
}
.bk-wrap {
  white-space: normal !important;
  min-width: 150px;
  max-width: 300px;
  line-height: 1.5;
}
.bk-row-actions {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.bk-form-row {
  display: flex;
  align-items: flex-end;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.bk-field {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-xs;
  min-width: 200px;
  &--grow {
    flex: 1;
    min-width: 280px;
  }
}
.bk-label {
  font-size: $nk-font-size-sm;
  font-weight: $nk-font-weight-medium;
  color: $nk-color-neutral-600;
}
.bk-report {
  margin-top: $nk-spacing-md;
  padding: $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-sm;
}
.bk-report-head {
  display: flex;
  align-items: center;
  gap: $nk-spacing-sm;
  flex-wrap: wrap;
}
.bk-report-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: $nk-spacing-sm;
  > div {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 10px;
    border-radius: $nk-radius-md;
    background: $nk-color-neutral-0;
    span { font-size: $nk-font-size-xs; color: $nk-color-neutral-500; }
    strong { font-size: $nk-font-size-sm; color: $nk-color-neutral-900; }
    em { font-style: normal; font-size: 11px; color: $nk-color-neutral-400; }
  }
}
.bk-report-lines {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-600;
  line-height: 1.7;
  word-break: break-all;
  code { font-size: 11px; }
}
.bk-report-issues {
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: color-mix(in srgb, $nk-color-error 10%, transparent);
  color: $nk-color-error;
  font-size: $nk-font-size-sm;
  line-height: 1.6;
  white-space: normal;
}
.bk-warnings {
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: color-mix(in srgb, $nk-color-warning 12%, transparent);
  color: $nk-color-warning;
  font-size: $nk-font-size-sm;
  line-height: 1.6;
}
.bk-detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: $nk-spacing-sm;
  margin-bottom: $nk-spacing-sm;
  > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
    em { font-style: normal; font-size: 11px; color: $nk-color-neutral-400; }
    span { font-size: $nk-font-size-xs; color: $nk-color-neutral-500; }
    strong { font-size: $nk-font-size-sm; color: $nk-color-neutral-900; }
  }
}
.bk-break { word-break: break-all; }
.bk-detail-section-title {
  margin: $nk-spacing-md 0 6px;
  font-size: $nk-font-size-sm;
  font-weight: 600;
  color: $nk-color-neutral-800;
}
.bk-json {
  margin: 0 0 $nk-spacing-md;
  max-height: 320px;
  overflow: auto;
  padding: $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
}
.bk-url {
  padding: $nk-spacing-sm $nk-spacing-md;
  border-radius: $nk-radius-md;
  background: $nk-color-neutral-50;
  font-size: $nk-font-size-xs;
  word-break: break-all;
  line-height: 1.6;
}
.bk-artifact-actions {
  margin-top: $nk-spacing-sm;
}
.bk-link {
  font-size: $nk-font-size-sm;
  color: $nk-color-primary-600;
  text-decoration: none;
  &:hover { text-decoration: underline; }
}
.bk-danger { color: $nk-color-error; }
.bk-muted {
  font-size: $nk-font-size-xs;
  color: $nk-color-neutral-500;
  white-space: normal;
}
@media (max-width: 640px) {
  .bk-page { padding: $nk-spacing-md; }
}
</style>
