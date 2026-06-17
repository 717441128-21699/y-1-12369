<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const pageTitle = computed(() => route.meta?.title || '页面开发中')
</script>

<template>
  <div class="placeholder-page">
    <el-card class="placeholder-card">
      <div class="placeholder-content">
        <el-icon :size="80" color="#909399">
          <Tools />
        </el-icon>
        <h2 class="placeholder-title">{{ pageTitle }}</h2>
        <p class="placeholder-desc">该页面正在开发中，敬请期待...</p>
        <el-tag type="info">路径: {{ route.path }}</el-tag>
      </div>
    </el-card>
  </div>
</template>

<style lang="scss" scoped>
.placeholder-page {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;

  .placeholder-card {
    width: 100%;
    max-width: 500px;

    .placeholder-content {
      text-align: center;
      padding: 40px 20px;

      .placeholder-title {
        font-size: 24px;
        font-weight: 600;
        color: #303133;
        margin: 20px 0 10px;
      }

      .placeholder-desc {
        font-size: 14px;
        color: #909399;
        margin-bottom: 20px;
      }
    }
  }
}
</style>
