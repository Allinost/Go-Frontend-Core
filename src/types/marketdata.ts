export interface ProviderHealth {
  name: string
  kind: string
  priority: number
  enabled: boolean
  circuit_state: string
  failure_threshold: number
  consecutive_failures: number
  successes: number
  failures: number
  last_error?: string
  last_error_at?: string
  last_success_at?: string
  open_until?: string
  cooldown_seconds: number
}

export interface ResolvedRate {
  base_currency: string
  quote_currency: string
  requested_base: string
  requested_quote: string
  rate: number
  rate_date: string
  source: string
  derivation: string
  path: string[]
  stale: boolean
  age_days: number
  max_stale_days: number
  warnings: string[]
}
