import type { MetricResult } from '@/types/wealth'

export interface RebalanceProfile {
  id: number
  subject_id?: number | null
  owner_user_id: number
  name: string
  currency: string
  drift_threshold_percent: number
  status: string
  note?: string
  created_by?: string
  updated_by?: string
  created_at: string
  updated_at: string
}

export interface RebalanceTarget {
  id?: number
  profile_id?: number
  asset_class: string
  target_percent: number
  tolerance_percent: number
  created_at?: string
  updated_at?: string
}

export interface RebalanceProfileView extends RebalanceProfile {
  targets: RebalanceTarget[]
}

export interface RebalanceProfileListResp {
  items: RebalanceProfileView[]
  has_more: boolean
  total: number
  page: number
  page_size: number
}

export interface CreateProfileReq {
  subject_id?: number | null
  name: string
  currency?: string
  drift_threshold_percent?: number
  status?: string
  note?: string
}

export interface UpdateProfileReq {
  subject_id?: number | null
  name?: string
  currency?: string
  drift_threshold_percent?: number
  status?: string
  note?: string
}

export interface TargetItem {
  asset_class: string
  target_percent: number
  tolerance_percent: number
}

export interface TargetListResp {
  items: RebalanceTarget[]
}

export interface WorksheetRow {
  asset_class: string
  current_value_cny: number
  current_percent: number
  target_percent: number
  deviation_percent: number
  tolerance_percent: number
  breach: boolean
  difference_value_cny: number
  action: string
  trade_amount_cny: number
}

export interface WorksheetResp {
  profile_id: number
  profile_name: string
  as_of: string
  currency: string
  drift_threshold_percent: number
  total_value_cny: number
  rows: WorksheetRow[]
  metrics?: Record<string, MetricResult>
  data_quality?: string
  warnings?: string[]
  method?: string
}

export interface RebalanceDraft {
  id: number
  profile_id: number
  owner_user_id: number
  name: string
  as_of: string
  payload: any
  created_by?: string
  created_at: string
}

export interface DraftListResp {
  items: RebalanceDraft[]
}

export interface CreateDraftReq {
  name: string
  as_of?: string
}
