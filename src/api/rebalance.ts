import request, { getResponse, postResponse, putResponse, deleteResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type {
  RebalanceProfileView,
  RebalanceProfileListResp,
  CreateProfileReq,
  UpdateProfileReq,
  TargetListResp,
  TargetItem,
  WorksheetResp,
  CreateDraftReq,
  RebalanceDraft,
  DraftListResp,
} from '@/types/rebalance'

export function listRebalanceProfiles(params?: {
  page?: number
  page_size?: number
  subject_id?: number
  status?: string
  keyword?: string
}): Promise<ApiResponse<RebalanceProfileListResp>> {
  return getResponse('/zzz-asset/rebalance/profiles', params)
}

export function createRebalanceProfile(data: CreateProfileReq): Promise<ApiResponse<RebalanceProfileView>> {
  return postResponse('/zzz-asset/rebalance/profiles', data)
}

export function getRebalanceProfile(id: number): Promise<ApiResponse<RebalanceProfileView>> {
  return getResponse(`/zzz-asset/rebalance/profiles/${id}`)
}

export function updateRebalanceProfile(id: number, data: UpdateProfileReq): Promise<ApiResponse<RebalanceProfileView>> {
  return putResponse(`/zzz-asset/rebalance/profiles/${id}`, data)
}

export function deleteRebalanceProfile(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/rebalance/profiles/${id}`)
}

export function listRebalanceTargets(id: number): Promise<ApiResponse<TargetListResp>> {
  return getResponse(`/zzz-asset/rebalance/profiles/${id}/targets`)
}

export function replaceRebalanceTargets(id: number, items: TargetItem[]): Promise<ApiResponse<RebalanceProfileView>> {
  return putResponse(`/zzz-asset/rebalance/profiles/${id}/targets`, { items })
}

export function getRebalanceWorksheet(id: number, params?: { as_of?: string }): Promise<ApiResponse<WorksheetResp>> {
  return getResponse(`/zzz-asset/rebalance/profiles/${id}/worksheet`, params)
}

export function exportRebalanceWorksheetCsv(id: number, params?: { as_of?: string }): Promise<Blob> {
  return request
    .get(`/zzz-asset/rebalance/profiles/${id}/worksheet.csv`, { params, responseType: 'blob' })
    .then((res) => res.data)
}

export function createRebalanceDraft(id: number, data: CreateDraftReq): Promise<ApiResponse<RebalanceDraft>> {
  return postResponse(`/zzz-asset/rebalance/profiles/${id}/drafts`, data)
}

export function listRebalanceDrafts(id: number): Promise<ApiResponse<DraftListResp>> {
  return getResponse(`/zzz-asset/rebalance/profiles/${id}/drafts`)
}

export function getRebalanceDraft(id: number): Promise<ApiResponse<RebalanceDraft>> {
  return getResponse(`/zzz-asset/rebalance/drafts/${id}`)
}

export function deleteRebalanceDraft(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/rebalance/drafts/${id}`)
}
