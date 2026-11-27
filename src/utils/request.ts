import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import type { ApiResponse } from '@/api/types'
import { getToken, removeToken } from './auth'

/**
 * 统一 axios 封装：
 * - 请求拦截：自动附加 Bearer token
 * - 响应拦截：剥离 { code, message, data } 外壳，调用方直接拿业务数据
 * - 401 统一处理：清 token + 整页跳转登录（避免 request→router 循环依赖）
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
    const res = response.data as ApiResponse<unknown>
    if (res.code === 200) {
      return res.data as never
    }
    // HTTP 200 但业务码 401（部分后端约定）
    if (res.code === 401) {
      handleUnauthorized(res.message)
      return Promise.reject(new Error(res.message))
    }
    ElMessage.error(res.message || '请求失败')
    return Promise.reject(new Error(res.message || 'Error'))
  },
  (error) => {
    if (error.response?.status === 401) {
      handleUnauthorized(error.response?.data?.message)
    } else {
      const msg = error.response?.data?.message || error.message || '网络异常'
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
