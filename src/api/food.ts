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
  FoodItem,
  FoodMerchant,
  FoodOffer,
  FoodRecipe,
  FoodRecipePayload,
  FoodUtensil,
  FoodUtensilFunction,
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

export function listUtensilFunctions(utensilId: number): Promise<ApiResponse<FoodUtensilFunction[]>> {
  return getResponse(`/zzz-food/utensils/${utensilId}/functions`)
}

export function listFoodItems(params?: { kind?: string; category_id?: number; keyword?: string }): Promise<ApiResponse<FoodItem[]>> {
  return getResponse('/zzz-food/items', params)
}
