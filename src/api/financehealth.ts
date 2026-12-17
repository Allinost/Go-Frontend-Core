import { getResponse, postResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type { CheckResponse, Dismissal, FixResult } from '@/types/financehealth'

export function getFinanceHealthFindings(category?: string): Promise<ApiResponse<CheckResponse>> {
  return getResponse('/financehealth/findings', category ? { category } : undefined)
}

export function runFinanceHealthChecks(category?: string): Promise<ApiResponse<CheckResponse>> {
  return postResponse('/financehealth/run', category ? { category } : {})
}

export function listFinanceHealthDismissals(): Promise<ApiResponse<Dismissal[]>> {
  return getResponse('/financehealth/dismissals')
}

export function dismissFinanceFinding(data: { key: string; data_hash: string; note: string }): Promise<ApiResponse<Dismissal>> {
  return postResponse('/financehealth/findings/dismiss', data)
}

export function fixFinanceFinding(data: { key: string; data_hash: string; action: string }): Promise<ApiResponse<FixResult>> {
  return postResponse('/financehealth/findings/fix', data)
}
