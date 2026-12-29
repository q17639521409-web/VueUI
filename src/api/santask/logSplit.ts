import { request } from './http'
import type { LogSplitRequest, LogSplitResult } from './types'

/** 日志文本提取 Success 记录生成 SQL（同步） */
export function split(data: LogSplitRequest) {
  return request<LogSplitResult>({ url: '/api/LogSplit/Split', method: 'post', data })
}

/** 上传日志文件提取生成 SQL（同步，multipart 字段 file） */
export function splitFile(form: FormData) {
  return request<LogSplitResult>({ url: '/api/LogSplit/SplitFile', method: 'post', data: form })
}