<template>
  <div class="food-master">
    <div class="food-master__toolbar">
      <NkInput v-model="keyword" size="sm" placeholder="搜索食材/调料" clearable @keyup.enter="loadItems" />
      <NkSelect v-model="kind" :options="kindOptions" size="sm" placeholder="类型" style="width: 120px" @change="handleKindChange" />
      <NkSelect v-model="categoryID" :options="categoryOptions" size="sm" clearable placeholder="分类" style="width: 160px" @change="loadItems" />
      <NkButton size="sm" @click="loadItems">搜索</NkButton>
      <div class="food-master__spacer" />
      <NkButton size="sm" variant="ghost" @click="openCategory()">分类管理</NkButton>
      <NkButton size="sm" type="primary" @click="openItem()">新建食材/调料</NkButton>
    </div>

    <NkCard>
      <div class="food-master__table-wrap">
        <table class="food-master__table">
          <thead>
            <tr><th>名称</th><th>类型</th><th>分类</th><th>单位</th><th class="text-right">默认单价</th><th>备注</th><th>操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="it in items" :key="it.id">
              <td>{{ it.name }}</td>
              <td><NkTag size="sm" :type="it.kind === 'seasoning' ? 'warning' : 'info'">{{ kindLabel(it.kind) }}</NkTag></td>
              <td>{{ categoryName(it.category_id) }}</td>
              <td>{{ it.unit || '-' }}</td>
              <td class="text-right">{{ formatPrice(it.default_price) }}</td>
              <td>{{ it.note || '-' }}</td>
              <td>
                <div class="food-master__btns">
                  <NkButton size="xs" @click="openPrices(it)">价格</NkButton>
                  <NkButton size="xs" variant="ghost" @click="openItem(it)">编辑</NkButton>
                  <NkButton size="xs" variant="ghost" type="danger" @click="removeItem(it)">删除</NkButton>
                </div>
              </td>
            </tr>
            <tr v-if="items.length === 0">
              <td colspan="7" class="food-master__empty"><NkEmpty description="暂无食材/调料" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <NkDialog v-model:visible="itemDialog" :title="itemForm.id ? '编辑食材/调料' : '新建食材/调料'" :width="520">
      <div class="food-master__form">
        <NkInput v-model="itemForm.name" placeholder="名称" />
        <NkSelect v-model="itemForm.kind" :options="kindOptions" />
        <NkSelect v-model="itemForm.category_id" :options="itemCategoryOptions" clearable placeholder="分类" filterable />
        <NkInput v-model="itemForm.unit" placeholder="单位，如 g / ml / 个" />
        <NkInput v-model.number="itemForm.default_price" type="number" placeholder="默认单价" />
        <NkInput v-model="itemForm.note" placeholder="备注" />
      </div>
      <template #footer>
        <NkButton size="sm" @click="itemDialog = false">取消</NkButton>
        <NkButton size="sm" type="primary" :loading="saving" @click="saveItem">保存</NkButton>
      </template>
    </NkDialog>

    <NkDialog v-model:visible="priceDialog" :title="`价格记录 · ${currentItem?.name || ''}`" :width="640">
      <NkCard>
        <table class="food-master__table">
          <thead><tr><th>时间</th><th class="text-right">价格</th><th>来源</th><th>备注</th></tr></thead>
          <tbody>
            <tr v-for="p in prices" :key="p.id">
              <td>{{ formatDateTime(p.observed_at) }}</td>
              <td class="text-right">{{ formatPrice(p.price) }}</td>
              <td>{{ p.source || '-' }}</td>
              <td>{{ p.note || '-' }}</td>
            </tr>
            <tr v-if="prices.length === 0"><td colspan="4" class="food-master__empty"><NkEmpty description="暂无价格记录" /></td></tr>
          </tbody>
        </table>
      </NkCard>
      <div class="food-master__form food-master__form--price">
        <NkInput v-model.number="priceForm.price" type="number" placeholder="价格" />
        <NkInput v-model="priceForm.source" placeholder="来源，如 manual / shopchecker" />
        <NkInput v-model="priceForm.note" placeholder="备注" />
      </div>
      <template #footer>
        <NkButton size="sm" @click="priceDialog = false">关闭</NkButton>
        <NkButton size="sm" type="primary" :loading="saving" @click="savePrice">添加价格</NkButton>
      </template>
    </NkDialog>

    <NkDialog v-model:visible="categoryDialog" title="食材/调料分类管理" :width="540">
      <div class="food-master__form food-master__form--category">
        <NkSelect v-model="categoryForm.kind" :options="kindOptions" />
        <NkInput v-model="categoryForm.name" placeholder="分类名称" />
        <NkInput v-model.number="categoryForm.sort_order" type="number" placeholder="排序" />
      </div>
      <div class="food-master__btns" style="margin-bottom: 12px">
        <NkButton size="sm" type="primary" :loading="saving" @click="saveCategory">{{ categoryForm.id ? '保存分类' : '添加分类' }}</NkButton>
        <NkButton v-if="categoryForm.id" size="sm" @click="resetCategoryForm">取消编辑</NkButton>
      </div>
      <table class="food-master__table">
        <thead><tr><th>类型</th><th>分类</th><th>排序</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="c in filteredCategories" :key="c.id">
            <td><NkTag size="sm" :type="c.kind === 'seasoning' ? 'warning' : 'info'">{{ kindLabel(c.kind) }}</NkTag></td>
            <td>{{ c.name }}</td>
            <td>{{ c.sort_order }}</td>
            <td>
              <div class="food-master__btns">
                <NkButton size="xs" variant="ghost" @click="editCategory(c)">编辑</NkButton>
                <NkButton size="xs" variant="ghost" type="danger" @click="removeCategory(c)">删除</NkButton>
              </div>
            </td>
          </tr>
          <tr v-if="filteredCategories.length === 0"><td colspan="4" class="food-master__empty"><NkEmpty description="暂无分类" /></td></tr>
        </tbody>
      </table>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  createFoodItem, createItemCategory, createItemPrice,
  deleteFoodItem, deleteItemCategory, listFoodItems, listItemCategories,
  listItemPrices, updateFoodItem, updateItemCategory,
} from '@/api/food'
import type { FoodItem, FoodItemCategory, FoodItemPrice } from '@/types/food'

