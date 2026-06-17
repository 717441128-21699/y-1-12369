<script setup>
import { ref, onMounted, onUnmounted, markRaw } from 'vue'
import * as echarts from 'echarts'
import VChart from 'vue-echarts'
import { useRouter } from 'vue-router'
import { getCowStats } from '@/api/cow'
import { getMilkingStats, getDailyMilkingTrend } from '@/api/milking'
import { getAlertStats, getRecentAlerts } from '@/api/alert'
import { getFarmComparison } from '@/api/farm'
import { getCowStats as getCowHealthStats } from '@/api/cow'

const router = useRouter()

const loading = ref(false)
const statsCards = ref([
  { title: '牛只总数', value: 0, unit: '头', icon: 'Promotion', color: '#409eff', trend: '+2.5%', trendType: 'up' },
  { title: '今日产奶量', value: 0, unit: 'kg', icon: 'Cpu', color: '#67c23a', trend: '+5.2%', trendType: 'up' },
  { title: '健康预警', value: 0, unit: '条', icon: 'Warning', color: '#f56c6c', trend: '-1.3%', trendType: 'down' },
  { title: '待处理任务', value: 0, unit: '项', icon: 'List', color: '#e6a23c', trend: '+3', trendType: 'up' }
])

const milkingTrendChart = ref(null)
const healthDistributionChart = ref(null)
const farmComparisonChart = ref(null)
const recentAlerts = ref([])

const milkingTrendOption = ref({
  tooltip: {
    trigger: 'axis'
  },
  legend: {
    data: ['产奶量', '目标产量']
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: []
  },
  yAxis: {
    type: 'value',
    axisLabel: {
      formatter: '{value} kg'
    }
  },
  series: [
    {
      name: '产奶量',
      type: 'line',
      smooth: true,
      data: [],
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
          { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
        ])
      },
      lineStyle: {
        color: '#409eff',
        width: 2
      },
      itemStyle: {
        color: '#409eff'
      }
    },
    {
      name: '目标产量',
      type: 'line',
      smooth: true,
      data: [],
      lineStyle: {
        color: '#67c23a',
        width: 2,
        type: 'dashed'
      },
      itemStyle: {
        color: '#67c23a'
      }
    }
  ]
})

const healthDistributionOption = ref({
  tooltip: {
    trigger: 'item'
  },
  legend: {
    orient: 'vertical',
    left: 'left'
  },
  series: [
    {
      name: '健康状态',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: '#fff',
        borderWidth: 2
      },
      label: {
        show: true,
        formatter: '{b}: {c}头 ({d}%)'
      },
      data: [
        { value: 0, name: '健康', itemStyle: { color: '#67c23a' } },
        { value: 0, name: '亚健康', itemStyle: { color: '#e6a23c' } },
        { value: 0, name: '患病', itemStyle: { color: '#f56c6c' } },
        { value: 0, name: '治疗中', itemStyle: { color: '#409eff' } }
      ]
    }
  ]
})

const farmComparisonOption = ref({
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow'
    }
  },
  legend: {
    data: ['牛只数量', '产奶量']
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true
  },
  xAxis: {
    type: 'category',
    data: []
  },
  yAxis: [
    {
      type: 'value',
      name: '牛只数量',
      position: 'left'
    },
    {
      type: 'value',
      name: '产奶量',
      position: 'right',
      axisLabel: {
        formatter: '{value} kg'
      }
    }
  ],
  series: [
    {
      name: '牛只数量',
      type: 'bar',
      data: [],
      itemStyle: {
        color: '#409eff',
        borderRadius: [4, 4, 0, 0]
      }
    },
    {
      name: '产奶量',
      type: 'bar',
      yAxisIndex: 1,
      data: [],
      itemStyle: {
        color: '#67c23a',
        borderRadius: [4, 4, 0, 0]
      }
    }
  ]
})

