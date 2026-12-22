export interface BackupModuleCatalog {
  name: string
  tables: string[]
}

export interface BackupJob {
  id: number
  type: string
  status: string
  modules: string[]
  tables: string[]
  source_key?: string
  manifest_key?: string
  data_key?: string
  encrypted: boolean
  checksum?: string
  total_tables: number
  total_rows: number
  total_size: number
  error?: string
  report?: any
  created_by: string
  created_at: string
  started_at?: string
  finished_at?: string
}

export interface BackupJobListResp {
  items: BackupJob[]
  has_more: boolean
  total: number
  page: number
  page_size: number
}

export interface ColumnDiff {
  table: string
  missing_in_target?: string[]
  extra_in_target?: string[]
}

export interface RestoreDryRunReport {
  manifest_key: string
  data_key: string
  backup_created_at: string
  backup_migration_version: number
  target_migration_version: number
  migration_compatible: boolean
  checksum_verified: boolean
  signature_verified: boolean
  archive_size: number
  archive_sha256: string
  total_tables: number
  total_rows: number
  modules: string[]
  ok: boolean
  missing_tables?: string[]
  column_diffs?: ColumnDiff[]
  warnings?: string[]
  issues?: string[]
  verified_at: string
}

export interface BackupDryRunResp {
  job: BackupJob
  report: RestoreDryRunReport
}

export interface BackupArtifactResp {
  url: string
  key: string
  expire_seconds: number
}
