import { getResponse, postResponse, putResponse, deleteResponse } from './request'
import request from './request'
import type { ApiResponse } from '@/types/api'
import type {
  AssetAccount,
  AssetCategory,
  AssetItem,
  AssetLedger,
  AssetOverview,
  AssetIAValuation,
  AssetJournal,
  AssetReconciliation,
  AssetSubject,
  AssetSubjectMember,
  AssetTrashEntry,
  AnnualReport,
  AssetBudget,
  AssetReminder,
  BudgetProgress,
  FinanceArchive,
  FxRateStatus,
  CategoryRule,
  InsurancePolicy,
  InsurancePremium,
  Insured,
  RuleMatchInput,
  UpsertBudgetPayload,
  UpsertPolicyPayload,
  UpsertRulePayload,
  UpsertSubjectPayload,
  BillSummary,
  FxSyncResult,
  ChartTrend,
  PaginatedResp,
  RetirementPlan,
  RetirementSimulation,
  UpsertAccountPayload,
  UpsertItemPayload,
  UpsertLedgerPayload,
  UpsertRetirementPlanPayload,
  BudgetGroupView,
  BudgetGroupListResp,
  BudgetGroupPlanResp,
  CreateBudgetGroupReq,
  UpdateBudgetGroupReq,
  BudgetGroupItemReq,
  BudgetOverrideItemReq,
  CopyBudgetMonthResp,
  SpendingInsightsResp,
} from '@/types/asset'

export function getAssetOverview(scope?: string, subjectID?: number): Promise<ApiResponse<AssetOverview>> {
  return getResponse('/zzz-asset/overview', { scope, subject_id: subjectID })
}

export function listAssetSubjects(): Promise<ApiResponse<AssetSubject[]>> {
  return getResponse('/zzz-asset/subjects')
}

export function createAssetSubject(data: UpsertSubjectPayload): Promise<ApiResponse<AssetSubject>> {
  return postResponse('/zzz-asset/subjects', data)
}

export function updateAssetSubject(id: number, data: Partial<UpsertSubjectPayload>): Promise<ApiResponse<AssetSubject>> {
  return putResponse(`/zzz-asset/subjects/${id}`, data)
}

export function deleteAssetSubject(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/subjects/${id}`)
}

export function listAssetSubjectMembers(id: number): Promise<ApiResponse<AssetSubjectMember[]>> {
  return getResponse(`/zzz-asset/subjects/${id}/members`)
}

export function addAssetSubjectMember(id: number, data: { user_id: number; role?: string }): Promise<ApiResponse<AssetSubjectMember>> {
  return postResponse(`/zzz-asset/subjects/${id}/members`, data)
}

export function removeAssetSubjectMember(id: number, userID: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/subjects/${id}/members/${userID}`)
}

export function syncAssetFxRates(currencies?: string[]): Promise<ApiResponse<FxSyncResult[]>> {
  return postResponse('/zzz-asset/fx-rates/sync', { currencies })
}

export function getFxRateStatus(): Promise<ApiResponse<FxRateStatus[]>> {
  return getResponse('/zzz-asset/fx-rates/status')
}

export function listAssetJournals(params?: {
  subject_id?: number
  entry_type?: string
  from?: string
  to?: string
  page?: number
  page_size?: number
}): Promise<ApiResponse<PaginatedResp<AssetJournal>>> {
  return getResponse('/zzz-asset/journals', params)
}

