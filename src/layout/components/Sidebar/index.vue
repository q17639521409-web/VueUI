<template>
  <SidebarLogo :collapsed="app.sidebarCollapsed" />
  <el-scrollbar class="sidebar-scroll">
    <el-menu
      :default-active="route.path"
      :collapse="app.sidebarCollapsed"
      :collapse-transition="false"
      router
      background-color="#304156"
      text-color="#bfcbd9"
      active-text-color="#409eff"
    >
      <SidebarItem v-for="item in menus" :key="item.id" :item="item" />
    </el-menu>
  </el-scrollbar>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SidebarLogo from './SidebarLogo.vue'
import SidebarItem from './SidebarItem.vue'
import { useAppStore } from '@/store/modules/app'
import { usePermissionStore } from '@/store/modules/permission'
import type { MenuVO } from '@/api/types'

const route = useRoute()
const app = useAppStore()
const perm = usePermissionStore()

// 首页为静态路由，手动拼入侧边栏
const menus = computed<MenuVO[]>(() => [
  {
    id: 0,
    parentId: 0,
    name: 'Dashboard',
    title: '首页',
    path: '/dashboard',
    component: '',
    icon: 'HomeFilled',
    sort: 0,
    hidden: false,
    type: 'menu',
  },
  ...perm.rawMenus,
])
</script>

<style lang="scss" scoped>
.sidebar-scroll {
  flex: 1;

  :deep(.el-menu) {
    border-right: none;
    width: 100%;
  }
}
</style>
