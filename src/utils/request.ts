import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import type { ResultModel } from '@/api/types'
import { getToken, removeToken } from './auth'

/** CoreFrame ResultModel 成功码（字符串） */
const SUCCESS_CODE = '100000'
/** 登录失效业务码：仅 mock 场景以 HTTP 200 返回，真实后端一律 HTTP 401 */
const UNAUTHORIZED_CODE = '401'

/**
 * 统一 axios 封装：
 * - 请求拦截：自动附加 Bearer token
 * - 响应拦截：校验 ResultModel.resultCode，成功（'100000'）后把 data 交给调用方
 * - 401 统一处理：HTTP 401 或 resultCode='401' → 清 token + 整页跳转登录（避免 request→router 循环依赖）
 */
const service = axios.create({
  baseURL: import.meta.env.VITE_APP_BASE_API,
  timeout: 10000,
})

service.interceptors.request.use((config) => {
  const token = getToken()
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function handleUnauthorized(message: string) {
  ElMessage.error(message || '登录已过期，请重新登录')
  removeToken()
  // 整页跳转，彻底清空内存中的路由/状态，避免半残状态
  window.location.href = '/login'
}

service.interceptors.response.use(
  (response) => {
    const res = response.data as ResultModel<unknown>
    if (res.resultCode === SUCCESS_CODE) {
      return res.data as never
    }
    // HTTP 200 但业务码 401（mock 或个别网关场景）
    if (res.resultCode === UNAUTHORIZED_CODE) {
      handleUnauthorized(res.resultMsg)
      return Promise.reject(new Error(res.resultMsg))
    }
    ElMessage.error(res.resultMsg || '请求失败')
    return Promise.reject(new Error(res.resultMsg || 'Error'))
  },
  (error) => {
    const body = error.response?.data as Partial<ResultModel> | undefined
    if (error.response?.status === 401) {
      handleUnauthorized(body?.resultMsg || '')
    } else {
      const msg = body?.resultMsg || error.message || '网络异常'
      ElMessage.error(msg)
    }
    return Promise.reject(error)
  },
)

/** 泛型请求：resolve 值即后端 data 字段 */
export function request<T>(config: AxiosRequestConfig): Promise<T> {
  return service.request(config) as unknown as Promise<T>
}

export default service
