import { ok, fail, createToken, checkAuth, tokenAccountMap } from './_utils'
import type { MockHandlerOptions, MockItem } from './_utils'
import { buildMenusForAccount } from './menu'

/** 内置账号：admin 全权限，user 只读（用于验证按钮级权限） */
export const accounts = [
  { username: 'admin', password: '123456', nickname: '超级管理员', roles: ['admin'], perms: ['*:*:*'] },
  { username: 'user', password: '123456', nickname: '普通用户', roles: ['common'], perms: [] },
]

export default [
  {
    url: '/api/auth/login',
    method: 'post',
    timeout: 300,
    response: ({ body }: MockHandlerOptions) => {
      const { username, password } = body as { username?: string; password?: string }
      const account = accounts.find((a) => a.username === username && a.password === password)
      if (!account) return fail('用户名或密码错误')
      const token = createToken(account.username)
      tokenAccountMap.set(token, account)
      return ok({ token }, '登录成功')
    },
  },
  {
    url: '/api/auth/userinfo',
    method: 'get',
    timeout: 200,
    response: ({ headers }: MockHandlerOptions) => {
      const account = checkAuth(headers)
      if (!account) return fail('登录已过期，请重新登录', 401)
      return ok({
        id: 1,
        username: account.username,
        nickname: account.nickname,
        roles: account.roles,
      })
    },
  },
  {
    url: '/api/auth/menus',
    method: 'get',
    timeout: 200,
    response: ({ headers }: MockHandlerOptions) => {
      const account = checkAuth(headers)
      if (!account) return fail('登录已过期，请重新登录', 401)
      return ok(buildMenusForAccount(account))
    },
  },
  {
    url: '/api/auth/logout',
    method: 'post',
    timeout: 100,
    response: ({ headers }: MockHandlerOptions) => {
      const auth = headers.Authorization || headers.authorization || ''
      tokenAccountMap.delete(auth.replace(/^Bearer\s+/i, ''))
      return ok(null, '退出成功')
    },
  },
] as MockItem[]
