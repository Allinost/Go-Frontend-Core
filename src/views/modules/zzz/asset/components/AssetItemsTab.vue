<template>
  <div class="asset-hub">
    <div class="asset-hub__header">
      <div>
        <h3 class="asset-hub__title">资产条目</h3>
        <p class="asset-hub__subtitle">储值、续费与固定资产条目统一管理。</p>
      </div>
      <ModuleSubTabs :model-value="active" :items="tabs" @update:model-value="setActive" />
    </div>
    <ItemsTab v-if="active === 'stored'" kind="stored_value" />
    <ItemsTab v-else-if="active === 'renewal'" kind="renewal" />
    <ItemsTab v-else kind="fixed" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ItemsTab from './ItemsTab.vue'
import ModuleSubTabs from '../../shared/ModuleSubTabs.vue'

const props = defineProps<{ sub?: string }>()
const emit = defineEmits<{ 'update:sub': [string] }>()

const tabs = [
  { label: '储值', value: 'stored' },
  { label: '续费', value: 'renewal' },
  { label: '固定资产', value: 'fixed' },
]
const active = computed(() => {
  const value = props.sub || ''
  return tabs.some((tab) => tab.value === value) ? value : tabs[0].value
})

function setActive(value: string) {
  if (tabs.some((tab) => tab.value === value)) emit('update:sub', value)
}
</script>
