export interface FixAction {
  id: string
  label: string
  params?: Record<string, unknown>
}

export interface Finding {
  id: string
  key: string
  code: string
  severity: string
  category: string
  entity_type: string
  entity_id: string
  entity_name?: string
  message: string
  detail?: string
  fix_action?: FixAction
  navigate_to?: string
  data_hash: string
  dismissed: boolean
  dismissed_by?: string
  dismissed_at?: string
  dismiss_note?: string
}

export interface HealthSummary {
  critical: number
  error: number
  warning: number
  info: number
  total: number
  open: number
  dismissed: number
}

export interface CheckResponse {
  checked_at: string
  duration_ms: number
  categories: string[]
  findings: Finding[]
  summary: HealthSummary
}

export interface Dismissal {
  id: number
  finding_key: string
  data_hash: string
  code: string
  entity_type: string
  entity_id: string
  note: string
  dismissed_by: string
  created_at: string
  updated_at: string
}

export interface FixResult {
  action: string
  status: string
  message: string
  log_id: number
}
