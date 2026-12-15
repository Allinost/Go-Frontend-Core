<template>
  <div class="food-history">
    <div class="food-history__stats">
      <div class="food-history__stat">
        <div class="food-history__stat-value">{{ stats.total }}</div>
        <div class="food-history__stat-label">已吃记录</div>
      </div>
      <div class="food-history__stat">
        <div class="food-history__stat-value">{{ stats.avg_rating ? stats.avg_rating.toFixed(1) : '-' }}</div>
        <div class="food-history__stat-label">平均评分</div>
      </div>
      <div class="food-history__stat">
        <div class="food-history__stat-value">¥{{ formatAmount(stats.total_amount) }}</div>
        <div class="food-history__stat-label">累计花费</div>
      </div>
      <div class="food-history__stat food-history__stat--kinds">
        <div class="food-history__kind-chips">
          <span v-for="k in kindOptions" :key="k.value" class="food-history__kind-chip">
            {{ k.label }} {{ kindCount(k.value) }}
          </span>
        </div>
        <div class="food-history__stat-label">来源分布</div>
      </div>
    </div>

    <div class="food-history__toolbar">
      <NkInput v-model="filters.keyword" size="sm" placeholder="搜索菜名/店铺/评价/标签" clearable @keyup.enter="search" />
      <NkSelect v-model="filters.kind" :options="kindFilterOptions" size="sm" clearable placeholder="类型" style="width: 120px" @change="search" />
      <NkSelect v-model="filters.minRating" :options="ratingFilterOptions" size="sm" clearable placeholder="评分" style="width: 120px" @change="search" />
      <NkInput v-model="filters.from" size="sm" placeholder="开始 YYYY-MM-DD" style="width: 150px" @change="search" />
      <NkInput v-model="filters.to" size="sm" placeholder="结束 YYYY-MM-DD" style="width: 150px" @change="search" />
      <NkButton size="sm" @click="search">查询</NkButton>
      <div class="food-history__spacer" />
      <NkButton size="sm" type="primary" @click="openRecord()">记录 / 导入美食</NkButton>
    </div>

    <NkLoading v-if="loading" />
    <template v-else>
      <div v-if="!items.length" class="food-history__empty">
        <NkEmpty description="还没有美食历史，记录吃过的团购、外卖或自制菜吧" />
      </div>
      <div v-else class="food-history__grid">
        <NkCard v-for="item in items" :key="item.id" class="food-history__card">
          <div class="food-history__card-head">
            <strong class="food-history__title">{{ item.title }}</strong>
            <NkTag size="sm" :type="kindTagType(item.kind)">{{ kindLabel(item.kind) }}</NkTag>
          </div>
          <div class="food-history__meta">
            <span>{{ item.eaten_at }}</span>
            <span v-if="sourceText(item)">{{ sourceText(item) }}</span>
            <span v-if="item.branch_name">{{ item.branch_name }}</span>
          </div>
          <div class="food-history__score-row">
            <span class="food-history__stars" :aria-label="`评分 ${item.rating}`">{{ starsText(item.rating) }}</span>
            <span class="food-history__rating">{{ item.rating ? item.rating.toFixed(1) : '未评分' }}</span>
            <span v-if="item.amount" class="food-history__amount">¥{{ formatAmount(item.amount) }}</span>
          </div>
          <p v-if="item.review" class="food-history__review">{{ item.review }}</p>
          <div v-if="item.tags?.length" class="food-history__tags">
            <NkTag v-for="tag in item.tags" :key="tag" size="sm" type="info">{{ tag }}</NkTag>
          </div>
          <div class="food-history__card-actions">
            <NkButton size="xs" variant="ghost" @click="openRecord(item)">编辑</NkButton>
            <NkButton size="xs" variant="ghost" type="danger" @click="removeItem(item)">删除</NkButton>
          </div>
        </NkCard>
      </div>
      <div v-if="total > pageSize" class="food-history__pagination">
        <NkPagination v-model="page" :total="total" :page-size="pageSize" @change="loadList" />
      </div>
    </template>

    <NkDialog v-model:visible="dialogVisible" :title="form.id ? '编辑美食历史' : '记录 / 导入美食'" :width="560">
      <p class="food-history__hint">
        选择已吃过的优惠或菜谱可自动带入标题、店铺/来源和金额；也可以直接手动填写。
      </p>
      <div class="food-history__form">
        <div class="food-history__field">
          <label class="food-history__label">类型 *</label>
          <NkSelect v-model="form.kind" :options="kindOptions" @change="handleKindChange" />
        </div>
        <div class="food-history__field">
          <label class="food-history__label">日期 *</label>
          <NkInput v-model="form.eaten_at" placeholder="YYYY-MM-DD" />
        </div>
        <div v-if="form.kind === 'homemade'" class="food-history__field food-history__field--full">
          <label class="food-history__label">关联菜谱（可选）</label>
          <NkSelect v-model="form.recipe_id" :options="recipeOptions" clearable filterable placeholder="选择吃过的自制菜菜谱" @change="handleRecipeChange" />
        </div>
        <div v-else class="food-history__field food-history__field--full">
          <label class="food-history__label">关联优惠（可选）</label>
          <NkSelect v-model="form.offer_id" :options="offerOptions" clearable filterable placeholder="选择吃过的团购/外卖优惠" @change="handleOfferChange" />
        </div>
        <div class="food-history__field food-history__field--full">
          <label class="food-history__label">菜名 / 标题 *</label>
          <NkInput v-model="form.title" placeholder="例如 双人烤肉套餐 / 番茄炒蛋" />
        </div>
        <div class="food-history__field">
          <label class="food-history__label">店铺（可选）</label>
          <NkSelect v-model="form.merchant_id" :options="merchantOptions" clearable filterable placeholder="选择店铺" />
        </div>
        <div class="food-history__field">
          <label class="food-history__label">花费（元）</label>
          <NkInput v-model.number="form.amount" type="number" placeholder="0" />
        </div>
        <div class="food-history__field">
          <label class="food-history__label">评分（0-5）</label>
          <NkInput v-model.number="form.rating" type="number" placeholder="0-5，可填 4.5" />
          <div class="food-history__rating-edit">
            <button
              v-for="star in 5"
              :key="star"
              type="button"
              class="food-history__star-btn"
              :class="{ 'food-history__star-btn--active': star <= form.rating }"
              @click="form.rating = star"
            >★</button>
            <span class="food-history__rating-preview">{{ Number(form.rating || 0).toFixed(1) }}</span>
          </div>
        </div>
        <div class="food-history__field">
          <label class="food-history__label">标签（逗号分隔）</label>
          <NkInput v-model="form.tagsText" placeholder="例如 工作日, 值得回购" />
        </div>
        <div class="food-history__field food-history__field--full">
          <label class="food-history__label">评价</label>
          <NkTextarea v-model="form.review" :rows="4" placeholder="味道、分量、环境、是否愿意再吃……" />
        </div>
      </div>
      <template #footer>
        <NkButton size="sm" @click="dialogVisible = false">取消</NkButton>
        <NkButton size="sm" type="primary" :loading="saving" @click="saveRecord">保存</NkButton>
      </template>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  createFoodHistory,
  deleteFoodHistory,
  getFoodHistoryStats,
  listFoodHistory,
  listFoodMerchants,
  listFoodOffers,
  listFoodRecipes,
  updateFoodHistory,
} from '@/api/food'
import type { FoodHistory, FoodHistoryStats, FoodMerchant, FoodOffer, FoodRecipe } from '@/types/food'

