import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** 页面标题 */
    title?: string
    /** 菜单图标（Element Plus 图标组件名） */
    icon?: string
    /** 是否在侧边栏隐藏 */
    hidden?: boolean
    /** 是否缓存页面 */
    keepAlive?: boolean
  }
}
