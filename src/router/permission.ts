import type { RouteRecordRaw } from 'vue-router'
import Layout from '@/layout/index.vue'
import ParentView from '@/components/ParentView/index.vue'
import NotFound from '@/views/error/404.vue'
import type { MenuVO } from '@/api/types'

/**
 * 视图组件懒加载映射表
 * key 形如 '../views/system/user/index.vue'
 */
const viewModules = import.meta.glob('../views/**/*.vue')

/**
 * 将菜单 component 字符串解析为路由组件：
 * - 'Layout'      → 布局组件（预留多布局）
 * - 'ParentView'/'' → 目录占位（仅含 router-view）
 * - 'system/user/index' → 视图懒加载函数
 */
function resolveComponent(component?: string): RouteRecordRaw['component'] {
  if (!component || component === 'ParentView') return ParentView
  if (component === 'Layout') return Layout
  const loader = viewModules[`../views/${component}.vue`]
  if (!loader) {
    console.warn(`[router] 视图组件不存在: ${component}`)
    return NotFound
  }
  return loader as unknown as RouteRecordRaw['component']
}

/**
 * 菜单树 → 路由表（button 节点不生成路由，仅用于权限标识收集）
 * 约定：菜单 path 为完整路径（一级 /system，二级 /system/user）
 */
export function transformMenuToRoutes(menus: MenuVO[]): RouteRecordRaw[] {
  return menus
    .filter((m) => m.type !== 'button')
    .map((m) => {
      const children = m.children?.length
        ? transformMenuToRoutes(m.children)
        : undefined
      return {
        path: m.path,
        name: m.name,
        component: resolveComponent(m.component),
        meta: { title: m.title, icon: m.icon, hidden: m.hidden, keepAlive: false },
        children,
      } as RouteRecordRaw
    })
}
