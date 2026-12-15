<template>
  <div class="food-master">
    <div class="food-master__toolbar">
      <NkInput v-model="keyword" size="sm" placeholder="搜索厨具" clearable @keyup.enter="loadUtensils" />
      <NkSelect v-model="categoryID" :options="categoryOptions" size="sm" clearable placeholder="分类" style="width: 150px" @change="loadUtensils" />
      <NkButton size="sm" @click="loadUtensils">搜索</NkButton>
      <div class="food-master__spacer" />
      <NkButton size="sm" variant="ghost" @click="openCategory()">分类管理</NkButton>
      <NkButton size="sm" type="primary" @click="openUtensil()">新建厨具</NkButton>
    </div>

    <NkCard>
      <div class="food-master__table-wrap">
        <table class="food-master__table">
          <thead>
            <tr><th>名称</th><th>分类</th><th>容量</th><th>单位</th><th>备注</th><th>操作</th></tr>
          </thead>
          <tbody>
            <tr v-for="u in utensils" :key="u.id">
              <td>{{ u.name }}</td>
              <td>{{ categoryName(u.category_id) }}</td>
              <td>{{ u.capacity ?? '-' }}</td>
              <td>{{ u.unit || '-' }}</td>
              <td>{{ u.note || '-' }}</td>
              <td>
                <div class="food-master__btns">
                  <NkButton size="xs" @click="openFunctions(u)">功能</NkButton>
                  <NkButton size="xs" variant="ghost" @click="openUtensil(u)">编辑</NkButton>
                  <NkButton size="xs" variant="ghost" type="danger" @click="removeUtensil(u)">删除</NkButton>
                </div>
              </td>
            </tr>
            <tr v-if="utensils.length === 0">
              <td colspan="6" class="food-master__empty"><NkEmpty description="暂无厨具" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </NkCard>

    <NkDialog v-model:visible="utensilDialog" :title="utensilForm.id ? '编辑厨具' : '新建厨具'" :width="500">
      <div class="food-master__form">
        <NkInput v-model="utensilForm.name" placeholder="厨具名称" />
        <NkSelect v-model="utensilForm.category_id" :options="categoryOptions" clearable placeholder="分类" filterable />
        <NkInput v-model.number="utensilForm.capacity" type="number" placeholder="容量（可选）" />
        <NkInput v-model="utensilForm.unit" placeholder="单位，如 L / 个" />
        <NkInput v-model="utensilForm.note" placeholder="备注" />
      </div>
      <template #footer>
        <NkButton size="sm" @click="utensilDialog = false">取消</NkButton>
        <NkButton size="sm" type="primary" :loading="saving" @click="saveUtensil">保存</NkButton>
      </template>
    </NkDialog>

    <NkDialog v-model:visible="functionDialog" :title="`功能 · ${currentUtensil?.name || ''}`" :width="680">
      <NkCard>
        <table class="food-master__table">
          <thead><tr><th>功能</th><th>时长</th><th>备注</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="f in functions" :key="f.id">
              <td>{{ f.name }}</td>
              <td>{{ durationText(f) }}</td>
              <td>{{ f.note || '-' }}</td>
              <td>
                <div class="food-master__btns">
                  <NkButton size="xs" variant="ghost" @click="editFunction(f)">编辑</NkButton>
                  <NkButton size="xs" variant="ghost" type="danger" @click="removeFunction(f)">删除</NkButton>
                </div>
              </td>
            </tr>
            <tr v-if="functions.length === 0"><td colspan="4" class="food-master__empty"><NkEmpty description="暂无功能" /></td></tr>
          </tbody>
        </table>
      </NkCard>
      <div class="food-master__form food-master__form--function">
        <NkInput v-model="functionForm.name" placeholder="功能名称，如 焖饭" />
        <NkSelect v-model="functionForm.duration_mode" :options="durationModeOptions" />
        <NkInput v-model.number="functionForm.duration_min_seconds" type="number" placeholder="最短秒数" />
        <NkInput v-model.number="functionForm.duration_max_seconds" type="number" placeholder="最长秒数（范围模式）" />
        <NkInput v-model="functionForm.note" placeholder="备注" />
      </div>
      <template #footer>
        <NkButton size="sm" @click="resetFunctionForm">{{ functionForm.id ? '取消编辑' : '清空' }}</NkButton>
        <NkButton size="sm" type="primary" :loading="saving" @click="saveFunction">{{ functionForm.id ? '保存功能' : '添加功能' }}</NkButton>
      </template>
    </NkDialog>

    <NkDialog v-model:visible="categoryDialog" title="厨具分类管理" :width="520">
      <div class="food-master__form food-master__form--category">
        <NkInput v-model="categoryForm.name" placeholder="分类名称" />
        <NkInput v-model.number="categoryForm.sort_order" type="number" placeholder="排序" />
      </div>
      <div class="food-master__btns" style="margin-bottom: 12px">
        <NkButton size="sm" type="primary" :loading="saving" @click="saveCategory">{{ categoryForm.id ? '保存分类' : '添加分类' }}</NkButton>
        <NkButton v-if="categoryForm.id" size="sm" @click="resetCategoryForm">取消编辑</NkButton>
      </div>
      <table class="food-master__table">
        <thead><tr><th>分类</th><th>排序</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="c in categories" :key="c.id">
            <td>{{ c.name }}</td>
            <td>{{ c.sort_order }}</td>
            <td>
              <div class="food-master__btns">
                <NkButton size="xs" variant="ghost" @click="editCategory(c)">编辑</NkButton>
                <NkButton size="xs" variant="ghost" type="danger" @click="removeCategory(c)">删除</NkButton>
              </div>
            </td>
          </tr>
          <tr v-if="categories.length === 0"><td colspan="3" class="food-master__empty"><NkEmpty description="暂无分类" /></td></tr>
        </tbody>
      </table>
    </NkDialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { NKMessage } from '@nkui/vue'
