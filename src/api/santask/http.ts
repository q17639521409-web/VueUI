import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import type { ResultModel } from './types'
import { SANTASK_OK } from './types'

/**
 * SanTask 工具服务专用 axios 实例（与主后端 /api 的 {code,message,data} 契约不同）：
 * - 响应包 ResultModel：{ resultCode, resultMsg, data }，成功码为字符串 '100000'
 * - 成功时剥离外壳直接返回 data
 * - 失败（含 Forward 的 HTTP 400/502/504）统一抛 Error 并提示 resultMsg
 */
const service = axios.create({
  baseURL: import.meta.env.VITE_APP_SANTASK_BASE || '/santask-api',
  timeout: 30000,
})

function fail(message: string): Promise<never> {
  ElMessage.error(message)
  return Promise.reject(new Error(message))
}

service.interceptors.response.use(
  (response) => {
    const body = response.data as ResultModel<unknown>
    if (body && body.resultCode === SANTASK_OK) {
      return body.data as never
    }
    return fail(body?.resultMsg || 'SanTask 请求失败')
  },
  (error) => {
    const data = error.response?.data as ResultModel<unknown> | undefined
    if (data && typeof data.resultCode === 'string' && data.resultCode !== SANTASK_OK) {
      return fail(data.resultMsg || `请求失败（HTTP ${error.response.status}）`)
    }
    return fail(error.message || '网络异常')
  },
)

/** 泛型请求：resolve 值即后端 data 字段 */
export function request<T>(config: AxiosRequestConfig): Promise<T> {
  return service.request(config) as unknown as Promise<T>
}

export default service