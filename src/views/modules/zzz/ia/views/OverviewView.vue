<template>
  <div class="ia-overview">
    <div class="ia-overview__header">
      <div>
        <h2 class="ia-overview__title">资产总览</h2>
        <p class="ia-overview__subtitle">组合市值、盈亏、现金与币种分布一屏掌握。</p>
      </div>
      <NkButton size="sm" variant="ghost" :loading="loading" @click="load">刷新</NkButton>
    </div>

    <NkLoading v-if="loading" />
    <template v-else-if="overview">
      <div class="ia-overview__hero">
        <div class="ia-overview__hero-card ia-overview__hero-card--primary">
          <span>总资产（CNY）</span>
          <strong>{{ formatMoney(overview.grand.total_value_cny ?? 0) }}</strong>
          <em>含现金余额与汇率折算</em>
        </div>
        <div class="ia-overview__hero-card">
          <span>持仓市值</span>
          <strong>{{ formatMoney(overview.grand.total_value) }}</strong>
          <em>原币口径</em>
        </div>
        <div class="ia-overview__hero-card">
          <span>总盈亏</span>
          <strong :class="pnlClass(overview.grand.total_pnl)">{{ formatMoney(overview.grand.total_pnl) }}</strong>
          <em :class="pnlClass(overview.grand.pnl_ratio)">{{ formatRatio(overview.grand.pnl_ratio) }}</em>
        </div>
        <div class="ia-overview__hero-card">
          <span>现金余额</span>
          <strong>{{ formatMoney(overview.grand.cash_balance) }}</strong>
          <em>入金 - 出金净额</em>
        </div>
      </div>

      <div class="ia-overview__metrics">
        <div class="ia-overview__metric"><span>持仓成本</span><b>{{ formatMoney(overview.grand.total_cost) }}</b></div>
        <div class="ia-overview__metric"><span>已实现盈亏</span><b :class="pnlClass(overview.grand.realized_pnl)">{{ formatMoney(overview.grand.realized_pnl) }}</b></div>
        <div class="ia-overview__metric"><span>分红收入</span><b>{{ formatMoney(overview.grand.dividend_income) }}</b></div>
        <div class="ia-overview__metric"><span>利息收入</span><b>{{ formatMoney(overview.grand.interest_income) }}</b></div>
        <div class="ia-overview__metric"><span>费用 / 税费</span><b>{{ formatMoney((overview.grand.fee_total || 0) + (overview.grand.tax_paid || 0)) }}</b></div>
      </div>

      <div class="ia-overview__grid">
        <div class="ia-overview__panel">
          <div class="ia-overview__panel-head">
            <div>
              <div class="ia-overview__panel-title">账户分布</div>
              <div class="ia-overview__panel-sub">按账户查看市值、盈亏与现金</div>
            </div>
            <NkTag type="info">{{ accountRows.length }} 个账户</NkTag>
          </div>
          <div v-if="accountRows.length" class="ia-overview__accounts">
            <div v-for="row in accountRows" :key="row.id" class="ia-overview__account">
              <div class="ia-overview__account-name">{{ row.id }}</div>
              <div class="ia-overview__account-value">{{ formatMoney(row.total_value) }}</div>
              <div class="ia-overview__account-foot">
                <span :class="pnlClass(row.total_pnl)">{{ formatMoney(row.total_pnl) }}</span>
                <span class="ia-overview__muted">现金 {{ formatMoney(row.cash_balance) }}</span>
              </div>
            </div>
          </div>
          <NkEmpty v-else description="暂无账户资产" />
        </div>

        <div class="ia-overview__panel">
          <div class="ia-overview__panel-head">
            <div>
              <div class="ia-overview__panel-title">币种分布</div>
              <div class="ia-overview__panel-sub">原币市值与现金余额</div>
            </div>
          </div>
          <div v-if="currencyRows.length" class="ia-overview__currency-list">
            <div v-for="row in currencyRows" :key="row.ccy" class="ia-overview__currency-row">
              <NkTag size="sm">{{ row.ccy }}</NkTag>
              <span>市值 {{ formatMoney(row.total_value) }}</span>
              <span class="ia-overview__muted">现金 {{ formatMoney(row.cash_balance) }}</span>
            </div>
          </div>
          <NkEmpty v-else description="暂无币种数据" />
        </div>
      </div>
    </template>
    <NkEmpty v-else description="暂无总览数据" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getOverview } from '@/api/ia'
import type { OverviewResp } from '@/types/ia'

const loading = ref(false)
const overview = ref<OverviewResp | null>(null)

const accountRows = computed(() => {
  const accounts = overview.value?.accounts || {}
  return Object.entries(accounts)
    .map(([id, item]) => ({ id, ...item }))
    .sort((a, b) => b.total_value - a.total_value)
})

