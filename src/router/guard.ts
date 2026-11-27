import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import type { Router } from 'vue-router'
import { settings } from '@/settings'
import { useUserStore } from '@/store/modules/user'
import { usePermissionStore } from '@/store/modules/permission'

NProgress.configure({ showSpinner: false })

/** 路由白名单：无需登录即可访问 */
const WHITE_LIST = ['/login']

/**
 * 全局路由守卫：登录态校验 + 动态路由注册（含刷新恢复）
 * 核心流程：
 * 1. 无 token → 白名单放行，否则带 redirect 跳登录
 * 2. 有 token 访问 /login → 去首页
 * 3. 有 token 但动态路由未注册（首次登录/刷新/401重置后）→ 生成路由后 next({...to, replace}) 重新导航
 */
export function setupRouterGuard(router: Router) {
  router.beforeEach(async (to, _from, next) => {
    NProgress.start()
    const userStore = useUserStore()
    const permStore = usePermissionStore()

    // 1. 未登录
    if (!userStore.token) {
      if (WHITE_LIST.includes(to.path)) return next()
      return next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
    }

    // 2. 已登录访问登录页 → 去首页
    if (to.path === '/login') return next('/')

    // 3. 动态路由未注册：拉菜单生成路由后重新进入
    if (!permStore.isRoutesAdded) {
      try {
        await permStore.generateRoutesAction()
        return next({ ...to, replace: true })
      } catch {
        // 拉取用户信息/菜单失败（如 token 失效）→ 强制回登录
        userStore.resetToken()
        return next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
      }
    }

    // 4. 正常放行
    next()
  })

  router.afterEach((to) => {
    NProgress.done()
    document.title = to.meta.title
      ? `${to.meta.title} | ${settings.title}`
      : settings.title
  })
}
