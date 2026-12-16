<template>
  <div>
    <div class="asset-toolbar">
      <NkInput v-model.number="year" type="number" size="sm" placeholder="年份" style="width: 120px" @change="load" />
      <NkSelect v-model="subjectID" :options="subjectOptions" size="sm" style="width: 180px" @change="load" />
      <NkButton size="sm" @click="load">刷新</NkButton>
      <div class="asset-toolbar__spacer" />
      <NkButton size="sm" variant="ghost" @click="exportCSV">导出税务 CSV</NkButton>
      <NkButton v-if="can('asset.report', 'update')" size="sm" type="primary" @click="archive">归档本年</NkButton>
    </div>

    <div class="asset-grid asset-grid--3">
      <NkCard class="asset-card">
        <div class="asset-card__title">年度收入</div>
        <div class="asset-stat__value">{{ moneyText(report?.income) }}</div>
      </NkCard>
      <NkCard class="asset-card">
        <div class="asset-card__title">年度支出</div>
        <div class="asset-stat__value asset-stat__value--danger">{{ moneyText(report?.expense) }}</div>
      </NkCard>
      <NkCard class="asset-card">
        <div class="asset-card__title">年度净额</div>
        <div class="asset-stat__value asset-stat__value--primary">{{ moneyText(report?.net) }}</div>
      </NkCard>
    </div>

    <NkCard style="margin-top: 12px">
      <div class="asset-card__title">月度收支 · {{ report?.year }}</div>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>月份</th><th>收入</th><th>支出</th><th>净额</th></tr></thead>
          <tbody>
            <tr v-for="m in report?.months || []" :key="m.month">
              <td>{{ m.month }}</td>
              <td>{{ moneyText(m.income) }}</td>
              <td>{{ moneyText(m.expense) }}</td>
              <td :class="Number(m.net) < 0 ? 'asset-danger' : ''">{{ moneyText(m.net) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <NkCard style="margin-top: 12px">
      <div class="asset-card__title">分类汇总</div>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>类型</th><th>分类</th><th>金额</th></tr></thead>
          <tbody>
            <tr v-for="c in report?.categories || []" :key="c.entry_type + c.category_id">
              <td><NkTag size="sm" :type="c.entry_type === 'income' ? 'success' : 'danger'">{{ c.entry_type === 'income' ? '收入' : '支出' }}</NkTag></td>
              <td>{{ c.category_name }}</td>
              <td>{{ moneyText(c.amount) }}</td>
            </tr>
            <tr v-if="!report?.categories?.length"><td colspan="3" class="asset-empty"><NkEmpty description="暂无数据" /></td></tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <NkCard style="margin-top: 12px">
      <div class="asset-card__title">资产 · 投资对账</div>
      <div v-if="!reconciliation?.linked_count" class="asset-muted">暂无关联 ia 的账户</div>
      <template v-else>
        <div class="asset-bill-stats">
          <div><span>已关联</span><strong>{{ reconciliation.linked_count }}</strong></div>
          <div><span>一致</span><strong>{{ reconciliation.matched_count }}</strong></div>
          <div><span>差异</span><strong :class="reconciliation.diff_count ? 'asset-danger' : ''">{{ reconciliation.diff_count }}</strong></div>
          <div><span>缺失</span><strong>{{ reconciliation.missing_count }}</strong></div>
        </div>
        <div class="asset-table-wrap">
          <table class="asset-table">
            <thead><tr><th>资产账户</th><th>ia 账户</th><th>资产余额</th><th>ia 市值</th><th>差异</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="r in reconciliation.items" :key="r.asset_account_id">
                <td>{{ r.asset_name }}</td>
                <td>{{ r.ia_account_name || r.ia_account_id }}</td>
                <td>{{ moneyText(String(r.asset_balance)) }}</td>
                <td>{{ moneyText(String(r.ia_value)) }}</td>
                <td :class="r.status === 'diff' ? 'asset-danger' : ''">{{ moneyText(String(r.difference)) }}</td>
                <td><NkTag size="sm" :type="r.status === 'ok' ? 'success' : r.status === 'diff' ? 'danger' : 'neutral'">{{ r.status }}</NkTag></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </NkCard>

    <NkCard style="margin-top: 12px">
      <div class="asset-card__title">归档记录</div>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>年份</th><th>范围</th><th>行数</th><th>归档人</th><th>时间</th></tr></thead>
          <tbody>
            <tr v-for="a in archives" :key="a.id">
              <td>{{ a.year }}</td>
              <td>{{ a.scope }}</td>
              <td>{{ a.row_count }}</td>
              <td>{{ a.created_by || '-' }}</td>
              <td>{{ (a.created_at || '').slice(0, 19).replace('T', ' ') }}</td>
            </tr>
            <tr v-if="!archives.length"><td colspan="5" class="asset-empty"><NkEmpty description="暂无归档" /></td></tr>
          </tbody>
        </table>
      </div>
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import { archiveAnnualReport, exportTaxCSV, getAnnualReport, getAssetReconciliation, listAnnualArchives } from '@/api/asset'
import type { AnnualReport, AssetReconciliation, FinanceArchive } from '@/types/asset'

const s: any = inject('assetTabState')
const can = s.can
const year = ref(new Date().getFullYear())
const subjectID = ref(0)
const report = ref<AnnualReport | null>(null)
const archives = ref<FinanceArchive[]>([])
const reconciliation = ref<AssetReconciliation | null>(null)
const subjectOptions = computed(() => [
  { label: '全部主体', value: 0 },
  ...(s.subjects || []).map((x: any) => ({ label: x.name, value: x.id })),
])

function moneyText(v?: string) {
  return Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function params() {
  return { year: year.value, subject_id: subjectID.value || undefined }
}
async function load() {
  try {
    const [r, a, rec] = await Promise.all([
      getAnnualReport(params()),
      listAnnualArchives(params()),
      getAssetReconciliation(subjectID.value || undefined),
    ])
    report.value = r.data
    archives.value = a.data || []
    reconciliation.value = rec.data
  } catch (e: any) { NKMessage.error(e.message) }
}
async function exportCSV() {
  try {
    const blob = await exportTaxCSV(params())
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tax-${year.value}.csv`
    a.click()
    URL.revokeObjectURL(url)
    NKMessage.success('已导出税务 CSV')
  } catch (e: any) { NKMessage.error(e.message) }
}
async function archive() {
  if (!confirm(`归档 ${year.value} 年报表？`)) return
  try {
    await archiveAnnualReport({ year: year.value, subject_id: subjectID.value || null })
    await load()
    NKMessage.success('已归档')
  } catch (e: any) { NKMessage.error(e.message) }
}
onMounted(load)
</script>
