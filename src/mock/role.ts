import type { RoleVO } from '@/api/types'
import { ok, fail, checkAuth } from './_utils'
import type { MockHandlerOptions, MockItem } from './_utils'

// 内存角色数据（menuIds 为角色勾选的菜单/按钮 id 集合）
let roles: RoleVO[] = [
  { id: 1, name: '超级管理员', code: 'admin', remark: '拥有全部权限', menuIds: [1, 10, 101, 102, 103, 11, 111, 112, 113, 12, 121, 122, 123] },
  { id: 2, name: '普通角色', code: 'common', remark: '基础查看权限', menuIds: [1, 10] },
  { id: 3, name: '访客', code: 'guest', remark: '只读访客', menuIds: [] },
]

function nextId(): number {
  return roles.reduce((max, r) => Math.max(max, r.id), 0) + 1
}

export default [
  {
    url: '/api/system/role/list',
    method: 'get',
    timeout: 200,
    response: ({ headers, query }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const page = Number(query.page || 1)
      const size = Number(query.size || 10)
      const keyword = query.keyword || ''
      const filtered = roles.filter(
        (r) => !keyword || r.name.includes(keyword) || r.code.includes(keyword),
      )
      const start = (page - 1) * size
      return ok({ list: filtered.slice(start, start + size), total: filtered.length })
    },
  },
  {
    url: '/api/system/role',
    method: 'post',
    timeout: 200,
    response: ({ headers, body }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const role = { ...body } as RoleVO
      if (roles.some((r) => r.code === role.code)) return fail('角色编码已存在')
      role.id = nextId()
      role.menuIds = role.menuIds ?? []
      roles.push(role)
      return ok(null, '新增成功')
    },
  },
  {
    url: '/api/system/role',
    method: 'put',
    timeout: 200,
    response: ({ headers, body }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const role = body as Partial<RoleVO>
      const target = roles.find((r) => r.id === role.id)
      if (!target) return fail('角色不存在')
      Object.assign(target, role)
      return ok(null, '修改成功')
    },
  },
  {
    url: '/api/system/role',
    method: 'delete',
    timeout: 200,
    response: ({ headers, query }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const id = Number(query.id)
      const index = roles.findIndex((r) => r.id === id)
      if (index < 0) return fail('角色不存在')
      roles.splice(index, 1)
      return ok(null, '删除成功')
    },
  },
] as MockItem[]