export function deleteAssetJournal(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/journals/${id}`)
}

export function listAssetTrash(): Promise<ApiResponse<AssetTrashEntry[]>> {
  return getResponse('/zzz-asset/journals/trash')
}

export function restoreAssetJournal(id: number): Promise<ApiResponse<AssetJournal>> {
  return postResponse(`/zzz-asset/journals/trash/${id}/restore`)
}

export function purgeAssetTrash(): Promise<ApiResponse<{ purged: number }>> {
  return postResponse('/zzz-asset/journals/trash/purge')
}

export function listAssetCategories(kind?: string): Promise<ApiResponse<AssetCategory[]>> {
  return getResponse('/zzz-asset/categories', { kind })
}

export function listAssetAccounts(params?: {
  keyword?: string
  account_type?: string
  liquidity?: string
}): Promise<ApiResponse<AssetAccount[]>> {
  return getResponse('/zzz-asset/accounts', params)
}

export function createAssetAccount(data: UpsertAccountPayload): Promise<ApiResponse<AssetAccount>> {
  return postResponse('/zzz-asset/accounts', data)
}

export function updateAssetAccount(id: number, data: Partial<UpsertAccountPayload>): Promise<ApiResponse<AssetAccount>> {
  return putResponse(`/zzz-asset/accounts/${id}`, data)
}

export function deleteAssetAccount(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/accounts/${id}`)
}

export function getAssetAccountIAValuation(id: number): Promise<ApiResponse<AssetIAValuation>> {
  return getResponse(`/zzz-asset/accounts/${id}/ia-valuation`)
}

export function getAssetReconciliation(subjectID?: number): Promise<ApiResponse<AssetReconciliation>> {
  return getResponse('/zzz-asset/reconciliation', { subject_id: subjectID })
}

export function listAssetItems(params?: {
  category_id?: number
  item_type?: string
  keyword?: string
}): Promise<ApiResponse<AssetItem[]>> {
  return getResponse('/zzz-asset/items', params)
}

export function createAssetItem(data: UpsertItemPayload): Promise<ApiResponse<AssetItem>> {
  return postResponse('/zzz-asset/items', data)
}

export function updateAssetItem(id: number, data: Partial<UpsertItemPayload>): Promise<ApiResponse<AssetItem>> {
  return putResponse(`/zzz-asset/items/${id}`, data)
}

export function createAssetItemStoredValueTxn(id: number, data: { txn_type: string; amount: number; note?: string }): Promise<ApiResponse<AssetItem>> {
  return postResponse(`/zzz-asset/items/${id}/stored-value-txn`, data)
}

export function deleteAssetItem(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/items/${id}`)
}

export function listAssetLedger(params?: {
  page?: number
  page_size?: number
  from?: string
  to?: string
  category_id?: number
  account_id?: number
  entry_type?: string
  source?: string
  keyword?: string
}): Promise<ApiResponse<PaginatedResp<AssetLedger>>> {
  return getResponse('/zzz-asset/ledger', params)
}

export function exportAssetLedger(params?: {
  from?: string
  to?: string
  category_id?: number
  account_id?: number
  entry_type?: string
  source?: string
  keyword?: string
}): Promise<Blob> {
  return request.get('/zzz-asset/ledger/export', { params, responseType: 'blob' }).then((res) => res.data)
}

export function createAssetLedger(data: UpsertLedgerPayload): Promise<ApiResponse<AssetLedger>> {
  return postResponse('/zzz-asset/ledger', data)
}

export function deleteAssetLedger(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/ledger/${id}`)
}

export function getMonthlyBill(year: number, month: number): Promise<ApiResponse<BillSummary>> {
  return getResponse('/zzz-asset/bills/monthly', { year, month })
}

export function getYearlyBill(year: number): Promise<ApiResponse<BillSummary>> {
  return getResponse('/zzz-asset/bills/yearly', { year })
}

export function getChartTrend(months = 12): Promise<ApiResponse<ChartTrend>> {
  return getResponse('/zzz-asset/charts/trend', { months })
}

export function generateSnapshot(snapDate?: string): Promise<ApiResponse<unknown>> {
  return postResponse('/zzz-asset/snapshots', { snap_date: snapDate || '' })
}

export function listRetirementPlans(): Promise<ApiResponse<RetirementPlan[]>> {
  return getResponse('/zzz-asset/retirement/plans')
}

export function createRetirementPlan(data: UpsertRetirementPlanPayload): Promise<ApiResponse<RetirementPlan>> {
  return postResponse('/zzz-asset/retirement/plans', data)
}

export function updateRetirementPlan(id: number, data: Partial<UpsertRetirementPlanPayload>): Promise<ApiResponse<RetirementPlan>> {
  return putResponse(`/zzz-asset/retirement/plans/${id}`, data)
}

