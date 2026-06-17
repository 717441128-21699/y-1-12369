<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { getPublicTraceability, recordPublicQuery, getPublicQueryCount } from '@/api/traceability'

const route = useRoute()

const traceabilityCode = computed(() => route.params.code)
const traceabilityData = ref(null)
const queryCount = ref(0)
const loading = ref(true)
const activeTimeline = ref(0)

const fetchTraceabilityData = async () => {
  try {
    loading.value = true
    const [data, count] = await Promise.all([
      getPublicTraceability(traceabilityCode.value),
      getPublicQueryCount(traceabilityCode.value)
    ])
    traceabilityData.value = data
    queryCount.value = count?.count || 0
    await recordPublicQuery(traceabilityCode.value, {
      userAgent: navigator.userAgent,
      ip: ''
    })
  } catch (error) {
    console.error('Failed to fetch traceability data:', error)
  } finally {
    loading.value = false
  }
}

const timelineItems = computed(() => {
  if (!traceabilityData.value) return []
  const items = []
  if (traceabilityData.value.breeding) {
    items.push({
      type: 'breeding',
      title: '养殖环节',
      icon: 'HomeFilled',
      color: '#67c23a',
      data: traceabilityData.value.breeding
    })
  }
  if (traceabilityData.value.milking) {
    items.push({
      type: 'milking',
      title: '挤奶环节',
      icon: 'Cpu',
      color: '#409eff',
      data: traceabilityData.value.milking
    })
  }
  if (traceabilityData.value.transport) {
    items.push({
      type: 'transport',
      title: '运输环节',
      icon: 'Van',
      color: '#e6a23c',
      data: traceabilityData.value.transport
    })
  }
  if (traceabilityData.value.processing) {
    items.push({
      type: 'processing',
      title: '加工环节',
      icon: 'Setting',
      color: '#f56c6c',
      data: traceabilityData.value.processing
    })
  }
  return items
})

const qualityIndicators = computed(() => {
  if (!traceabilityData.value?.quality) return []
  const quality = traceabilityData.value.quality
  return [
    { label: '蛋白质含量', value: quality.protein, unit: '%', status: quality.protein >= 3.2 ? 'success' : 'warning' },
    { label: '脂肪含量', value: quality.fat, unit: '%', status: quality.fat >= 3.8 ? 'success' : 'warning' },
    { label: '乳糖含量', value: quality.lactose, unit: '%', status: 'success' },
    { label: '体细胞数', value: quality.somaticCell, unit: '/ml', status: quality.somaticCell < 400000 ? 'success' : 'warning' },
    { label: '菌落总数', value: quality.coliform, unit: 'cfu/ml', status: quality.coliform < 100000 ? 'success' : 'warning' },
    { label: '抗生素残留', value: quality.antibiotic ? '阳性' : '阴性', unit: '', status: quality.antibiotic ? 'danger' : 'success' }
  ]
})

onMounted(() => {
  fetchTraceabilityData()
})
</script>

