export type Money = string | number

export const ENGINE_VERSION = 'retirement-engine-1.0.0'

export interface RetirementPlan {
  id: number
  subject_id?: number | null
  owner_user_id: number
  name: string
  description?: string
  base_date: string
  birth_date: string
  life_expectancy_age: number
  base_currency: string
  target_mode: 'career_transition' | 'semi_retirement' | 'full_fi' | string
  planned_transition_date?: string
  planned_full_retirement_date?: string
  safe_withdrawal_rate: number
  cash_buffer_months: number
  base_inflation_rate: number
  housing_mode: string
  child_plan: string
  expense_includes_insurance: boolean
  insurance_premiums_handled?: boolean
  mc_success_threshold: number
  withdrawal_strategy: string
  rebalance_strategy: string
  rebalance_threshold: number
  status: 'draft' | 'active' | 'archived' | string
  assumption_version: string
  engine_version: string
  note?: string
  created_by?: string
  updated_by?: string
  created_at?: string
  updated_at?: string
}

export interface RetirementStage {
  id?: number
  plan_id?: number
  stage_type: string
  name: string
  start_date: string
  end_date?: string
  monthly_employment_income: Money
  monthly_side_income: Money
  monthly_living_expense: Money
  monthly_social_insurance: Money
  monthly_other_expense: Money
  income_growth_rate: number
  expense_growth_mode: 'inflation' | 'fixed' | 'custom' | string
  expense_growth_rate: number
  work_required: boolean
  sort_order?: number
  note?: string
}

export interface RetirementBenefit {
  id?: number
  plan_id?: number
  benefit_type: string
  name: string
  current_balance: Money
  monthly_contribution: Money
  employer_contribution: Money
  vesting_date?: string
  vesting_percent: number
  available_date?: string
  available_age?: number
  payout_mode: 'lump_sum' | 'monthly' | 'annual' | string
  payout_amount: Money
  growth_rate: number
  indexation_rate: number
  tax_rate: number
  include_in_fi_principal: boolean
  source?: string
  source_ref?: string
  verified_at?: string
  data_quality: string
  note?: string
}

export interface RetirementCashflowEvent {
  id?: number
  plan_id?: number
  event_type: string
  name: string
  direction: 'income' | 'expense' | string
  frequency: 'once' | 'monthly' | 'yearly' | string
  start_date: string
  end_date?: string
  amount: Money
  growth_rate: number
  essential: boolean
  funding_source: 'cashflow' | 'liquid_portfolio' | 'separate_goal' | string
  linked_goal_id?: number | null
  note?: string
}

export interface RetirementAssetLink {
  id?: number
  plan_id?: number
  account_kind: 'asset' | 'ia' | 'manual' | string
  account_id: string
  share_percent: number
  liquidity_class: string
  include_in_retirement_principal: boolean
  asset_class: string
  override_value?: Money | null
  currency: string
  note?: string
}

export interface RetirementLiability {
  id?: number
  plan_id?: number
  name: string
  balance: Money
  monthly_payment: Money
  interest_rate: number
  end_date?: string
  note?: string
}

export interface RetirementScenario {
  id?: number
  plan_id?: number
  code: string
  name: string
  return_assumptions: Record<string, number>
  inflation_rate?: number | null
  income_haircut: number
  expense_multiplier: number
  partner_income_mode: string
  market_shock_percent: number
  shock_date?: string
  shock_at_retirement_month?: number | null
  recovery_years: number
  overrides?: Record<string, any>
  is_builtin?: boolean
}

export interface RetirementDataGap {
  code: string
  severity: 'critical' | 'warning' | 'info' | string
  message: string
}

export interface RetirementDataSourceStatus {
  source: string
  as_of?: string
  data_quality: string
  item_count: number
  warnings?: string[]
  details?: Record<string, string>
}

export interface RetirementAssumptions {
  base_date: string
  birth_date: string
  life_expectancy_age: number
  target_mode: string
  safe_withdrawal_rate: number
  cash_buffer_months: number
  base_inflation_rate: number
  withdrawal_strategy: string
  rebalance_strategy: string
  rebalance_threshold: number
  return_assumptions: Record<string, number>
  scenario_inflation: number
  scenario_name: string
  simplified_return_model: boolean
  bridge_discount_rate: number
  cashflow_order: string[]
  units: Record<string, string>
}

export interface RetirementFIMetrics {
  swr_target: Money
  bridge_target: Money
  cash_buffer_target: Money
  one_off_reserve: Money
  total_fi_target: Money
  total_fi_target_real: Money
  swr_target_real: Money
  bridge_target_real: Money
  cash_buffer_target_real: Money
  one_off_reserve_real: Money
  liquid_assets_at_target_date: Money
  liquid_assets_at_target_date_real: Money
  locked_assets_at_target_date: Money
  locked_assets_at_target_date_real: Money
  gap: Money
  funded_ratio: number
  target_date: string
  essential_monthly_expense_at_retire: Money
  one_off_item_count: number
  bridge_months: number
  bridge_discount_rate: number
  status_notes?: string[]
}

