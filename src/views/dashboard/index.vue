<template>
  <div class="dashboard">
    <el-row :gutter="16" class="stat-row">
      <el-col :span="6" v-for="stat in statList" :key="stat.label">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-value">{{ stat.value }}</div>
            <div class="stat-label">{{ stat.label }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="welcome-card">
      <template #header>
        <span>欢迎回来，{{ userStore.userInfo?.nickname || '朋友' }}</span>
      </template>
      <p class="welcome-text">
        这是 VueUI 后台管理框架骨架。当前页面由静态路由渲染；侧边栏「系统管理」下的页面
        由后端下发的菜单树动态生成，验证了「登录 → JWT → 动态路由 → 权限菜单」的完整链路。
      </p>
      <el-alert
        title="框架能力清单"
        type="info"
        :closable="false"
        class="feature-alert"
      >
        <p>1. JWT 认证：登录 → token 持久化 → 请求自动携带 → 401 统一跳转</p>
        <p>2. 动态路由：后端菜单树 → import.meta.glob 组件映射 → addRoute 注册 → 刷新恢复</p>
        <p>3. 按钮级权限：v-hasPerm 指令，无权限的按钮直接从 DOM 移除</p>
      </el-alert>
      <el-button
        v-hasPerm="['system:user:add']"
        type="primary"
        class="perm-test-btn"
      >
        权限测试按钮（仅 system:user:add 可见）
      </el-button>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/store/modules/user'

const userStore = useUserStore()

const statList = [
  { label: '今日访问', value: '128' },
  { label: '用户总数', value: '1,024' },
  { label: '接口调用', value: '3,205' },
  { label: '在线用户', value: '42' },
]
</script>

<style lang="scss" scoped>
.stat-row {
  margin-bottom: 16px;
}

.stat-card {
  text-align: center;
  padding: 8px 0;

  .stat-value {
    font-size: 24px;
    font-weight: 600;
    color: #409eff;
  }

  .stat-label {
    margin-top: 4px;
    font-size: 13px;
    color: #909399;
  }
}

.welcome-text {
  line-height: 1.8;
  color: #606266;
  margin-bottom: 16px;
}

.feature-alert {
  :deep(p) {
    line-height: 1.8;
  }
}

.perm-test-btn {
  margin-top: 16px;
}
</style>
