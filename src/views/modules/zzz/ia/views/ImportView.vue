<template>
  <div class="ia-import">
    <div v-if="!embedded" class="ia-import__header">
      <h2 class="ia-import__title">数据导入</h2>
    </div>
    <NkCard>
      <template #header>CSV 对账单导入</template>
      <div class="ia-import__form">
        <div class="ia-import__field">
          <label class="ia-import__label">目标账户 *</label>
          <AccountSelector v-model="accountId" :clearable="false" />
        </div>
        <div class="ia-import__field">
          <label class="ia-import__label">对账单文件</label>
          <div class="ia-import__drop" :class="{ 'ia-import__drop--over': isDragging }"
            @dragover.prevent="isDragging = true"
            @dragleave="isDragging = false"
            @drop.prevent="handleDrop"
            @click="fileInput?.click()"
          >
            <input ref="fileInput" type="file" accept=".csv,.txt,.xlsx,.xls" style="display: none" @change="handleFileChange" />
            <p v-if="!selectedFile">拖拽同花顺/券商对账单到此处，或点击选择</p>
            <p v-else>已选择文件: {{ fileName }} ({{ fileSize }})</p>
            <p class="ia-import__hint">支持 CSV、GBK 文本、TSV、XLSX；旧版二进制 .xls 请先另存为 XLSX/CSV</p>
          </div>
        </div>
        <div class="ia-import__field">
          <label class="ia-import__label">缺失标的自动创建</label>
          <NkSelect v-model="autoCreate" :options="[{ label: '是', value: true }, { label: '否', value: false }]" />
        </div>
        <div class="ia-import__field">
          <label class="ia-import__label">自动创建默认类型</label>
          <NkInput v-model="defaultType" placeholder="如 stock / etf / fund" />
        </div>
        <NkButton type="primary" :loading="importing" :disabled="!selectedFile || !accountId" @click="handleImport">开始导入</NkButton>
      </div>
    </NkCard>

    <NkCard v-if="result" class="ia-import__result">
      <template #header>导入结果</template>
      <div class="ia-import__result-stats">
        <div class="ia-import__stat"><span>总行数</span><span>{{ result.total_rows }}</span></div>
        <div class="ia-import__stat ia-import__stat--success"><span>成功</span><span>{{ result.created }}</span></div>
        <div class="ia-import__stat ia-import__stat--warning"><span>重复</span><span>{{ result.duplicates }}</span></div>
        <div class="ia-import__stat ia-import__stat--error"><span>待复核 / 失败</span><span>{{ result.pending_review ?? result.failed }}</span></div>
      </div>
      <div v-if="(result.pending_review ?? 0) > 0" class="ia-import__review-banner">
        <span>本次导入有 {{ result.pending_review }} 行进入待复核队列{{ result.batch_id ? `（批次 #${result.batch_id}）` : '' }}。</span>
        <NkButton size="sm" type="primary" @click="emit('go-review')">去复核</NkButton>
      </div>
      <div v-if="result.assets_added?.length" class="ia-import__tag-group">
        <span class="ia-import__tag-label">自动创建的标的:</span>
        <NkTag v-for="code in result.assets_added" :key="code" type="success">{{ code }}</NkTag>
      </div>
      <div v-if="result.errors?.length" class="ia-import__errors">
        <p>失败明细:</p>
        <div v-for="(err, i) in result.errors" :key="i" class="ia-import__error">{{ err }}</div>
      </div>
    </NkCard>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { importTransactionsFile } from '@/api/ia'
import type { ImportResult } from '@/types/ia'
import { NKMessage } from '@nkui/vue'
import AccountSelector from '../common/AccountSelector.vue'

withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false })
const emit = defineEmits<{ (e: 'go-review'): void }>()

const accountId = ref('')
const selectedFile = ref<File | null>(null)
const fileName = ref('')
const fileSize = ref('')
const isDragging = ref(false)
const importing = ref(false)
const autoCreate = ref(true)
const defaultType = ref('stock')
const result = ref<ImportResult | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

function handleFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  readFile(file)
}

function handleDrop(e: DragEvent) {
  isDragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (!file) return
  readFile(file)
}

function readFile(file: File) {
  selectedFile.value = file
  fileName.value = file.name
  const size = file.size
  fileSize.value = size > 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`
}

async function handleImport() {
  if (!selectedFile.value || !accountId.value) return
  importing.value = true
  try {
    const res = await importTransactionsFile(
      selectedFile.value,
      accountId.value,
      autoCreate.value,
      defaultType.value,
    )
    result.value = res.data
    NKMessage.success('导入完成')
  } catch (e: any) {
    NKMessage.error(e.message || '导入失败')
  } finally {
    importing.value = false
  }
}
</script>

<style lang="scss" scoped>
.ia-import {
  &__header {
    margin-bottom: $nk-spacing-lg;
  }
  &__title {
    font-size: $nk-font-size-xl;
    font-weight: $nk-font-weight-semibold;
    color: $nk-color-neutral-900;
  }
  &__form {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-md;
  }
  &__field {
    display: flex;
    flex-direction: column;
    gap: $nk-spacing-xs;
  }
  &__label {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-600;
    font-weight: $nk-font-weight-medium;
  }
  &__hint {
    margin-top: $nk-spacing-xs;
    font-size: $nk-font-size-xs;
    color: $nk-color-neutral-400;
  }
  &__drop {
    border: 2px dashed $nk-color-neutral-300;
    border-radius: $nk-radius-md;
    padding: $nk-spacing-xl;
    text-align: center;
    cursor: pointer;
    color: $nk-color-neutral-500;
    transition: all $nk-duration-fast;
    &:hover, &--over {
      border-color: $nk-color-primary-500;
      background: $nk-color-primary-50;
    }
  }
  &__result {
    margin-top: $nk-spacing-lg;
  }
  &__result-stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
  @include respond-to(sm) { grid-template-columns: repeat(2, 1fr); }
    gap: $nk-spacing-md;
    margin-bottom: $nk-spacing-md;
  }
  &__stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: $nk-spacing-xs;
    padding: $nk-spacing-md;
    border-radius: $nk-radius-md;
    background: $nk-color-neutral-50;
    span:first-child { font-size: $nk-font-size-sm; color: $nk-color-neutral-500; }
    span:last-child { font-size: $nk-font-size-xl; font-weight: $nk-font-weight-bold; }
    &--success span:last-child { color: $nk-color-success; }
    &--warning span:last-child { color: $nk-color-warning; }
    &--error span:last-child { color: $nk-color-error; }
  }
  &__review-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $nk-spacing-md;
    flex-wrap: wrap;
    margin-bottom: $nk-spacing-md;
    padding: $nk-spacing-sm $nk-spacing-md;
    border-radius: $nk-radius-md;
    background: color-mix(in srgb, $nk-color-warning 10%, transparent);
    color: $nk-color-neutral-800;
    font-size: $nk-font-size-sm;
  }
  &__tag-group {
    display: flex;
    align-items: center;
    gap: $nk-spacing-sm;
    flex-wrap: wrap;
  }
  &__tag-label {
    font-size: $nk-font-size-sm;
    color: $nk-color-neutral-600;
  }
  &__errors {
    margin-top: $nk-spacing-md;
    p { font-size: $nk-font-size-sm; color: $nk-color-neutral-600; margin-bottom: $nk-spacing-sm; }
  }
  &__error {
    font-size: $nk-font-size-sm;
    color: $nk-color-error;
    padding: $nk-spacing-xs 0;
  }
}
</style>
