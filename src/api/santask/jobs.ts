import { request } from './http'
import type { JobAccepted, JobSnapshot, JobSummary } from './types'

/** 任务快照（状态 + 进度 + 结果 + 产物列表） */
export function getJobStatus<R = unknown>(id: string) {
  return request<JobSnapshot<R>>({ url: '/api/Jobs/Status', method: 'get', params: { id } })
}

/** 最近 200 个任务（倒序，不含进度与结果明细） */
export function listJobs() {
  return request<JobSummary[]>({ url: '/api/Jobs/List', method: 'get' })
}

const base = import.meta.env.VITE_APP_SANTASK_BASE || '/santask-api'

/** 产物下载地址（name 必须来自 snapshot.files） */
export function buildDownloadUrl(jobId: string, name: string) {
  return `${base}/api/Jobs/Download?jobId=${encodeURIComponent(jobId)}&name=${encodeURIComponent(name)}`
}

/** 直接打开下载（浏览器会走附件下载） */
export function downloadJobFile(jobId: string, name: string) {
  window.open(buildDownloadUrl(jobId, name), '_blank')
}