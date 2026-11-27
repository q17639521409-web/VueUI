import { defineStore } from 'pinia'
import type { RouteRecordRaw } from 'vue-router'
import router from '@/router'
import { notFoundRoute } from '@/router/routes'
import { transformMenuToRoutes } from '@/router/permission'
import { getUserMenus } from '@/api/auth'
import type { MenuVO } from '@/api/types'
import { useUserStore } from './user'

interface PermissionState {
  /** 后端下发的原始菜单树（侧边栏渲染数据源） */
  rawMenus: MenuVO[]
  /** 动态路由是否已注册 */
  isRoutesAdded: boolean
  /** 已注册的动态路由名（退出登录时逐个移除） */
  addedRouteNames: string[]
}

export const usePermissionStore = defineStore('permission', {
  state: (): PermissionState => ({
    rawMenus: [],
    isRoutesAdded: false,
    addedRouteNames: [],
  }),
  actions: {
    /**
     * 拉取菜单树 → 收集按钮权限 → 转换为路由并注册到 Layout 下
     * 由路由守卫在「已登录但路由未注册」时调用（首次登录 / 刷新 / 401 重置后）
     */
    async generateRoutesAction() {
      const userStore = useUserStore()
      const [userInfo, menus] = await Promise.all([
        userStore.fetchUserInfoAction(),
        getUserMenus(),
      ])

      // 遍历菜单树收集按钮权限标识
      const perms: string[] = []
      const walk = (list: MenuVO[]) => {
        list.forEach((m) => {
          if (m.type === 'button' && m.perms) perms.push(m.perms)
          if (m.children?.length) walk(m.children)
        })
      }
      walk(menus)
      userStore.setUserInfo(userInfo, perms)

      // 注册动态路由（挂在 name 为 Layout 的根路由下）
      const routes = transformMenuToRoutes(menus)
      routes.forEach((r: RouteRecordRaw) => {
        router.addRoute('Layout', r)
        if (typeof r.name === 'string') this.addedRouteNames.push(r.name)
      })
      // 404 兜底必须最后注册，否则刷新瞬间会先命中 catchAll
      router.addRoute(notFoundRoute)
      this.addedRouteNames.push('NotFound')

      this.rawMenus = menus
      this.isRoutesAdded = true
    },
    /** 退出登录 / 401 时移除全部动态路由 */
    resetRoutesAction() {
      this.addedRouteNames.forEach((name) => {
        if (router.hasRoute(name)) router.removeRoute(name)
      })
      this.addedRouteNames = []
      this.rawMenus = []
      this.isRoutesAdded = false
    },
  },
})
