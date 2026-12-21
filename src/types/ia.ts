export interface Account {
  id: string
  name: string
  type: string
  broker: string
  currency: string
  cost_method: string
  commission_rate: number
  etf_commission_rate: number
  extra_fee_rate: number
  status: string
  remark: string
  subject_id?: number | null
  created_at: string
  updated_at: string
}

export interface CreateAccountReq {
  name: string
  type: string
  broker?: string
  currency?: string
  cost_method?: string
  commission_rate?: number
  etf_commission_rate?: number
  extra_fee_rate?: number
  remark?: string
  subject_id?: number | null
}

export interface UpdateAccountReq {
  name?: string
  type?: string
  broker?: string
  currency?: string
  cost_method?: string
  commission_rate?: number
  etf_commission_rate?: number
  extra_fee_rate?: number
  status?: string
  remark?: string
  subject_id?: number | null
}

export interface AccountSummary {
  total_cost: number
  total_value: number
  total_pnl: number
  pnl_ratio: number
  realized_pnl: number
  dividend_income: number
  interest_income: number
  fee_total: number
  tax_paid: number
  cash_balance: number
}

export interface OverviewResp {
  accounts: Record<string, AccountSummary>
  grand: AccountSummary & {
    total_value_cny: number
    by_currency: Record<string, AccountSummary>
  }
}

export interface AssetInfo {
  code: string
  name: string
  asset_type: string
  market: string
  currency?: string
  exchange?: string
  sector?: string
}

export interface Asset {
  id: string
  code: string
  name: string
  asset_type: string
  market: string
  sub_type: string
  issuer: string
  currency: string
  risk_level: string
  status: string
  annual_rate: number
  lock_days: number
  start_date: string
  maturity_date: string
  tracking_index: string
  remark: string
  canonical_ticker?: string
  mic?: string
  asset_class?: string
  region?: string
  provider_symbols?: Record<string, string>
  created_at: string
  updated_at: string
}

export interface CreateAssetReq {
  code: string
  name: string
  asset_type: string
  market: string
  sub_type?: string
  issuer?: string
  currency?: string
  risk_level?: string
  annual_rate?: number
  lock_days?: number
  start_date?: string
  maturity_date?: string
  tracking_index?: string
  remark?: string
  canonical_ticker?: string
  mic?: string
  asset_class?: string
  region?: string
  provider_symbols?: Record<string, string>
}

export interface UpdateAssetReq {
  code?: string
  name?: string
  asset_type?: string
  market?: string
  sub_type?: string
  issuer?: string
  currency?: string
  risk_level?: string
  status?: string
  annual_rate?: number
  lock_days?: number
  start_date?: string
  maturity_date?: string
  tracking_index?: string
  remark?: string
  canonical_ticker?: string
  mic?: string
  asset_class?: string
  region?: string
  provider_symbols?: Record<string, string>
}

export interface AssetResolveResp {
  code: string
  name: string
  market: string
  currency: string
  asset_type: string
  price: number
  change_pct: number
  change_amt: number
  prev_close: number
  open: number
  high: number
  low: number
  volume: number
  turnover: number
  turnover_rate: number
  high_limit: number
  low_limit: number
  pe: number
  pe_dynamic: number
  total_mv_yi: number
  float_mv_yi: number
  canonical_ticker?: string
  mic?: string
  asset_class?: string
  region?: string
}

export interface Position {
  id: number
  account_id: string
  asset_id: string
  shares: number
  avg_cost: number
  cost_amount: number
  last_price: number
  target_price: number
  stop_loss_price: number
  pnl_ratio: number
  market_value: number
  unrealized_pnl: number
  asset: AssetInfo
}

export interface Transaction {
  id: number
  account_id: string
  asset_id: string
  trade_type: string
  shares: number
  price: number
  amount: number
  fee: number
  tax: number
  trade_at: string
  status: string
  realized_pnl: number
  settle_date?: string
  remark?: string
  asset?: AssetInfo
}

export interface CreateTransactionReq {
  account_id: string
  asset_id: string
  trade_type: string
  shares?: number
  price?: number
  amount?: number
  fee?: number
  tax?: number
  trade_at?: string
  settle_date?: string
  remark?: string
  target_price?: number
  stop_loss_price?: number
}

export interface TradeAdviceItem {
  account_id: string
  asset_id: string
  code: string
  name: string
  asset_type: string
  action: 'buy' | 'hold' | 'watch' | 'reduce' | 'sell'
  confidence: number
  reasons: string[]
  cost_price: number
  last_price: number
  pnl_ratio: number
  target_price: number
  stop_loss_price: number
  target_progress: number
  above_ma20: boolean
  above_ma60: boolean
  maturity_days: number
}

