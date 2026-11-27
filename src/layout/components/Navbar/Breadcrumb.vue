<template>
  <el-breadcrumb separator="/">
    <el-breadcrumb-item
      v-for="item in items"
      :key="item.path"
      :to="{ path: item.path }"
    >
      {{ item.meta?.title }}
    </el-breadcrumb-item>
  </el-breadcrumb>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

// 由 matched 链生成面包屑（过滤无标题节点）
const items = computed(() =>
  route.matched.filter((r) => r.meta?.title && r.path !== '/'),
)
</script>
