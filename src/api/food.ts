import { getResponse, postResponse, putResponse, deleteResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type {
  CalendarDay,
  CreateBranchPayload,
  CreateMerchantPayload,
  CreateOfferPayload,
  CreateStoredValuePayload,
  CreateStoredValueTxnPayload,
  FoodBranch,
  FoodHistory,
  FoodHistoryImportPayload,
  FoodHistoryImportResp,
  FoodHistoryPayload,
  FoodHistoryStats,
  FoodItem,
  FoodItemCategory,
  FoodItemPrice,
  FoodMerchant,
  FoodMerchantTag,
  FoodMerchantTagPayload,
  FoodOffer,
  FoodRecipe,
  FoodRecipePayload,
  FoodUtensil,
  FoodUtensilCategory,
  FoodUtensilFunction,
  CreateItemPayload,
  CreateItemPricePayload,
  CreateUtensilFunctionPayload,
  CreateUtensilPayload,
  UpdateStoredValuePayload,
  PaginatedResp,
  RecipeEdge,
  RecipeCategory,
  RecipeGraph,
  RecipeItem,
  RecipeNode,
  RecipeScale,
  RecipeVersion,
  StoredValue,
  StoredValueTxn,
} from '@/types/food'

export function listFoodMerchants(params?: {
  page?: number
  page_size?: number
  keyword?: string
  province?: string
  city?: string
  district?: string
}): Promise<ApiResponse<PaginatedResp<FoodMerchant>>> {
  return getResponse('/zzz-food/merchants', params)
}

export function createFoodMerchant(data: CreateMerchantPayload): Promise<ApiResponse<FoodMerchant>> {
  return postResponse('/zzz-food/merchants', data)
}

export function updateFoodMerchant(id: number, data: Partial<CreateMerchantPayload>): Promise<ApiResponse<FoodMerchant>> {
  return putResponse(`/zzz-food/merchants/${id}`, data)
}

export function deleteFoodMerchant(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/merchants/${id}`)
}

export function createFoodMerchantTag(data: FoodMerchantTagPayload): Promise<ApiResponse<FoodMerchantTag>> {
  return postResponse('/zzz-food/merchant-tags', data)
}

export function updateFoodMerchantTag(id: number, data: Partial<FoodMerchantTagPayload>): Promise<ApiResponse<FoodMerchantTag>> {
  return putResponse(`/zzz-food/merchant-tags/${id}`, data)
}

export function deleteFoodMerchantTag(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/merchant-tags/${id}`)
}

export function listFoodMerchantTags(params: { merchant_id: number; tag_type?: string }): Promise<ApiResponse<FoodMerchantTag[]>> {
  return getResponse('/zzz-food/merchant-tags', params)
}

export function listFoodBranches(merchantId: number): Promise<ApiResponse<FoodBranch[]>> {
  return getResponse('/zzz-food/branches', { merchant_id: merchantId })
}

export function createFoodBranch(data: CreateBranchPayload): Promise<ApiResponse<FoodBranch>> {
  return postResponse('/zzz-food/branches', data)
}

export function listFoodOffers(params?: {
  page?: number
  page_size?: number
  keyword?: string
  merchant_id?: number
  channel?: string
  platform?: string
  province?: string
  city?: string
  district?: string
  day_part?: string
  available_on?: string
}): Promise<ApiResponse<PaginatedResp<FoodOffer>>> {
  return getResponse('/zzz-food/offers', params)
}

export function createFoodOffer(data: CreateOfferPayload): Promise<ApiResponse<FoodOffer>> {
  return postResponse('/zzz-food/offers', data)
}

export function updateFoodOffer(id: number, data: Partial<CreateOfferPayload>): Promise<ApiResponse<FoodOffer>> {
  return putResponse(`/zzz-food/offers/${id}`, data)
}