export interface RetirementStatusState {
  code: string
  name: string
  date?: string
  status: string
  funded: boolean
  liquid_assets: Money
  monthly_income: Money
  monthly_expense: Money
  net_cashflow: Money
  note?: string
}

export interface RetirementRiskCheck {
  code: string
  label: string
  passed: boolean
  actual: string
  required: string
  message: string
}

export interface RetirementRiskGate {
  passed: boolean
  checks: RetirementRiskCheck[]
  summary: string
  critical_data_gap_count: number
}

export interface RetirementMonthPoint {
  month: string
  year: number
  age_years: number
  age_months: number
  liquid_assets: Money
  liquid_assets_real: Money
  locked_assets: Money
  total_assets: Money
  fi_target: Money
  fi_target_real: Money
  income: Money
  expense: Money
  benefit_payout: Money
  withdrawal: Money
  net_cashflow: Money
  depleted: boolean
  shock_applied?: boolean
  benefit_balance?: Money
}

export interface RetirementMilestone {
  code: string
  name: string
  date?: string
  age_years?: number
  status: string
  funded: boolean
  assets: Money
  target: Money
  gap: Money
  note?: string
}

export interface RetirementSummary {
  as_of: string
  current_age_months: number
  horizon_months: number
  life_expectancy_age: number
  liquid_assets_at_base: Money
  locked_assets_at_base: Money
  total_net_worth_at_base: Money
  liquid_assets_at_retirement: Money
  locked_assets_at_retirement: Money
  fi_target: Money
  fi_target_real: Money
  gap: Money
  funded_ratio: number
  depleted: boolean
  depletion_month?: string
  depletion_age?: number
  career_transition: RetirementStatusState
  semi_retirement: RetirementStatusState
  full_fi: RetirementStatusState
  fi_metrics: RetirementFIMetrics
  risk_gate: RetirementRiskGate
  failure_reasons?: string[]
  method: string
}

export interface RetirementMonteCarloBucket {
  label: string
  count: number
}

export interface RetirementMonteCarloResult {
  enabled: boolean
  paths: number
  seed: number
  success_rate: number
  success_threshold: number
  retirement_assets_p10: Money
  retirement_assets_p50: Money
  retirement_assets_p90: Money
  ending_assets_p10: Money
  ending_assets_p50: Money
  ending_assets_p90: Money
  max_drawdown_p10: number
  max_drawdown_p50: number
  max_drawdown_p90: number
  depletion_age_distribution: RetirementMonteCarloBucket[]
  warnings?: string[]
  elapsed_ms: number
  correlation_status: string
}

export interface RetirementSensitivityItem {
  parameter: string
  label: string
  change: string
  impact_on_gap: Money
  impact_on_funded_ratio: number
  assets_at_retirement: Money
  depleted: boolean
  recommendation: string
}

export interface RetirementScenarioResult {
  scenario_code: string
  scenario_name: string
  input_hash: string
  data_quality: string
  warnings?: string[]
  summary: RetirementSummary
  milestones: RetirementMilestone[]
  monthly_curve?: RetirementMonthPoint[]
  monte_carlo?: RetirementMonteCarloResult | null
  sensitivity?: RetirementSensitivityItem[]
  assumptions: RetirementAssumptions
}

export interface RetirementCurveMeta {
  sampling: string
  original_months: number
  sampled_months: number
  page: number
  page_size: number
  returned_months: number
  has_more: boolean
}

export interface RetirementSimulationResult {
  as_of: string
  engine_version: string
  assumption_version: string
  input_hash: string
  assumption_hash: string
  scenario_code: string
  scenario_name: string
  data_sources: RetirementDataSourceStatus[]
  data_gaps: RetirementDataGap[]
  data_quality: string
  warnings: string[]
  assumptions: RetirementAssumptions
  summary: RetirementSummary
  monthly_curve: RetirementMonthPoint[]
  curve_meta?: RetirementCurveMeta
  milestones: RetirementMilestone[]
  scenario_comparison?: RetirementScenarioResult[]
  monte_carlo?: RetirementMonteCarloResult | null
  sensitivity?: RetirementSensitivityItem[]
  methods?: string[]
}

export interface RetirementPlanDetail extends RetirementPlan {
  stages: RetirementStage[]
  benefits: RetirementBenefit[]
  events: RetirementCashflowEvent[]
  asset_links: RetirementAssetLink[]
  liabilities: RetirementLiability[]
  scenarios: RetirementScenario[]
  data_sources?: RetirementDataSourceStatus[]
  warnings?: string[]
}

