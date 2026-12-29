import { request } from './http'
import type { JobAccepted, LogPipelineRequest } from './types'

/** 一键流水线：拉取 → 搜索 → CSV →（可选）分析报告（异步） */
export function run(data: LogPipelineRequest) {
  return request<JobAccepted>({ url: '/api/LogPipeline/Run', method: 'post', data })
}