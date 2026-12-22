<template>
  <NkTabs
    class="module-sub-tabs"
    variant="segment"
    size="sm"
    :model-value="modelValue"
    :items="items"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

<script setup lang="ts">
export interface ModuleSubTabItem {
  label: string
  value: string
}

defineProps<{
  modelValue: string
  items: ModuleSubTabItem[]
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<style lang="scss" scoped>
.module-sub-tabs {
  max-width: 100%;

  :deep(.nk-tabs__header) {
    width: fit-content;
    max-width: 100%;
  }

  :deep(.nk-tabs__body) {
    display: none;
  }
}
</style>
