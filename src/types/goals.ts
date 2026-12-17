export interface Goal {
  id: number
  subject_id?: number | null
  owner_user_id: number
  name: string
  description?: string
  goal_type: string
  target_amount: number
  target_date: string
  currency: string
  monthly_contribution: number
  conservative_return: number
  base_return: number
  optimistic_return: number
  status: string
  note?: string
  created_by?: string
  updated_by?: string
  created_at: string
  updated_at: string
}

export interface GoalAccountShare {
  id?: number
  goal_id: number
  account_kind: string
  account_id: string
  share_percent: number
  account_name?: string
  account_currency?: string
}

export interface GoalShareValue {
  account_kind: string
  account_id: string
  account_name: string
  currency: string
  account_value_cny: number
  share_percent: number
  allocated_value: number
  missing_rate?: boolean
  warning?: string
}

export interface GoalView extends Goal {
  shares: GoalAccountShare[]
  share_breakdown: GoalShareValue[]
  current_value: number
  progress_percent: number
  remaining_amount: number
  months_remaining: number
  warnings?: string[]
}

export interface GoalSharesResp {
  items: GoalAccountShare[]
  breakdown: GoalShareValue[]
  current_value: number
  warnings?: string[]
}

export interface GoalSummary {
  goals: number
  active: number
  achieved: number
  total_target_amount: number
  total_current_value: number
  overall_progress_percent: number
}

export interface GoalListResp {
  items: GoalView[]
  has_more: boolean
  total: number
  page: number
  page_size: number
  summary: GoalSummary
}

export interface CreateGoalReq {
  subject_id?: number | null
  name: string
  description?: string
  goal_type?: string
  target_amount: number
  target_date: string
  currency?: string
  monthly_contribution?: number
  conservative_return?: number
  base_return?: number
  optimistic_return?: number
  status?: string
  note?: string
}

export interface UpdateGoalReq {
  subject_id?: number | null
  name?: string
  description?: string
  goal_type?: string
  target_amount?: number
  target_date?: string
  currency?: string
  monthly_contribution?: number
  conservative_return?: number
  base_return?: number
  optimistic_return?: number
  status?: string
  note?: string
}

export interface GoalShareItem {
  account_kind: string
  account_id: string
  share_percent: number
}

export interface ReplaceSharesReq {
  items: GoalShareItem[]
}

export interface ProjectionScenario {
  name: string
  annual_return: number
  monthly_rate: number
  future_value: number
  gap: number
  on_track: boolean
  target_reached_date?: string
}

export interface ProjectionMilestone {
  percent: number
  label: string
  target_value: number
  achieved: boolean
  projected_date?: string
  months_from_now?: number
}

export interface ProjectionPoint {
  month: number
  date: string
  conservative: number
  base: number
  optimistic: number
}

export interface GoalProjection {
  goal_id: number
  as_of: string
  current_value: number
  target_amount: number
  progress_percent: number
  months_remaining: number
  horizon_months: number
  required_monthly_contribution: number
  scenarios: ProjectionScenario[]
  milestones: ProjectionMilestone[]
  curve: ProjectionPoint[]
  warnings?: string[]
}
