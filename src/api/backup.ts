import { getResponse, postResponse } from './request'
import type { ApiResponse } from '@/types/api'
import type {
  BackupModuleCatalog,
  BackupJobListResp,
  BackupJob,
  BackupDryRunResp,
  BackupArtifactResp,
} from '@/types/backup'

export function listBackupModules(): Promise<ApiResponse<{ modules: BackupModuleCatalog[] }>> {
  return getResponse('/backup/modules')
}

export function createBackupExport(modules: string[], password?: string): Promise<ApiResponse<BackupJob>> {
  return postResponse('/backup/exports', { modules, ...(password ? { password } : {}) })
}

export function listBackupJobs(params?: {
  type?: string
  status?: string
  page?: number
  page_size?: number
}): Promise<ApiResponse<BackupJobListResp>> {
  return getResponse('/backup/jobs', params)
}

export function getBackupJob(id: number): Promise<ApiResponse<BackupJob>> {
  return getResponse(`/backup/jobs/${id}`)
}

export function getBackupArtifact(id: number, part: 'manifest' | 'data'): Promise<ApiResponse<BackupArtifactResp>> {
  return getResponse(`/backup/jobs/${id}/artifact`, { part })
}

export function dryRunBackupRestore(data: {
  manifest_key: string
  password?: string
}): Promise<ApiResponse<BackupDryRunResp>> {
  return postResponse('/backup/restore/dry-run', data)
}