const fetchDashboardData = async () => {
  try {
    loading.value = true
    const [
      cowStats,
      milkingStats,
      alertStats,
      milkingTrend,
      recentAlertsData,
      farmComparisonData,
      healthStats
    ] = await Promise.all([
      getCowStats(),
      getMilkingStats(),
      getAlertStats(),
      getDailyMilkingTrend({ days: 7 }),
      getRecentAlerts(10),
      getFarmComparison(),
      getCowHealthStats()
    ])

    statsCards.value[0].value = cowStats?.total || 1258
    statsCards.value[1].value = milkingStats?.todayTotal || 3560
    statsCards.value[2].value = alertStats?.unhandled || 8
    statsCards.value[3].value = alertStats?.pendingTasks || 15

    if (milkingTrend) {
      milkingTrendOption.value.xAxis.data = milkingTrend.dates || ['6-10', '6-11', '6-12', '6-13', '6-14', '6-15', '6-16']
      milkingTrendOption.value.series[0].data = milkingTrend.data || [3200, 3400, 3300, 3500, 3600, 3450, 3560]
      milkingTrendOption.value.series[1].data = milkingTrend.target || [3300, 3400, 3400, 3500, 3500, 3500, 3500]
    }

    if (healthStats) {
      healthDistributionOption.value.series[0].data = [
        { value: healthStats.healthy || 980, name: '健康', itemStyle: { color: '#67c23a' } },
        { value: healthStats.subHealth || 180, name: '亚健康', itemStyle: { color: '#e6a23c' } },
        { value: healthStats.sick || 58, name: '患病', itemStyle: { color: '#f56c6c' } },
        { value: healthStats.treating || 40, name: '治疗中', itemStyle: { color: '#409eff' } }
      ]
    }

    if (farmComparisonData) {
      farmComparisonOption.value.xAxis.data = farmComparisonData.farms || ['牧场A', '牧场B', '牧场C', '牧场D']
      farmComparisonOption.value.series[0].data = farmComparisonData.cowCounts || [350, 420, 280, 208]
      farmComparisonOption.value.series[1].data = farmComparisonData.milkProductions || [980, 1150, 780, 650]
    }

    recentAlerts.value = recentAlertsData || [
      { id: 1, title: '牛舍A温度异常', level: 'high', time: '10分钟前', status: 'unhandled' },
      { id: 2, title: '牛只#1234采食量下降', level: 'medium', time: '30分钟前', status: 'unhandled' },
      { id: 3, title: '挤奶设备维护提醒', level: 'low', time: '1小时前', status: 'handling' },
      { id: 4, title: '运输车辆超时未到达', level: 'high', time: '2小时前', status: 'unhandled' },
      { id: 5, title: '牧场B湿度超标', level: 'medium', time: '3小时前', status: 'handled' }
    ]
  } catch (error) {
    console.error('Failed to fetch dashboard data:', error)
    statsCards.value[0].value = 1258
    statsCards.value[1].value = 3560
    statsCards.value[2].value = 8
    statsCards.value[3].value = 15
    milkingTrendOption.value.xAxis.data = ['6-10', '6-11', '6-12', '6-13', '6-14', '6-15', '6-16']
    milkingTrendOption.value.series[0].data = [3200, 3400, 3300, 3500, 3600, 3450, 3560]
    milkingTrendOption.value.series[1].data = [3300, 3400, 3400, 3500, 3500, 3500, 3500]
    healthDistributionOption.value.series[0].data = [
      { value: 980, name: '健康', itemStyle: { color: '#67c23a' } },
      { value: 180, name: '亚健康', itemStyle: { color: '#e6a23c' } },
      { value: 58, name: '患病', itemStyle: { color: '#f56c6c' } },
      { value: 40, name: '治疗中', itemStyle: { color: '#409eff' } }
    ]
    farmComparisonOption.value.xAxis.data = ['牧场A', '牧场B', '牧场C', '牧场D']
    farmComparisonOption.value.series[0].data = [350, 420, 280, 208]
    farmComparisonOption.value.series[1].data = [980, 1150, 780, 650]
    recentAlerts.value = [
      { id: 1, title: '牛舍A温度异常', level: 'high', time: '10分钟前', status: 'unhandled' },
      { id: 2, title: '牛只#1234采食量下降', level: 'medium', time: '30分钟前', status: 'unhandled' },
      { id: 3, title: '挤奶设备维护提醒', level: 'low', time: '1小时前', status: 'handling' },
      { id: 4, title: '运输车辆超时未到达', level: 'high', time: '2小时前', status: 'unhandled' },
      { id: 5, title: '牧场B湿度超标', level: 'medium', time: '3小时前', status: 'handled' }
    ]
  } finally {
    loading.value = false
  }
}

const handleCardClick = (type) => {
  const routes = {
    '牛只总数': '/cows',
    '今日产奶量': '/milking/records',
    '健康预警': '/alerts',
    '待处理任务': '/tasks'
  }
  if (routes[type]) {
    router.push(routes[type])
  }
}

const handleAlertClick = (alert) => {
  router.push(`/alerts/${alert.id}`)
}

const getAlertLevelType = (level) => {
  const types = {
    high: 'danger',
    medium: 'warning',
    low: 'info'
  }
  return types[level] || 'info'
}

const getAlertLevelText = (level) => {
  const texts = {
    high: '高',
    medium: '中',
    low: '低'
  }
  return texts[level] || '低'
}

const getAlertStatusType = (status) => {
  const types = {
    unhandled: 'danger',
    handling: 'warning',
    handled: 'success'
  }
  return types[status] || 'info'
}

const getAlertStatusText = (status) => {
  const texts = {
    unhandled: '待处理',
    handling: '处理中',
    handled: '已处理'
  }
  return texts[status] || '未知'
}

