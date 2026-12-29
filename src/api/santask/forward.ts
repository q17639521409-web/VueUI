import { request } from './http'
import type { ForwardRequest, ForwardResponse } from './types'

/** HTTP 转发（同步）。400/502/504 由 http 拦截器统一转成 Error 并提示 */
export function send(data: ForwardRequest) {
  return request<ForwardResponse>({ url: '/api/Forward/Send', method: 'post', data })
}

/** GET 快捷转发 */
export function get(url: string) {
  return request<ForwardResponse>({ url: '/api/Forward/Get', method: 'get', params: { url } })
}