<template>
  <div class="sidebar-logo" :class="{ collapsed }">
    <div class="logo-icon">V</div>
    <transition name="fade-slide">
      <span v-if="!collapsed" class="logo-title">{{ title }}</span>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { settings } from '@/settings'

defineProps<{ collapsed: boolean }>()

const title = settings.title
</script>

<style lang="scss" scoped>
.sidebar-logo {
  height: $navbar-height;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background-color: #2b3a4b;
  flex-shrink: 0;

  .logo-icon {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    background-color: $primary-color;
    color: #fff;
    font-weight: 600;
    font-size: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .logo-title {
    color: #fff;
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
  }
}
</style>
