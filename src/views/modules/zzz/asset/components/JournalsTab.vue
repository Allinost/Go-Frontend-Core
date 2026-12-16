<template>
  <div>
    <div class="asset-toolbar">
      <span class="asset-muted">共 {{ journalTotal }} 张凭证</span>
      <NkButton size="sm" variant="ghost" @click="loadJournals">刷新</NkButton>
    </div>
    <div class="asset-table-wrap">
      <table class="asset-table">
        <thead><tr><th>日期</th><th>类型</th><th>摘要</th><th>分录</th><th>来源</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="j in journals" :key="j.id">
            <td>{{ (j.occurred_at || '').slice(0, 10) }}</td>
            <td><NkTag size="sm">{{ journalTypeLabel(j.entry_type) }}</NkTag></td>
            <td>{{ j.note || j.vendor || '-' }}</td>
            <td class="asset-muted">{{ journalPostings(j) }}</td>
            <td>{{ j.source }}</td>
            <td><NkTag size="sm" :type="j.status === 'posted' ? 'success' : 'neutral'">{{ j.status }}</NkTag></td>
            <td><NkButton v-if="can('asset.journal', 'delete')" size="sm" variant="ghost" type="danger" @click="removeJournal(j)">删除</NkButton><span v-else class="asset-muted">—</span></td>
          </tr>
        </tbody>
      </table>
      <NkEmpty v-if="!journals.length" description="暂无凭证" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

const s: any = inject('assetTabState')
const journals = computed(() => s.journals)
const journalTotal = computed(() => s.journalTotal)
const loadJournals = s.loadJournals
const journalTypeLabel = s.journalTypeLabel
const journalPostings = s.journalPostings
const removeJournal = s.removeJournal
const can = s.can
</script>
