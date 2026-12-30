// Mock 通用工具：类型定义、假 JWT、统一响应包装、鉴权校验

/** 内置账号（真实环境对应后端用户表） */
export interface MockAccount {
  username: string
  password: string
  nickname: string
  roles: string[]
  perms: string[]
}

/** vite-plugin-mock 处理器入参 */
export interface MockHandlerOptions {
  url: string
  body: Record<string, any>
  query: Record<string, string>
  headers: Record<string, string>
}

/** Mock 定义（与真实后端的 URL/响应结构完全一致） */
export interface MockItem {
  url: string
  method: 'get' | 'post' | 'put' | 'delete'
  timeout?: number
  response: (options: MockHandlerOptions) => unknown
}

// token 与账号的内存映射（dev server 重启后 token 失效，需重新登录）
// 注意：vite-plugin-mock 为每个 mock 文件生成独立模块实例，
// 跨文件共享状态必须挂到 globalThis 上，否则各文件会各持一份
const globalStore = globalThis as typeof globalThis & {
  __VUEUI_MOCK_TOKEN_MAP__?: Map<string, MockAccount>
}
export const tokenAccountMap: Map<string, MockAccount> =
  globalStore.__VUEUI_MOCK_TOKEN_MAP__ ??
  (globalStore.__VUEUI_MOCK_TOKEN_MAP__ = new Map())

/** 与后端一致：ResultModel 外壳（resultCode / resultMsg / data / methodName） */
export function ok<T>(data: T, message = '操作成功') {
  return { resultCode: '100000', resultMsg: message, data, methodName: null }
}

export function fail(message = '操作失败', resultCode: string | number = '10001') {
  return { resultCode: String(resultCode), resultMsg: message, data: null, methodName: null }
}

/** 生成假 JWT（结构与真 JWT 一致：header.payload.signature） */
export function createToken(username: string): string {
  const payload = { sub: username, exp: Date.now() + 24 * 60 * 60 * 1000 }
  const header = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' }))
  const body = btoa(JSON.stringify(payload))
  const sig = Math.random().toString(36).slice(2)
  return `${header}.${body}.${sig}`
}

/** 校验 Authorization 头中的 token，返回对应账号；无效返回 null */
export function checkAuth(headers: Record<string, string> = {}): MockAccount | null {
  const auth = headers.Authorization || headers.authorization || ''
  const token = auth.replace(/^Bearer\s+/i, '')
  if (!token) return null
  const account = tokenAccountMap.get(token)
  if (!account) return null
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    if (payload.exp < Date.now()) return null
  } catch {
    return null
  }
  return account
}
