import { request } from './http'
import type { JobAccepted, LogPullBatchRequest, LogPullRequest } from './types'

/** 单组拉取（异步） */
export function pull(data: LogPullRequest) {
  return request<JobAccepted>({ url: '/api/LogPull/Pull', method: 'post', data })
}

/** 批量拉取（异步） */
export function batchPull(data: LogPullBatchRequest) {
  return request<JobAccepted>({ url: '/api/LogPull/BatchPull', method: 'post', data })
}