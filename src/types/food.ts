export interface PaginatedResp<T> {
  items: T[]
  has_more: boolean
  total: number
}

export interface FoodMerchant {
  id: number
  name: string
  category: string
  rating: number
  note: string
  address_default: string
  status: string
  deleted: boolean
  pros?: string[]
  cons?: string[]
  created_at: string
  updated_at: string
}

export interface FoodMerchantTag {
  id: number
  merchant_id: number
  tag_type: 'pro' | 'con' | string
  tag: string
  sort_order: number
}

export interface FoodMerchantTagPayload {
  merchant_id?: number
  tag_type?: string
  tag: string
  sort_order?: number
}

export interface FoodBranch {
  id: number
  merchant_id: number
  name: string
  province: string
  city: string
  district: string
  address: string
  lat?: number | null
  lng?: number | null
  phone: string
  note: string
  sort_order: number
  deleted: boolean
}

export interface OfferRule {
  id?: number
  weekday?: number[]
  day_part?: string[]
  day_scope?: string
  start_time?: string
  end_time?: string
  valid_from?: string
  valid_to?: string
  note?: string
}

export interface FoodOffer {
  id: number
  merchant_id: number
  branch_id?: number | null
  title: string
  channel: string
  platform: string
  price: number
  original_price: number
  purchase_url: string
  valid_from?: string | null
  valid_to?: string | null
  stock?: number | null
  status: string
  note: string
  rules: OfferRule[]
  merchant_name?: string
  branch_name?: string
  province?: string
  city?: string
  district?: string
  rating?: number
  available?: boolean
  lat?: number | null
  lng?: number | null
  next_dates?: string[]
  created_at: string
  updated_at: string
}

export interface StoredValue {
  id: number
  merchant_id: number
  branch_id?: number | null
  card_name: string
  balance: number
  principal: number
  bonus: number
  currency: string
  expire_at?: string | null
  status: string
  note: string
  merchant_name?: string
  branch_name?: string
  created_at: string
  updated_at: string
}

export interface StoredValueTxn {
  id: number
  card_id: number
  txn_type: string
  amount: number
  balance_after: number
  occurred_at: string
  note: string
  created_at: string
}

export interface CalendarDay {
  date: string
  weekday: number
  offer_id?: number
  title?: string
  price?: number
  merchant_id?: number
  merchant?: string
  branch?: string
  platform?: string
  channel?: string
  available: boolean
  empty_reason?: string
  day_type?: string
  is_workday?: boolean
  is_holiday?: boolean
  holiday_name?: string
}

export interface FoodRecipe {
  id: number
  name: string
  category_id?: number | null
  description: string
  base_servings: number
  status: string
  is_template: boolean
  total_duration_seconds: number
  total_cost: number
  owner: string
  version_no: number
  created_at: string
  updated_at: string
}

export interface CreateMerchantPayload {
  name: string
  category?: string
  rating?: number
  note?: string
  address_default?: string
  pros?: string[]
  cons?: string[]
}

export interface CreateBranchPayload {
  merchant_id: number
  name: string
  province?: string
  city?: string
  district?: string
  address?: string
  lat?: number | null
  lng?: number | null
  phone?: string
  note?: string
}

export interface CreateOfferPayload {
  merchant_id: number
  branch_id?: number | null
  title: string
  channel?: string
  platform?: string
  price: number
  original_price?: number
  purchase_url?: string
  valid_from?: string
  valid_to?: string
  stock?: number | null
  status?: string
  note?: string
  rules?: OfferRule[]
}

export interface CreateStoredValuePayload {
  merchant_id: number
  branch_id?: number | null
  card_name: string
  principal?: number
  bonus?: number
  currency?: string
  expire_at?: string
  note?: string
}

export interface CreateStoredValueTxnPayload {
  txn_type: string
  amount: number
  occurred_at?: string
  note?: string
}

export interface FoodRecipePayload {
  name: string
  base_servings?: number
  description?: string
  is_template?: boolean
}

export interface RecipeCategory {
  id: number
  parent_id?: number | null
  name: string
  sort_order?: number
}

