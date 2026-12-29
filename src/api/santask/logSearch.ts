import { request } from './http'
import type { JobAccepted, LogSearchRequest } from './types'

/** 本地日志搜索（异步） */
export function search(data: LogSearchRequest) {
  return request<JobAccepted>({ url: '/api/LogSearch/Search', method: 'post', data })
}