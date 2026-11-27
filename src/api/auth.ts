import type { LoginData, LoginResult, MenuVO, UserInfoVO } from './types'
import { request } from '@/utils/request'

/** 登录，返回 JWT token */
export function login(data: LoginData) {
  return request<LoginResult>({ url: '/auth/login', method: 'post', data })
}

/** 获取当前登录用户信息 */
export function getUserInfo() {
  return request<UserInfoVO>({ url: '/auth/userinfo', method: 'get' })
}

/** 获取当前用户可见菜单树（动态路由数据源） */
export function getUserMenus() {
  return request<MenuVO[]>({ url: '/auth/menus', method: 'get' })
}

/** 退出登录 */
export function logout() {
  return request<void>({ url: '/auth/logout', method: 'post' })
}
