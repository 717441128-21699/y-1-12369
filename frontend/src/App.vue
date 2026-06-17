<template>
  <el-config-provider :locale="zhCn">
    <router-view />
  </el-config-provider>
</template>

<script setup>
import { onMounted } from 'vue'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import { useUserStore } from './store/modules/user'
import { useSocketStore } from './store/modules/socket'

const userStore = useUserStore()
const socketStore = useSocketStore()

onMounted(() => {
  userStore.restoreToken()
  if (userStore.token) {
    userStore.getUserInfo()
    socketStore.connect()
  }
})
</script>

<style lang="scss">
#app {
  height: 100vh;
  width: 100%;
}
</style>
