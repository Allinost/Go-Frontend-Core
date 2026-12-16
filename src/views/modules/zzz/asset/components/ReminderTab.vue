<template>
  <div>
    <div class="asset-toolbar">
      <NkSelect v-model="status" :options="statusOptions" style="width: 120px" @change="load" />
      <NkButton size="sm" @click="load">刷新</NkButton>
      <div class="asset-toolbar__spacer" />
      <NkButton v-if="can('asset.reminder', 'update')" size="sm" :loading="scanning" @click="scan">扫描提醒</NkButton>
    </div>
    <NkCard>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>类型</th><th>标题</th><th>内容</th><th>到期</th><th>优先级</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="r in reminders" :key="r.id">
              <td><NkTag size="sm">{{ kindLabel(r.kind) }}</NkTag></td>
              <td>{{ r.title }}</td>
              <td class="asset-muted">{{ r.content }}</td>
              <td>{{ r.due_date ? r.due_date.slice(0, 10) : '-' }}</td>
              <td>{{ r.priority }}</td>
              <td><NkTag size="sm" :type="r.status === 'open' ? 'warning' : 'neutral'">{{ r.status === 'open' ? '待处理' : '已读' }}</NkTag></td>
              <td><NkButton v-if="r.status === 'open' && can('asset.reminder', 'update')" size="sm" variant="ghost" @click="markRead(r)">已读</NkButton><span v-else class="asset-muted">—</span></td>
            </tr>
            <tr v-if="reminders.length === 0"><td colspan="7" class="asset-empty"><NkEmpty description="暂无提醒" /></td></tr>
          </tbody>
        </table>
      </div>
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import { listAssetReminders, readAssetReminder, scanAssetReminders } from '@/api/asset'
import type { AssetReminder } from '@/types/asset'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const can = (resource: string, action: string) => auth.hasPermission(resource, action)
const reminders = ref<AssetReminder[]>([])
const status = ref('open')
const scanning = ref(false)
const statusOptions = [{ label: '待处理', value: 'open' }, { label: '已读', value: 'read' }, { label: '全部', value: '' }]
const kindMap: Record<string, string> = {
  credit_card_bill: '信用卡账单', credit_card_repay: '信用卡还款',
  budget_overrun: '预算', insurance_premium: '保险保费',
}
function kindLabel(kind: string) { return kindMap[kind] || kind }

async function load() {
  try { reminders.value = (await listAssetReminders({ status: status.value })).data || [] } catch (e: any) { NKMessage.error(e.message) }
}
async function markRead(r: AssetReminder) {
  try { await readAssetReminder(r.id); await load(); NKMessage.success('已标记') } catch (e: any) { NKMessage.error(e.message) }
}
async function scan() {
  scanning.value = true
  try {
    const res = await scanAssetReminders()
    await load()
    NKMessage.success(`扫描完成，新增 ${res.data?.created || 0} 条`)
  } catch (e: any) { NKMessage.error(e.message) } finally { scanning.value = false }
}
onMounted(load)
</script>
