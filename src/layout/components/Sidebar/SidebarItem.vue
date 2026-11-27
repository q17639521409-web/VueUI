<template>
  <!-- 有可见子节点 → 渲染为子菜单 -->
  <el-sub-menu v-if="visibleChildren.length" :index="item.path">
    <template #title>
      <el-icon><component :is="item.icon || 'Folder'" /></el-icon>
      <span>{{ item.title }}</span>
    </template>
    <SidebarItem
      v-for="child in visibleChildren"
      :key="child.id"
      :item="child"
    />
  </el-sub-menu>

  <!-- 叶子节点 → 菜单项（index 为完整路径，el-menu router 模式点击即跳转） -->
  <el-menu-item v-else :index="item.path">
    <el-icon><component :is="item.icon || 'Document'" /></el-icon>
    <template #title>{{ item.title }}</template>
  </el-menu-item>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { MenuVO } from '@/api/types'

const props = defineProps<{ item: MenuVO }>()

// 按钮节点不参与菜单渲染
const visibleChildren = computed(() =>
  (props.item.children ?? []).filter((c) => c.type !== 'button' && !c.hidden),
)
</script>