export function deleteFoodOffer(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/offers/${id}`)
}

export function todayRecommendations(params?: {
  date?: string
  day_part?: string
  province?: string
  city?: string
  district?: string
  limit?: number
}): Promise<ApiResponse<FoodOffer[]>> {
  return getResponse('/zzz-food/offers/recommendations/today', params)
}

export function lowPriceCalendar(params?: {
  from?: string
  to?: string
  channel?: string
  platform?: string
  province?: string
  city?: string
  district?: string
}): Promise<ApiResponse<CalendarDay[]>> {
  return getResponse('/zzz-food/offers/calendar/low-price', params)
}

export function listStoredValues(params?: {
  merchant_id?: number
  status?: string
}): Promise<ApiResponse<StoredValue[]>> {
  return getResponse('/zzz-food/stored-values', params)
}

export function createStoredValue(data: CreateStoredValuePayload): Promise<ApiResponse<StoredValue>> {
  return postResponse('/zzz-food/stored-values', data)
}

export function updateStoredValue(id: number, data: UpdateStoredValuePayload): Promise<ApiResponse<StoredValue>> {
  return putResponse(`/zzz-food/stored-values/${id}`, data)
}

export function listStoredValueTxns(cardId: number): Promise<ApiResponse<StoredValueTxn[]>> {
  return getResponse(`/zzz-food/stored-values/${cardId}/transactions`)
}

export function createStoredValueTxn(cardId: number, data: CreateStoredValueTxnPayload): Promise<ApiResponse<StoredValueTxn>> {
  return postResponse(`/zzz-food/stored-values/${cardId}/transactions`, data)
}

export function listFoodRecipes(params?: {
  page?: number
  page_size?: number
  keyword?: string
  status?: string
  category_id?: number
  is_template?: boolean
}): Promise<ApiResponse<PaginatedResp<FoodRecipe>>> {
  return getResponse('/zzz-food/recipes', params)
}

export function listRecipeCategories(): Promise<ApiResponse<RecipeCategory[]>> {
  return getResponse('/zzz-food/recipe-categories')
}

export function createFoodRecipe(data: FoodRecipePayload): Promise<ApiResponse<FoodRecipe>> {
  return postResponse('/zzz-food/recipes', data)
}

export function updateFoodRecipe(id: number, data: Partial<FoodRecipePayload>): Promise<ApiResponse<FoodRecipe>> {
  return putResponse(`/zzz-food/recipes/${id}`, data)
}

export function copyFoodRecipe(id: number): Promise<ApiResponse<FoodRecipe>> {
  return postResponse(`/zzz-food/recipes/${id}/copy`)
}

export function deleteFoodRecipe(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/recipes/${id}`)
}

export function getRecipeScale(id: number, targetServings: number): Promise<ApiResponse<RecipeScale>> {
  return getResponse(`/zzz-food/recipes/${id}/scale`, { target_servings: targetServings })
}

export function getRecipeGraph(id: number): Promise<ApiResponse<RecipeGraph>> {
  return getResponse(`/zzz-food/recipes/${id}/graph`)
}

export function saveRecipeGraph(
  id: number,
  data: { nodes: RecipeNode[]; edges: RecipeEdge[]; items: RecipeItem[] },
): Promise<ApiResponse<RecipeGraph>> {
  return putResponse(`/zzz-food/recipes/${id}/graph`, data)
}

export function publishRecipe(id: number, note?: string): Promise<ApiResponse<RecipeVersion>> {
  return postResponse(`/zzz-food/recipes/${id}/publish`, { note: note || '' })
}

export function listRecipeVersions(id: number): Promise<ApiResponse<RecipeVersion[]>> {
  return getResponse(`/zzz-food/recipes/${id}/versions`)
}

export function restoreRecipeVersion(id: number, versionNo: number): Promise<ApiResponse<RecipeGraph>> {
  return postResponse(`/zzz-food/recipes/${id}/versions/${versionNo}/restore`)
}

export function listUtensils(params?: { category_id?: number; keyword?: string }): Promise<ApiResponse<FoodUtensil[]>> {
  return getResponse('/zzz-food/utensils', params)
}

export function createUtensil(data: CreateUtensilPayload): Promise<ApiResponse<FoodUtensil>> {
  return postResponse('/zzz-food/utensils', data)
}

export function updateUtensil(id: number, data: CreateUtensilPayload): Promise<ApiResponse<FoodUtensil>> {
  return putResponse(`/zzz-food/utensils/${id}`, data)
}

export function deleteUtensil(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/utensils/${id}`)
}

export function listUtensilCategories(): Promise<ApiResponse<FoodUtensilCategory[]>> {
  return getResponse('/zzz-food/utensil-categories')
}

export function createUtensilCategory(data: { name: string; parent_id?: number | null; sort_order?: number }): Promise<ApiResponse<FoodUtensilCategory>> {
  return postResponse('/zzz-food/utensil-categories', data)
}

export function updateUtensilCategory(id: number, data: { name: string; parent_id?: number | null; sort_order?: number }): Promise<ApiResponse<FoodUtensilCategory>> {
  return putResponse(`/zzz-food/utensil-categories/${id}`, data)
}

export function deleteUtensilCategory(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/utensil-categories/${id}`)
}