export interface TradeAdviceResp {
  scope: string
  generated_at: string
  buy_count: number
  hold_count: number
  reduce_count: number
  sell_count: number
  items: TradeAdviceItem[]
  status?: string
  schedule?: string
  error?: string
}

export interface SetPositionTargetReq {
  account_id: string
  asset_id: string
  target_price: number
  stop_loss_price: number
}

export interface ConcentrationItem {
  code: string
  name: string
  weight: number
  breach: boolean
}

export interface AnnualizedWindow {
  start_date: string
  end_date: string
  days: number
  sample_days: number
}

export interface DrawdownDetail {
  peak_date: string
  peak_value: number
  trough_date: string
  trough_value: number
  recovery_date?: string
  max_drawdown: number
  decline_days: number
  recovery_days?: number
  recovered: boolean
}

export interface XIRRWindow {
  start_date: string
  end_date: string
  days: number
  cash_flow_count: number
}

export interface RiskMetricsResp {
  scope: string
  start_date: string
  end_date: string
  sample_days: number
  max_drawdown: number
  mdd_peak_date: string
  mdd_trough_date: string
  annual_volatility: number
  total_value: number
  concentration_threshold: number
  top1_weight: number
  top5_weight: number
  hhi: number
  concentration: ConcentrationItem[]
  note?: string
  metrics?: Record<string, AttributionMetric>
  data_quality?: string
  warnings?: string[]
  as_of?: string
  method?: string
  annualized_window?: AnnualizedWindow
  drawdown_detail?: DrawdownDetail
}

export interface EquityCurvePoint {
  date: string
  value: number
  cost: number
  pnl: number
  pnl_ratio: number
}

export interface BenchmarkPoint {
  date: string
  index: number
}

export interface EquityCurveResp {
  points: EquityCurvePoint[]
  benchmark_name: string
  benchmark: BenchmarkPoint[]
}

export interface ReturnsResp {
  scope?: string
  start_date: string
  end_date: string
  start_value: number
  end_value: number
  net_external_flow: number
  simple_return: number
  money_weighted?: number | null
  xirr?: number | null
  flow_count: number
  note?: string
  metrics?: Record<string, AttributionMetric>
  data_quality?: string
  warnings?: string[]
  as_of?: string
  method?: string
  xirr_window?: XIRRWindow
}

export interface AttributionMetric {
  value: number | null
  data_quality: string
  warnings: string[]
  na_reason?: string
  as_of: string
  method: string
}

export interface AttributionComponents {
  dividends: number
  realized: number
  unrealized: number
  fx: number
  fees: number
  taxes: number
  residual: number
}

export interface CurrencyAttribution {
  currency: string
  start_exposure_local: number
  end_exposure_local: number
  net_external_flow_local: number
  local_gain: number
  start_fx_rate: number
  end_fx_rate: number
  gain_cny: number
  dividends_cny: number
  realized_cny: number
  unrealized_cny: number
  fx_impact_cny: number
  fees_cny: number
  taxes_cny: number
}

export interface AttributionResp {
  scope: string
  start_date: string
  end_date: string
  exposure_start_date: string
  exposure_end_date: string
  base_currency: string
  start_value_cny: number
  end_value_cny: number
  deposits_cny: number
  withdrawals_cny: number
  transfers_net_cny: number
  net_external_flow_cny: number
  total_pnl_cny: number
  components: AttributionComponents
  currencies: CurrencyAttribution[]
  metrics: Record<string, AttributionMetric>
  residual_tolerance_cny: number
  residual_exceeded: boolean
  data_quality: string
  warnings: string[]
  as_of: string
  method: string
  note?: string
}

export interface TradesReviewResp {
  scope?: string
  assets: AssetTradeReview[]
  summary: TradesReviewSummary
}

export interface TradesReviewSummary {
  total_buys: number
  total_sells: number
  wins: number
  losses: number
  win_rate: number
  avg_win_return: number
  avg_loss_return: number
  profit_factor: number
  total_realized: number
}
export interface AssetTradeReview {
  account_id: string
  asset_id: string
  code: string
  name: string
  currency: string
  buys: TradeReviewBuy[]
  sells: TradeReviewSell[]
  win_rate: number
}

export interface TradeReviewBuy {
  tx_id: number
  date: string
  price: number
  shares: number
  amount: number
  avg_before: number
  avg_after: number
  dilution_ratio: number
  perf_since: number
}

export interface TradeReviewSell {
  tx_id: number
  date: string
  price: number
  shares: number
  net_pnl: number
  return_rate: number
  opportunity_gap: number
  win: boolean
}

