import { getResponse } from './request'
import type { ApiResponse } from '@/types/api'

export interface WellnessProfile {
  id: number
  subject_id?: number
  owner_user_id: number
  name: string
  birth_year?: number
  gender: string
  basic_coverage_note?: string
  note?: string
  created_at: string
  updated_at: string
}

export interface WellnessBudget {
  id: number
  profile_id: number
  name: string
  medical_expense_monthly: string
  long_term_care_monthly: string
  long_term_care_start_age?: number
  medical_inflation_rate: number
  long_term_care_inflation_rate: number
  as_of: string
  data_quality: string
  source: string
  note?: string
  created_at: string
  updated_at: string
}

export interface WellnessScenario {
  id: number
  profile_id: number
  name: string
  health_span_years: number
  care_duration_years: number
  enabled: boolean
  is_default: boolean
  note?: string
  created_at: string
  updated_at: string
}

export interface WellnessProfileListResp {
  items: WellnessProfile[]
  total: number
  page: number
  page_size: number
  has_more: boolean
}

export interface WellnessBudgetListResp {
  items: WellnessBudget[]
  total: number
  page: number
  page_size: number
  has_more: boolean
}

export interface WellnessScenarioListResp {
  items: WellnessScenario[]
  total: number
  page: number
  page_size: number
  has_more: boolean
}

export function listWellnessProfiles(params?: {
  page?: number
  page_size?: number
  subject_id?: number
  keyword?: string
}): Promise<ApiResponse<WellnessProfileListResp>> {
  return getResponse('/zzz-wellness/profiles', params)
}

export function listWellnessBudgets(params?: {
  page?: number
  page_size?: number
  profile_id?: number
  subject_id?: number
}): Promise<ApiResponse<WellnessBudgetListResp>> {
  return getResponse('/zzz-wellness/budgets', params)
}

export function listWellnessScenarios(params?: {
  page?: number
  page_size?: number
  profile_id?: number
  subject_id?: number
}): Promise<ApiResponse<WellnessScenarioListResp>> {
  return getResponse('/zzz-wellness/scenarios', params)
}
