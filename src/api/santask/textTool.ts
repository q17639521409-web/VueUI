import { request } from './http'
import type { TextDecodeRequest, TextDecodeResult } from './types'

/** HTML 实体循环解码，可选去除标签（同步） */
export function htmlDecode(data: TextDecodeRequest) {
  return request<TextDecodeResult>({ url: '/api/TextTool/HtmlDecode', method: 'post', data })
}