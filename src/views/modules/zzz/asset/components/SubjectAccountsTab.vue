<template>
  <div class="asset-hub">
    <div class="asset-hub__header">
      <div>
        <h3 class="asset-hub__title">账户主体</h3>
        <p class="asset-hub__subtitle">资产账户与财务主体统一管理，默认先查看账户列表。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <component :is="currentView" :key="active" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AccountsTab from './AccountsTab.vue'
import SubjectsTab from './SubjectsTab.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const tabs = [
  { label: '账户', value: 'accounts' },
  { label: '主体', value: 'subjects' },
]
const viewMap = { accounts: AccountsTab, subjects: SubjectsTab }
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})
const currentView = computed(() => viewMap[active.value as keyof typeof viewMap] || AccountsTab)

function setActive(value: string) {
  if (tabs.some((tab) => tab.value === value)) emit('update:sub', value)
}
</script>
