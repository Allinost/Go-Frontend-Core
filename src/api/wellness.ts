import { deleteResponse, getResponse, postResponse, putResponse } from './request'
import type { ApiResponse } from '@/types/api'

export interface WellnessProfile {
  id: number
  subject_id?: number | null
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

export interface WellnessProfilePayload {
  subject_id?: number | null
  name: string
  birth_year?: number | null
  gender?: string
  basic_coverage_note?: string
  note?: string
}

export interface WellnessBudgetPayload {
  profile_id?: number
  name?: string
  medical_expense_monthly: string
  long_term_care_monthly: string
  long_term_care_start_age?: number | null
  medical_inflation_rate?: number
  long_term_care_inflation_rate?: number
  as_of?: string
  data_quality?: string
  source?: string
  note?: string
}

export interface WellnessScenarioPayload {
  profile_id?: number
  name: string
  health_span_years: number
  care_duration_years: number
  enabled?: boolean
  is_default?: boolean
  note?: string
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

export interface SuggestedCashflowEvent {
  id?: number
  plan_id?: number
  event_type: string
  name: string
  direction: string
  frequency: string
  start_date: string
  end_date?: string
  amount: string
  growth_rate: number
  essential: boolean
  funding_source: string
  linked_goal_id?: number | null
  note?: string
}

export interface WellnessRetirementSuggestionResp {
  profile_id: number
  budget_id?: number
  scenario_id?: number
  as_of: string
  source: string
  data_quality: string
  start_month: string
  health_span_years?: number
  care_duration_years?: number
  suggested_events: SuggestedCashflowEvent[]
  warnings?: string[]
  note: string
}

export function listWellnessProfiles(params?: {
  page?: number
  page_size?: number
  subject_id?: number
  keyword?: string
}): Promise<ApiResponse<WellnessProfileListResp>> {
  return getResponse('/zzz-wellness/profiles', params)
}

export function getWellnessProfile(id: number): Promise<ApiResponse<WellnessProfile>> {
  return getResponse(`/zzz-wellness/profiles/${id}`)
}

export function createWellnessProfile(data: WellnessProfilePayload): Promise<ApiResponse<WellnessProfile>> {
  return postResponse('/zzz-wellness/profiles', data)
}

export function updateWellnessProfile(
  id: number,
  data: Partial<WellnessProfilePayload>,
): Promise<ApiResponse<WellnessProfile>> {
  return putResponse(`/zzz-wellness/profiles/${id}`, data)
}

export function deleteWellnessProfile(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-wellness/profiles/${id}`)
}

export function listWellnessBudgets(params?: {
  page?: number
  page_size?: number
  profile_id?: number
  subject_id?: number
}): Promise<ApiResponse<WellnessBudgetListResp>> {
  return getResponse('/zzz-wellness/budgets', params)
}

export function createWellnessBudget(data: WellnessBudgetPayload): Promise<ApiResponse<WellnessBudget>> {
  return postResponse('/zzz-wellness/budgets', data)
}

export function updateWellnessBudget(
  id: number,
  data: Partial<WellnessBudgetPayload>,
): Promise<ApiResponse<WellnessBudget>> {
  return putResponse(`/zzz-wellness/budgets/${id}`, data)
}

export function deleteWellnessBudget(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-wellness/budgets/${id}`)
}

export function listWellnessScenarios(params?: {
  page?: number
  page_size?: number
  profile_id?: number
  subject_id?: number
}): Promise<ApiResponse<WellnessScenarioListResp>> {
  return getResponse('/zzz-wellness/scenarios', params)
}

export function createWellnessScenario(data: WellnessScenarioPayload): Promise<ApiResponse<WellnessScenario>> {
  return postResponse('/zzz-wellness/scenarios', data)
}

export function updateWellnessScenario(
  id: number,
  data: Partial<WellnessScenarioPayload>,
): Promise<ApiResponse<WellnessScenario>> {
  return putResponse(`/zzz-wellness/scenarios/${id}`, data)
}

export function deleteWellnessScenario(id: number): Promise<ApiResponse<void>> {
  return deleteResponse(`/zzz-wellness/scenarios/${id}`)
}

export function getWellnessRetirementSuggestions(
  profileId: number,
  startMonth?: string,
): Promise<ApiResponse<WellnessRetirementSuggestionResp>> {
  return getResponse(`/zzz-wellness/profiles/${profileId}/retirement-suggestions`, {
    start_month: startMonth,
  })
}
