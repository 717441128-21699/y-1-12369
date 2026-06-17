import { createRouter, createWebHistory } from 'vue-router'
import NProgress from 'nprogress'
import { useUserStore } from '../store/modules/user'
import { ElMessage } from 'element-plus'

NProgress.configure({ showSpinner: false })

const publicRoutes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/login/index.vue'),
    meta: {
      title: '登录',
      hidden: true
    }
  },
  {
    path: '/traceability/:code',
    name: 'ConsumerTraceability',
    component: () => import('../views/traceability/public.vue'),
    meta: {
      title: '溯源查询',
      hidden: true,
      noAuth: true
    }
  },
  {
    path: '/404',
    name: '404',
    component: () => import('../views/error/404.vue'),
    meta: {
      title: '页面不存在',
      hidden: true,
      noAuth: true
    }
  },
  {
    path: '/403',
    name: '403',
    component: () => import('../views/error/403.vue'),
    meta: {
      title: '无权限访问',
      hidden: true,
      noAuth: true
    }
  }
]

const asyncRoutes = [
  {
    path: '/',
    component: () => import('../layout/index.vue'),
    redirect: '/dashboard',
    meta: {
      requiredAuth: true
    },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/dashboard/index.vue'),
        meta: {
          title: '仪表盘',
          icon: 'DataAnalysis',
          roles: ['admin', 'manager', 'operator']
        }
      },
      {
        path: 'farms',
        name: 'Farms',
        component: () => import('../views/farm/index.vue'),
        meta: {
          title: '牧场管理',
          icon: 'HomeFilled',
          roles: ['admin', 'manager']
        }
      },
      {
        path: 'barns',
        name: 'Barns',
        component: () => import('../views/barn/index.vue'),
        meta: {
          title: '牛舍管理',
          icon: 'OfficeBuilding',
          roles: ['admin', 'manager', 'operator']
        }
      },
      {
        path: 'cows',
        name: 'Cows',
        component: () => import('../views/cow/index.vue'),
        meta: {
          title: '牛只管理',
          icon: 'Promotion',
          roles: ['admin', 'manager', 'operator']
        }
      },
      {
        path: 'ear-tags',
        name: 'EarTags',
        component: () => import('../views/ear-tag/index.vue'),
        meta: {
          title: '耳标管理',
          icon: 'PriceTag',
          roles: ['admin', 'manager', 'operator']
        }
      },
      {
        path: 'milking',
        name: 'Milking',
        redirect: '/milking/records',
        meta: {
          title: '挤奶管理',
          icon: 'Cpu',
          roles: ['admin', 'manager', 'operator', 'milker']
        },
        children: [
          {
            path: 'records',
            name: 'MilkingRecords',
            component: () => import('../views/milking/records.vue'),
            meta: {
              title: '挤奶记录',
              icon: 'Document',
              roles: ['admin', 'manager', 'operator', 'milker']
            }
          },
          {
            path: 'batches',
            name: 'MilkingBatches',
            component: () => import('../views/milking/batches.vue'),
            meta: {
              title: '牛奶批次',
              icon: 'Box',
              roles: ['admin', 'manager', 'operator']
            }
          }
        ]
      },
      {
        path: 'transport',
        name: 'Transport',
        redirect: '/transport/requirements',
        meta: {
          title: '运输管理',
          icon: 'Van',
          roles: ['admin', 'manager', 'logistics']
        },
        children: [
          {
            path: 'requirements',
            name: 'TransportRequirements',
            component: () => import('../views/transport/requirements.vue'),
            meta: {
              title: '原料奶需求',
              icon: 'List',
              roles: ['admin', 'manager', 'logistics']
            }
          },
          {
            path: 'vehicles',
            name: 'TransportVehicles',
            component: () => import('../views/transport/vehicles.vue'),
            meta: {
              title: '运输车辆',
              icon: 'Truck',
              roles: ['admin', 'manager', 'logistics']
            }
          },
          {
            path: 'orders',
            name: 'TransportOrders',
            component: () => import('../views/transport/orders.vue'),
            meta: {
              title: '调拨单管理',
              icon: 'Tickets',
              roles: ['admin', 'manager', 'logistics']
            }
          }
        ]
      },
      {
        path: 'environment',
        name: 'Environment',
        redirect: '/environment/monitor',
        meta: {
          title: '环境管理',
          icon: 'Monitor',
          roles: ['admin', 'manager', 'operator']
        },
        children: [
          {
            path: 'monitor',
            name: 'EnvironmentMonitor',
            component: () => import('../views/environment/monitor.vue'),
            meta: {
              title: '环境监测',
              icon: 'TrendCharts',
              roles: ['admin', 'manager', 'operator']
            }
          },
          {
            path: 'equipment',
            name: 'EnvironmentEquipment',
            component: () => import('../views/environment/equipment.vue'),
            meta: {
              title: '设备管理',
              icon: 'Setting',
              roles: ['admin', 'manager']
            }
          },
          {
            path: 'thresholds',
            name: 'EnvironmentThresholds',
            component: () => import('../views/environment/thresholds.vue'),
            meta: {
              title: '阈值配置',
              icon: 'Slider',
              roles: ['admin', 'manager']
            }
          }
        ]
      },
      {
        path: 'finance',
        name: 'Finance',
        redirect: '/finance/dashboard',
        meta: {
          title: '财务管理',
          icon: 'Money',
          roles: ['admin', 'manager', 'accountant']
        },
        children: [
          {
            path: 'reports',
            name: 'FinanceReports',
            component: () => import('../views/finance/reports.vue'),
            meta: {
              title: '财务报表',
              icon: 'DocumentCopy',
              roles: ['admin', 'manager', 'accountant']
            }
          },
          {
            path: 'dashboard',
            name: 'FinanceDashboard',
            component: () => import('../views/finance/dashboard.vue'),
            meta: {
              title: '财务分析',
              icon: 'PieChart',
              roles: ['admin', 'manager', 'accountant']
            }
          }
        ]
      },
      {
        path: 'alerts',
        name: 'Alerts',
        component: () => import('../views/alert/index.vue'),
        meta: {
          title: '预警管理',
          icon: 'Bell',
          roles: ['admin', 'manager', 'operator']
        }
      },
      {
        path: 'messages',
        name: 'Messages',
        component: () => import('../views/message/index.vue'),
        meta: {
          title: '消息中心',
          icon: 'ChatDotRound',
          roles: ['admin', 'manager', 'operator', 'milker', 'logistics', 'accountant']
        }
      },
      {
        path: 'traceability',
        name: 'Traceability',
        redirect: '/traceability/list',
        meta: {
          title: '溯源管理',
          icon: 'Search',
          roles: ['admin', 'manager', 'operator']
        },
        children: [
          {
            path: 'list',
            name: 'TraceabilityList',
            component: () => import('../views/traceability/list.vue'),
            meta: {
              title: '溯源列表',
              icon: 'Menu',
              roles: ['admin', 'manager', 'operator']
            }
          }
        ]
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('../views/user/index.vue'),
        meta: {
          title: '用户管理',
          icon: 'User',
          roles: ['admin']
        }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/404',
    meta: {
      hidden: true
    }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes: [...publicRoutes, ...asyncRoutes],
  scrollBehavior: () => ({ top: 0 })
})