<template>
  <div class="traceability-public">
    <div class="header-section">
      <div class="header-content">
        <div class="logo-area">
        <svg class="logo" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="30" cy="30" r="28" fill="#409eff" fill-opacity="0.1"/>
          <path d="M30 10L12 20L30 30L48 20L30 10Z" fill="#409eff"/>
          <path d="M12 35L30 45L48 35" stroke="#409eff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M12 27L30 37L48 27" stroke="#409eff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <div class="title">
          <h1>乳品质量溯源平台</h1>
          <p>全链路透明 · 品质看得见</p>
        </div>
      </div>
      <div class="query-count">
        <span class="count-number">{{ queryCount }}</span>
        <span class="count-label">查询次数</span>
      </div>
    </div>
  </div>

  <div class="content-section">
    <el-skeleton v-if="loading" :rows="10" animated />
    <template v-else-if="traceabilityData">
      <div class="product-info">
        <div class="product-image">
          <el-image
            :src="traceabilityData.product?.image || 'https://via.placeholder.com/200'"
            fit="cover"
          />
        </div>
        <div class="product-detail">
          <h2 class="product-name">{{ traceabilityData.product?.name || '优质纯牛奶' }}</h2>
          <div class="product-meta">
            <el-tag type="success" size="large">溯源码: {{ traceabilityCode }}</el-tag>
            <el-tag type="info" size="large">生产批次: {{ traceabilityData.product?.batchCode }}</el-tag>
            <el-tag type="warning" size="large">生产日期: {{ traceabilityData.product?.productionDate }}</el-tag>
          </div>
          <p class="product-desc">{{ traceabilityData.product?.description || '精选优质奶源，采用先进工艺，口感醇厚，营养丰富。' }}</p>
          <div class="product-specs">
            <div class="spec-item">
              <span class="spec-label">规格</span>
              <span class="spec-value">{{ traceabilityData.product?.spec || '250ml/盒' }}</span>
            </div>
            <div class="spec-item">
              <span class="spec-label">保质期</span>
              <span class="spec-value">{{ traceabilityData.product?.shelfLife || '6个月' }}</span>
            </div>
            <div class="spec-item">
              <span class="spec-label">储存条件</span>
              <span class="spec-value">{{ traceabilityData.product?.storage || '常温避光' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="section">
        <h3 class="section-title">
          <el-icon><TrendCharts /></el-icon>
          全链路溯源
        </h3>
        <el-steps
          :active="activeTimeline"
          finish-status="success"
          class="timeline-steps"
        >
          <el-step
            v-for="(item, index) in timelineItems"
            :key="item.type"
            :title="item.title"
            :icon="item.icon"
            @click.native="activeTimeline = index"
          />
        </el-steps>
        <div class="timeline-detail">
          <div v-if="timelineItems[activeTimeline]" class="timeline-content">
            <h4>{{ timelineItems[activeTimeline].title }}</h4>
            <div v-if="timelineItems[activeTimeline].type === 'breeding'" class="detail-grid">
              <div class="detail-item">
                <span class="detail-label">牧场名称</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.farmName }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">牛只编号</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.cowId }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">饲料类型</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.feedType }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">健康状态</span>
                <el-tag :type="timelineItems[activeTimeline].data.healthStatus === 'healthy' ? 'success' : 'warning'">
                  {{ timelineItems[activeTimeline].data.healthStatus === 'healthy' ? '健康' : '需关注' }}
                </el-tag>
              </div>
              <div class="detail-item">
                <span class="detail-label">养殖时间</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.time }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">负责人</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.operator }}</span>
              </div>
            </div>
            <div v-else-if="timelineItems[activeTimeline].type === 'milking'" class="detail-grid">
              <div class="detail-item">
                <span class="detail-label">挤奶时间</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.time }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">挤奶量</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.quantity }} kg</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">设备编号</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.equipmentId }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">操作员</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.operator }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">初检结果</span>
                <el-tag type="success">合格</el-tag>
              </div>
              <div class="detail-item">
                <span class="detail-label">批次号</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.batchNo }}</span>
              </div>
            </div>
            <div v-else-if="timelineItems[activeTimeline].type === 'transport'" class="detail-grid">
              <div class="detail-item">
                <span class="detail-label">运输车辆</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.vehicleNo }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">司机</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.driver }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">发车时间</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.departureTime }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">到达时间</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.arrivalTime }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">运输温度</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.temperature }}°C</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">运输状态</span>
                <el-tag type="success">已完成</el-tag>
              </div>
            </div>
            <div v-else-if="timelineItems[activeTimeline].type === 'processing'" class="detail-grid">
              <div class="detail-item">
                <span class="detail-label">加工厂</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.factoryName }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">加工时间</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.time }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">工艺类型</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.processType }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">杀菌温度</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.sterilizationTemp }}°C</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">质检结果</span>
                <el-tag type="success">合格</el-tag>
              </div>
              <div class="detail-item">
                <span class="detail-label">质检人员</span>
                <span class="detail-value">{{ timelineItems[activeTimeline].data.operator }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="section">
        <h3 class="section-title">
          <el-icon><DataLine /></el-icon>
          质量指标
        </h3>
        <div class="quality-grid">
          <div
            v-for="(item, index) in qualityIndicators"
            :key="index"
            class="quality-item"
          >
            <span class="quality-label">{{ item.label }}</span>
            <div class="quality-value">
              <span class="value-text">
                {{ item.value }}
                <span v-if="item.unit" class="value-unit">{{ item.unit }}</span>
              </span>
              <el-tag :type="item.status" size="small" round>
                {{ item.status === 'success' ? '正常' : item.status === 'warning' ? '注意' : '异常' }}
              </el-tag>
            </div>
          </div>
        </div>
      </div>

      <div class="section">
        <h3 class="section-title">
          <el-icon><HomeFilled /></el-icon>
          牧场信息
        </h3>
        <div class="farm-info">
          <div class="farm-detail">
            <h4>{{ traceabilityData.farm?.name || '智慧牧场' }}</h4>
            <p class="farm-address">
              <el-icon><Location /></el-icon>
              {{ traceabilityData.farm?.address || '内蒙古呼和浩特市和林格尔县' }}
            </p>
            <div class="farm-stats">
              <div class="stat-item">
                <span class="stat-value">{{ traceabilityData.farm?.cowCount || 1200 }}</span>
                <span class="stat-label">牛只数量</span>
              </div>
              <div class="stat-item">
                <span class="stat-value">{{ traceabilityData.farm?.area || 500 }}</span>
                <span class="stat-label">亩</span>
              </div>
              <div class="stat-item">
                <span class="stat-value">{{ traceabilityData.farm?.certificationCount || 5 }}</span>
                <span class="stat-label">认证资质</span>
              </div>
            </div>
            <div class="farm-description">
              {{ traceabilityData.farm?.description || '牧场采用现代化养殖技术，严格把控每一个环节，确保奶源品质。' }}
            </div>
          </div>
        </div>
      </div>
    </template>
    <el-empty v-else description="未找到该溯源码信息">
      <template #image>
        <el-icon :size="100"><Warning /></el-icon>
      </template>
    </el-empty>
  </div>

  <div class="footer-section">
    <p>© 2024 奶牛牧场智慧养殖平台 版权所有</p>
    <p>技术支持：智慧养殖团队</p>
  </div>
  </div>
</template>

<style lang="scss" scoped>
@import '@/styles/variables.scss';

.traceability-public {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding-bottom: 80px;
}

.header-section {
  background: linear-gradient(135deg, #409eff 0%, #667eea 100%);
  color: #fff;
  padding: 40px 20px;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 20px;

  .logo {
    width: 60px;
    height: 60px;
  }

  .title h1 {
    font-size: 28px;
    font-weight: 700;
    margin: 0 0 5px 0;
  }

  .title p {
    font-size: 14px;
    opacity: 0.9;
    margin: 0;
  }
}

.query-count {
  text-align: center;
  background: rgba(255, 255, 255, 0.2);
  padding: 15px 30px;
  border-radius: 12px;

  .count-number {
    display: block;
    font-size: 32px;
    font-weight: 700;
  }

  .count-label {
    font-size: 14px;
    opacity: 0.9;
  }
}

.content-section {
  max-width: 1200px;
  margin: -30px auto 0;
  padding: 0 20px;
}

.product-info {
  background: #fff;
  border-radius: 12px;
  padding: 30px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  display: flex;
  gap: 30px;

  .product-image {
    width: 200px;
    height: 200px;
    border-radius: 8px;
    overflow: hidden;
    flex-shrink: 0;
  }

  .product-detail {
    flex: 1;

    .product-name {
      font-size: 24px;
      font-weight: 700;
      color: #303133;
      margin: 0 0 15px 0;
    }

    .product-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 15px;
    }

    .product-desc {
      color: #606266;
      line-height: 1.6;
      margin-bottom: 20px;
    }

    .product-specs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 15px;

      .spec-item {
        display: flex;
        flex-direction: column;
        gap: 5px;

        .spec-label {
          font-size: 13px;
          color: #909399;
        }

        .spec-value {
          font-size: 15px;
          color: #303133;
          font-weight: 500;
        }
      }
    }
  }
}

