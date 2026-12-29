import type { MenuVO } from '@/api/types'
import { ok, fail, checkAuth } from './_utils'
import type { MockAccount, MockHandlerOptions, MockItem } from './_utils'

/**
 * 菜单树契约样板：真实后端（认证服务）按此结构下发当前用户可见菜单。
 * 约定：path 完整路径 | name 大驼峰全局唯一 | component 见 router/permission.ts 映射规则
 */
export const MENU_TREE: MenuVO[] = [
  {
    id: 1,
    parentId: 0,
    name: 'System',
    title: '系统管理',
    path: '/system',
    component: 'ParentView',
    icon: 'Setting',
    sort: 1,
    hidden: false,
    type: 'dir',
    children: [
      {
        id: 10,
        parentId: 1,
        name: 'SystemUser',
        title: '用户管理',
        path: '/system/user',
        component: 'system/user/index',
        icon: 'User',
        sort: 1,
        hidden: false,
        type: 'menu',
        children: [
          { id: 101, parentId: 10, name: 'SystemUserAdd', title: '新增用户', path: '', component: '', icon: '', sort: 1, hidden: true, type: 'button', perms: 'system:user:add' },
          { id: 102, parentId: 10, name: 'SystemUserEdit', title: '编辑用户', path: '', component: '', icon: '', sort: 2, hidden: true, type: 'button', perms: 'system:user:edit' },
          { id: 103, parentId: 10, name: 'SystemUserDelete', title: '删除用户', path: '', component: '', icon: '', sort: 3, hidden: true, type: 'button', perms: 'system:user:delete' },
        ],
      },
      {
        id: 11,
        parentId: 1,
        name: 'SystemRole',
        title: '角色管理',
        path: '/system/role',
        component: 'system/role/index',
        icon: 'UserFilled',
        sort: 2,
        hidden: false,
        type: 'menu',
        children: [
          { id: 111, parentId: 11, name: 'SystemRoleAdd', title: '新增角色', path: '', component: '', icon: '', sort: 1, hidden: true, type: 'button', perms: 'system:role:add' },
          { id: 112, parentId: 11, name: 'SystemRoleEdit', title: '编辑角色', path: '', component: '', icon: '', sort: 2, hidden: true, type: 'button', perms: 'system:role:edit' },
          { id: 113, parentId: 11, name: 'SystemRoleDelete', title: '删除角色', path: '', component: '', icon: '', sort: 3, hidden: true, type: 'button', perms: 'system:role:delete' },
        ],
      },
      {
        id: 12,
        parentId: 1,
        name: 'SystemMenu',
        title: '菜单管理',
        path: '/system/menu',
        component: 'system/menu/index',
        icon: 'Menu',
        sort: 3,
        hidden: false,
        type: 'menu',
        children: [
          { id: 121, parentId: 12, name: 'SystemMenuAdd', title: '新增菜单', path: '', component: '', icon: '', sort: 1, hidden: true, type: 'button', perms: 'system:menu:add' },
          { id: 122, parentId: 12, name: 'SystemMenuEdit', title: '编辑菜单', path: '', component: '', icon: '', sort: 2, hidden: true, type: 'button', perms: 'system:menu:edit' },
          { id: 123, parentId: 12, name: 'SystemMenuDelete', title: '删除菜单', path: '', component: '', icon: '', sort: 3, hidden: true, type: 'button', perms: 'system:menu:delete' },
        ],
      },
    ],
  },
  {
    id: 2,
    parentId: 0,
    name: 'SanTask',
    title: 'SanTask 工具',
    path: '/santask',
    component: 'ParentView',
    icon: 'Tools',
    sort: 2,
    hidden: false,
    type: 'dir',
    children: [
      { id: 20, parentId: 2, name: 'SanTaskJobs', title: '任务中心', path: '/santask/jobs', component: 'santask/jobs/index', icon: 'List', sort: 1, hidden: false, type: 'menu' },
      { id: 21, parentId: 2, name: 'SanTaskLogPull', title: '日志拉取', path: '/santask/log-pull', component: 'santask/log-pull/index', icon: 'Download', sort: 2, hidden: false, type: 'menu' },
      { id: 22, parentId: 2, name: 'SanTaskLogSearch', title: '日志搜索', path: '/santask/log-search', component: 'santask/log-search/index', icon: 'Search', sort: 3, hidden: false, type: 'menu' },
      { id: 23, parentId: 2, name: 'SanTaskLogPipeline', title: '一键流水线', path: '/santask/log-pipeline', component: 'santask/log-pipeline/index', icon: 'Operation', sort: 4, hidden: false, type: 'menu' },
      { id: 24, parentId: 2, name: 'SanTaskOracleProbe', title: 'Oracle 探测', path: '/santask/oracle-probe', component: 'santask/oracle-probe/index', icon: 'Aim', sort: 5, hidden: false, type: 'menu' },
      { id: 25, parentId: 2, name: 'SanTaskUrlCheck', title: 'URL 检测', path: '/santask/url-check', component: 'santask/url-check/index', icon: 'Link', sort: 6, hidden: false, type: 'menu' },
      { id: 26, parentId: 2, name: 'SanTaskLogSplit', title: '日志提取 SQL', path: '/santask/log-split', component: 'santask/log-split/index', icon: 'Document', sort: 7, hidden: false, type: 'menu' },
      { id: 27, parentId: 2, name: 'SanTaskSqliteImport', title: 'SQLite 导入', path: '/santask/sqlite-import', component: 'santask/sqlite-import/index', icon: 'Tickets', sort: 8, hidden: false, type: 'menu' },
      { id: 28, parentId: 2, name: 'SanTaskForward', title: 'HTTP 转发', path: '/santask/forward', component: 'santask/forward/index', icon: 'Promotion', sort: 9, hidden: false, type: 'menu' },
      { id: 29, parentId: 2, name: 'SanTaskTextTool', title: '文本解码', path: '/santask/text-tool', component: 'santask/text-tool/index', icon: 'MagicStick', sort: 10, hidden: false, type: 'menu' },
    ],
  },
]

