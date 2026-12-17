export interface MetricResult {
  value: number | null
  data_quality: string
  warnings: string[]
  na_reason?: string
  as_of: string
  method: string
}

export interface WealthAmountStat {
  key: string
  amount: number
}

export interface WealthCurrencyStat {
  currency: string
  amount: number
  in_cny: number
}

export interface WealthAssetSummary {
  total_assets: number
  total_liabilities: number
  net_worth: number
  liquid_assets: number
  by_liquidity: WealthAmountStat[]
  by_account_type: WealthAmountStat[]
  by_currency: WealthCurrencyStat[]
  missing_fx: string[]
}

export interface WealthInvestmentAccount {
  account_id: string
  account_name: string
  account_type: string
  currency: string
  total_value_cny: number
  cost_cny: number
  cash_balance_cny: number
  unrealized_pnl: number
  positions: number
  warnings?: string[]
}

export interface WealthInvestmentSummary {
  total_value_cny: number
  cost_cny: number
  cash_balance_cny: number
  unrealized_pnl: number
  accounts: number
  items: WealthInvestmentAccount[]
}

export interface WealthReconciliationItem {
  asset_account_id: number
  asset_name: string
  ia_account_id: string
  ia_account_name: string
  currency: string
  asset_balance_cny: number
  ia_value_cny: number
  difference: number
  status: string
}

export interface WealthReconciliation {
  linked_count: number
  matched_count: number
  diff_count: number
  missing_count: number
  items: WealthReconciliationItem[]
}

export interface WealthTotals {
  total_assets: number
  total_liabilities: number
  net_worth: number
  liquid_assets: number
  investment_value: number
}

export interface WealthOverview {
  as_of: string
  subject_id?: number | null
  currency: string
  totals: WealthTotals
  assets: WealthAssetSummary
  investments: WealthInvestmentSummary
  reconciliation: WealthReconciliation
  metrics?: Record<string, MetricResult>
  data_quality: string
  warnings: string[]
  method: string
}