.section {
  background: #fff;
  border-radius: 12px;
  padding: 30px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);

  .section-title {
    font-size: 18px;
    font-weight: 600;
    color: #303133;
    margin: 0 0 20px 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.timeline-steps {
  margin-bottom: 20px;

  :deep(.el-step) {
    cursor: pointer;
  }
}

.timeline-detail {
  background: #f5f7fa;
  border-radius: 8px;
  padding: 20px;

  .timeline-content h4 {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    margin: 0 0 15px 0;
  }

  .detail-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 15px;

    .detail-item {
      display: flex;
      flex-direction: column;
      gap: 5px;
      padding: 12px;
      background: #fff;
      border-radius: 6px;

      .detail-label {
        font-size: 13px;
        color: #909399;
      }

      .detail-value {
        font-size: 15px;
        color: #303133;
        font-weight: 500;
      }
    }
  }
}

.quality-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;

  .quality-item {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 15px;
    background: #f5f7fa;
    border-radius: 8px;

    .quality-label {
      font-size: 13px;
      color: #909399;
    }

    .quality-value {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .value-text {
        font-size: 20px;
        font-weight: 600;
        color: #303133;

        .value-unit {
          font-size: 14px;
          font-weight: normal;
          color: #606266;
          margin-left: 4px;
        }
      }
    }
  }
}

.farm-info {
  .farm-detail h4 {
    font-size: 18px;
    font-weight: 600;
    color: #303133;
    margin: 0 0 10px 0;
  }

  .farm-address {
    display: flex;
    align-items: center;
    gap: 6px;
    color: #606266;
    margin-bottom: 20px;
  }

  .farm-stats {
    display: flex;
    gap: 40px;
    margin-bottom: 20px;

    .stat-item {
      text-align: center;

      .stat-value {
        display: block;
        font-size: 28px;
        font-weight: 700;
        color: $primary-color;
      }

      .stat-label {
        font-size: 13px;
        color: #909399;
      }
    }
  }

  .farm-description {
    color: #606266;
    line-height: 1.6;
  }
}

.footer-section {
  text-align: center;
  color: #909399;
  padding: 30px 20px;
  font-size: 13px;

  p {
    margin: 5px 0;
  }
}

@media (max-width: 768px) {
  .product-info {
    flex-direction: column;
    align-items: center;
    text-align: center;

    .product-image {
      width: 150px;
      height: 150px;
    }

    .product-detail .product-meta {
      justify-content: center;
    }

    .product-detail .product-specs {
      grid-template-columns: 1fr;
    }
  }

  .timeline-detail .detail-grid,
  .quality-grid {
    grid-template-columns: 1fr;
  }

  .farm-stats {
    flex-direction: column;
    gap: 20px;
  }
}
</style>