export interface PriceAlert {
  id: string
  asset_id: string
  alert_type: string
  target_price: number
  status: string
  triggered_at: string
  triggered_price: number
  asset?: AssetInfo
}

export interface CreateAlertReq {
  account_id: string
  asset_id: string
  alert_type: string
  target_price: number
  note?: string
}

export interface UpdateAlertReq {
  target_price?: number
  status?: string
  note?: string
}

export interface ScreenItem {
  code: string
  name: string
  price: number
  change_pct: number
  score: number
  score_parts: {
    momentum?: number
    trend?: number
    funds?: number
    low_vol?: number
    roe?: number
    growth?: number
    cheap_pe?: number
    cheap_pb?: number
    size?: number
  }
  r5?: number
  r20?: number
  r60?: number
  above_ma20?: boolean
  above_ma60?: boolean
  vol_annual?: number
  pe_ttm?: number
  pe_dynamic?: number
  pb?: number
  roe?: number
  profit_growth?: number
  total_mv_yi?: number
}

export interface DynamicPotentialResp {
  generated_at: string
  universe: number
  analyzed: number
  items: ScreenItem[]
  status?: string
  schedule?: string
  error?: string
}

export interface QualityStockResp {
  generated_at: string
  universe: number
  filtered: number
  items: ScreenItem[]
  status?: string
  schedule?: string
  error?: string
}

export interface IndexAnalysisItem {
  secid: string
  name: string
  latest: number
  change_ytd: number
  ma20: number
  ma60: number
  ma120: number
  ma250: number
  trend: string
  above_ma20: boolean
  above_ma60: boolean
  above_ma120?: boolean
  above_ma250?: boolean
  percentile: number
  ann_return: number
  ann_vol: number
  max_drawdown: number
  samples?: number
  window_high?: number
  window_low?: number
  error?: string
}

export interface IndexAnalysisResp {
  years?: number
  generated_at?: string
  items: IndexAnalysisItem[]
  status?: string
  schedule?: string
  error?: string
}

export interface ImportResult {
  batch_id?: number
  total_rows: number
  created: number
  duplicates: number
  failed: number
  pending_review?: number
  assets_added: string[]
  errors: string[]
}

export interface ImportTransactionItem {
  trade_date: string
  trade_type: string
  code: string
  market?: string
  name?: string
  asset_type?: string
  shares?: number
  price?: number
  fee?: number
  tax?: number
  amount?: number
  settle_date?: string
  remark?: string
}

export interface ImportBatch {
  id: number
  account_id: string
  source: string
  filename?: string
  status: string
  auto_create: boolean
  default_type?: string
  total_rows: number
  imported_rows: number
  duplicate_rows: number
  pending_review_rows: number
  confirmed_rows: number
  ignored_rows: number
  created_by?: string
  created_at: string
  updated_at: string
}

export interface ImportReviewRow {
  id: number
  batch_id: number
  line_no: number
  status: string
  raw_row: Record<string, unknown>
  raw_line?: string
  parsed: ImportTransactionItem
  warnings: string[]
  errors: string[]
  transaction_id?: number
  asset_id?: string
  reviewed_by?: string
  reviewed_at?: string
  review_note?: string
  created_at: string
  updated_at: string
}

export interface ImportBatchListResp {
  items: ImportBatch[]
  has_more: boolean
  total: number
  page: number
  page_size: number
}

export interface ImportReviewRowListResp {
  items: ImportReviewRow[]
  has_more: boolean
  total: number
  page: number
  page_size: number
}

export interface ImportReviewActionResp {
  row: ImportReviewRow
  batch: ImportBatch
}

export interface BatchImportReviewItem {
  id: number
  ok: boolean
  status?: string
  message?: string
  row?: ImportReviewRow
}

export interface BatchImportReviewResp {
  action: 'confirm' | 'ignore'
  total: number
  succeeded: number
  failed: number
  items: BatchImportReviewItem[]
}

export interface DcaPlan {
  id: string
  account_id: string
  asset_id: string
  name: string
  amount: number
  cycle: string
  exec_day: number
  start_date: string
  end_date: string
  auto_buy: boolean
  next_exec_date: string
  enabled: boolean
  status: string
  remark: string
  created_at: string
  asset?: AssetInfo
}

export interface CreateDcaPlanReq {
  account_id: string
  asset_id: string
  name: string
  amount: number
  cycle: string
  exec_day: number
  start_date?: string
  end_date?: string
  auto_buy?: boolean
  remark?: string
}

export interface UpdateDcaPlanReq {
  name?: string
  amount?: number
  cycle?: string
  exec_day?: number
  start_date?: string
  end_date?: string
  auto_buy?: boolean
  status?: string
  remark?: string
}