export function listUtensilFunctions(utensilId: number): Promise<ApiResponse<FoodUtensilFunction[]>> {
  return getResponse(`/zzz-food/utensils/${utensilId}/functions`)
}

export function createUtensilFunction(utensilId: number, data: CreateUtensilFunctionPayload): Promise<ApiResponse<FoodUtensilFunction>> {
  return postResponse(`/zzz-food/utensils/${utensilId}/functions`, data)
}

export function updateUtensilFunction(id: number, data: CreateUtensilFunctionPayload): Promise<ApiResponse<FoodUtensilFunction>> {
  return putResponse(`/zzz-food/utensil-functions/${id}`, data)
}

export function deleteUtensilFunction(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/utensil-functions/${id}`)
}

export function listFoodItems(params?: { kind?: string; category_id?: number; keyword?: string }): Promise<ApiResponse<FoodItem[]>> {
  return getResponse('/zzz-food/items', params)
}

export function createFoodItem(data: CreateItemPayload): Promise<ApiResponse<FoodItem>> {
  return postResponse('/zzz-food/items', data)
}

export function updateFoodItem(id: number, data: CreateItemPayload): Promise<ApiResponse<FoodItem>> {
  return putResponse(`/zzz-food/items/${id}`, data)
}

export function deleteFoodItem(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/items/${id}`)
}

export function listItemCategories(params?: { kind?: string }): Promise<ApiResponse<FoodItemCategory[]>> {
  return getResponse('/zzz-food/item-categories', params)
}

export function createItemCategory(data: { name: string; kind?: string; parent_id?: number | null; sort_order?: number }): Promise<ApiResponse<FoodItemCategory>> {
  const kind = data.kind || 'ingredient'
  return postResponse(`/zzz-food/item-categories?kind=${encodeURIComponent(kind)}`, data)
}

export function updateItemCategory(id: number, data: { name: string; kind?: string; parent_id?: number | null; sort_order?: number }): Promise<ApiResponse<FoodItemCategory>> {
  const kind = data.kind || 'ingredient'
  return putResponse(`/zzz-food/item-categories/${id}?kind=${encodeURIComponent(kind)}`, data)
}

export function deleteItemCategory(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/item-categories/${id}`)
}

export function listItemPrices(itemId: number, limit = 50): Promise<ApiResponse<FoodItemPrice[]>> {
  return getResponse(`/zzz-food/items/${itemId}/prices`, { limit })
}

export function createItemPrice(itemId: number, data: CreateItemPricePayload): Promise<ApiResponse<FoodItemPrice>> {
  return postResponse(`/zzz-food/items/${itemId}/prices`, data)
}

// ---- 美食历史 ----
export function listFoodHistory(params?: {
  page?: number
  page_size?: number
  keyword?: string
  kind?: string
  merchant_id?: number
  offer_id?: number
  recipe_id?: number
  min_rating?: number
  max_rating?: number
  from?: string
  to?: string
}): Promise<ApiResponse<PaginatedResp<FoodHistory>>> {
  return getResponse('/zzz-food/history', params)
}

export function getFoodHistoryStats(params?: {
  keyword?: string
  kind?: string
  merchant_id?: number
  min_rating?: number
  max_rating?: number
  from?: string
  to?: string
}): Promise<ApiResponse<FoodHistoryStats>> {
  return getResponse('/zzz-food/history/stats', params)
}

export function prepareFoodHistoryPayload(data: FoodHistoryPayload): Record<string, any> {
  const payload: Record<string, any> = { ...data }
  for (const key of ['merchant_id', 'branch_id', 'offer_id', 'recipe_id'] as const) {
    if (Object.prototype.hasOwnProperty.call(payload, key) && (payload[key] == null || payload[key] === '')) {
      payload[key] = 0
    }
  }
  return payload
}

export function createFoodHistory(data: FoodHistoryPayload): Promise<ApiResponse<FoodHistory>> {
  return postResponse('/zzz-food/history', prepareFoodHistoryPayload(data))
}

export function importFoodHistory(data: FoodHistoryImportPayload): Promise<ApiResponse<FoodHistoryImportResp>> {
  return postResponse('/zzz-food/history/import', {
    items: data.items.map((item) => prepareFoodHistoryPayload(item)),
  })
}

export function updateFoodHistory(id: number, data: FoodHistoryPayload): Promise<ApiResponse<FoodHistory>> {
  return putResponse(`/zzz-food/history/${id}`, prepareFoodHistoryPayload(data))
}

export function deleteFoodHistory(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-food/history/${id}`)
}
