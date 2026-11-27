import type { UserQuery, UserVO, PageResult } from './types'
import { request } from '@/utils/request'

export function listUsers(params: UserQuery) {
  return request<PageResult<UserVO>>({ url: '/system/user/list', method: 'get', params })
}

export function addUser(data: Partial<UserVO>) {
  return request<void>({ url: '/system/user', method: 'post', data })
}

export function updateUser(data: Partial<UserVO>) {
  return request<void>({ url: '/system/user', method: 'put', data })
}

export function deleteUser(id: number) {
  return request<void>({ url: '/system/user', method: 'delete', params: { id } })
}