export interface RecipeNode {
  id?: number
  recipe_id?: number
  node_key: string
  node_type: string
  ref_id?: number | null
  name: string
  x: number
  y: number
  config: Record<string, any>
  sort_order?: number
}

export interface RecipeEdge {
  id?: number
  recipe_id?: number
  from_node_id?: number
  to_node_id?: number
  from_node_key: string
  to_node_key: string
  edge_type: string
  label: string
  sort_order?: number
}

export interface RecipeItem {
  id?: number
  recipe_id?: number
  node_id?: number | null
  node_key?: string
  item_id: number
  quantity: number
  unit: string
  price: number
  note: string
}

export interface RecipeScale {
  recipe_id: number
  base_servings: number
  target_servings: number
  items: RecipeItem[]
  total_cost: number
}

export interface RecipeGraph {
  recipe: FoodRecipe
  nodes: RecipeNode[]
  edges: RecipeEdge[]
  items: RecipeItem[]
  total_duration_seconds: number
  critical_path: string[]
  warnings?: string[]
}

export interface RecipeVersion {
  id: number
  recipe_id: number
  version_no: number
  note: string
  created_by: string
  created_at: string
}

export interface FoodUtensil {
  id: number
  category_id?: number | null
  name: string
  capacity?: number | null
  unit: string
  note: string
}

export interface FoodUtensilCategory {
  id: number
  parent_id?: number | null
  name: string
  sort_order: number
}

export interface CreateUtensilPayload {
  category_id?: number | null
  name: string
  capacity?: number | null
  unit?: string
  note?: string
}

export interface FoodUtensilFunction {
  id: number
  utensil_id: number
  name: string
  duration_mode: string
  duration_min_seconds: number
  duration_max_seconds: number
  note: string
}

export interface CreateUtensilFunctionPayload {
  name: string
  duration_mode?: string
  duration_min_seconds?: number
  duration_max_seconds?: number
  note?: string
}

export interface FoodItem {
  id: number
  category_id?: number | null
  kind: string
  name: string
  unit: string
  default_price: number
  note: string
}

export interface FoodItemCategory {
  id: number
  parent_id?: number | null
  kind: string
  name: string
  sort_order: number
}

export interface CreateItemPayload {
  category_id?: number | null
  kind?: string
  name: string
  unit?: string
  default_price?: number
  note?: string
}

export interface FoodItemPrice {
  id: number
  item_id: number
  price: number
  source: string
  observed_at: string
  note: string
}

export interface CreateItemPricePayload {
  price: number
  source?: string
  note?: string
}

export interface FoodHistory {
  id: number
  kind: 'groupbuy' | 'delivery' | 'homemade' | 'dinein' | string
  title: string
  merchant_id?: number | null
  branch_id?: number | null
  offer_id?: number | null
  recipe_id?: number | null
  eaten_at: string
  amount: number
  rating: number
  review: string
  tags: string[]
  merchant_name?: string
  branch_name?: string
  offer_title?: string
  recipe_name?: string
  created_by?: string
  updated_by?: string
  created_at: string
  updated_at: string
}

export interface FoodHistoryPayload {
  kind?: string
  title?: string
  merchant_id?: number | null
  branch_id?: number | null
  offer_id?: number | null
  recipe_id?: number | null
  eaten_at?: string
  amount?: number
  rating?: number
  review?: string
  tags?: string[]
}

export interface FoodHistoryImportPayload {
  items: FoodHistoryPayload[]
}

export interface FoodHistoryImportResp {
  items: FoodHistory[]
  count: number
}

export interface FoodHistoryKindStat {
  kind: string
  count: number
  avg_rating: number
  total_amount: number
}

export interface FoodHistoryStats {
  total: number
  avg_rating: number
  total_amount: number
  by_kind: FoodHistoryKindStat[]
}

export interface UpdateStoredValuePayload {
  branch_id?: number | null
  card_name?: string
  balance?: number
  principal?: number
  bonus?: number
  currency?: string
  expire_at?: string
  status?: string
  note?: string
}
