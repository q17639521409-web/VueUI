import { request } from './http'
import type { JobAccepted, OracleProbeRequest } from './types'

/** Oracle 唯一索引探测（异步） */
export function run(data: OracleProbeRequest) {
  return request<JobAccepted>({ url: '/api/OracleProbe/Run', method: 'post', data })
}