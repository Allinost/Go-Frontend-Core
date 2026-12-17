export interface FinanceHealthSummary {
  critical: number
  error: number
  warning: number
  info: number
  total: number
  open: number
  dismissed: number
}

export interface FinanceHealthSnapshot {
  available: boolean
  categories?: string[]
  summary: FinanceHealthSummary
}

export interface SchedulerSnapshot {
  tasks_active: number
  tasks_paused: number
  logs_success_24h: number
  logs_failed_24h: number
  logs_timeout_24h: number
  logs_running: number
}

export interface FailedBackupJob {
  id: number
  type: string
  error: string
  finished_at?: string
}

export interface BackupSnapshot {
  pending: number
  running: number
  success: number
  failed: number
  recent_failed: FailedBackupJob[]
}

export interface ImportReviewSnapshot {
  needs_review_rows: number
  batches: number
}

export interface AlertSnapshot {
  tracked_keys: number
  sent_24h: number
  last_sent_at?: string
}

export interface ObservabilitySnapshot {
  generated_at: string
  status: string
  finance_health: FinanceHealthSnapshot
  scheduler: SchedulerSnapshot
  backups: BackupSnapshot
  import_review: ImportReviewSnapshot
  alerts: AlertSnapshot
  warnings?: string[]
}

export interface ObservabilityAlertState {
  id: number
  alert_key: string
  data_hash: string
  severity: string
  title: string
  message: string
  webhook_sent: boolean
  attempts: number
  last_error?: string
  last_sent_at?: string
  created_at: string
  updated_at: string
}

export interface ObservabilityAlertListResp {
  items: ObservabilityAlertState[]
}

export interface AlertScanResult {
  scanned: number
  alerts_sent: number
  skipped: number
  failed: number
  no_webhook_target: boolean
  errors?: string[]
}