// 菜单管理页操作的内存数据（挂 globalThis 避免多模块实例各持一份）
const globalStore = globalThis as typeof globalThis & {
  __VUEUI_MOCK_MENUS__?: MenuVO[]
}
export function getMenuData(): MenuVO[] {
  return (globalStore.__VUEUI_MOCK_MENUS__ ??= structuredClone(MENU_TREE))
}

/** 按账号返回可见菜单树（真实后端按角色过滤） */
export function buildMenusForAccount(account: MockAccount): MenuVO[] {
  if (account.perms.includes('*:*:*')) {
    return structuredClone(getMenuData())
  }
  // 普通用户：仅「用户管理」，不带按钮（按钮权限为空，v-hasPerm 全部隐藏）
  const found = findNode(getMenuData(), (m) => m.name === 'SystemUser')
  if (!found) return []
  const clone = structuredClone(found)
  clone.children = []
  return [clone]
}

function findNode(list: MenuVO[], predicate: (m: MenuVO) => boolean): MenuVO | undefined {
  for (const m of list) {
    if (predicate(m)) return m
    if (m.children?.length) {
      const hit = findNode(m.children, predicate)
      if (hit) return hit
    }
  }
  return undefined
}

function removeNode(list: MenuVO[], id: number): boolean {
  const index = list.findIndex((m) => m.id === id)
  if (index >= 0) {
    list.splice(index, 1)
    return true
  }
  return list.some((m) => (m.children?.length ? removeNode(m.children, id) : false))
}

function nextId(): number {
  let max = 0
  const walk = (list: MenuVO[]) =>
    list.forEach((m) => {
      if (m.id > max) max = m.id
      if (m.children?.length) walk(m.children)
    })
  walk(getMenuData())
  return max + 1
}

export default [
  {
    url: '/api/system/menu/list',
    method: 'get',
    timeout: 200,
    response: ({ headers }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      return ok(structuredClone(getMenuData()))
    },
  },
  {
    url: '/api/system/menu',
    method: 'post',
    timeout: 200,
    response: ({ headers, body }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const menu = { ...body } as MenuVO
      menu.id = nextId()
      const menuData = getMenuData()
      if (menu.parentId === 0) {
        menuData.push(menu)
      } else {
        const parent = findNode(menuData, (m) => m.id === menu.parentId)
        if (!parent) return fail('父菜单不存在')
        parent.children = parent.children ?? []
        parent.children.push(menu)
      }
      return ok(null, '新增成功')
    },
  },
  {
    url: '/api/system/menu',
    method: 'put',
    timeout: 200,
    response: ({ headers, body }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const menu = body as Partial<MenuVO>
      const target = findNode(getMenuData(), (m) => m.id === menu.id)
      if (!target) return fail('菜单不存在')
      Object.assign(target, menu)
      return ok(null, '修改成功')
    },
  },
  {
    url: '/api/system/menu',
    method: 'delete',
    timeout: 200,
    response: ({ headers, query }: MockHandlerOptions) => {
      if (!checkAuth(headers)) return fail('登录已过期，请重新登录', 401)
      const id = Number(query.id)
      if (!removeNode(getMenuData(), id)) return fail('菜单不存在')
      return ok(null, '删除成功')
    },
  },
] as MockItem[]
