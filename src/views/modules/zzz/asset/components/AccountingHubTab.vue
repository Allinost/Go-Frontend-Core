<template>
  <div class="asset-hub">
    <div class="asset-hub__header">
      <div>
        <h3 class="asset-hub__title">账务管理</h3>
        <p class="asset-hub__subtitle">收支流水、记账凭证与凭证回收站统一管理。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <component :is="currentView" :key="active" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import LedgerTab from './LedgerTab.vue'
import JournalsTab from './JournalsTab.vue'
import TrashTab from './TrashTab.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const tabs = [
  { label: '收支流水', value: 'ledger' },
  { label: '记账凭证', value: 'journals' },
  { label: '凭证回收站', value: 'trash' },
]
const viewMap = { ledger: LedgerTab, journals: JournalsTab, trash: TrashTab }
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})
const currentView = computed(() => viewMap[active.value as keyof typeof viewMap] || LedgerTab)

function setActive(value: string) {
  if (tabs.some((tab) => tab.value === value)) emit('update:sub', value)
}
</script>
