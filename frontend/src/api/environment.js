import request from '@/utils/request'

export function getEnvironmentMonitorData(params) {
  return request({
    url: '/environment/monitor',
    method: 'get',
    params
  })
}

export function getRealtimeMonitorData(barnId) {
  return request({
    url: `/environment/monitor/realtime/${barnId}`,
    method: 'get'
  })
}

export function getEnvironmentHistoryData(params) {
  return request({
    url: '/environment/monitor/history',
    method: 'get',
    params
  })
}

export function getEnvironmentTrend(params) {
  return request({
    url: '/environment/monitor/trend',
    method: 'get',
    params
  })
}

export function getEnvironmentEquipment(params) {
  return request({
    url: '/environment/equipment',
    method: 'get',
    params
  })
}

export function createEnvironmentEquipment(data) {
  return request({
    url: '/environment/equipment',
    method: 'post',
    data
  })
}

export function updateEnvironmentEquipment(id, data) {
  return request({
    url: `/environment/equipment/${id}`,
    method: 'put',
    data
  })
}

export function deleteEnvironmentEquipment(id) {
  return request({
    url: `/environment/equipment/${id}`,
    method: 'delete'
  })
}

export function controlEquipment(id, action) {
  return request({
    url: `/environment/equipment/${id}/control`,
    method: 'post',
    data: { action }
  })
}

export function getEquipmentStatus(id) {
  return request({
    url: `/environment/equipment/${id}/status`,
    method: 'get'
  })
}

export function getEnvironmentThresholds(params) {
  return request({
    url: '/environment/thresholds',
    method: 'get',
    params
  })
}

export function createEnvironmentThreshold(data) {
  return request({
    url: '/environment/thresholds',
    method: 'post',
    data
  })
}

export function updateEnvironmentThreshold(id, data) {
  return request({
    url: `/environment/thresholds/${id}`,
    method: 'put',
    data
  })
}

export function deleteEnvironmentThreshold(id) {
  return request({
    url: `/environment/thresholds/${id}`,
    method: 'delete'
  })
}

export function getEnvironmentAlerts(params) {
  return request({
    url: '/environment/alerts',
    method: 'get',
    params
  })
}

export function getEnvironmentStats(params) {
  return request({
    url: '/environment/stats',
    method: 'get',
    params
  })
}

export function exportMonitorReport(params) {
  return request({
    url: '/environment/monitor/export',
    method: 'get',
    params,
    responseType: 'blob'
  })
}
