import request, { getResponse, postResponse, putResponse, deleteResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type {
  RetirementPlan,
  RetirementPlanDetail,
  RetirementCreatePlanReq,
  RetirementStage,
  RetirementBenefit,
  RetirementCashflowEvent,
  RetirementAssetLink,
  RetirementLiability,
  RetirementScenario,
  RetirementSimulationResult,
  RetirementBaselineResp,
  RetirementRunView,
  RetirementSimulateReq,
  RetirementCompareReq,
} from '@/types/retirement'

const BASE = '/zzz-asset/retirement'

export function listRetirementPlans(params?: { subject_id?: number; status?: string }): Promise<ApiResponse<RetirementPlan[]>> {
  return getResponse(`${BASE}/plans`, params)
}

export function createRetirementPlan(data: RetirementCreatePlanReq): Promise<ApiResponse<RetirementPlanDetail>> {
  return postResponse(`${BASE}/plans`, data)
}

export function getRetirementPlan(id: number): Promise<ApiResponse<RetirementPlanDetail>> {
  return getResponse(`${BASE}/plans/${id}`)
}

export function updateRetirementPlan(id: number, data: Partial<RetirementCreatePlanReq>): Promise<ApiResponse<RetirementPlanDetail>> {
  return putResponse(`${BASE}/plans/${id}`, data)
}

export function deleteRetirementPlan(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`${BASE}/plans/${id}`)
}

export function replaceRetirementStages(id: number, items: RetirementStage[]): Promise<ApiResponse<RetirementPlanDetail>> {
  return putResponse(`${BASE}/plans/${id}/stages`, { items })
}
export function replaceRetirementBenefits(id: number, items: RetirementBenefit[]): Promise<ApiResponse<RetirementPlanDetail>> {
  return putResponse(`${BASE}/plans/${id}/benefits`, { items })
}
export function replaceRetirementEvents(id: number, items: RetirementCashflowEvent[]): Promise<ApiResponse<RetirementPlanDetail>> {
  return putResponse(`${BASE}/plans/${id}/events`, { items })
}
export function replaceRetirementAssetLinks(id: number, items: RetirementAssetLink[]): Promise<ApiResponse<RetirementPlanDetail>> {
  return putResponse(`${BASE}/plans/${id}/asset-links`, { items })
}
export function replaceRetirementLiabilities(id: number, items: RetirementLiability[]): Promise<ApiResponse<RetirementPlanDetail>> {
  return putResponse(`${BASE}/plans/${id}/liabilities`, { items })
}
export function replaceRetirementScenarios(id: number, items: RetirementScenario[]): Promise<ApiResponse<RetirementPlanDetail>> {
  return putResponse(`${BASE}/plans/${id}/scenarios`, { items })
}

export function deriveRetirementBaseline(id: number, months = 12): Promise<ApiResponse<RetirementBaselineResp>> {
  return postResponse(`${BASE}/plans/${id}/derive-baseline?months=${months}`, {})
}

export function simulateRetirementPlan(id: number, req: RetirementSimulateReq): Promise<ApiResponse<RetirementSimulationResult | { result: RetirementSimulationResult; saved_run: RetirementRunView }>> {
  return postResponse(`${BASE}/plans/${id}/simulate`, req)
}

export function compareRetirementPlans(id: number, req: RetirementCompareReq = {}): Promise<ApiResponse<RetirementSimulationResult>> {
  return postResponse(`${BASE}/plans/${id}/compare`, req)
}

export function listRetirementRuns(id: number, limit = 20): Promise<ApiResponse<RetirementRunView[]>> {
  return getResponse(`${BASE}/plans/${id}/runs`, { limit })
}

export function getRetirementRun(id: number, runId: number): Promise<ApiResponse<RetirementRunView>> {
  return getResponse(`${BASE}/plans/${id}/runs/${runId}`)
}

export function exportRetirementCsv(id: number): Promise<Blob> {
  return request.get(`${BASE}/plans/${id}/export.csv`, { responseType: 'blob' }).then((res) => res.data)
}

export function exportRetirementJson(id: number): Promise<ApiResponse<any>> {
  return getResponse(`${BASE}/plans/${id}/export.json`)
}
