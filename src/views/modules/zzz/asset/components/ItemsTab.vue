<template>
  <div>
    <div class="asset-toolbar">
      <NkInput v-model="itemKeyword" size="sm" placeholder="搜索条目" clearable @keyup.enter="loadItems" />
      <NkButton size="sm" @click="loadItems">搜索</NkButton>
      <div class="asset-toolbar__spacer" />
      <NkButton size="sm" type="primary" @click="openItem()">新建条目</NkButton>
    </div>
    <NkCard>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>名称</th><th>类型</th><th>供应商</th><th>金额</th><th>余额</th><th>周期</th><th>下次续费</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="i in items" :key="i.id">
              <td>{{ i.name }}</td>
              <td><NkTag size="sm">{{ itemTypeLabel(i.item_type) }}</NkTag></td>
              <td>{{ i.vendor || '-' }}</td>
              <td>{{ money(i.amount) }}</td>
              <td>{{ money(i.balance) }}</td>
              <td>{{ i.cycle }}</td>
              <td>{{ i.next_renew_at ? dateOnly(i.next_renew_at) : '-' }}</td>
              <td><NkButton size="sm" variant="ghost" @click="openItem(i)">编辑</NkButton><NkButton size="sm" variant="ghost" type="danger" @click="removeItem(i)">删除</NkButton></td>
            </tr>
            <tr v-if="items.length === 0"><td colspan="8" class="asset-empty"><NkEmpty description="暂无条目" /></td></tr>
          </tbody>
        </table>
      </div>
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

const s: any = inject('assetTabState')
const items = computed(() => s.items)
const itemKeyword = computed({ get: () => s.itemKeyword, set: (v) => (s.itemKeyword = v) })
const loadItems = s.loadItems
const openItem = s.openItem
const removeItem = s.removeItem
const itemTypeLabel = s.itemTypeLabel
const money = s.money
const dateOnly = s.dateOnly
</script>
