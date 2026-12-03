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

export function getAssetReconciliation(): Promise<ApiResponse<AssetReconciliation>> {
  return getResponse('/zzz-asset/reconciliation')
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