export interface CashFlow {
  id: number
  account_id: string
  counter_account_id: string
  flow_type: string
  amount: number
  currency: string
  flow_date: string
  remark: string
  created_at: string
}

export interface CreateCashFlowReq {
  account_id: string
  amount: number
  flow_type: string
  counter_account_id?: string
  currency?: string
  flow_date?: string
  remark?: string
}

export interface AllocationItem {
  id: string
  account_id: string
  category: string
  target_ratio: number
  tolerance: number
  status: string
  remark: string
  created_at: string
  updated_at: string
}

export interface CreateAllocationReq {
  category: string
  target_ratio: number
  account_id?: string
  tolerance?: number
  remark?: string
}

export interface UpdateAllocationReq {
  target_ratio?: number
  tolerance?: number
  status?: string
  remark?: string
}

export interface AllocationReviewItem {
  category: string
  target_ratio: number
  actual_ratio: number
  deviation: number
  tolerance: number
  breach: boolean
  status: string
}

export interface AllocationReviewResp {
  account_id: string
  items: AllocationReviewItem[]
  uncovered: string[]
}

export interface FeeRecord {
  id: number
  account_id: string
  asset_id: string
  fee_type: string
  amount: number
  currency: string
  period: string
  charge_date: string
  remark: string
  created_at: string
}

export interface CreateFeeReq {
  account_id: string
  amount: number
  fee_type: string
  asset_id?: string
  currency?: string
  period?: string
  charge_date?: string
  remark?: string
}

export interface FxRate {
  id: number
  base_ccy: string
  quote_ccy: string
  rate: number
  rate_date: string
  source: string
}

export interface UpsertFxRateReq {
  base_ccy: string
  quote_ccy: string
  rate: number
  rate_date?: string
  source?: string
}

export interface PriceHistory {
  asset_id: string
  nav: number
  nav_date: string
  source: string
}

export interface RefreshResult {
  scanned: number
  updated: number
  failed: number
  errors: string[]
}

export interface AccrueResult {
  scanned: number
  accrued: number
  skipped: number
  total_interest: number
  errors: string[]
}

export interface AlertCheckResult {
  checked: number
  triggered: number
  notified: boolean
  items: any[]
}

export interface MaturityCheckResult {
  count: number
  within_days: number
  notified: boolean
  items: any[]
}

export interface FxRefreshResult {
  updated: string[]
  rates: Record<string, number>
  errors: string[]
}

export interface SnapshotResult {
  date: string
  accounts: number
  failed: number
}

export interface DividendAssetRow {
  account_id: string
  asset_id: string
  code: string
  name: string
  gross: number
  tax: number
  net: number
  count: number
  years?: Record<string, number>
}

export interface DividendReportResp {
  scope: string
  total_gross: number
  total_net: number
  total_tax: number
  yield_on_cost: number
  reinvest_count: number
  by_asset: DividendAssetRow[]
}

export interface FeeYearRow {
  year: number
  trade_fees: number
  trade_tax: number
  standalone_fees: number
  total: number
}

export interface FeesReportResp {
  scope: string
  start_date?: string
  end_date?: string
  grand: number
  total_trade_fees: number
  total_trade_tax: number
  total_standalone: number
  standalone_by_type: Record<string, number>
  by_year: FeeYearRow[]
  base_value: number
  drag_ratio: number
}

export interface DcaSimulateResp {
  asset_id: string
  cycle: string
  start_date: string
  end_date: string
  total_invested: number
  shares_accum: number
  final_nav: number
  final_value: number
  return_rate: number
  lump_sum_value: number
  lump_return_rate: number
  advantage: number
  exec_count: number
}

export interface PaginatedResp<T> {
  items: T[]
  has_more: boolean
  total: number
}

export interface Lot {
  id: number
  account_id: string
  account_name?: string
  asset_id: string
  asset_code?: string
  asset_name?: string
  open_transaction_id: number
  method: string
  status: string
  currency: string
  original_shares: number
  remaining_shares: number
  unit_cost: number
  original_cost: number
  remaining_cost: number
  realized_pnl: number
  opened_at: string
  closed_at?: string
  created_at?: string
  updated_at?: string
}

export interface LotSummary {
  open_lots: number
  closed_lots: number
  open_shares: number
  open_cost: number
  realized_pnl: number
}

export interface LotListResp {
  items: Lot[]
  has_more: boolean
  total: number
  page: number
  page_size: number
  summary: LotSummary
}

export interface LotBackfillResult {
  accounts_processed: number
  assets_processed: number
  lots: number
  validated: boolean
  errors: string[]
}
