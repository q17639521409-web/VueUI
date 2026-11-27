<template>
  <div class="app-layout">
    <aside class="app-sidebar" :class="{ collapsed: app.sidebarCollapsed }">
      <Sidebar />
    </aside>
    <div class="app-main-wrap">
      <Navbar />
      <AppMain />
    </div>
  </div>
</template>

<script setup lang="ts">
import Sidebar from './components/Sidebar/index.vue'
import Navbar from './components/Navbar/index.vue'
import AppMain from './components/AppMain.vue'
import { useAppStore } from '@/store/modules/app'

const app = useAppStore()
</script>

<style lang="scss" scoped>
.app-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.app-sidebar {
  width: $sidebar-width;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background-color: $sidebar-bg;
  transition: width 0.2s;
  overflow: hidden;

  &.collapsed {
    width: $sidebar-collapsed-width;
  }
}

.app-main-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
