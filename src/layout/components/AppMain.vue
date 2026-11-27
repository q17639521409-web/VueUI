<template>
  <main class="app-main">
    <router-view v-slot="{ Component }">
      <transition name="fade-slide" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
  </main>
</template>

<style lang="scss" scoped>
.app-main {
  flex: 1;
  overflow: auto;
  padding: 16px;
}
</style>
