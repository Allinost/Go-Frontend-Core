<template>
  <div>
    <div class="asset-toolbar">
      <NkInput v-model="itemKeyword" size="sm" :placeholder="placeholder" clearable @keyup.enter="loadItems" />
      <NkButton size="sm" @click="loadItems">搜索</NkButton>
      <div class="asset-toolbar__spacer" />
      <NkButton v-if="can('asset.item', 'create')" size="sm" type="primary" @click="openItem(undefined, kind)">{{ createLabel }}</NkButton>
    </div>
    <div v-if="kind === 'renewal'" class="asset-renewal-stats">
      <div class="asset-renewal-stat"><span>续费项目</span><strong>{{ renewalStats.count }}</strong></div>
      <div class="asset-renewal-stat"><span>每月折算</span><strong>{{ renewalStats.monthlyText }}</strong></div>
      <div class="asset-renewal-stat"><span>每年折算</span><strong>{{ renewalStats.yearlyText }}</strong></div>
      <div class="asset-renewal-stat"><span>长期 / 有截止期</span><strong>{{ renewalStats.longTerm }} / {{ renewalStats.withEnd }}</strong></div>
      <div v-if="renewalStats.categoryText" class="asset-renewal-categories">按分类每月：{{ renewalStats.categoryText }}</div>
    </div>
    <NkCard>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead v-if="kind === 'renewal'">
            <tr><th>名称</th><th>分类</th><th>币种</th><th class="text-right">每期金额</th><th>周期</th><th>下次续费</th><th>续费截止</th><th>付款来源</th><th>操作</th></tr>
          </thead>
          <thead v-else-if="kind === 'fixed'">
            <tr><th>名称</th><th>币种</th><th class="text-right">资产金额</th><th>供应商</th><th>计入资产</th><th>备注</th><th>操作</th></tr>
          </thead>
          <thead v-else>
            <tr><th>名称</th><th>币种</th><th class="text-right">金额</th><th class="text-right">余额</th><th>付款来源</th><th>计入资产</th><th>操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="i in visibleItems" :key="i.id">
              <td>
                <div>{{ i.name }}</div>
                <div v-if="i.food_card_id" class="asset-muted">
                  <NkTag size="xs" type="success">美食储值</NkTag>
                  <div>{{ foodCardSummary(i) }}</div>
                </div>
                <div v-else-if="(i.item_type === 'renewal' || i.item_type === 'stored_value') && fundingLabel(i)" class="asset-muted">来源：{{ fundingLabel(i) }}</div>
              </td>
              <template v-if="kind === 'renewal'">
                <td>{{ categoryName(i.category_id) }}</td>
                <td>{{ i.currency || 'CNY' }}</td>
                <td class="text-right">{{ money(i.amount) }}</td>
                <td>{{ cycleLabel(i.cycle) }}</td>
                <td>{{ i.next_renew_at ? dateOnly(i.next_renew_at) : '-' }}</td>
                <td>{{ i.expire_at ? dateOnly(i.expire_at) : '长期' }}</td>
                <td>{{ fundingLabel(i) || '-' }}</td>
              </template>
              <template v-else-if="kind === 'fixed'">
                <td>{{ i.currency || 'CNY' }}</td>
                <td class="text-right">{{ money(i.amount) }}</td>
                <td>{{ i.vendor || '-' }}</td>
                <td><NkTag size="sm" :type="i.include_in_assets ? 'success' : 'info'">{{ i.include_in_assets ? '计入' : '不计入' }}</NkTag></td>
                <td>{{ i.note || '-' }}</td>
              </template>
              <template v-else>
                <td>{{ i.currency || 'CNY' }}</td>
                <td class="text-right">{{ money(i.amount) }}</td>
                <td class="text-right">{{ money(i.balance) }}</td>
                <td>{{ fundingLabel(i) || '-' }}</td>
                <td><NkTag size="sm" :type="i.include_in_assets ? 'success' : 'info'">{{ i.include_in_assets ? '计入' : '不计入' }}</NkTag></td>
              </template>
              <td>
                <div class="asset-row-actions">
                  <NkButton v-if="i.item_type === 'stored_value' && can('asset.item', 'update')" size="sm" @click="openItemTxn(i)">充值/消费</NkButton>
                  <NkButton v-if="can('asset.item', 'update')" size="sm" variant="ghost" @click="openItem(i, kind)">编辑</NkButton>
                  <NkButton v-if="can('asset.item', 'delete')" size="sm" variant="ghost" type="danger" @click="removeItem(i)">删除</NkButton>
                  <span v-if="!can('asset.item', 'update') && !can('asset.item', 'delete')" class="asset-muted">—</span>
                </div>
              </td>
            </tr>
            <tr v-if="visibleItems.length === 0">
              <td :colspan="kind === 'renewal' ? 9 : 7" class="asset-empty">
                <NkEmpty :description="emptyText" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import type { AssetItem } from '@/types/asset'

