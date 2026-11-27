import type { UserVO } from '@/api/types'
import { ok, fail, checkAuth } from './_utils'
import type { MockHandlerOptions, MockItem } from './_utils'

// 内存用户数据
let users: UserVO[] = [
  { id: 1, username: 'admin', nickname: '超级管理员', phone: '13800000001', email: 'admin@example.com', status: 1, roleIds: [1], createdAt: '2026-01-01 10:00:00' },
  { id: 2, username: 'user', nickname: '普通用户', phone: '13800000002', email: 'user@example.com', status: 1, roleIds: [2], createdAt: '2026-01-05 14:30:00' },
  { id: 3, username: 'zhangsan', nickname: '张三', phone: '13800000003', email: 'zhangsan@example.com', status: 1, roleIds: [2], createdAt: '2026-02-11 09:00:00' },
  { id: 4, username: 'lisi', nickname: '李四', phone: '13800000004', email: 'lisi@example.com', status: 0, roleIds: [3], createdAt: '2026-02-20 16:20:00' },
  { id: 5, username: 'wangwu', nickname: '王五', phone: '13800000005', email: 'wangwu@example.com', status: 1, roleIds: [2], createdAt: '2026-03-02 11:15:00' },
  { id: 6, username: 'zhaoliu', nickname: '赵六', phone: '13800000006', email: 'zhaoliu@example.com', status: 1, roleIds: [], createdAt: '2026-03-15 08:45:00' },
  { id: 7, username: 'sunqi', nickname: '孙七', phone: '13800000007', email: 'sunqi@example.com', status: 1, roleIds: [], createdAt: '2026-04-01 13:30:00' },
  { id: 8, username: 'zhouba', nickname: '周八', phone: '13800000008', email: 'zhouba@example.com', status: 0, roleIds: [], createdAt: '2026-04-18 17:10:00' },
  { id: 9, username: 'wujiu', nickname: '吴九', phone: '13800000009', email: 'wujiu@example.com', status: 1, roleIds: [], createdAt: '2026-05-06 10:05:00' },
  { id: 10, username: 'zhengshi', nickname: '郑十', phone: '13800000010', email: 'zhengshi@example.com', status: 1, roleIds: [], createdAt: '2026-05-22 15:40:00' },
  { id: 11, username: 'qianyi', nickname: '钱一', phone: '13800000011', email: 'qianyi@example.com', status: 1, roleIds: [], createdAt: '2026-06-09 09:55:00' },
  { id: 12, username: 'liuer', nickname: '刘二', phone: '13800000012', email: 'liuer@example.com', status: 1, roleIds: [], createdAt: '2026-06-25 12:20:00' },
]

function nextId(): number {
  return users.reduce((max, u) => Math.max(max, u.id), 0) + 1
}

export default [
  {
    url: '/api/system/user/list',
    method: 'get',
    timeout: 200,
    response: ({ headers, query }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const page = Number(query.page || 1)
      const size = Number(query.size || 10)
      const keyword = query.keyword || ''
      const filtered = users.filter(
        (u) =>
          !keyword ||
          u.username.includes(keyword) ||
          u.nickname.includes(keyword),
      )
      const start = (page - 1) * size
      return ok({ list: filtered.slice(start, start + size), total: filtered.length })
    },
  },
  {
    url: '/api/system/user',
    method: 'post',
    timeout: 200,
    response: ({ headers, body }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const user = { ...body } as UserVO
      if (users.some((u) => u.username === user.username)) {
        return fail('用户名已存在')
      }
      user.id = nextId()
      user.createdAt = new Date().toLocaleString('zh-CN', { hour12: false })
      users.push(user)
      return ok(null, '新增成功')
    },
  },
  {
    url: '/api/system/user',
    method: 'put',
    timeout: 200,
    response: ({ headers, body }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const user = body as Partial<UserVO>
      const target = users.find((u) => u.id === user.id)
      if (!target) return fail('用户不存在')
      Object.assign(target, user)
      return ok(null, '修改成功')
    },
  },
  {
    url: '/api/system/user',
    method: 'delete',
    timeout: 200,
    response: ({ headers, query }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const id = Number(query.id)
      const index = users.findIndex((u) => u.id === id)
      if (index < 0) return fail('用户不存在')
      users.splice(index, 1)
      return ok(null, '删除成功')
    },
  },
] as MockItem[]