const items = ref<FoodItem[]>([])
const categories = ref<FoodItemCategory[]>([])
const prices = ref<FoodItemPrice[]>([])
const keyword = ref('')
const kind = ref<'ingredient' | 'seasoning'>('ingredient')
const categoryID = ref<number | ''>('')
const saving = ref(false)

const kindOptions = [
  { label: '食材', value: 'ingredient' },
  { label: '调料', value: 'seasoning' },
]
const categoryOptions = computed(() =>
  categories.value.filter((c) => c.kind === kind.value).map((c) => ({ label: c.name, value: c.id })),
)
const itemCategoryOptions = computed(() =>
  categories.value.filter((c) => c.kind === itemForm.kind).map((c) => ({ label: c.name, value: c.id })),
)
const filteredCategories = computed(() => categories.value.filter((c) => c.kind === categoryForm.kind))

const itemDialog = ref(false)
const priceDialog = ref(false)
const categoryDialog = ref(false)
const currentItem = ref<FoodItem | null>(null)

const itemForm = reactive<any>({ id: 0, category_id: null, kind: 'ingredient', name: '', unit: '', default_price: 0, note: '' })
const priceForm = reactive<any>({ price: 0, source: 'manual', note: '' })
const categoryForm = reactive<any>({ id: 0, kind: 'ingredient', name: '', sort_order: 0 })

function kindLabel(k: string) { return k === 'seasoning' ? '调料' : '食材' }
function categoryName(id?: number | null) {
  if (!id) return '-'
  return categories.value.find((c) => c.id === id)?.name || '-'
}
function formatPrice(v?: number | null) {
  if (v == null) return '-'
  return '¥' + Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
}
function formatDateTime(s?: string) {
  if (!s) return '-'
  return s.replace('T', ' ').slice(0, 16)
}

async function loadCategories() {
  try { categories.value = (await listItemCategories()).data || [] } catch (e: any) { NKMessage.error(e.message) }
}

async function loadItems() {
  try {
    const res = await listFoodItems({
      kind: kind.value,
      keyword: keyword.value || undefined,
      category_id: categoryID.value ? Number(categoryID.value) : undefined,
    })
    items.value = res.data || []
  } catch (e: any) { NKMessage.error(e.message) }
}

function handleKindChange() {
  categoryID.value = ''
  loadItems()
}

function openItem(it?: FoodItem) {
  Object.assign(itemForm, it ? {
    id: it.id, category_id: it.category_id ?? null, kind: it.kind,
    name: it.name, unit: it.unit, default_price: it.default_price, note: it.note,
  } : { id: 0, category_id: null, kind: kind.value, name: '', unit: '', default_price: 0, note: '' })
  itemDialog.value = true
}

