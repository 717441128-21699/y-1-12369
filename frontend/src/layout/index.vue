<script setup>
import { computed, onMounted } from 'vue'
import { useAppStore } from '@/store/modules/app'
import { useUserStore } from '@/store/modules/user'
import Sidebar from '@/components/Sidebar.vue'
import Header from '@/components/Header.vue'

const appStore = useAppStore()
const userStore = useUserStore()

const sidebarClass = computed(() => ({
  'sidebar-container': true,
  'collapsed': appStore.sidebar.collapsed,
  'without-animation': appStore.sidebar.withoutAnimation
}))

const mainClass = computed(() => ({
  'main-container': true,
  'sidebar-collapsed': appStore.sidebar.collapsed
}))

onMounted(() => {
  appStore.restoreSettings()
  userStore.restoreToken()
})
</script>

<template>
  <div class="app-wrapper">
    <aside :class="sidebarClass">
      <Sidebar />
    </aside>
    <div :class="mainClass">
      <Header />
      <main class="app-main">
        <router-view v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
      <footer class="app-footer">
        <div class="footer-content">
          <span>© 2024 奶牛牧场智慧养殖平台</span>
          <span class="footer-divider">|</span>
          <span>版本号: v1.0.0</span>
          <span class="footer-divider">|</span>
          <span>在线用户: {{ userStore.isLoggedIn ? 1 : 0 }}</span>
        </div>
      </footer>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@import '@/styles/variables.scss';

.app-wrapper {
  position: relative;
  height: 100%;
  width: 100%;
}

.sidebar-container {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: $sidebar-width;
  background-color: $menu-bg;
  transition: width 0.28s;
  z-index: 1001;
  overflow: hidden;

  &.collapsed {
    width: $sidebar-collapsed-width;
  }
}

.main-container {
  position: relative;
  min-height: 100%;
  padding-left: $sidebar-width;
  transition: padding-left 0.28s;

  &.sidebar-collapsed {
    padding-left: $sidebar-collapsed-width;
  }
}

.app-main {
  min-height: calc(100vh - #{$header-height} - 50px);
  padding: 20px;
  background-color: #f0f2f5;
}

.app-footer {
  height: 50px;
  background-color: #fff;
  border-top: 1px solid #e8e8e8;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 13px;

  .footer-content {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .footer-divider {
    color: #dcdfe6;
  }
}

.fade-transform-enter-active,
.fade-transform-leave-active {
  transition: all 0.3s;
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(30px);
}
</style>