import {
  createUtensil, createUtensilCategory, createUtensilFunction,
  deleteUtensil, deleteUtensilCategory, deleteUtensilFunction,
  listUtensilCategories, listUtensilFunctions, listUtensils,
  updateUtensil, updateUtensilCategory, updateUtensilFunction,
} from '@/api/food'
import type { FoodUtensil, FoodUtensilCategory, FoodUtensilFunction } from '@/types/food'

const utensils = ref<FoodUtensil[]>([])
const categories = ref<FoodUtensilCategory[]>([])
const functions = ref<FoodUtensilFunction[]>([])
const keyword = ref('')
const categoryID = ref<number | ''>('')
const saving = ref(false)

const categoryOptions = computed(() => categories.value.map((c) => ({ label: c.name, value: c.id })))
const durationModeOptions = [
  { label: '精确时间', value: 'exact' },
  { label: '时间范围', value: 'range' },
]

const utensilDialog = ref(false)
const functionDialog = ref(false)
const categoryDialog = ref(false)
const currentUtensil = ref<FoodUtensil | null>(null)

const utensilForm = reactive<any>({ id: 0, category_id: null, name: '', capacity: null, unit: '', note: '' })
const functionForm = reactive<any>({ id: 0, name: '', duration_mode: 'exact', duration_min_seconds: 0, duration_max_seconds: 0, note: '' })
const categoryForm = reactive<any>({ id: 0, name: '', sort_order: 0 })

function categoryName(id?: number | null) {
  if (!id) return '-'
  return categories.value.find((c) => c.id === id)?.name || '-'
}

function durationText(f: FoodUtensilFunction) {
  if (f.duration_mode === 'range') return `${f.duration_min_seconds}-${f.duration_max_seconds} 秒`
  return `${f.duration_min_seconds} 秒`
}

async function loadCategories() {
  try { categories.value = (await listUtensilCategories()).data || [] } catch (e: any) { NKMessage.error(e.message) }
}

async function loadUtensils() {
  try {
    const res = await listUtensils({
      keyword: keyword.value || undefined,
      category_id: categoryID.value ? Number(categoryID.value) : undefined,
    })
    utensils.value = res.data || []
  } catch (e: any) { NKMessage.error(e.message) }
}

function openUtensil(u?: FoodUtensil) {
  Object.assign(utensilForm, u ? {
    id: u.id, category_id: u.category_id ?? null, name: u.name,
    capacity: u.capacity ?? null, unit: u.unit, note: u.note,
  } : { id: 0, category_id: null, name: '', capacity: null, unit: '', note: '' })
  utensilDialog.value = true
}

