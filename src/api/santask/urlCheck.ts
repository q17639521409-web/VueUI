import { request } from './http'
import type { JobAccepted, UrlCheckRequest } from './types'

/** URL 批量检测 - 手动录入 JSON（异步） */
export function check(data: UrlCheckRequest) {
  return request<JobAccepted>({ url: '/api/UrlCheck/Check', method: 'post', data })
}

/** URL 批量检测 - Excel 上传（multipart/form-data） */
export function checkExcel(form: FormData) {
  return request<JobAccepted>({ url: '/api/UrlCheck/CheckExcel', method: 'post', data: form })
}