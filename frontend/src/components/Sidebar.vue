<script setup>
import { computed, ref, markRaw } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/store/modules/app'
import { useUserStore } from '@/store/modules/user'
import { getMenuRoutes } from '@/router'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)
const menuRoutes = computed(() => {
  if (!userStore.roles || userStore.roles.length === 0) return []
  return getMenuRoutes(userStore.roles)
})

const openedMenus = ref([])

const resolvePath = (parentPath, childPath) => {
  if (childPath.startsWith('/')) return childPath
  return `${parentPath}/${childPath}`.replace(/\/+/g, '/')
}

const handleMenuClick = (item) => {
  if (item.children && item.children.length > 0) {
    const index = openedMenus.value.indexOf(item.path)
    if (index > -1) {
      openedMenus.value.splice(index, 1)
    } else {
      openedMenus.value.push(item.path)
    }
  } else {
    router.push(item.path)
  }
}

const handleSubMenuClick = (item) => {
  router.push(item.path)
}

const isMenuOpened = (path) => {
  return openedMenus.value.includes(path)
}

const isActive = (path) => {
  return activeMenu.value === path || activeMenu.value.startsWith(path + '/')
}

const getIconComponent = (iconName) => {
  if (!iconName) return null
  const iconsMap = {
    DataAnalysis: 'DataAnalysis',
    HomeFilled: 'HomeFilled',
    OfficeBuilding: 'OfficeBuilding',
    Promotion: 'Promotion',
    PriceTag: 'PriceTag',
    Cpu: 'Cpu',
    Document: 'Document',
    Box: 'Box',
    Van: 'Van',
    List: 'List',
    Truck: 'Truck',
    Tickets: 'Tickets',
    Monitor: 'Monitor',
    TrendCharts: 'TrendCharts',
    Setting: 'Setting',
    Slider: 'Slider',
    Money: 'Money',
    DocumentCopy: 'DocumentCopy',
    PieChart: 'PieChart',
    Bell: 'Bell',
    ChatDotRound: 'ChatDotRound',
    Search: 'Search',
    Menu: 'Menu',
    User: 'User'
  }
  return iconsMap[iconName] ? markRaw(iconName) : null
}
</script>

<template>
  <div class="sidebar">
    <div class="logo-container">
      <div class="logo">
        <svg class="logo-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="#409eff"/>
          <path d="M2 17L12 22L22 17" stroke="#409eff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M2 12L12 17L22 12" stroke="#409eff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span v-if="!appStore.sidebar.collapsed" class="logo-text">智慧牧场</span>
      </div>
    </div>
    <el-scrollbar class="sidebar-scrollbar">
      <el-menu
        :default-active="activeMenu"
        :collapse="appStore.sidebar.collapsed"
        :unique-opened="false"
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#fff"
        router
      >
        <template v-for="item in menuRoutes" :key="item.path">
          <el-sub-menu
            v-if="item.children && item.children.length > 0 && !item.meta?.hidden"
            :index="item.path"
            :popper-append-to-body="appStore.sidebar.collapsed"
          >
            <template #title>
              <component :is="getIconComponent(item.meta?.icon)" v-if="item.meta?.icon" />
              <span>{{ item.meta?.title }}</span>
            </template>
            <template v-for="child in item.children" :key="child.path">
              <el-menu-item
                v-if="!child.meta?.hidden"
                :index="resolvePath(item.path, child.path)"
                @click="handleSubMenuClick({ ...child, path: resolvePath(item.path, child.path) })"
              >
                <component :is="getIconComponent(child.meta?.icon)" v-if="child.meta?.icon" />
                <span>{{ child.meta?.title }}</span>
              </el-menu-item>
            </template>
          </el-sub-menu>
          <el-menu-item
            v-else-if="!item.meta?.hidden"
            :index="item.path"
            @click="handleMenuClick(item)"
          >
            <component :is="getIconComponent(item.meta?.icon)" v-if="item.meta?.icon" />
            <template #title>{{ item.meta?.title }}</template>
          </el-menu-item>
        </template>
      </el-menu>
    </el-scrollbar>
  </div>
</template>

<style lang="scss" scoped>
@import '@/styles/variables.scss';

.sidebar {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.logo-container {
  height: $header-height;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #2b2f3a;
  border-bottom: 1px solid #1f2d3d;

  .logo {
    display: flex;
    align-items: center;
    gap: 10px;

    .logo-icon {
      width: 32px;
      height: 32px;
    }

    .logo-text {
      font-size: 18px;
      font-weight: 600;
      color: #fff;
      white-space: nowrap;
    }
  }
}

.sidebar-scrollbar {
  flex: 1;
  overflow: hidden;

  :deep(.el-menu) {
    border-right: none;
  }

  :deep(.el-menu-item),
  :deep(.el-sub-menu__title) {
    height: 50px;
    line-height: 50px;

    &:hover {
      background-color: $menu-hover !important;
    }
  }

  :deep(.el-menu-item.is-active) {
    background-color: $menu-active !important;
  }

  :deep(.el-sub-menu .el-menu-item) {
    min-width: $sidebar-width !important;
    padding-left: 50px !important;
  }
}
</style>