type ItemKind = 'stored_value' | 'renewal' | 'fixed'
const props = defineProps<{ kind: ItemKind }>()
const s: any = inject('assetTabState')
const labels: Record<ItemKind, { placeholder: string; create: string; empty: string }> = {
  stored_value: { placeholder: '搜索储值条目', create: '新建储值', empty: '暂无储值条目' },
  renewal: { placeholder: '搜索续费订阅', create: '新建续费', empty: '暂无续费订阅' },
  fixed: { placeholder: '搜索固定资产', create: '新建固定资产', empty: '暂无固定资产' },
}
const meta = computed(() => labels[props.kind])
const placeholder = computed(() => meta.value.placeholder)
const createLabel = computed(() => meta.value.create)
const emptyText = computed(() => meta.value.empty)
const visibleItems = computed<AssetItem[]>(() => (s.items || []).filter((i: AssetItem) => i.item_type === props.kind))
const itemKeyword = computed({ get: () => s.itemKeyword, set: (v) => (s.itemKeyword = v) })
const loadItems = s.loadItems
const openItem = s.openItem
const removeItem = s.removeItem
const openItemTxn = s.openItemTxn
const fundingLabel = s.fundingLabel
const foodCardSummary = s.foodCardSummary
const money = s.money
const dateOnly = s.dateOnly
const cycleLabel = s.cycleLabel
const categoryName = s.categoryName
const can = s.can

const renewalStats = computed(() => {
  const rows = visibleItems.value
  const monthly: Record<string, number> = {}
  const byCategory: Record<string, number> = {}
  let longTerm = 0
  let withEnd = 0
  for (const i of rows) {
    const amount = Number(i.amount) || 0
    let perMonth = 0
    if (i.cycle === 'monthly') perMonth = amount
    else if (i.cycle === 'quarterly') perMonth = amount / 3
    else if (i.cycle === 'yearly') perMonth = amount / 12
    const ccy = i.currency || 'CNY'
    monthly[ccy] = (monthly[ccy] || 0) + perMonth
    const cat = categoryName(i.category_id)
    byCategory[cat] = (byCategory[cat] || 0) + perMonth
    if (i.expire_at) withEnd++
    else longTerm++
  }
  const fmt = (obj: Record<string, number>) => {
    const parts = Object.entries(obj).filter(([, v]) => Math.abs(v) > 0.0001).map(([c, v]) => `${c} ${v.toFixed(2)}`)
    return parts.length ? parts.join(' / ') : '0.00'
  }
  const categoryText = Object.entries(byCategory)
    .filter(([, v]) => Math.abs(v) > 0.0001)
    .map(([name, v]) => `${name} ${v.toFixed(2)}`)
    .join(' / ')
  return {
    count: rows.length,
    monthlyText: fmt(monthly),
    yearlyText: fmt(Object.fromEntries(Object.entries(monthly).map(([c, v]) => [c, v * 12]))),
    longTerm,
    withEnd,
    categoryText,
  }
})
</script>

<style lang="scss" scoped>
.asset-row-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.asset-renewal-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  padding: 14px;
  margin-bottom: 12px;
  background: var(--nk-color-neutral-0);
  border: 1px solid var(--nk-color-neutral-100);
  border-radius: 12px;
}
.asset-renewal-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--nk-color-neutral-500);
  strong {
    font-size: 18px;
    color: var(--nk-color-neutral-900);
  }
}
.asset-renewal-categories {
  grid-column: 1 / -1;
  padding-top: 10px;
  border-top: 1px solid var(--nk-color-neutral-100);
  font-size: 12px;
  color: var(--nk-color-neutral-500);
}
@media (max-width: 900px) {
  .asset-renewal-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.text-right {
  text-align: right;
}
</style>
