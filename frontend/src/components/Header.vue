<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/store/modules/app'
import { useUserStore } from '@/store/modules/user'
import { ElMessageBox } from 'element-plus'
import { getUnreadMessageCount } from '@/api/message'
import { getUnreadAlertCount, getRecentAlerts } from '@/api/alert'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const userStore = useUserStore()

const searchVisible = ref(false)
const searchKeyword = ref('')
const searchInput = ref()
const messageDropdown = ref()
const alertDropdown = ref()
const userDropdown = ref()
const unreadMessageCount = ref(0)
const unreadAlertCount = ref(0)
const recentAlerts = ref([])

const breadcrumbs = computed(() => {
  const matched = route.matched.filter(item => item.meta && item.meta.title)
  return matched.map(item => ({
    path: item.path,
    title: item.meta.title
  }))
})

const toggleSidebar = () => {
  appStore.toggleSidebar()
}

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '系统提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await userStore.logout()
    router.push('/login')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Logout error:', error)
    }
  }
}

const handleProfile = () => {
  router.push('/profile')
}

const handleChangePassword = () => {
  router.push('/change-password')
}

const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push({ path: '/search', query: { keyword: searchKeyword.value } })
    searchVisible.value = false
    searchKeyword.value = ''
  }
}

watch(searchVisible, (newVal) => {
  if (newVal) {
    nextTick(() => {
      searchInput.value?.focus()
    })
  }
})

const handleMessageClick = () => {
  router.push('/messages')
  messageDropdown.value?.hide()
}

const handleAlertClick = (alert) => {
  router.push(`/alerts/${alert.id}`)
}

const fetchUnreadCount = async () => {
  try {
    const [messageRes, alertRes, alertsRes] = await Promise.all([
      getUnreadMessageCount(),
      getUnreadAlertCount(),
      getRecentAlerts(5)
    ])
    unreadMessageCount.value = messageRes?.count || 0
    unreadAlertCount.value = alertRes?.count || 0
    recentAlerts.value = alertsRes || []
  } catch (error) {
    console.error('Failed to fetch unread count:', error)
  }
}

let timer = null

onMounted(() => {
  fetchUnreadCount()
  timer = setInterval(fetchUnreadCount, 60000)
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
})
</script>