export interface RetirementRunView {
  id: number
  plan_id: number
  scenario_id?: number | null
  scenario_code: string
  engine_version: string
  input_hash: string
  assumption_hash?: string
  input_snapshot?: any
  source_snapshot?: any
  result_summary?: any
  stale: boolean
  current_input_hash?: string
  created_by?: string
  created_at: string
}

export interface RetirementMonthExpense {
  month: string
  expense: Money
  covered: boolean
  transaction_count: number
}

export interface RetirementSpendingBaseline {
  as_of_month: string
  from_month: string
  to_month: string
  months: number
  covered_months: number
  total_expense: Money
  monthly_average: Money
  monthly_median: Money
  monthly_p75: Money
  monthly_series: RetirementMonthExpense[]
  top_categories: { category_id: number; category_name: string; amount: Money; share_percent: number }[]
  warnings?: string[]
  method?: string
}

export interface RetirementWealthAccountValue {
  account_kind: string
  account_id: string
  name: string
  currency: string
  asset_class: string
  liquidity_class: string
  value_cny: Money
  suggested_include: boolean
  warning?: string
}

export interface RetirementWealthSnapshot {
  as_of: string
  data_quality: string
  total_net_worth: Money
  liquid_assets: Money
  locked_assets: Money
  liabilities: Money
  accounts: RetirementWealthAccountValue[]
  warnings?: string[]
  missing_fx?: string[]
  method?: string
}

export interface RetirementInsuranceSnapshot {
  as_of: string
  data_quality: string
  policy_count: number
  annual_premiums: Money
  premiums: {
    policy_id: number
    policy_name: string
    amount: Money
    currency: string
    frequency: string
    start_date?: string
    end_date?: string
  }[]
  cash_value_included: boolean
  warnings?: string[]
}

export interface RetirementInvestmentSnapshot {
  as_of: string
  data_quality: string
  allocation?: Record<string, number>
  concentration: number
  missing_quotes: number
  warnings?: string[]
}

export interface RetirementGoalsSnapshot {
  as_of: string
  goals: { id: number; name: string; goal_type: string; target_amount: Money; target_date: string; current_value: Money }[]
  warnings?: string[]
}

export interface RetirementHealthRiskProfile {
  as_of: string
  medical_expense_monthly: Money
  long_term_care_monthly: Money
  long_term_care_start_age?: number
  health_span_years?: number
  source: string
  data_quality: string
  warnings?: string[]
}

export interface RetirementBaselineResp {
  plan_id: number
  as_of: string
  data_quality: string
  warnings?: string[]
  data_sources: RetirementDataSourceStatus[]
  wealth?: RetirementWealthSnapshot
  spending?: RetirementSpendingBaseline
  insurance?: RetirementInsuranceSnapshot
  investment?: RetirementInvestmentSnapshot
  goals?: RetirementGoalsSnapshot
  health_risk?: RetirementHealthRiskProfile
  suggested_expense?: RetirementCashflowEvent
  suggested_asset_links?: RetirementAssetLink[]
  suggested_scenarios?: RetirementScenario[]
  note: string
}

export interface RetirementCreatePlanReq {
  subject_id?: number | null
  name: string
  description?: string
  base_date: string
  birth_date: string
  life_expectancy_age?: number
  base_currency?: string
  target_mode?: string
  planned_transition_date?: string
  planned_full_retirement_date?: string
  safe_withdrawal_rate?: number
  cash_buffer_months?: number
  base_inflation_rate?: number
  housing_mode?: string
  child_plan?: string
  expense_includes_insurance?: boolean
  mc_success_threshold?: number
  withdrawal_strategy?: string
  rebalance_strategy?: string
  rebalance_threshold?: number
  status?: string
  note?: string
  stages?: RetirementStage[]
  benefits?: RetirementBenefit[]
  events?: RetirementCashflowEvent[]
  asset_links?: RetirementAssetLink[]
  liabilities?: RetirementLiability[]
  scenarios?: RetirementScenario[]
}

export interface RetirementSimulateReq {
  scenario_code?: string
  save_run?: boolean
  include_curve?: boolean
  include_monte_carlo?: boolean
  include_sensitivity?: boolean
  curve_sampling?: 'monthly' | 'yearly'
  curve_page?: number
  curve_page_size?: number
  monte_carlo?: {
    enabled?: boolean
    paths?: number
    seed?: number
    success_threshold?: number
  }
}

export interface RetirementCompareReq {
  scenario_codes?: string[]
  include_monte_carlo?: boolean
  include_curve?: boolean
  curve_sampling?: 'monthly' | 'yearly'
  curve_page?: number
  curve_page_size?: number
  monte_carlo?: RetirementSimulateReq['monte_carlo']
}
