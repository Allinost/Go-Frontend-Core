<template>
  <div>
    <div class="asset-toolbar">
      <NkInput v-model="ledgerMonth" size="sm" placeholder="2026-11" style="width: 120px" @change="loadLedger" />
      <NkButton size="sm" @click="loadLedger">查询</NkButton>
      <NkButton size="sm" variant="ghost" @click="exportLedger">导出 CSV</NkButton>
      <NkTag v-if="ledgerCategoryID" size="sm" type="success">
        分类：{{ categoryName(ledgerCategoryID) }}
        <a class="asset-link" @click="clearLedgerCategory">清除</a>
      </NkTag>
      <div class="asset-toolbar__spacer" />
      <NkButton v-if="can('asset.ledger', 'create')" size="sm" type="primary" @click="openLedger()">记一笔</NkButton>
    </div>
    <NkCard>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>时间</th><th>类型</th><th>金额</th><th>分类</th><th>来源</th><th>备注</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="l in ledger" :key="l.id">
              <td>{{ dateTime(l.occurred_at) }}</td>
              <td><NkTag size="sm" :type="l.entry_type === 'income' ? 'success' : 'danger'">{{ entryLabel(l.entry_type) }}</NkTag></td>
              <td>{{ money(l.amount) }}</td>
              <td>{{ categoryName(l.category_id) }}</td>
              <td>{{ l.source }}</td>
              <td>{{ l.note }}</td>
              <td><NkButton v-if="can('asset.ledger', 'delete')" size="sm" variant="ghost" type="danger" @click="removeLedger(l)">删除</NkButton><span v-else class="asset-muted">—</span></td>
            </tr>
            <tr v-if="ledger.length === 0"><td colspan="7" class="asset-empty"><NkEmpty description="暂无流水" /></td></tr>
          </tbody>
        </table>
      </div>
      <div class="asset-pagination"><NkPagination v-model="ledgerPage" :total="ledgerTotal" :page-size="20" @change="loadLedger" /></div>
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

const s: any = inject('assetTabState')
const ledger = computed(() => s.ledger)
const ledgerTotal = computed(() => s.ledgerTotal)
const ledgerPage = computed({ get: () => s.ledgerPage, set: (v) => (s.ledgerPage = v) })
const ledgerMonth = computed({ get: () => s.ledgerMonth, set: (v) => (s.ledgerMonth = v) })
const ledgerCategoryID = computed({ get: () => s.ledgerCategoryID, set: (v) => (s.ledgerCategoryID = v) })
const loadLedger = s.loadLedger
const exportLedger = s.exportLedger
const clearLedgerCategory = s.clearLedgerCategory
const openLedger = s.openLedger
const removeLedger = s.removeLedger
const categoryName = s.categoryName
const dateTime = s.dateTime
const entryLabel = s.entryLabel
const money = s.money
const can = s.can
</script>
