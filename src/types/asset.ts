import type { AttributionMetric } from '@/types/ia'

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
  currency: string
  account_id?: number | null
  food_card_id?: number | null
  funding_type?: string
  funding_id?: number | null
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
  metrics?: Record<string, AttributionMetric>
  data_quality?: string
  warnings?: string[]
  as_of?: string
  method?: string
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
  username?: string
  nickname?: string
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
  currency?: string
  account_id?: number | null
  food_card_id?: number | null
  funding_type?: string
  funding_id?: number | null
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

export interface AssetBudget {
  id: number
  subject_id?: number | null
  category_id?: number | null
  name: string
  period_type: string
  period_key: string
  amount: string
  currency: string
  rollover: boolean
  include_in_stats: boolean
  status: string
  note: string
}

export interface BudgetProgress {
  budget_id: number
  name: string
  category_id?: number | null
  category_name: string
  period_type: string
  period_key: string
  budget: string
  spent: string
  remaining: string
  usage_percent: string
  exceeded: boolean
}

export interface UpsertBudgetPayload {
  subject_id?: number | null
  category_id?: number | null
  name: string
  period_type: string
  period_key: string
  amount: string
  currency?: string
  rollover?: boolean
  include_in_stats?: boolean
  status?: string
  note?: string
}

export interface CategoryRule {
  id: number
  subject_id?: number | null
  name: string
  priority: number
  entry_type: string
  category_id: number
  match_field: string
  keyword: string
  min_amount?: string | null
  max_amount?: string | null
  source: string
  mode: string
  enabled: boolean
  hit_count: number
  note: string
}

export interface UpsertRulePayload {
  subject_id?: number | null
  name: string
  priority?: number
  entry_type?: string
  category_id: number
  match_field?: string
  keyword?: string
  min_amount?: string | null
  max_amount?: string | null
  source?: string
  mode?: string
  enabled?: boolean
  note?: string
}

export interface RuleMatchInput {
  subject_id?: number | null
  vendor?: string
  note?: string
  memo?: string
  entry_type?: string
  source?: string
  amount?: string
}

export interface AssetReminder {
  id: number
  kind: string
  subject_id?: number | null
  ref_type: string
  ref_id?: number | null
  title: string
  content: string
  due_date?: string | null
  priority: number
  status: string
  channel: string
  dedup_key: string
  read_at?: string | null
  created_at: string
}

export interface ReportMonth {
  month: string
  income: string
  expense: string
  net: string
}

export interface ReportCategory {
  category_id: number
  category_name: string
  entry_type: string
  amount: string
}

export interface AnnualReport {
  year: number
  subject_id?: number | null
  income: string
  expense: string
  net: string
  months: ReportMonth[]
  categories: ReportCategory[]
}

export interface FxRateStatus {
  currency: string
  rate_to_cny: number
  rate_date: string
  age_hours: number
  stale: boolean
  note: string
}

export interface FinanceArchive {
  id: number
  year: number
  subject_id?: number | null
  scope: string
  summary?: any
  row_count: number
  created_by: string
  created_at: string
}

export interface InsurancePolicy {
  id: number
  subject_id?: number | null
  policy_no: string
  name: string
  insurer: string
  policy_type: string
  insured_name: string
  insured_user_id?: number | null
  beneficiary: string
  coverage_amount: string
  premium_amount: string
  currency: string
  payment_frequency: string
  start_date?: string | null
  end_date?: string | null
  next_payment_date?: string | null
  include_in_net_worth: boolean
  count_mode: string
  reminder_days: number
  status: string
  note: string
  attachments?: any
}

export interface InsurancePremium {
  id: number
  policy_id: number
  period_no: number
  due_date: string
  paid_date?: string | null
  amount: string
  currency: string
  status: string
  journal_id?: number | null
  note: string
}

export interface Insured {
  id: number
  policy_id: number
  name: string
  user_id?: number | null
  relation: string
  note: string
}

export interface UpsertPolicyPayload {
  subject_id?: number | null
  policy_no?: string
  name: string
  insurer?: string
  policy_type?: string
  insured_name?: string
  beneficiary?: string
  coverage_amount?: string
  premium_amount?: string
  currency?: string
  payment_frequency?: string
  start_date?: string
  end_date?: string
  next_payment_date?: string
  include_in_net_worth?: boolean
  count_mode?: string
  reminder_days?: number
  status?: string
  note?: string
  attachments?: any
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

// ---------- 预算组 / 月度计划 / 支出洞察（WFO-28/29） ----------

export interface BudgetGroup {
  id: number
  subject_id?: number | null
  name: string
  currency: string
  rollover_default: boolean
  status: string
  note: string
  created_by?: string
  updated_by?: string
  created_at: string
  updated_at: string
}

export interface BudgetGroupItem {
  id: number
  group_id: number
  category_id?: number | null
  name: string
  default_monthly_amount: string
  rollover: boolean
  include_in_stats: boolean
  sort_order: number
  status: string
  note: string
  created_at: string
  updated_at: string
}

export interface BudgetGroupView extends BudgetGroup {
  items: BudgetGroupItem[]
}

export interface BudgetGroupListResp {
  items: BudgetGroupView[]
}

export interface BudgetPlanItem {
  item_id: number
  category_id?: number | null
  category_name: string
  name: string
  default_monthly_amount: string
  override_amount?: string
  has_override: boolean
  rollover: boolean
  rollover_carry_in: string
  effective_budget: string
  spent: string
  remaining: string
  usage_percent: string
  exceeded: boolean
}

export interface BudgetGroupPlanResp {
  group_id: number
  group_name: string
  period_key: string
  currency: string
  total_budget: string
  total_spent: string
  total_remaining: string
  items: BudgetPlanItem[]
}

export interface CreateBudgetGroupReq {
  subject_id?: number | null
  name: string
  currency?: string
  rollover_default?: boolean
  status?: string
  note?: string
}

export interface UpdateBudgetGroupReq {
  subject_id?: number | null
  name?: string
  currency?: string
  rollover_default?: boolean
  status?: string
  note?: string
}

export interface BudgetGroupItemReq {
  category_id?: number | null
  name: string
  default_monthly_amount: string
  rollover?: boolean
  include_in_stats?: boolean
  sort_order?: number
  status?: string
  note?: string
}

export interface BudgetOverrideItemReq {
  item_id: number
  amount: string
  note?: string
}

export interface CopyBudgetMonthResp {
  from_period_key: string
  to_period_key: string
  copied: number
  plan: BudgetGroupPlanResp
}

export interface SpendingInsightCategory {
  category_id: number
  category_name: string
  amount: string
  share_percent: number
  current_month_amount: string
  previous_month_amount: string
  change_percent?: number
}

export interface SpendingInsightMonth {
  month: string
  total: string
  top_category: string
  top_category_amount: string
}

export interface SpendingInsightLargestExpense {
  journal_id: number
  occurred_date: string
  vendor: string
  note: string
  category_name: string
  amount: string
}

export interface SpendingInsightsResp {
  as_of_month: string
  from_month: string
  to_month: string
  months: number
  total_expense: string
  monthly_average: string
  current_month_expense: string
  previous_month_expense: string
  mom_change_percent?: number
  top_categories: SpendingInsightCategory[]
  monthly_trend: SpendingInsightMonth[]
  largest_expenses: SpendingInsightLargestExpense[]
  highlights: string[]
}