async function saveUtensil() {
  if (!utensilForm.name.trim()) { NKMessage.error('请输入厨具名称'); return }
  saving.value = true
  try {
    const payload = {
      category_id: utensilForm.category_id || null,
      name: utensilForm.name,
      capacity: utensilForm.capacity === '' ? null : utensilForm.capacity,
      unit: utensilForm.unit,
      note: utensilForm.note,
    }
    if (utensilForm.id) await updateUtensil(utensilForm.id, payload)
    else await createUtensil(payload)
    utensilDialog.value = false
    await loadUtensils()
    NKMessage.success('厨具已保存')
  } catch (e: any) { NKMessage.error(e.message) }
  finally { saving.value = false }
}

async function removeUtensil(u: FoodUtensil) {
  if (!confirm(`删除厨具 ${u.name}？其功能也会一并删除。`)) return
  try {
    await deleteUtensil(u.id)
    await loadUtensils()
    NKMessage.success('已删除')
  } catch (e: any) { NKMessage.error(e.message) }
}

async function openFunctions(u: FoodUtensil) {
  currentUtensil.value = u
  resetFunctionForm()
  functionDialog.value = true
  await loadFunctions()
}

async function loadFunctions() {
  if (!currentUtensil.value) return
  try { functions.value = (await listUtensilFunctions(currentUtensil.value.id)).data || [] } catch (e: any) { NKMessage.error(e.message) }
}

function resetFunctionForm() {
  Object.assign(functionForm, { id: 0, name: '', duration_mode: 'exact', duration_min_seconds: 0, duration_max_seconds: 0, note: '' })
}

function editFunction(f: FoodUtensilFunction) {
  Object.assign(functionForm, {
    id: f.id, name: f.name, duration_mode: f.duration_mode,
    duration_min_seconds: f.duration_min_seconds, duration_max_seconds: f.duration_max_seconds, note: f.note,
  })
}

async function saveFunction() {
  if (!currentUtensil.value) return
  if (!functionForm.name.trim()) { NKMessage.error('请输入功能名称'); return }
  saving.value = true
  try {
    const payload = {
      name: functionForm.name,
      duration_mode: functionForm.duration_mode,
      duration_min_seconds: Number(functionForm.duration_min_seconds) || 0,
      duration_max_seconds: Number(functionForm.duration_max_seconds) || 0,
      note: functionForm.note,
    }
    if (functionForm.id) await updateUtensilFunction(functionForm.id, payload)
    else await createUtensilFunction(currentUtensil.value.id, payload)
    resetFunctionForm()
    await loadFunctions()
    NKMessage.success('功能已保存')
  } catch (e: any) { NKMessage.error(e.message) }
  finally { saving.value = false }
}

async function removeFunction(f: FoodUtensilFunction) {
  if (!confirm(`删除功能 ${f.name}？`)) return
  try {
    await deleteUtensilFunction(f.id)
    await loadFunctions()
    NKMessage.success('已删除')
  } catch (e: any) { NKMessage.error(e.message) }
}

function openCategory() {
  resetCategoryForm()
  categoryDialog.value = true
}

function resetCategoryForm() {
  Object.assign(categoryForm, { id: 0, name: '', sort_order: 0 })
}

function editCategory(c: FoodUtensilCategory) {
  Object.assign(categoryForm, { id: c.id, name: c.name, sort_order: c.sort_order })
}

async function saveCategory() {
  if (!categoryForm.name.trim()) { NKMessage.error('请输入分类名称'); return }
  saving.value = true
  try {
    const payload = { name: categoryForm.name, sort_order: Number(categoryForm.sort_order) || 0 }
    if (categoryForm.id) await updateUtensilCategory(categoryForm.id, payload)
    else await createUtensilCategory(payload)
    resetCategoryForm()
    await loadCategories()
    NKMessage.success('分类已保存')
  } catch (e: any) { NKMessage.error(e.message) }
  finally { saving.value = false }
}

async function removeCategory(c: FoodUtensilCategory) {
  if (!confirm(`删除分类 ${c.name}？`)) return
  try {
    await deleteUtensilCategory(c.id)
    await loadCategories()
    NKMessage.success('已删除')
  } catch (e: any) { NKMessage.error(e.message) }
}

onMounted(async () => {
  await loadCategories()
  await loadUtensils()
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
  }
  &__btns { display: flex; gap: 6px; flex-wrap: wrap; }
  &__empty { text-align: center; padding: 24px 0; }
  &__form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  &__form--function { margin-top: 12px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  &__form--category { grid-template-columns: 2fr 1fr; }
}
@media (max-width: 800px) {
  .food-master__form, .food-master__form--function, .food-master__form--category { grid-template-columns: 1fr; }
}
</style>
