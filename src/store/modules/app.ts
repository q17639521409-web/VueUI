import { defineStore } from 'pinia'

/** 布局状态（侧边栏折叠等） */
export const useAppStore = defineStore('app', {
  state: () => ({
    sidebarCollapsed: false,
  }),
  actions: {
    toggleSidebar() {
      this.sidebarCollapsed = !this.sidebarCollapsed
    },
  },
  persist: { pick: ['sidebarCollapsed'] },
})
