import { getResponse, putResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type { ProviderHealth, ResolvedRate } from '@/types/marketdata'

export function listFxProviders(): Promise<ApiResponse<ProviderHealth[]>> {
  return getResponse('/zzz-asset/fx-rates/providers')
}

export function updateFxProvider(
  name: string,
  data: { enabled?: boolean; priority?: number },
): Promise<ApiResponse<ProviderHealth[]>> {
  return putResponse(`/zzz-asset/fx-rates/providers/${encodeURIComponent(name)}`, data)
}

export function listQuoteProviders(): Promise<ApiResponse<ProviderHealth[]>> {
  return getResponse('/zzz-ia/quotes/providers')
}

export function resolveFxRate(params: {
  base: string
  quote: string
  date?: string
  max_stale_days?: number
}): Promise<ApiResponse<ResolvedRate>> {
  return getResponse('/zzz-asset/fx-rates/resolve', params)
}
