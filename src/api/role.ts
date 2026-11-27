import type { RoleQuery, RoleVO, PageResult } from './types'
import { request } from '@/utils/request'

export function listRoles(params: RoleQuery) {
  return request<PageResult<RoleVO>>({ url: '/system/role/list', method: 'get', params })
}

export function addRole(data: Partial<RoleVO>) {
  return request<void>({ url: '/system/role', method: 'post', data })
}

export function updateRole(data: Partial<RoleVO>) {
  return request<void>({ url: '/system/role', method: 'put', data })
}

export function deleteRole(id: number) {
  return request<void>({ url: '/system/role', method: 'delete', params: { id } })
}