<template>
  <div class="header-container">
    <div class="header-left">
      <div class="toggle-btn" @click="toggleSidebar">
        <el-icon :size="20">
          <Fold v-if="!appStore.sidebar.collapsed" />
          <Expand v-else />
        </el-icon>
      </div>
      <el-breadcrumb separator="/" class="breadcrumb">
        <el-breadcrumb-item v-for="(item, index) in breadcrumbs" :key="item.path">
          <span v-if="index === breadcrumbs.length - 1" class="current-crumb">{{ item.title }}</span>
          <router-link v-else :to="item.path">{{ item.title }}</router-link>
        </el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <div class="header-right">
      <div class="search-wrapper" :class="{ active: searchVisible }">
        <el-input
          v-if="searchVisible"
          v-model="searchKeyword"
          placeholder="搜索..."
          size="default"
          clearable
          @keyup.enter="handleSearch"
          @blur="searchVisible = false"
          ref="searchInput"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-icon v-else class="search-icon" :size="18" @click="searchVisible = true">
          <Search />
        </el-icon>
      </div>

      <el-dropdown ref="alertDropdown" trigger="click" placement="bottom">
        <div class="header-item">
          <el-badge :value="unreadAlertCount" :hidden="unreadAlertCount === 0" class="item">
            <el-icon :size="20"><Bell /></el-icon>
          </el-badge>
        </div>
        <template #dropdown>
          <el-dropdown-menu class="notification-dropdown">
            <div class="dropdown-header">
              <span>预警通知</span>
              <span class="header-count">{{ unreadAlertCount }}条未读</span>
            </div>
            <el-scrollbar max-height="300px">
              <el-dropdown-item
                v-for="alert in recentAlerts"
                :key="alert.id"
                @click.stop="handleAlertClick(alert)"
                class="notification-item"
              >
                <div class="notification-content">
                  <div class="notification-title">
                    <el-tag :type="alert.level === 'high' ? 'danger' : alert.level === 'medium' ? 'warning' : 'info'" size="small">
                      {{ alert.level === 'high' ? '高' : alert.level === 'medium' ? '中' : '低' }}
                    </el-tag>
                    <span class="title-text">{{ alert.title }}</span>
                  </div>
                  <div class="notification-time">{{ alert.createdAt }}</div>
                </div>
              </el-dropdown-item>
              <el-dropdown-item v-if="recentAlerts.length === 0" disabled>
                暂无预警通知
              </el-dropdown-item>
            </el-scrollbar>
            <div class="dropdown-footer">
              <router-link to="/alerts">查看全部</router-link>
            </div>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <el-dropdown ref="messageDropdown" trigger="click" placement="bottom">
        <div class="header-item">
          <el-badge :value="unreadMessageCount" :hidden="unreadMessageCount === 0" class="item">
            <el-icon :size="20"><Message /></el-icon>
          </el-badge>
        </div>
        <template #dropdown>
          <el-dropdown-menu class="notification-dropdown">
            <div class="dropdown-header">
              <span>消息中心</span>
              <span class="header-count">{{ unreadMessageCount }}条未读</span>
            </div>
            <el-scrollbar max-height="300px">
              <el-dropdown-item @click.stop="handleMessageClick">
                查看全部消息
              </el-dropdown-item>
            </el-scrollbar>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <el-dropdown ref="userDropdown" trigger="click" placement="bottom">
        <div class="header-item user-info">
          <el-avatar :size="32" :src="userStore.avatar">
            {{ userStore.nickname?.charAt(0) || 'U' }}
          </el-avatar>
          <span v-if="!appStore.sidebar.collapsed" class="username">{{ userStore.nickname || userStore.username }}</span>
          <el-icon><ArrowDown /></el-icon>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="handleProfile">
              <el-icon><User /></el-icon>
              个人中心
            </el-dropdown-item>
            <el-dropdown-item @click="handleChangePassword">
              <el-icon><Lock /></el-icon>
              修改密码
            </el-dropdown-item>
            <el-dropdown-item divided @click="handleLogout">
              <el-icon><SwitchButton /></el-icon>
              退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@import '@/styles/variables.scss';

.header-container {
  height: $header-height;
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  position: relative;
  z-index: 1000;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.toggle-btn {
  cursor: pointer;
  padding: 8px;
  border-radius: 4px;
  transition: background-color 0.3s;

  &:hover {
    background-color: #f5f7fa;
  }
}

.breadcrumb {
  font-size: 14px;

  :deep(.el-breadcrumb__item) {
    .el-breadcrumb__inner {
      color: #606266;
      font-weight: 500;

      &.is-link {
        color: #909399;

        &:hover {
          color: $primary-color;
        }
      }
    }
  }

  .current-crumb {
    color: #303133;
    font-weight: 600;
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-wrapper {
  display: flex;
  align-items: center;
  transition: all 0.3s;

  .search-icon {
    cursor: pointer;
    padding: 8px;
    border-radius: 4px;
    color: #606266;

    &:hover {
      color: $primary-color;
      background-color: #f5f7fa;
    }
  }

  &.active {
    .search-icon {
      display: none;
    }
  }
}

.header-item {
  position: relative;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 4px;
  color: #606266;
  transition: all 0.3s;

  &:hover {
    background-color: #f5f7fa;
    color: $primary-color;
  }
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;

  .username {
    font-size: 14px;
    color: #303133;
  }
}

.notification-dropdown {
  min-width: 320px;
  padding: 0;
}

.dropdown-header {
  padding: 12px 16px;
  border-bottom: 1px solid #ebeef5;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  color: #303133;

  .header-count {
    font-size: 12px;
    color: $primary-color;
    font-weight: normal;
  }
}

.notification-item {
  padding: 12px 16px;
  border-bottom: 1px solid #f2f6fc;

  &:last-child {
    border-bottom: none;
  }

  .notification-content {
    .notification-title {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;

      .title-text {
        font-size: 14px;
        color: #303133;
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    .notification-time {
      font-size: 12px;
      color: #909399;
    }
  }
}

.dropdown-footer {
  padding: 8px 16px;
  border-top: 1px solid #ebeef5;
  text-align: center;

  a {
    color: $primary-color;
    font-size: 13px;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
