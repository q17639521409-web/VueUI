import type { MenuVO } from './types'
import { request } from '@/utils/request'

export function listMenus() {
  return request<MenuVO[]>({ url: '/system/menu/list', method: 'get' })
}

export function addMenu(data: Partial<MenuVO>) {
  return request<void>({ url: '/system/menu', method: 'post', data })
}

export function updateMenu(data: Partial<MenuVO>) {
  return request<void>({ url: '/system/menu', method: 'put', data })
}

export function deleteMenu(id: number) {
  return request<void>({ url: '/system/menu', method: 'delete', params: { id } })
}
