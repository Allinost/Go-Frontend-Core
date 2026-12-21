import request, { getResponse, postResponse, putResponse, deleteResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type {
  GoalListResp,
  GoalView,
  GoalSharesResp,
  GoalProjection,
  CreateGoalReq,
  UpdateGoalReq,
  ReplaceSharesReq,
} from '@/types/goals'

export function listGoals(params?: {
  page?: number
  page_size?: number
  subject_id?: number
  status?: string
  keyword?: string
}): Promise<ApiResponse<GoalListResp>> {
  return getResponse('/zzz-asset/goals', params)
}

export function createGoal(data: CreateGoalReq): Promise<ApiResponse<GoalView>> {
  return postResponse('/zzz-asset/goals', data)
}

export function getGoal(id: number): Promise<ApiResponse<GoalView>> {
  return getResponse(`/zzz-asset/goals/${id}`)
}

export function updateGoal(id: number, data: UpdateGoalReq): Promise<ApiResponse<GoalView>> {
  return putResponse(`/zzz-asset/goals/${id}`, data)
}

export function deleteGoal(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-asset/goals/${id}`)
}

export function listGoalShares(id: number): Promise<ApiResponse<GoalSharesResp>> {
  return getResponse(`/zzz-asset/goals/${id}/shares`)
}

export function replaceGoalShares(id: number, data: ReplaceSharesReq): Promise<ApiResponse<GoalView>> {
  return putResponse(`/zzz-asset/goals/${id}/shares`, data)
}

export function getGoalProjection(
  id: number,
  params?: { as_of?: string; months?: number },
): Promise<ApiResponse<GoalProjection>> {
  return getResponse(`/zzz-asset/goals/${id}/projection`, params)
}

export function exportGoalProjectionCsv(
  id: number,
  params?: { as_of?: string; months?: number },
): Promise<Blob> {
  return request
    .get(`/zzz-asset/goals/${id}/export.csv`, { params, responseType: 'blob' })
    .then((res) => res.data)
}
