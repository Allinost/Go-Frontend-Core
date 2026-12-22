<template>
  <div class="asset-hub">
    <div class="asset-hub__header">
      <div>
        <h3 class="asset-hub__title">主体与账户</h3>
        <p class="asset-hub__subtitle">财务主体、成员鉴权与资产账户统一管理。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <component :is="currentView" :key="active" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SubjectsTab from './SubjectsTab.vue'
import AccountsTab from './AccountsTab.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const tabs = [
  { label: '主体', value: 'subjects' },
  { label: '账户', value: 'accounts' },
]
const viewMap = { subjects: SubjectsTab, accounts: AccountsTab }
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})
const currentView = computed(() => viewMap[active.value as keyof typeof viewMap] || SubjectsTab)

function setActive(value: string) {
  if (tabs.some((tab) => tab.value === value)) emit('update:sub', value)
}
</script>
