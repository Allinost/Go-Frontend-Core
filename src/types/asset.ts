export interface PaginatedResp<T> {
  items: T[]
  has_more: boolean
  total: number
}

export interface AssetCategory {
  id: number
  parent_id?: number | null
  kind: string
  name: string
  sort_order: number
  color: string
  include_in_stats: boolean
  deleted: boolean
  created_at: string
  updated_at: string
}

export interface AssetAccount {
  id: number
  name: string
  account_type: string
  institution: string
  currency: string
  last4: string
  balance: number
  available_balance?: number | null
  credit_limit?: number | null
  bill_day?: number | null
  repay_day?: number | null
  include_in_assets: boolean
  liquidity_class: string
  ia_account_id?: string | null
  subject_id?: number | null
  ownership: string
  include_in_stats: boolean
  share_scope: string
  linked_account_id?: number | null
  bill_currency: string
  status: string
  note: string
  deleted: boolean
  created_at: string
  updated_at: string
}

export interface AssetItem {
  id: number
  category_id?: number | null
  name: string
  item_type: string
  account_id?: number | null
  vendor: string
  amount: number
  balance: number
  cycle: string
  next_renew_at?: string | null
  expire_at?: string | null
  auto_renew: boolean
  include_in_assets: boolean
  liquidity_class: string
  source_type: string
  source_ref: string
  note: string
  deleted: boolean
  created_at: string
  updated_at: string
}

export interface AssetLedger {
  id: number
  account_id?: number | null
  item_id?: number | null
  entry_type: string
  category_id?: number | null
  amount: number
  currency: string
  occurred_at: string
  source: string
  external_id: string
  note: string
  created_at: string
}

export interface LiquidityStat {
  class: string
  amount: number
}

export interface CategoryStat {
  key: string
  name: string
  amount: number
}

export interface CurrencyStat {
  currency: string
  amount: number
  in_cny: number
}

export interface AssetOverview {
  total_assets: number
  total_liabilities: number
  net_worth: number
  by_liquidity: LiquidityStat[]
  by_account_type: CategoryStat[]
  by_currency: CurrencyStat[]
  missing_fx?: string[]
}

export interface AssetIAValuation {
  asset_account_id: number
  ia_account_id: string
  ia_account_name: string
  currency: string
  total_cost: number
  total_value: number
  total_pnl: number
  pnl_ratio: number
  cash_balance: number
  positions: number
  missing: boolean
}

export interface AssetReconciliationItem {
  asset_account_id: number
  asset_name: string
  ia_account_id: string
  ia_account_name: string
  currency: string
  asset_balance: number
  ia_value: number
  difference: number
  status: 'ok' | 'diff' | 'missing'
}

export interface AssetReconciliation {
  items: AssetReconciliationItem[]
  linked_count: number
  matched_count: number
  diff_count: number
  missing_count: number
  asset_total: number
  ia_total: number
  unlinked_ia_accounts: string[]
}

export interface BillCategory {
  category_id?: number
  name: string
  entry_type?: string
  amount: number
}

export interface BillSummary {
  period: string
  income: number
  expense: number
  balance: number
  by_category: BillCategory[]
  category_rollup?: BillCategory[]
  by_source: BillCategory[]
}

export interface TrendPoint {
  period: string
  total_assets: number
  total_liabilities: number
  net_worth: number
  income: number
  expense: number
  net: number
}

export interface ChartTrend {
  months: number
  points: TrendPoint[]
}

export interface RetirementPlan {
  id: number
  name: string
  current_age: number
  retire_age: number
  net_worth: number
  monthly_expense: number
  monthly_saving: number
  expected_return: number
  inflation: number
  pension: number
  scenario: string
  note: string
  created_at: string
  updated_at: string
}

export interface RetirementPoint {
  age: number
  assets: number
  annual_expense: number
  annual_pension: number
  net_withdrawal: number
  sustainable: boolean
}

export interface RetirementSimulation {
  plan_id?: number
  name: string
  current_age: number
  retire_age: number
  life_expectancy: number
  target_amount: number
  assets_at_retirement: number
  gap: number
  sustainable_years: number
  curve: RetirementPoint[]
  warnings?: string[]
}

export interface UpsertAccountPayload {
  name: string
  account_type: string
  institution?: string
  currency?: string
  balance?: number
  include_in_assets?: boolean
  liquidity_class?: string
  ia_account_id?: string | null
  subject_id?: number | null
  ownership?: string
  include_in_stats?: boolean
  share_scope?: string
  linked_account_id?: number | null
  bill_currency?: string
  note?: string
}

export interface AssetSubject {
  id: number
  name: string
  subject_type: string
  parent_id?: number | null
  owner_user_id?: number | null
  currency: string
  include_in_stats: boolean
  sort_order: number
  status: string
  note: string
  deleted: boolean
  created_at: string
  updated_at: string
}

export interface AssetSubjectMember {
  id: number
  subject_id: number
  user_id: number
  role: string
  created_at: string
}

export interface UpsertSubjectPayload {
  name: string
  subject_type?: string
  parent_id?: number | null
  owner_user_id?: number | null
  currency?: string
  include_in_stats?: boolean
  sort_order?: number
  status?: string
  note?: string
}

export interface AssetPosting {
  id: number
  journal_id: number
  account_id: number
  amount: string
  currency: string
  amount_cny: string
  category_id?: number | null
  memo: string
  created_at: string
}

export interface AssetJournal {
  id: number
  subject_id?: number | null
  entry_type: string
  occurred_at: string
  posted_at?: string | null
  category_id?: number | null
  vendor: string
  tags: string[]
  note: string
  source: string
  external_id: string
  status: string
  voided_at?: string | null
  created_by: string
  created_at: string
  postings?: AssetPosting[]
}

export interface AssetTrashEntry {
  id: number
  journal_id: number
  deleted_by: string
  delete_reason: string
  deleted_at: string
  purge_after: string
}

export interface FxSyncResult {
  currency: string
  rate_to_cny: number
  rate_date: string
  source: string
  status: string
}

export interface UpsertItemPayload {
  name: string
  item_type: string
  category_id?: number | null
  account_id?: number | null
  vendor?: string
  amount?: number
  balance?: number
  cycle?: string
  next_renew_at?: string
  expire_at?: string
  auto_renew?: boolean
  include_in_assets?: boolean
  liquidity_class?: string
  note?: string
}

export interface UpsertLedgerPayload {
  account_id?: number | null
  entry_type: string
  category_id?: number | null
  amount: number
  currency?: string
  occurred_at?: string
  source?: string
  note?: string
}

export interface UpsertRetirementPlanPayload {
  name: string
  current_age: number
  retire_age: number
  net_worth: number
  monthly_expense: number
  monthly_saving: number
  expected_return: number
  inflation: number
  pension: number
  scenario?: string
  note?: string
}
