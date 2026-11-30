<template>
  <div class="recognition">
    <div class="recognition__header">
      <div>
        <h3 class="recognition__title">拍照识别</h3>
        <p class="recognition__subtitle">
          上传一张谷子照片，自动匹配库中商品。当前检测为整图单框，建议一次只拍一件；
          YOLO 权重就位后会自动支持多件同框。视觉服务更换模型后请先点「重建索引」。
        </p>
      </div>
      <div class="recognition__actions">
        <NkTag size="sm" :type="hasMixedModels ? 'warning' : (stats.embeddings > 0 ? 'success' : 'warning')">
          向量索引 {{ stats.embeddings }} / {{ stats.products_with_image }}<template v-if="indexModel"> · {{ indexModel }}</template>
        </NkTag>
        <NkTag v-if="hasMixedModels" size="sm" type="warning">存在旧模型向量，请重建</NkTag>
        <NkButton size="sm" variant="ghost" :loading="rebuilding" @click="rebuildIndex">重建索引</NkButton>
        <NkButton size="sm" variant="ghost" :loading="historyLoading" @click="loadHistory">刷新历史</NkButton>
      </div>
    </div>

    <div class="recognition__upload">
      <input
        ref="fileInput"
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        @change="onFileChange"
      />
      <div class="upload-zone" @click="pickFile">
        <img v-if="previewUrl" :src="previewUrl" alt="待识别照片" />
        <div v-else class="upload-zone__placeholder">
          <strong>点击拍照 / 选择图片</strong>
          <span>支持 JPG / PNG；建议单件商品、光线充足</span>
        </div>
      </div>
      <div class="recognition__upload-actions">
        <NkSelect v-model="mode" size="sm" :options="modeOptions" style="width: 150px" />
        <NkButton size="sm" variant="outline" :disabled="!file" @click="clearFile">清空</NkButton>
        <NkButton
          size="sm"
          type="primary"
          :loading="creating"
          :disabled="!file || !inventoryId"
          @click="recognize"
        >
          开始识别
        </NkButton>
      </div>
    </div>

    <NkLoading v-if="creating" text="识别中，第一次会加载 CLIP 模型…" />

    <div v-else-if="job" class="recognition__job">
      <div class="recognition__job-head">
        <div class="recognition__job-summary">
          <NkTag size="sm" :type="statusType(job.status)">{{ statusLabel(job.status) }}</NkTag>
          <span>检测框 {{ items.length }} 个 · 已确认 {{ confirmedCount }} 款 / {{ confirmedQuantity }} 件</span>
          <span v-if="job.error" class="recognition__error">{{ job.error }}</span>
        </div>
        <NkButton
          size="sm"
          type="primary"
          :loading="applying"
          :disabled="!canApply"
          @click="apply"
        >
          生成入库草稿
        </NkButton>
      </div>

      <div v-if="job.status === 'applied'" class="recognition__applied">
        草稿已生成，库存数量未变更。可在入库页继续处理，或重新识别。
      </div>

      <NkEmpty v-if="items.length === 0" description="没有检测到商品框，换一张照片试试" />
      <div v-else class="recognition__items">
        <div
          v-for="(item, index) in items"
          :key="item.id"
          class="recognition-item"
          :class="{ 'recognition-item--confirmed': item.confirmed }"
        >
          <div class="recognition-item__head">
            <span class="recognition-item__index">{{ index + 1 }}</span>
            <div class="recognition-item__info">
              <div class="recognition-item__name">{{ itemName(item) }}</div>
              <div class="recognition-item__meta">
                置信度 {{ Math.round((item.confidence || 0) * 100) }}%
                <span v-if="!item.product_id"> · 未匹配</span>
              </div>
            </div>
            <NkSwitch
              :model-value="item.confirmed"
              size="sm"
              :disabled="busyItemId === item.id || !item.product_id"
              @update:model-value="(value: boolean) => toggle(item, value)"
            />
          </div>

          <div v-if="candidates(item).length" class="recognition-item__candidates">
            <button
              v-for="candidate in candidates(item)"
              :key="candidate.product_id"
              type="button"
              class="candidate"
              :class="{ 'candidate--active': candidate.product_id === item.product_id }"
              :disabled="busyItemId === item.id"
              @click="choose(item, candidate)"
            >
              {{ candidate.name || candidate.code || candidate.product_id }}
              <em>{{ Math.round(candidate.score * 100) }}%</em>
            </button>
          </div>

          <div class="recognition-item__footer">
            <div class="qty">
              <NkButton
                size="xs"
                variant="outline"
                :disabled="item.quantity <= 1 || busyItemId === item.id"
                @click="changeQuantity(item, -1)"
              >−</NkButton>
              <span>{{ item.quantity }}</span>
              <NkButton
                size="xs"
                variant="outline"
                :disabled="busyItemId === item.id"
                @click="changeQuantity(item, 1)"
              >+</NkButton>
            </div>
            <span class="recognition-item__hint">从候选中选择商品后打开确认开关</span>
          </div>
        </div>
      </div>

      <div v-if="groups.length" class="recognition__groups">
        <div class="recognition__section-title">当前匹配结果</div>
        <div class="recognition__group-tags">
          <NkTag v-for="group in groups" :key="group.product_id" size="sm" type="info">
            {{ group.name || group.code || group.product_id }} × {{ group.quantity }}
          </NkTag>
        </div>
      </div>
    </div>

    <div class="recognition__history">
      <div class="recognition__section-title">最近识别</div>
      <NkEmpty v-if="history.length === 0" description="还没有识别记录" />
      <div v-else class="recognition__history-list">
        <button
          v-for="entry in history"
          :key="entry.id"
          type="button"
          class="history-row"
          @click="openJob(entry.id)"
        >
          <span class="history-row__thumb">
            <img v-if="entry.image_url" :src="entry.image_url" alt="" loading="lazy" />
          </span>
          <span class="history-row__main">
            {{ entry.result?.groups?.[0]?.name || '识别任务' }}
          </span>
          <NkTag size="sm" :type="statusType(entry.status)">{{ statusLabel(entry.status) }}</NkTag>
          <span class="history-row__time">{{ formatTime(entry.created_at) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  applyRecognition,
  confirmRecognitionItem,
  createRecognition,
  getEmbeddingStats,
  getRecognition,
  loadRecognitions,
  rebuildEmbeddings,
} from '@/api/goodser'
import type {
  EmbeddingStats,
  RecognitionCandidate,
  RecognitionItem,
  RecognitionJob,
} from '@/types/goodser'

const props = defineProps<{ inventoryId: string }>()

const fileInput = ref<HTMLInputElement | null>(null)
const file = ref<File | null>(null)
const previewUrl = ref('')
const mode = ref<'multi' | 'similarity'>('multi')
const creating = ref(false)
const job = ref<RecognitionJob | null>(null)
const busyItemId = ref<number | null>(null)
const applying = ref(false)
const rebuilding = ref(false)
const historyLoading = ref(false)
const history = ref<RecognitionJob[]>([])
const stats = ref<EmbeddingStats>({ products: 0, products_with_image: 0, embeddings: 0 })

const modeOptions = [
  { label: '多商品检测', value: 'multi' },
  { label: '单商品相似', value: 'similarity' },
]

const items = computed(() => job.value?.items || [])
const groups = computed(() => job.value?.groups || [])
const confirmedItems = computed(() => items.value.filter((item) => item.confirmed && item.product_id))
const confirmedCount = computed(() => confirmedItems.value.length)
const confirmedQuantity = computed(() =>
  confirmedItems.value.reduce((sum, item) => sum + Math.max(1, item.quantity), 0),
)
const canApply = computed(
  () => confirmedCount.value > 0 && job.value?.status === 'succeeded' && !applying.value,
)
const indexModel = computed(() => Object.keys(stats.value.models || {}).join(' / '))
const hasMixedModels = computed(() => Object.keys(stats.value.models || {}).length > 1)

function pickFile() {
  fileInput.value?.click()
}

function onFileChange(event: Event) {
  const picked = (event.target as HTMLInputElement).files?.[0]
  if (!picked) return
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  file.value = picked
  previewUrl.value = URL.createObjectURL(picked)
}

function clearFile() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  file.value = null
  previewUrl.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

function candidates(item: RecognitionItem): RecognitionCandidate[] {
  return (item.alternatives || []).filter((candidate) => !!candidate.product_id)
}

function itemName(item: RecognitionItem): string {
  const matched = candidates(item).find((candidate) => candidate.product_id === item.product_id)
  return matched?.name || matched?.code || item.product_id || '未匹配商品'
}

async function recognize() {
  if (!props.inventoryId) {
    NKMessage.warning('请先选择库存目录')
    return
  }
  if (!file.value) {
    NKMessage.warning('请先选择照片')
    return
  }
  creating.value = true
  try {
    const res = await createRecognition(props.inventoryId, file.value, mode.value)
    job.value = res.data
    if (res.data.status === 'pending' || res.data.status === 'processing') {
      await poll(res.data.id)
    }
    if (job.value?.status === 'succeeded') {
      NKMessage.success(`识别完成，检测到 ${items.value.length} 个商品框`)
    }
    await loadHistory()
  } catch (err: any) {
    NKMessage.error(err.message || '识别失败')
  } finally {
    creating.value = false
  }
}

async function poll(jobId: string) {
  for (let i = 0; i < 90; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    const res = await getRecognition(jobId)
    job.value = res.data
    if (res.data.status !== 'pending' && res.data.status !== 'processing') return
  }
  NKMessage.warning('识别超时，请稍后在历史记录中查看')
}

async function updateItem(
  item: RecognitionItem,
  patch: { product_id?: string; quantity?: number; confirmed?: boolean },
) {
  if (!job.value) return
  busyItemId.value = item.id
  try {
    const res = await confirmRecognitionItem(job.value.id, item.id, patch)
    job.value = res.data
  } catch (err: any) {
    NKMessage.error(err.message || '更新识别项失败')
  } finally {
    busyItemId.value = null
  }
}

function choose(item: RecognitionItem, candidate: RecognitionCandidate) {
  if (!candidate.product_id || busyItemId.value === item.id) return
  updateItem(item, { product_id: candidate.product_id, confirmed: true })
}

function changeQuantity(item: RecognitionItem, delta: number) {
  const next = Math.max(1, item.quantity + delta)
  if (next === item.quantity) return
  updateItem(item, { quantity: next })
}

function toggle(item: RecognitionItem, value: boolean) {
  if (value && !item.product_id) {
    NKMessage.warning('请先为该识别项选择商品')
    return
  }
  updateItem(item, { confirmed: value })
}

async function apply() {
  if (!job.value || !canApply.value) return
  applying.value = true
  try {
    const res = await applyRecognition(job.value.id, {
      items: items.value.map((item) => ({
        item_id: item.id,
        product_id: item.product_id || undefined,
        quantity: item.quantity,
        confirmed: item.confirmed,
      })),
    })
    job.value = res.data
    NKMessage.success('已生成入库草稿')
    await loadHistory()
  } catch (err: any) {
    NKMessage.error(err.message || '提交识别结果失败')
  } finally {
    applying.value = false
  }
}

async function loadStats() {
  if (!props.inventoryId) return
  try {
    const res = await getEmbeddingStats(props.inventoryId)
    stats.value = res.data
  } catch {
    stats.value = { products: 0, products_with_image: 0, embeddings: 0 }
  }
}

async function rebuildIndex() {
  if (!props.inventoryId) return
  rebuilding.value = true
  try {
    const res = await rebuildEmbeddings(props.inventoryId)
    const result = res.data
    NKMessage.success(`向量索引完成：${result.indexed}/${result.total}`)
    await loadStats()
  } catch (err: any) {
    NKMessage.error(err.message || '重建索引失败')
  } finally {
    rebuilding.value = false
  }
}

async function loadHistory() {
  if (!props.inventoryId) return
  historyLoading.value = true
  try {
    const res = await loadRecognitions(props.inventoryId, 10)
    history.value = res.data || []
  } catch {
    history.value = []
  } finally {
    historyLoading.value = false
  }
}

async function openJob(jobId: string) {
  try {
    const res = await getRecognition(jobId)
    job.value = res.data
  } catch (err: any) {
    NKMessage.error(err.message || '加载识别任务失败')
  }
}

function statusLabel(status: string): string {
  switch (status) {
    case 'pending': return '排队中'
    case 'processing': return '识别中'
    case 'succeeded': return '已完成'
    case 'failed': return '失败'
    case 'applied': return '已生成草稿'
    default: return status
  }
}

function statusType(status: string): 'success' | 'warning' | 'danger' | 'info' | 'primary' {
  switch (status) {
    case 'succeeded': return 'success'
    case 'applied': return 'primary'
    case 'failed': return 'danger'
    case 'processing': return 'warning'
    default: return 'info'
  }
}

function formatTime(value?: string): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

watch(
  () => props.inventoryId,
  () => {
    job.value = null
    clearFile()
    loadStats()
    loadHistory()
  },
)

onMounted(() => {
  loadStats()
  loadHistory()
})
</script>

<style lang="scss" scoped>
.recognition {
  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  &__title {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 600;
    color: var(--nk-color-neutral-900, #171717);
  }

  &__subtitle {
    margin: 0;
    font-size: 12px;
    line-height: 1.6;
    color: var(--nk-color-neutral-500, #737373);
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  &__upload {
    padding: 12px;
    border-radius: 10px;
    background: var(--nk-color-neutral-50, #fafafa);
    border: 1px solid var(--nk-color-neutral-200, #e5e5e5);
  }

  &__upload-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 10px;
    flex-wrap: wrap;
  }

  &__job {
    margin-top: 16px;
    padding: 12px;
    border-radius: 10px;
    border: 1px solid var(--nk-color-neutral-200, #e5e5e5);
  }

  &__job-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  &__job-summary {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--nk-color-neutral-500, #737373);
    flex-wrap: wrap;
  }

  &__error {
    color: var(--nk-color-error, #ef4444);
  }

  &__applied {
    margin-top: 8px;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 12px;
    color: var(--nk-color-success, #16a34a);
    background: color-mix(in srgb, var(--nk-color-success, #16a34a) 10%, transparent);
  }

  &__items {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 12px;
  }

  &__groups {
    margin-top: 14px;
  }

  &__group-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
  }

  &__section-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--nk-color-neutral-900, #171717);
  }

  &__history {
    margin-top: 20px;
  }

  &__history-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 8px;
  }
}

.upload-zone {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  border-radius: 8px;
  border: 1px dashed var(--nk-color-neutral-300, #d4d4d4);
  background: var(--nk-color-neutral-0, #fff);
  cursor: pointer;
  overflow: hidden;

  img {
    width: 100%;
    max-height: 320px;
    object-fit: contain;
    display: block;
  }

  &__placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--nk-color-neutral-500, #737373);

    strong {
      font-size: 14px;
      color: var(--nk-color-neutral-900, #171717);
    }
  }
}

.recognition-item {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--nk-color-neutral-200, #e5e5e5);
  background: var(--nk-color-neutral-0, #fff);

  &--confirmed {
    border-color: color-mix(in srgb, var(--nk-color-primary-500, #3b82f6) 40%, transparent);
    background: color-mix(in srgb, var(--nk-color-primary-500, #3b82f6) 6%, transparent);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &__index {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    font-size: 12px;
    color: var(--nk-color-primary-600, #2563eb);
    background: color-mix(in srgb, var(--nk-color-primary-500, #3b82f6) 12%, transparent);
    flex: none;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name {
    font-size: 14px;
    font-weight: 500;
    color: var(--nk-color-neutral-900, #171717);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    font-size: 11px;
    color: var(--nk-color-neutral-500, #737373);
  }

  &__candidates {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 8px;
    flex-wrap: wrap;
  }

  &__hint {
    font-size: 11px;
    color: var(--nk-color-neutral-400, #a3a3a3);
  }
}

.candidate {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px solid var(--nk-color-neutral-200, #e5e5e5);
  background: var(--nk-color-neutral-0, #fff);
  font-size: 11px;
  color: var(--nk-color-neutral-700, #404040);
  cursor: pointer;

  em {
    font-style: normal;
    color: var(--nk-color-neutral-400, #a3a3a3);
  }

  &--active {
    border-color: var(--nk-color-primary-500, #3b82f6);
    color: var(--nk-color-primary-600, #2563eb);
    background: color-mix(in srgb, var(--nk-color-primary-500, #3b82f6) 10%, transparent);
  }

  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
}

.qty {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--nk-color-neutral-900, #171717);
}

.history-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 8px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  text-align: left;

  &:hover {
    background: var(--nk-color-neutral-50, #fafafa);
    border-color: var(--nk-color-neutral-200, #e5e5e5);
  }

  &__thumb {
    width: 36px;
    height: 36px;
    border-radius: 6px;
    overflow: hidden;
    background: var(--nk-color-neutral-100, #f5f5f5);
    flex: none;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    color: var(--nk-color-neutral-900, #171717);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__time {
    font-size: 11px;
    color: var(--nk-color-neutral-400, #a3a3a3);
  }
}
</style>
