<template>
  <div>
    <div class="asset-toolbar">
      <NkInput v-model="accountKeyword" size="sm" placeholder="搜索账户" clearable @keyup.enter="loadAccounts" />
      <NkButton size="sm" @click="loadAccounts">搜索</NkButton>
      <div class="asset-toolbar__spacer" />
      <NkButton v-if="can('asset.account', 'create')" size="sm" type="primary" @click="openAccount()">新建账户</NkButton>
    </div>
    <NkCard>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>名称</th><th>类型</th><th>ia</th><th>币种</th><th>余额</th><th>计入</th><th>流动性</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="a in accounts" :key="a.id">
              <td>{{ a.name }}<div class="asset-muted">{{ a.institution }}</div></td>
              <td><NkTag size="sm">{{ accountTypeLabel(a.account_type) }}</NkTag></td>
              <td><NkTag v-if="a.ia_account_id" size="sm" type="success">已关联</NkTag><span v-else class="asset-muted">—</span></td>
              <td>{{ a.currency }}</td>
              <td>{{ money(a.balance) }}</td>
              <td>{{ a.include_in_assets ? '是' : '否' }}</td>
              <td>{{ liquidityLabel(a.liquidity_class) }}</td>
              <td>
                <span v-if="isSystemAccount(a)" class="asset-muted">系统科目</span>
                <span v-else-if="!can('asset.account', 'update') && !can('asset.account', 'delete')" class="asset-muted">—</span>
                <template v-else>
                  <NkButton v-if="can('asset.account', 'update')" size="sm" variant="ghost" @click="openAccount(a)">编辑</NkButton><NkButton v-if="can('asset.account', 'delete')" size="sm" variant="ghost" type="danger" @click="removeAccount(a)">删除</NkButton>
                </template>
              </td>
            </tr>
            <tr v-if="accounts.length === 0"><td colspan="8" class="asset-empty"><NkEmpty description="暂无账户" /></td></tr>
          </tbody>
        </table>
      </div>
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

const s: any = inject('assetTabState')
const accounts = computed(() => s.accounts)
const accountKeyword = computed({ get: () => s.accountKeyword, set: (v) => (s.accountKeyword = v) })
const loadAccounts = s.loadAccounts
const openAccount = s.openAccount
const removeAccount = s.removeAccount
const accountTypeLabel = s.accountTypeLabel
const liquidityLabel = s.liquidityLabel
const money = s.money
const can = s.can
function isSystemAccount(a: any) {
  return a.account_type === 'expense' || a.account_type === 'revenue' || a.name === '期初余额科目'
}
</script>
