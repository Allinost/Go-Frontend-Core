<template>
  <div class="si-panel">
    <div class="asset-toolbar">
      <NkSelect v-model="filters.subject_id" :options="subjectOptions" size="sm" style="width: 160px" @change="load" />
      <NkInput v-model="filters.as_of_month" size="sm" placeholder="YYYY-MM" style="width: 120px" @change="load" />
      <NkInput v-model.number="filters.months" type="number" size="sm" placeholder="月数" style="width: 90px" @change="load" />
      <NkInput v-model.number="filters.top_n" type="number" size="sm" placeholder="Top N" style="width: 90px" @change="load" />
      <NkButton size="sm" :loading="loading" @click="load">刷新</NkButton>
    </div>

    <NkLoading v-if="loading && !resp" />
    <template v-else-if="resp">
      <div class="si-range asset-muted">统计窗口：{{ resp.from_month }} ~ {{ resp.to_month }}（{{ resp.months }} 个月）</div>

      <div class="si-stats">
        <NkCard class="si-stat">
          <div class="si-stat__label">窗口总支出</div>
          <div class="si-stat__value">{{ moneyText(resp.total_expense) }}</div>
        </NkCard>
        <NkCard class="si-stat">
          <div class="si-stat__label">月均支出</div>
          <div class="si-stat__value">{{ moneyText(resp.monthly_average) }}</div>
        </NkCard>
        <NkCard class="si-stat">
          <div class="si-stat__label">当月支出（{{ resp.as_of_month }}）</div>
          <div class="si-stat__value">{{ moneyText(resp.current_month_expense) }}</div>
        </NkCard>
        <NkCard class="si-stat">
          <div class="si-stat__label">上月支出</div>
          <div class="si-stat__value">{{ moneyText(resp.previous_month_expense) }}</div>
        </NkCard>
        <NkCard class="si-stat">
          <div class="si-stat__label">当月环比</div>
          <div class="si-stat__value" :class="changeClass(resp.mom_change_percent)">
            {{ formatChange(resp.mom_change_percent) }}
          </div>
        </NkCard>
      </div>

      <NkCard v-if="resp.highlights?.length" class="si-section">
        <template #header>洞察摘要</template>
        <ul class="si-highlights">
          <li v-for="(h, i) in resp.highlights" :key="i">{{ h }}</li>
        </ul>
      </NkCard>

      <div class="si-grid">
        <NkCard>
          <template #header>Top 支出分类（按窗口累计）</template>
          <div class="asset-table-wrap">
            <table class="asset-table">
              <thead>
                <tr>
                  <th>分类</th>
                  <th class="text-right">累计支出</th>
                  <th class="text-right">占比</th>
                  <th class="text-right">当月</th>
                  <th class="text-right">上月</th>
                  <th class="text-right">环比</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in resp.top_categories || []" :key="c.category_id">
                  <td>{{ c.category_name || '未分类' }}</td>
                  <td class="text-right">{{ moneyText(c.amount) }}</td>
                  <td class="text-right">{{ Number(c.share_percent || 0).toFixed(2) }}%</td>
                  <td class="text-right">{{ moneyText(c.current_month_amount) }}</td>
                  <td class="text-right">{{ moneyText(c.previous_month_amount) }}</td>
                  <td class="text-right" :class="changeClass(c.change_percent)">{{ formatChange(c.change_percent) }}</td>
                </tr>
                <tr v-if="!resp.top_categories?.length">
                  <td colspan="6" class="asset-empty"><NkEmpty description="窗口内暂无支出数据" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </NkCard>

        <NkCard>
          <template #header>月度支出趋势</template>
          <div class="asset-table-wrap">
            <table class="asset-table">
              <thead>
                <tr>
                  <th>月份</th>
                  <th class="text-right">总支出</th>
                  <th>最高支出分类</th>
                  <th class="text-right">分类金额</th>
                  <th class="si-trend-cell">占比</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="m in resp.monthly_trend || []" :key="m.month">
                  <td>{{ m.month }}</td>
                  <td class="text-right">{{ moneyText(m.total) }}</td>
                  <td>{{ m.top_category || '—' }}</td>
                  <td class="text-right">{{ moneyText(m.top_category_amount) }}</td>
                  <td class="si-trend-cell">
                    <div class="asset-bar"><span :style="{ width: trendWidth(m.total) }" /></div>
                  </td>
                </tr>
                <tr v-if="!resp.monthly_trend?.length">
                  <td colspan="5" class="asset-empty"><NkEmpty description="暂无趋势数据" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </NkCard>
      </div>

      <NkCard class="si-section">
        <template #header>最大单笔支出</template>
        <div class="asset-table-wrap">
          <table class="asset-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>商户</th>
                <th>备注</th>
                <th>分类</th>
                <th class="text-right">金额</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="e in resp.largest_expenses || []" :key="e.journal_id">
                <td>{{ e.occurred_date }}</td>
                <td>{{ e.vendor || '—' }}</td>
                <td>{{ e.note || '—' }}</td>
                <td>{{ e.category_name || '未分类' }}</td>
                <td class="text-right">{{ moneyText(e.amount) }}</td>
              </tr>
              <tr v-if="!resp.largest_expenses?.length">
                <td colspan="5" class="asset-empty"><NkEmpty description="暂无支出记录" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </NkCard>
    </template>
    <NkEmpty v-else description="暂无支出洞察数据" />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, reactive, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import { getSpendingInsights } from '@/api/asset'
