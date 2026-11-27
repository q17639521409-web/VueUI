<template>
  <header class="navbar">
    <div class="navbar-left">
      <el-icon class="fold-btn" :size="20" @click="app.toggleSidebar">
        <Expand v-if="app.sidebarCollapsed" />
        <Fold v-else />
      </el-icon>
      <Breadcrumb />
    </div>

    <div class="navbar-right">
      <el-icon class="action-btn" :size="18" @click="toggleFullscreen">
        <FullScreen />
      </el-icon>
      <el-dropdown @command="handleCommand">
        <span class="user-info">
          <el-avatar :size="30" icon="UserFilled" />
          <span class="nickname">{{ userStore.userInfo?.nickname || '未知用户' }}</span>
          <el-icon><ArrowDown /></el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="logout">
              <el-icon><SwitchButton /></el-icon>退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import Breadcrumb from './Breadcrumb.vue'
import { useAppStore } from '@/store/modules/app'
import { useUserStore } from '@/store/modules/user'
import { usePermissionStore } from '@/store/modules/permission'

const router = useRouter()
const app = useAppStore()
const userStore = useUserStore()
const permStore = usePermissionStore()

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    document.exitFullscreen()
  }
}

async function handleCommand(command: string) {
  if (command === 'logout') {
    await userStore.logoutAction()
    permStore.resetRoutesAction()
    router.push('/login')
  }
}
</script>

<style lang="scss" scoped>
.navbar {
  height: $navbar-height;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  position: relative;
  z-index: 10;
}

.navbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.fold-btn {
  cursor: pointer;
  color: #5a5e66;

  &:hover {
    color: $primary-color;
  }
}

.navbar-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.action-btn {
  cursor: pointer;
  color: #5a5e66;

  &:hover {
    color: $primary-color;
  }
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;

  .nickname {
    font-size: 14px;
  }
}
</style>