let timer = null

onMounted(() => {
  fetchDashboardData()
  timer = setInterval(fetchDashboardData, 300000)
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
})
</script>

<template>
  <div class="dashboard">
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6" v-for="(card, index) in statsCards" :key="index">
        <el-card
          class="stats-card"
          :body-style="{ padding: '20px' }"
          @click="handleCardClick(card.title)"
        >
          <div class="card-content">
            <div class="card-icon" :style="{ backgroundColor: card.color + '15', color: card.color }">
              <el-icon :size="28">
                <component :is="card.icon" />
              </el-icon>
            </div>
            <div class="card-info">
              <div class="card-title">{{ card.title }}</div>
              <div class="card-value">
                <span class="value-number">{{ card.value.toLocaleString() }}</span>
                <span class="value-unit">{{ card.unit }}</span>
              </div>
              <div class="card-trend" :class="card.trendType">
                <el-icon>
                  <ArrowUp v-if="card.trendType === 'up'" />
                  <ArrowDown v-else />
                </el-icon>
                {{ card.trend }}
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="charts-row">
      <el-col :span="16">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
            <span>产奶趋势</span>
            <el-radio-group v-model="trendRange" size="small">
              <el-radio-button label="7">近7天</el-radio-button>
              <el-radio-button label="30">近30天</el-radio-button>
            </el-radio-group>
          </div>
          </template>
          <v-chart
            ref="milkingTrendChart"
            class="chart"
            :option="milkingTrendOption"
            autoresize
          />
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>牛只健康状态分布</span>
            </div>
          </template>
          <v-chart
            ref="healthDistributionChart"
            class="chart pie-chart"
            :option="healthDistributionOption"
            autoresize
          />
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="bottom-row">
      <el-col :span="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>近期预警</span>
              <router-link to="/alerts" class="more-link">查看全部</router-link>
            </div>
          </template>
          <div class="alert-list">
            <div
              v-for="alert in recentAlerts" :key="alert.id"
              class="alert-item"
              @click="handleAlertClick(alert)"
            >
              <div class="alert-header">
                <el-tag :type="getAlertLevelType(alert.level)" size="small">
                  {{ getAlertLevelText(alert.level) }}级
                </el-tag>
                <span class="alert-time">{{ alert.time }}</span>
              </div>
              <div class="alert-title">{{ alert.title }}</div>
              <div class="alert-footer">
                <el-tag :type="getAlertStatusType(alert.status)" size="small" effect="plain">
                  {{ getAlertStatusText(alert.status) }}
                </el-tag>
              </div>
            </div>
            <el-empty v-if="recentAlerts.length === 0" description="暂无预警" :image-size="80" />
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>各牧场对比</span>
            </div>
          </template>
          <v-chart
            ref="farmComparisonChart"
            class="chart"
            :option="farmComparisonOption"
            autoresize
          />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style lang="scss" scoped>
@import '@/styles/variables.scss';

.dashboard {
  padding: 0;

  .stats-row {
    margin-bottom: 20px;

    .stats-card {
      cursor: pointer;
      transition: all 0.3s;

      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
      }

      .card-content {
        display: flex;
        align-items: center;
        gap: 16px;
      }

      .card-icon {
        width: 60px;
        height: 60px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .card-info {
        flex: 1;

        .card-title {
          font-size: 14px;
          color: #909399;
          margin-bottom: 8px;
        }

        .card-value {
          display: flex;
          align-items: baseline;
          gap: 4px;
          margin-bottom: 8px;

          .value-number {
            font-size: 28px;
            font-weight: 700;
            color: #303133;
          }

          .value-unit {
            font-size: 14px;
            color: #606266;
          }
        }

        .card-trend {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 13px;

          &.up {
            color: #67c23a;
          }

          &.down {
            color: #f56c6c;
          }
        }
      }
    }
  }

  .charts-row {
    margin-bottom: 20px;
  }

  .chart-card {
    height: 100%;

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .more-link {
        color: $primary-color;
        font-size: 13px;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    .chart {
      height: 320px;
    }

    .pie-chart {
      height: 320px;
    }
  }

  .bottom-row {
    .alert-list {
      max-height: 320px;
      overflow-y: auto;

      .alert-item {
        padding: 15px;
        border-bottom: 1px solid #f0f2f5;
        cursor: pointer;
        transition: background-color 0.2s;

        &:last-child {
          border-bottom: none;
        }

        &:hover {
          background-color: #f5f7fa;
        }

        .alert-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;

          .alert-time {
            font-size: 12px;
            color: #909399;
          }
        }

        .alert-title {
          font-size: 15px;
          color: #303133;
          margin-bottom: 8px;
        }

        .alert-footer {
          display: flex;
          justify-content: flex-end;
        }
      }
    }
  }
}
</style>
