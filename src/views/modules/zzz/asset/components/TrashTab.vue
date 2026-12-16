<template>
  <div>
    <div class="asset-toolbar">
      <span class="asset-muted">凭证删除后保留 30 天</span>
      <NkButton v-if="can('asset.trash', 'delete')" size="sm" variant="ghost" @click="purgeTrash">清理过期</NkButton>
    </div>
    <div class="asset-table-wrap">
      <table class="asset-table">
        <thead><tr><th>凭证 ID</th><th>删除人</th><th>原因</th><th>删除时间</th><th>清理时间</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="t in trash" :key="t.id">
            <td>#{{ t.journal_id }}</td>
            <td>{{ t.deleted_by || '-' }}</td>
            <td>{{ t.delete_reason || '-' }}</td>
            <td>{{ (t.deleted_at || '').slice(0, 19).replace('T', ' ') }}</td>
            <td>{{ (t.purge_after || '').slice(0, 10) }}</td>
            <td><NkButton v-if="can('asset.trash', 'delete')" size="sm" variant="ghost" @click="restoreTrash(t)">恢复</NkButton><span v-else class="asset-muted">—</span></td>
          </tr>
        </tbody>
      </table>
      <NkEmpty v-if="!trash.length" description="回收站为空" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

const s: any = inject('assetTabState')
const trash = computed(() => s.trash)
const purgeTrash = s.purgeTrash
const restoreTrash = s.restoreTrash
const can = s.can
</script>