import type { SpendingInsightsResp } from '@/types/asset'

const s: any = inject('assetTabState')
const loading = ref(false)
const resp = ref<SpendingInsightsResp | null>(null)

const filters = reactive({
  subject_id: 0,
  as_of_month: new Date().toISOString().slice(0, 7),
  months: 6,
  top_n: 10,
})

const subjectOptions = computed(() => [
  { label: '全部主体', value: 0 },
  ...((s.subjects || []).map((x: any) => ({ label: x.name, value: x.id }))),
])

function moneyText(v?: string | number | null) {
  const n = Number(v || 0)
  if (!Number.isFinite(n)) return '0.00'
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function formatChange(v?: number | null) {
  if (v == null || !Number.isFinite(Number(v))) return '—'
  const n = Number(v)
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}%`
}
function changeClass(v?: number | null) {
  if (v == null || !Number.isFinite(Number(v)) || Number(v) === 0) return ''
  // 支出上升视为不利，下降视为有利
  return Number(v) > 0 ? 'asset-danger' : 'si-good'
}

const maxTrend = computed(() => {
  const totals = (resp.value?.monthly_trend || []).map((m) => Number(m.total || 0))
  return Math.max(...totals, 1)
})
function trendWidth(total?: string) {
  const n = Number(total || 0)
  if (!Number.isFinite(n) || n <= 0) return '0%'
  return `${Math.min(100, (n / maxTrend.value) * 100).toFixed(1)}%`
}

async function load() {
  loading.value = true
  try {
    const res = await getSpendingInsights({
      subject_id: filters.subject_id > 0 ? filters.subject_id : undefined,
      as_of_month: filters.as_of_month.trim() || undefined,
      months: Number(filters.months) || undefined,
      top_n: Number(filters.top_n) || undefined,
    })
    resp.value = res.data
  } catch (e: any) {
    resp.value = null
    NKMessage.error(e?.message || '加载支出洞察失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style lang="scss" scoped>
.si-panel {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-md;
}
.si-range {
  margin-top: -4px;
}
.si-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: $nk-spacing-md;
}
.si-stat {
  &__label {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }
  &__value {
    margin-top: 6px;
    font-size: 20px;
    font-weight: 700;
    color: $nk-color-neutral-900;
  }
}
.si-highlights {
  margin: 0;
  padding-left: 18px;
  line-height: 1.8;
  font-size: $nk-font-size-sm;
  color: $nk-color-neutral-700;
}
.si-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: $nk-spacing-md;
}
.si-trend-cell {
  min-width: 110px;
}
.si-good {
  color: $nk-color-success !important;
}
@media (max-width: 1000px) {
  .si-grid {
    grid-template-columns: 1fr;
  }
}
</style>