const currencyRows = computed(() => {
  const currencies = overview.value?.grand.by_currency || {}
  return Object.entries(currencies)
    .map(([ccy, item]) => ({ ccy, ...item }))
    .sort((a, b) => b.total_value - a.total_value)
})

function formatMoney(value: number | undefined | null): string {
  if (value == null) return '-'
  return Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatRatio(value: number | undefined | null) {
  if (value == null) return '-'
  return `${value >= 0 ? '+' : ''}${(value * 100).toFixed(2)}%`
}

function pnlClass(value: number | undefined | null) {
  if (value == null || value === 0) return 'ia-overview__flat'
  return value > 0 ? 'ia-overview__up' : 'ia-overview__down'
}

async function load() {
  loading.value = true
  try {
    const res = await getOverview()
    overview.value = res.data || null
  } catch (e) {
    overview.value = null
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style lang="scss" scoped>
.ia-overview {
  display: flex;
  flex-direction: column;
  gap: $nk-spacing-lg;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: $nk-spacing-sm;
  }

  &__title {
    margin: 0;
    font-size: $nk-font-size-xl;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }

  &__subtitle {
    margin-top: 4px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }

  &__hero {
    display: grid;
    grid-template-columns: 1.4fr repeat(3, minmax(0, 1fr));
    gap: $nk-spacing-md;
  }

  &__hero-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 16px 18px;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-lg;
    background: $nk-color-neutral-0;

    span {
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-500;
    }

    strong {
      font-size: $nk-font-size-2xl;
      color: $nk-color-neutral-900;
      line-height: 1.2;
    }

    em {
      font-style: normal;
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-400;
    }

    &--primary {
      border-color: color-mix(in srgb, $nk-color-primary-400 55%, $nk-color-neutral-200);
      background: linear-gradient(135deg, color-mix(in srgb, $nk-color-primary-500 8%, $nk-color-neutral-0), $nk-color-neutral-0 62%);
      box-shadow: 0 8px 24px color-mix(in srgb, $nk-color-primary-500 8%, transparent);
    }
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: $nk-spacing-sm;
    padding: 12px 14px;
    border: 1px solid $nk-color-neutral-100;
    border-radius: $nk-radius-lg;
    background: color-mix(in srgb, $nk-color-neutral-50 65%, $nk-color-neutral-0);
  }

  &__metric {
    display: flex;
    flex-direction: column;
    gap: 4px;

    span {
      font-size: $nk-font-size-sm;
      color: $nk-color-neutral-500;
    }

    b {
      font-size: $nk-font-size-lg;
      font-weight: $nk-font-weight-semibold;
      color: $nk-color-neutral-800;
    }
  }

  &__grid {
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    gap: $nk-spacing-lg;
  }

  &__panel {
    padding: 16px;
    border: 1px solid $nk-color-neutral-200;
    border-radius: $nk-radius-lg;
    background: $nk-color-neutral-0;
    box-shadow: 0 4px 18px color-mix(in srgb, #0f172a 4%, transparent);
    min-width: 0;
  }

  &__panel-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: $nk-spacing-sm;
    margin-bottom: 12px;
  }

  &__panel-title {
    font-size: $nk-font-size-lg;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }

  &__panel-sub {
    margin-top: 3px;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
  }

  &__accounts {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: $nk-spacing-sm;
  }

  &__account {
    padding: 12px;
    border: 1px solid $nk-color-neutral-100;
    border-radius: $nk-radius-md;
    background: color-mix(in srgb, $nk-color-neutral-50 55%, $nk-color-neutral-0);
  }

  &__account-name {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__account-value {
    margin-top: 4px;
    font-size: $nk-font-size-lg;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }

  &__account-foot {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin-top: 5px;
    font-size: $nk-font-size-sm;
  }

  &__currency-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__currency-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 10px;
    border-radius: $nk-radius-md;
    border: 1px solid $nk-color-neutral-100;
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-700;

    span:last-child {
      margin-left: auto;
    }
  }

  &__muted {
    color: $nk-color-neutral-500;
  }

  &__up {
    color: $nk-color-success;
  }

  &__down {
    color: $nk-color-error;
  }

  &__flat {
    color: $nk-color-neutral-500;
  }
}

@media (max-width: 1100px) {
  .ia-overview__hero { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ia-overview__metrics { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .ia-overview__grid { grid-template-columns: 1fr; }
}

@media (max-width: 640px) {
  .ia-overview__hero,
  .ia-overview__metrics { grid-template-columns: 1fr; }
  .ia-overview__hero-card { padding: 14px; }
}
</style>