const kindOptions = [
  { label: '团购', value: 'groupbuy' },
  { label: '外卖', value: 'delivery' },
  { label: '自制菜', value: 'homemade' },
  { label: '到店', value: 'dinein' },
]
const kindFilterOptions = [{ label: '全部类型', value: '' }, ...kindOptions]
const ratingFilterOptions = [
  { label: '全部评分', value: '' },
  { label: '4 分及以上', value: '4' },
  { label: '3 分及以上', value: '3' },
  { label: '2 分及以上', value: '2' },
]

const loading = ref(false)
const saving = ref(false)
const items = ref<FoodHistory[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 12
const stats = ref<FoodHistoryStats>({ total: 0, avg_rating: 0, total_amount: 0, by_kind: [] })
const merchants = ref<FoodMerchant[]>([])
const offers = ref<FoodOffer[]>([])
const recipes = ref<FoodRecipe[]>([])

const filters = reactive({ keyword: '', kind: '', minRating: '', from: '', to: '' })
const dialogVisible = ref(false)
const form = reactive<any>({
  id: 0,
  kind: 'groupbuy',
  title: '',
  merchant_id: null as number | null,
  branch_id: null as number | null,
  offer_id: null as number | null,
  recipe_id: null as number | null,
  eaten_at: today(),
  amount: 0,
  rating: 0,
  review: '',
  tagsText: '',
})

const merchantOptions = computed(() => merchants.value.map((m) => ({ label: m.name, value: m.id })))
const offerOptions = computed(() =>
  offers.value.map((o) => ({
    label: `${o.merchant_name || '店铺'} · ${o.title}（¥${o.price}）`,
    value: o.id,
  })),
)
const recipeOptions = computed(() => recipes.value.map((r) => ({ label: r.name, value: r.id })))

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function kindLabel(value: string) {
  return kindOptions.find((k) => k.value === value)?.label || value
}
function kindTagType(value: string): 'success' | 'warning' | 'info' | 'neutral' {
  if (value === 'groupbuy') return 'success'
  if (value === 'delivery') return 'warning'
  if (value === 'homemade') return 'info'
  return 'neutral'
}
function kindCount(kind: string) {
  return stats.value.by_kind.find((k) => k.kind === kind)?.count || 0
}
function formatAmount(v?: number | null) {
  return Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function starsText(rating: number) {
  const filled = Math.round(Number(rating || 0))
  return '★'.repeat(Math.max(0, Math.min(5, filled))) + '☆'.repeat(Math.max(0, 5 - Math.max(0, Math.min(5, filled))))
}
function sourceText(item: FoodHistory) {
  if (item.offer_title) return item.merchant_name || '团购/外卖优惠'
  if (item.recipe_name) return '自制菜'
  return item.merchant_name || ''
}

function filterParams() {
  const params: Record<string, any> = {}
  if (filters.keyword.trim()) params.keyword = filters.keyword.trim()
  if (filters.kind) params.kind = filters.kind
  if (filters.minRating) params.min_rating = Number(filters.minRating)
  if (filters.from.trim()) params.from = filters.from.trim()
  if (filters.to.trim()) params.to = filters.to.trim()
  return params
}

async function loadList() {
  loading.value = true
  try {
    const res = await listFoodHistory({ ...filterParams(), page: page.value, page_size: pageSize })
    items.value = res.data.items || []
    total.value = res.data.total || 0
  } catch (e: any) {
    NKMessage.error(e.message || '加载美食历史失败')
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  try {
    const res = await getFoodHistoryStats(filterParams())
    stats.value = res.data || { total: 0, avg_rating: 0, total_amount: 0, by_kind: [] }
  } catch {
    // 统计失败不阻塞列表
  }
}

async function loadOptions() {
  try {
    const [merchantRes, offerRes, recipeRes] = await Promise.all([
      listFoodMerchants({ page: 1, page_size: 100 }),
      listFoodOffers({ page: 1, page_size: 100 }),
      listFoodRecipes({ page: 1, page_size: 100 }),
    ])
    merchants.value = merchantRes.data.items || []
    offers.value = offerRes.data.items || []
    recipes.value = recipeRes.data.items || []
  } catch {
    // 选项加载失败不阻塞列表
  }
}

function search() {
  page.value = 1
  void loadList()
  void loadStats()
}

function openRecord(item?: FoodHistory) {
  if (item) {
    Object.assign(form, {
      id: item.id,
      kind: item.kind,
      title: item.title,
      merchant_id: item.merchant_id ?? null,
      branch_id: item.branch_id ?? null,
      offer_id: item.offer_id ?? null,
      recipe_id: item.recipe_id ?? null,
      eaten_at: item.eaten_at,
      amount: item.amount,
      rating: item.rating,
      review: item.review || '',
      tagsText: (item.tags || []).join(', '),
    })
  } else {
    Object.assign(form, {
      id: 0,
      kind: 'groupbuy',
      title: '',
      merchant_id: null,
      branch_id: null,
      offer_id: null,
      recipe_id: null,
      eaten_at: today(),
      amount: 0,
      rating: 0,
      review: '',
      tagsText: '',
    })
  }
  dialogVisible.value = true
}

function handleKindChange() {
  if (form.kind === 'homemade') form.offer_id = null
  else form.recipe_id = null
}

function handleOfferChange() {
  const offer = offers.value.find((o) => o.id === form.offer_id)
  if (!offer) return
  if (['groupbuy', 'delivery', 'dinein'].includes(offer.channel)) form.kind = offer.channel
  form.title = offer.title
  form.merchant_id = offer.merchant_id
  form.branch_id = offer.branch_id ?? null
  form.amount = offer.price
}

function handleRecipeChange() {
  const recipe = recipes.value.find((r) => r.id === form.recipe_id)
  if (!recipe) return
  form.kind = 'homemade'
  form.title = recipe.name
  form.amount = recipe.total_cost || form.amount
}

async function saveRecord() {
  if (!form.title.trim()) {
    NKMessage.error('请填写菜名/标题')
    return
  }
  if (!form.eaten_at || !/^\d{4}-\d{2}-\d{2}$/.test(String(form.eaten_at).trim())) {
    NKMessage.error('日期格式应为 YYYY-MM-DD')
    return
  }
  const rating = Number(form.rating) || 0
  if (rating < 0 || rating > 5) {
    NKMessage.error('评分必须在 0-5 之间')
    return
  }
  saving.value = true
  try {
    const payload: Record<string, any> = {
      kind: form.kind,
      title: form.title.trim(),
      merchant_id: form.kind === 'homemade' ? 0 : (form.merchant_id ?? 0),
      branch_id: form.kind === 'homemade' ? 0 : (form.branch_id ?? 0),
      offer_id: form.kind === 'homemade' ? 0 : (form.offer_id ?? 0),
      recipe_id: form.kind === 'homemade' ? (form.recipe_id ?? 0) : 0,
      eaten_at: String(form.eaten_at).trim(),
      amount: Number(form.amount) || 0,
      rating,
      review: form.review || '',
      tags: String(form.tagsText || '')
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
    }
    if (form.id) await updateFoodHistory(form.id, payload)
    else await createFoodHistory(payload)
    dialogVisible.value = false
    await Promise.all([loadList(), loadStats()])
    NKMessage.success(form.id ? '美食历史已更新' : '美食历史已记录')
  } catch (e: any) {
    NKMessage.error(e.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function removeItem(item: FoodHistory) {
  if (!confirm(`删除「${item.title}」这条美食历史？`)) return
  try {
    await deleteFoodHistory(item.id)
    await Promise.all([loadList(), loadStats()])
    NKMessage.success('已删除')
  } catch (e: any) {
    NKMessage.error(e.message || '删除失败')
  }
}

onMounted(() => {
  void loadOptions()
  void loadList()
  void loadStats()
})
</script>

<style lang="scss" scoped>
.food-history {
  display: flex;
  flex-direction: column;
  gap: 14px;

  &__stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
  }
  &__stat {
    padding: 12px 14px;
    border-radius: 10px;
    background: $nk-color-neutral-50;
    border: 1px solid $nk-color-neutral-100;
    min-width: 0;
  }
  &__stat-value {
    font-size: 22px;
    font-weight: $nk-font-weight-bold;
    color: $nk-color-primary-600;
    overflow-wrap: anywhere;
  }
  &__stat-label {
    margin-top: 4px;
    font-size: 12px;
    color: $nk-color-neutral-500;
  }
  &__kind-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  &__kind-chip {
    font-size: 11px;
    padding: 2px 8px;
    border-radius: 10px;
    background: $nk-color-neutral-0;
    color: $nk-color-neutral-600;
    border: 1px solid $nk-color-neutral-200;
    white-space: nowrap;
  }
  &__toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  &__spacer {
    flex: 1;
  }
  &__empty {
    padding: 36px 0;
  }
  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 12px;
  }
  &__card {
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }
  &__card-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }
  &__title {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
    color: $nk-color-neutral-500;
    font-size: 12px;
  }
  &__score-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 12px;
  }
  &__stars {
    color: #f5a623;
    letter-spacing: 1px;
    font-size: 14px;
  }
  &__rating {
    color: $nk-color-neutral-700;
    font-weight: $nk-font-weight-medium;
  }
  &__amount {
    margin-left: auto;
    color: $nk-color-error;
    font-weight: $nk-font-weight-semibold;
  }
  &__review {
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    background: $nk-color-neutral-50;
    color: $nk-color-neutral-700;
    font-size: 12px;
    line-height: 1.6;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  &__card-actions {
    display: flex;
    justify-content: flex-end;
    gap: 4px;
    margin-top: 2px;
  }
  &__pagination {
    display: flex;
    justify-content: flex-end;
  }
  &__hint {
    margin: 0 0 10px;
    font-size: 12px;
    color: $nk-color-neutral-500;
  }
  &__form {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  &__field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    &--full {
      grid-column: 1 / -1;
    }
  }
  &__label {
    font-size: 12px;
    color: $nk-color-neutral-600;
  }
  &__rating-edit {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  &__star-btn {
    border: none;
    background: transparent;
    padding: 0 1px;
    cursor: pointer;
    font-size: 18px;
    line-height: 1;
    color: $nk-color-neutral-300;
    &--active {
      color: #f5a623;
    }
  }
  &__rating-preview {
    margin-left: 6px;
    font-size: 12px;
    color: $nk-color-neutral-500;
  }
}

@media (max-width: 900px) {
  .food-history {
    &__stats {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    &__form {
      grid-template-columns: 1fr;
    }
    &__grid {
      grid-template-columns: 1fr;
    }
    &__spacer {
      display: none;
    }
  }
}
</style>
