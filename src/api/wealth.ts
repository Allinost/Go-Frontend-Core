import { getResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type { WealthOverview } from '@/types/wealth'

export function getWealthOverview(params?: { subject_id?: number }): Promise<ApiResponse<WealthOverview>> {
  return getResponse('/zzz-asset/wealth/overview', params)
}