export function deleteRetirementPlan(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/retirement/plans/${id}`)
}

export function simulateRetirementPlan(id: number, lifeExpectancy = 90): Promise<ApiResponse<RetirementSimulation>> {
  return postResponse(`/zzz-asset/retirement/plans/${id}/simulate`, { life_expectancy: lifeExpectancy })
}

// ---------- M1 预算 / 规则 ----------

export function listAssetBudgets(params?: { subject_id?: number; period_type?: string; period_key?: string }): Promise<ApiResponse<AssetBudget[]>> {
  return getResponse('/zzz-asset/budgets', params)
}

export function createAssetBudget(data: UpsertBudgetPayload): Promise<ApiResponse<AssetBudget>> {
  return postResponse('/zzz-asset/budgets', data)
}

export function updateAssetBudget(id: number, data: Partial<UpsertBudgetPayload>): Promise<ApiResponse<AssetBudget>> {
  return putResponse(`/zzz-asset/budgets/${id}`, data)
}

export function deleteAssetBudget(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/budgets/${id}`)
}

export function getBudgetProgress(params?: { subject_id?: number; period_type?: string; period_key?: string }): Promise<ApiResponse<BudgetProgress[]>> {
  return getResponse('/zzz-asset/budgets/progress', params)
}

export function listCategoryRules(params?: { subject_id?: number; enabled?: boolean; mode?: string }): Promise<ApiResponse<CategoryRule[]>> {
  return getResponse('/zzz-asset/rules', params)
}

export function createCategoryRule(data: UpsertRulePayload): Promise<ApiResponse<CategoryRule>> {
  return postResponse('/zzz-asset/rules', data)
}

export function updateCategoryRule(id: number, data: Partial<UpsertRulePayload>): Promise<ApiResponse<CategoryRule>> {
  return putResponse(`/zzz-asset/rules/${id}`, data)
}

export function deleteCategoryRule(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/rules/${id}`)
}

export function dryRunCategoryRules(data: RuleMatchInput): Promise<ApiResponse<CategoryRule[]>> {
  return postResponse('/zzz-asset/rules/dry-run', data)
}

// ---------- M2 提醒 ----------

export function listAssetReminders(params?: { status?: string; kind?: string; limit?: number }): Promise<ApiResponse<AssetReminder[]>> {
  return getResponse('/zzz-asset/reminders', params)
}

export function readAssetReminder(id: number): Promise<ApiResponse<void>> {
  return postResponse(`/zzz-asset/reminders/${id}/read`)
}

export function scanAssetReminders(): Promise<ApiResponse<{ created: number; skipped: number }>> {
  return postResponse('/zzz-asset/reminders/scan')
}

// ---------- M3 保险 ----------

export function listInsurancePolicies(params?: { subject_id?: number; status?: string; keyword?: string }): Promise<ApiResponse<InsurancePolicy[]>> {
  return getResponse('/zzz-asset/insurance/policies', params)
}

export function createInsurancePolicy(data: UpsertPolicyPayload): Promise<ApiResponse<InsurancePolicy>> {
  return postResponse('/zzz-asset/insurance/policies', data)
}

export function updateInsurancePolicy(id: number, data: Partial<UpsertPolicyPayload>): Promise<ApiResponse<InsurancePolicy>> {
  return putResponse(`/zzz-asset/insurance/policies/${id}`, data)
}

export function deleteInsurancePolicy(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/insurance/policies/${id}`)
}

export function listInsurancePremiums(params?: { policy_id?: number; status?: string }): Promise<ApiResponse<InsurancePremium[]>> {
  return getResponse('/zzz-asset/insurance/premiums', params)
}

export function generateInsurancePremiums(id: number, data: { count?: number; start_date?: string }): Promise<ApiResponse<InsurancePremium[]>> {
  return postResponse(`/zzz-asset/insurance/policies/${id}/premiums`, data)
}

