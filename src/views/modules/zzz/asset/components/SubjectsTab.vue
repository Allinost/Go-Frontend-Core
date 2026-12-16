<template>
  <div>
    <div class="asset-toolbar">
      <span class="asset-muted">个人 / 家庭 / 组织主体树</span>
      <div class="asset-toolbar__spacer" />
      <NkButton v-if="can('asset.subject', 'create')" size="sm" type="primary" @click="openSubject()">新建主体</NkButton>
    </div>
    <NkCard>
      <div class="asset-table-wrap">
        <table class="asset-table">
          <thead><tr><th>名称</th><th>类型</th><th>父主体</th><th>币种</th><th>计入统计</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="item in subjects" :key="item.id">
              <td>{{ item.name }}<div class="asset-muted">#{{ item.id }}</div></td>
              <td><NkTag size="sm">{{ subjectTypeLabel(item.subject_type) }}</NkTag></td>
              <td>{{ subjectParentName(item.parent_id) }}</td>
              <td>{{ item.currency }}</td>
              <td>{{ item.include_in_stats ? '是' : '否' }}</td>
              <td>
                <NkButton v-if="can('asset.subject', 'update')" size="sm" variant="ghost" @click="openSubject(item)">编辑</NkButton>
                <NkButton size="sm" variant="ghost" @click="openMembers(item)">成员</NkButton>
                <NkButton v-if="can('asset.subject', 'delete')" size="sm" variant="ghost" type="danger" @click="removeSubject(item)">删除</NkButton>
                <span v-if="!can('asset.subject', 'update') && !can('asset.subject', 'delete')" class="asset-muted">—</span>
              </td>
            </tr>
            <tr v-if="subjects.length === 0"><td colspan="6" class="asset-empty"><NkEmpty description="暂无主体" /></td></tr>
          </tbody>
        </table>
      </div>
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'

const s: any = inject('assetTabState')
const subjects = computed(() => s.subjects)
const subjectTypeLabel = s.subjectTypeLabel
const subjectParentName = s.subjectParentName
const openSubject = s.openSubject
const openMembers = s.openMembers
const removeSubject = s.removeSubject
const can = s.can
</script>
