<template>
  <div class="asset-grid">
    <NkCard class="asset-card asset-card--wide">
      <div class="asset-card__title">月度账单 {{ bill?.period }}</div>
      <div class="asset-bill-stats">
        <div><span>收入</span><strong>{{ money(bill?.income) }}</strong></div>
        <div><span>支出</span><strong class="asset-danger">{{ money(bill?.expense) }}</strong></div>
        <div><span>结余</span><strong>{{ money(bill?.balance) }}</strong></div>
      </div>
      <div class="asset-bill-grid">
        <div>
          <div class="asset-muted">直接分类</div>
          <div v-for="row in bill?.by_category || []" :key="row.entry_type + row.name" class="asset-list-row asset-list-row--click" @click="drillCategory(row)">
            <span>{{ row.name }}</span><span>{{ money(row.amount) }}</span>
          </div>
        </div>
        <div>
          <div class="asset-muted">父级汇总</div>
          <div v-for="row in bill?.category_rollup || []" :key="row.entry_type + row.name" class="asset-list-row asset-list-row--click" @click="drillCategory(row)">
            <span>{{ row.name }}</span><span>{{ money(row.amount) }}</span>
          </div>
        </div>
      </div>
    </NkCard>
    <NkCard class="asset-card">
      <div class="asset-card__title">来源</div>
      <div v-for="row in bill?.by_source || []" :key="row.entry_type + row.name" class="asset-list-row">
        <span>{{ row.name }}</span><span>{{ money(row.amount) }}</span>
      </div>
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

const s: any = inject('assetTabState')
const bill = computed(() => s.bill)
const money = s.money
const drillCategory = s.drillCategory
</script>