const whiteList = ['/login', '/404', '/403']

router.beforeEach(async (to, from, next) => {
  NProgress.start()
  document.title = to.meta.title ? `${to.meta.title} - 奶牛牧场智慧养殖平台` : '奶牛牧场智慧养殖平台'

  const userStore = useUserStore()

  if (to.meta.noAuth) {
    return next()
  }

  if (whiteList.includes(to.path)) {
    if (userStore.token) {
      return next('/')
    }
    return next()
  }

  if (!userStore.token) {
    return next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
  }

  if (!userStore.userInfo) {
    try {
      await userStore.getUserInfo()
    } catch (error) {
      await userStore.logout()
      ElMessage.error('获取用户信息失败，请重新登录')
      return next(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
    }
  }

  if (to.meta.roles && to.meta.roles.length > 0) {
    const hasRole = userStore.hasAnyRole(to.meta.roles)
    if (!hasRole) {
      ElMessage.error('暂无权限访问该页面')
      return next('/403')
    }
  }

  if (to.meta.permission && !userStore.hasPermission(to.meta.permission)) {
    ElMessage.error('暂无权限访问该页面')
    return next('/403')
  }

  next()
})

router.afterEach(() => {
  NProgress.done()
})

export function filterRoutesByRoles(routes, roles) {
  const result = []
  routes.forEach(route => {
    const tmp = { ...route }
    if (hasRoutePermission(tmp, roles)) {
      if (tmp.children) {
        tmp.children = filterRoutesByRoles(tmp.children, roles)
      }
      result.push(tmp)
    }
  })
  return result
}

function hasRoutePermission(route, roles) {
  if (route.meta && route.meta.roles) {
    return roles.some(role => route.meta.roles.includes(role))
  }
  return true
}

export function getMenuRoutes(userRoles) {
  const allRoutes = asyncRoutes.find(r => r.path === '/')?.children || []
  return filterRoutesByRoles(allRoutes, userRoles)
}

export default router