export function payInsurancePremium(id: number, data: { account_id: number; expense_account_id?: number; paid_date?: string; note?: string }): Promise<ApiResponse<any>> {
  return postResponse(`/zzz-asset/insurance/premiums/${id}/pay`, data)
}

export function listInsured(id: number): Promise<ApiResponse<Insured[]>> {
  return getResponse(`/zzz-asset/insurance/policies/${id}/insureds`)
}

export function addInsured(id: number, data: { name: string; user_id?: number | null; relation?: string; note?: string }): Promise<ApiResponse<Insured>> {
  return postResponse(`/zzz-asset/insurance/policies/${id}/insureds`, data)
}

export function removeInsured(id: number, insuredID: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/insurance/policies/${id}/insureds/${insuredID}`)
}

// ---------- M4 年度报表 / 税务 ----------

export function getAnnualReport(params?: { year?: number; subject_id?: number }): Promise<ApiResponse<AnnualReport>> {
  return getResponse('/zzz-asset/reports/annual', params)
}

export function exportTaxCSV(params?: { year?: number; subject_id?: number }): Promise<Blob> {
  return request.get('/zzz-asset/reports/tax/export', { params, responseType: 'blob' }).then((res) => res.data)
}

export function archiveAnnualReport(data: { year: number; subject_id?: number | null }): Promise<ApiResponse<FinanceArchive>> {
  return postResponse('/zzz-asset/reports/archive', data)
}

export function listAnnualArchives(params?: { year?: number; subject_id?: number }): Promise<ApiResponse<FinanceArchive[]>> {
  return getResponse('/zzz-asset/reports/archives', params)
}

// ---------- 预算组 / 月度计划 / 支出洞察（WFO-28/29） ----------

export function listBudgetGroups(params?: { subject_id?: number; status?: string }): Promise<ApiResponse<BudgetGroupListResp>> {
  return getResponse('/zzz-asset/budget-groups', params)
}

export function createBudgetGroup(data: CreateBudgetGroupReq): Promise<ApiResponse<BudgetGroupView>> {
  return postResponse('/zzz-asset/budget-groups', data)
}

export function getBudgetGroup(id: number): Promise<ApiResponse<BudgetGroupView>> {
  return getResponse(`/zzz-asset/budget-groups/${id}`)
}

export function updateBudgetGroup(id: number, data: UpdateBudgetGroupReq): Promise<ApiResponse<BudgetGroupView>> {
  return putResponse(`/zzz-asset/budget-groups/${id}`, data)
}

export function deleteBudgetGroup(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/budget-groups/${id}`)
}

export function replaceBudgetGroupItems(id: number, items: BudgetGroupItemReq[]): Promise<ApiResponse<BudgetGroupView>> {
  return putResponse(`/zzz-asset/budget-groups/${id}/items`, { items })
}

export function getBudgetGroupPlan(id: number, periodKey: string): Promise<ApiResponse<BudgetGroupPlanResp>> {
  return getResponse(`/zzz-asset/budget-groups/${id}/plan`, { period_key: periodKey })
}

export function replaceBudgetGroupOverrides(
  id: number,
  periodKey: string,
  items: BudgetOverrideItemReq[],
): Promise<ApiResponse<BudgetGroupPlanResp>> {
  return putResponse(`/zzz-asset/budget-groups/${id}/overrides/${periodKey}`, { items })
}

export function clearBudgetGroupOverrides(id: number, periodKey: string): Promise<ApiResponse<BudgetGroupPlanResp>> {
  return deleteResponse(`/zzz-asset/budget-groups/${id}/overrides/${periodKey}`)
}

export function copyBudgetMonth(
  id: number,
  data: { from_period_key: string; to_period_key: string },
): Promise<ApiResponse<CopyBudgetMonthResp>> {
  return postResponse(`/zzz-asset/budget-groups/${id}/copy`, data)
}

export function getSpendingInsights(params?: {
  subject_id?: number
  as_of_month?: string
  months?: number
  top_n?: number
}): Promise<ApiResponse<SpendingInsightsResp>> {
  return getResponse('/zzz-asset/spending-insights', params)
}
