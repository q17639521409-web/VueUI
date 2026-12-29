/**
 * SanTask 后端接口类型（来源：sanTask/docs/API接口文档-前端对接.md）
 * 响应包为 ResultModel：resultCode === '100000' 为成功，字段 camelCase
 */
export interface ResultModel<T = unknown> {
  resultCode: string
  resultMsg: string | null
  data: T | null
  methodName?: string | null
}

export const SANTASK_OK = '100000'

// ---------- 通用任务模型 ----------
export interface JobAccepted {
  jobId: string
}

export type JobStatus = 'Running' | 'Succeeded' | 'Failed'

export interface JobSnapshot<R = unknown> {
  id: string
  /** 如 "LogPull.Pull" / "LogPipeline.Run" */
  type: string
  status: JobStatus
  createdAt: string
  finishedAt: string | null
  result: R | null
  error: string | null
  /** 可下载产物文件名 */
  files: string[]
  /** 最近 50 条进度日志 */
  progress: string[]
}

export interface JobSummary {
  id: string
  type: string
  status: JobStatus
  createdAt: string
  finishedAt: string | null
  error: string | null
  fileCount: number
}

// ---------- LogPull ----------
export interface LogPullRequest {
  host: string
  date: string
  subFolder?: string
  remoteRoot?: string
  pullExtensions?: string[]
  recursive?: boolean
  incremental?: boolean
  maxDegreeOfParallelism?: number
  enableConsoleLog?: boolean
}

export interface LogPullBatchRequest extends Omit<LogPullRequest, 'host' | 'date'> {
  hosts: string[]
  startDate: string
  endDate: string
}

export interface PullResult {
  remoteFolder: string
  localFolder: string
  totalFiles: number
  copiedFiles: number
  skippedFiles: number
  failedFiles: number
  copiedBytes: number
  elapsed: string
}

export interface BatchPullResult {
  pulls: PullResult[]
  missingFolders: string[]
  totalFiles: number
  copiedFiles: number
  skippedFiles: number
  failedFiles: number
  copiedBytes: number
  elapsed: string
}

// ---------- LogSearch ----------
export interface LogSearchRequest {
  searchPaths?: string[]
  pullJobId?: string
  searchText: string
  ignoreCase?: boolean
  useRegex?: boolean
  scanZipFiles?: boolean
  includeNoExtension?: boolean
  includeNumericExtensions?: boolean
  scanAllUnknownAsText?: boolean
  fileExtensions?: string[]
  zipExtensions?: string[]
  enableConsoleLog?: boolean
}

export interface FolderStat {
  folderPath: string
  matchCount: number
  fileCount: number
}

export interface LogSearchJobResult {
  totalMatchCount: number
  totalFileScanned: number
  totalZipScanned: number
  elapsedSeconds: number
  folderStats: FolderStat[]
  searchPaths: string[]
  csvFile: string
}

// ---------- LogPipeline ----------
export interface LogPipelineRequest {
  pull: LogPullBatchRequest
  search: Omit<LogSearchRequest, 'searchPaths' | 'pullJobId'>
  analyze?: boolean
}

export interface LogPipelineJobResult {
  pull: BatchPullResult
  search: LogSearchJobResult
  csvFile: string
  analysisFile: string | null
  analysisSkipped: boolean
  analysisError: string | null
  analysisExitCode: number | null
  analysisOutput: string | null
}

// ---------- OracleProbe ----------
export interface OracleProbeRequest {
  connectionString: string
  tables: string[]
  schema?: string
  keywords?: string[]
  maxColumns?: number
  maxAttemptsPerTable?: number
  threadCount?: number
  sleepMsBetweenSql?: number
  sampleSize?: number
  enableConsoleLog?: boolean
}

export interface OracleProbeTableResult {
  table: string
  result: string | null
  history: string
  error: string | null
}

export interface OracleProbeJobResult {
  tableCount: number
  tables: OracleProbeTableResult[]
  resultFile: string
}

// ---------- UrlCheck ----------
export interface UrlCheckItem {
  name: string
  url: string
}

export interface UrlCheckRequest {
  items: UrlCheckItem[]
  timeoutSeconds?: number
  maxParallel?: number
  retryCount?: number
  retryDelayMs?: number
  treatRedirectAsOk?: boolean
  ignoreCertificateErrors?: boolean
}

export interface UrlCheckResultItem extends UrlCheckItem {
  status: 'OK' | 'FAIL'
  code: string
  message: string
  checkedAt: string
}

export interface UrlCheckSummary {
  total: number
  ok: number
  fail: number
  outputFile: string
  items: UrlCheckResultItem[]
}

// ---------- LogSplit ----------
export interface LogSplitRequest {
  logText: string
  fileName?: string
}

export interface LogSplitResult {
  recordCount: number
  skipped: number
  sql: string
  sqlFile: string
}

// ---------- SqliteImport ----------
export interface SqliteAffected {
  affected: number
  dbFile: string
}

export interface SqliteInsertRequest {
  dbFile: string
  table: string
  columns: string[]
  rows: (string | number | boolean | null)[][]
  rowsPerStatement?: number
}

export interface SqliteScalarResult {
  value: string | number | boolean | null
}

// ---------- Forward ----------
export interface ForwardRequest {
  url: string
  method?: string
  headers?: Record<string, string>
  body?: string
  contentType?: string
}

export interface ForwardResponse {
  statusCode: number
  responseHeaders: Record<string, string>
  content: string
}

// ---------- TextTool ----------
export interface TextDecodeRequest {
  text: string
  stripTags?: boolean
}

export interface TextDecodeResult {
  decoded: string
}