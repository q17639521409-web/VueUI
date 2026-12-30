// 与后端约定的通用响应结构（CoreFrame 标准 ResultModel 外壳）
export interface ResultModel<T = unknown> {
  /** 业务状态码：'100000'=成功，'10001'=业务失败，'401'=登录失效（与 HTTP 401 配合） */
  resultCode: string
  resultMsg: string
  data: T
  /** 框架自带的方法名字段，前端不使用 */
  methodName?: string | null
}

// 分页
export interface PageQuery {
  page: number
  size: number
}

export interface PageResult<T> {
  list: T[]
  total: number
}

// 认证
export interface LoginData {
  username: string
  password: string
}

export interface LoginResult {
  token: string
}

export interface UserInfoVO {
  id: number
  username: string
  nickname: string
  roles: string[]
}

// 菜单（后端下发契约：path 为完整路径，name 全局唯一大驼峰）
export type MenuType = 'dir' | 'menu' | 'button'

export interface MenuVO {
  id: number
  parentId: number
  name: string
  title: string
  path: string
  /** 组件路径约定：'ParentView' 目录占位 | 'system/user/index' 视图 | '' 按钮无组件 */
  component: string
  icon: string
  sort: number
  hidden: boolean
  type: MenuType
  /** 按钮权限标识，如 system:user:add */
  perms?: string
  children?: MenuVO[]
}

// 用户管理
export interface UserVO {
  id: number
  username: string
  nickname: string
  phone: string
  email: string
  status: 0 | 1
  roleIds: number[]
  createdAt: string
}

export interface UserQuery extends PageQuery {
  keyword?: string
}

// 角色管理
export interface RoleVO {
  id: number
  name: string
  code: string
  remark: string
  menuIds: number[]
}

export interface RoleQuery extends PageQuery {
  keyword?: string
}
