import request, { getResponse, postResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type {
  ObservabilitySnapshot,
  ObservabilityAlertListResp,
  AlertScanResult,
} from '@/types/observability'

export function getObservabilityStatus(): Promise<ApiResponse<ObservabilitySnapshot>> {
  return getResponse('/ops/observability/status')
}

export function listObservabilityAlerts(limit = 50): Promise<ApiResponse<ObservabilityAlertListResp>> {
  return getResponse('/ops/observability/alerts', { limit })
}

export function scanObservabilityAlerts(): Promise<ApiResponse<AlertScanResult>> {
  return postResponse('/ops/observability/alerts/scan')
}

export async function getObservabilityMetrics(): Promise<string> {
  // 指标端点返回 Prometheus 文本而非 JSON envelope，通过 blob 绕过 JSON 响应拦截器。
  const res = await request.get('/ops/observability/metrics', { responseType: 'blob' })
  const data = res.data as Blob
  return typeof data?.text === 'function' ? data.text() : String(data ?? '')
}
