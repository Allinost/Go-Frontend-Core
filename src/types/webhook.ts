export interface WebhookConfig {
  _id: string
  name: string
  type: 'feishu' | 'dingtalk' | 'wecom' | 'github' | 'generic'
  url: string
  status: 'active' | 'paused' | 'disabled'
  tags?: string[]
  description?: string
  source: string
  app?: string
  signing_key?: string
  access_token?: string
  auth_type?: 'basic' | 'bearer' | 'header' | ''
  auth_value?: string
  custom_headers?: Record<string, string>
  whitelist_keywords?: string[]
  whitelist_mode?: 'any' | 'all'
  max_per_minute: number
  max_per_hour: number
  dedup_window: number
  max_retries?: number
  retry_interval?: number
  timeout_ms: number
  last_sent_at?: string
  last_success_at?: string
  last_error?: string
  total_sent: number
  total_failed: number
  created_at: string
  updated_at?: string
}

export interface WebhookDeliveryLog {
  id: number
  webhook_id: string
  source: string
  title?: string
  content_hash: string
  status: 'pending' | 'success' | 'failed' | 'rate_limited' | 'deduped'
  request_body?: string
  response_code: number
  response_body?: string
  error_msg?: string
  retry_count: number
  duration_ms: number
  created_at: string
}

export interface SendReq {
  webhook_ids?: string[]
  tags?: string[]
  source: string
  title: string
  content: string
  msg_type: 'text' | 'markdown' | 'card' | 'interactive'
  data?: Record<string, unknown>
}

export interface WebhookResult {
  webhook_id: string
  webhook_name: string
  status: 'success' | 'failed' | 'rate_limited' | 'deduped'
  error?: string
  duration_ms: number
}

export interface SendResult {
  success: number
  failed: number
  results: WebhookResult[]
}

export interface StatsResp {
  total_configs: number
  active_configs: number
  total_sent_today: number
  success_today: number
  failed_today: number
  rate_limited_today: number
  by_type: Record<string, number>
  by_source: Record<string, number>
}

export interface ConfigStatsResp {
  total_sent: number
  total_failed: number
  last_sent_at?: string
  last_success_at?: string
  last_error?: string
}

export interface PaginatedResp<T> {
  items: T[]
  has_more: boolean
  total: number
}
