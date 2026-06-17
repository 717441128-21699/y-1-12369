import request from '@/utils/request'

export function getAlertList(params) {
  return request({
    url: '/alerts',
    method: 'get',
    params
  })
}

export function getAlertDetail(id) {
  return request({
    url: `/alerts/${id}`,
    method: 'get'
  })
}

export function createAlert(data) {
  return request({
    url: '/alerts',
    method: 'post',
    data
  })
}

export function updateAlert(id, data) {
  return request({
    url: `/alerts/${id}`,
    method: 'put',
    data
  })
}

export function deleteAlert(id) {
  return request({
    url: `/alerts/${id}`,
    method: 'delete'
  })
}

export function handleAlert(id, data) {
  return request({
    url: `/alerts/${id}/handle`,
    method: 'post',
    data
  })
}

export function batchHandleAlerts(data) {
  return request({
    url: '/alerts/batch-handle',
    method: 'post',
    data
  })
}

export function getAlertStats(params) {
  return request({
    url: '/alerts/stats',
    method: 'get',
    params
  })
}

export function getAlertTrend(params) {
  return request({
    url: '/alerts/trend',
    method: 'get',
    params
  })
}

export function getAlertTypes() {
  return request({
    url: '/alerts/types',
    method: 'get'
  })
}

export function getAlertRules(params) {
  return request({
    url: '/alerts/rules',
    method: 'get',
    params
  })
}

export function createAlertRule(data) {
  return request({
    url: '/alerts/rules',
    method: 'post',
    data
  })
}

export function updateAlertRule(id, data) {
  return request({
    url: `/alerts/rules/${id}`,
    method: 'put',
    data
  })
}

export function deleteAlertRule(id) {
  return request({
    url: `/alerts/rules/${id}`,
    method: 'delete'
  })
}

export function toggleAlertRule(id, enabled) {
  return request({
    url: `/alerts/rules/${id}/toggle`,
    method: 'put',
    data: { enabled }
  })
}

export function getRecentAlerts(limit) {
  return request({
    url: '/alerts/recent',
    method: 'get',
    params: { limit }
  })
}

export function getUnreadAlertCount() {
  return request({
    url: '/alerts/unread-count',
    method: 'get'
  })
}

export function markAlertAsRead(id) {
  return request({
    url: `/alerts/${id}/read`,
    method: 'put'
  })
}

export function markAllAlertsAsRead() {
  return request({
    url: '/alerts/read-all',
    method: 'put'
  })
}

export function exportAlerts(params) {
  return request({
    url: '/alerts/export',
    method: 'get',
    params,
    responseType: 'blob'
  })
}