async function saveItem() {
  if (!itemForm.name.trim()) { NKMessage.error('请输入名称'); return }
  saving.value = true
  try {
    const payload = {
      category_id: itemForm.category_id || null,
      kind: itemForm.kind,
      name: itemForm.name,
      unit: itemForm.unit,
      default_price: Number(itemForm.default_price) || 0,
      note: itemForm.note,
    }
    if (itemForm.id) await updateFoodItem(itemForm.id, payload)
    else await createFoodItem(payload)
    itemDialog.value = false
    await loadItems()
    NKMessage.success('已保存')
  } catch (e: any) { NKMessage.error(e.message) }
  finally { saving.value = false }
}

async function removeItem(it: FoodItem) {
  if (!confirm(`删除 ${it.name}？`)) return
  try {
    await deleteFoodItem(it.id)
    await loadItems()
    NKMessage.success('已删除')
  } catch (e: any) { NKMessage.error(e.message) }
}

async function openPrices(it: FoodItem) {
  currentItem.value = it
  Object.assign(priceForm, { price: it.default_price || 0, source: 'manual', note: '' })
  priceDialog.value = true
  await loadPrices()
}

async function loadPrices() {
  if (!currentItem.value) return
  try { prices.value = (await listItemPrices(currentItem.value.id)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}

async function savePrice() {
  if (!currentItem.value) return
  if (!priceForm.price || Number(priceForm.price) < 0) { NKMessage.error('请输入有效价格'); return }
  saving.value = true
  try {
    await createItemPrice(currentItem.value.id, {
      price: Number(priceForm.price),
      source: priceForm.source,
      note: priceForm.note,
    })
    priceForm.note = ''
    await loadPrices()
    NKMessage.success('价格已记录')
  } catch (e: any) { NKMessage.error(e.message) }
  finally { saving.value = false }
}

function openCategory() {
  resetCategoryForm()
  categoryDialog.value = true
}

function resetCategoryForm() {
  Object.assign(categoryForm, { id: 0, kind: kind.value, name: '', sort_order: 0 })
}

function editCategory(c: FoodItemCategory) {
  Object.assign(categoryForm, { id: c.id, kind: c.kind, name: c.name, sort_order: c.sort_order })
}

async function saveCategory() {
  if (!categoryForm.name.trim()) { NKMessage.error('请输入分类名称'); return }
  saving.value = true
  try {
    const payload = { name: categoryForm.name, kind: categoryForm.kind, sort_order: Number(categoryForm.sort_order) || 0 }
    if (categoryForm.id) await updateItemCategory(categoryForm.id, payload)
    else await createItemCategory(payload)
    resetCategoryForm()
    await loadCategories()
    NKMessage.success('分类已保存')
  } catch (e: any) { NKMessage.error(e.message) }
  finally { saving.value = false }
}

async function removeCategory(c: FoodItemCategory) {
  if (!confirm(`删除分类 ${c.name}？`)) return
  try {
    await deleteItemCategory(c.id)
    await loadCategories()
    NKMessage.success('已删除')
  } catch (e: any) { NKMessage.error(e.message) }
}

onMounted(async () => {
  await loadCategories()
  await loadItems()
})
</script>

<style lang="scss" scoped>
.food-master {
  display: flex;
  flex-direction: column;
  gap: 12px;
  &__toolbar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  &__spacer { flex: 1; }
  &__table-wrap { overflow-x: auto; }
  &__table {
    width: 100%;
    border-collapse: collapse;
    font-size: $nk-font-size-sm;
    th, td { padding: 10px 8px; border-bottom: 1px solid $nk-color-neutral-100; text-align: left; vertical-align: top; }
    th { color: $nk-color-neutral-500; font-weight: $nk-font-weight-medium; white-space: nowrap; }
    tbody tr:hover td { background: $nk-color-neutral-50; }
    .text-right { text-align: right; }
  }
  &__btns { display: flex; gap: 6px; flex-wrap: wrap; }
  &__empty { text-align: center; padding: 24px 0; }
  &__form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  &__form--price { margin-top: 12px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  &__form--category { grid-template-columns: 1fr 2fr 1fr; }
}
@media (max-width: 800px) {
  .food-master__form, .food-master__form--price, .food-master__form--category { grid-template-columns: 1fr; }
}
</style>
