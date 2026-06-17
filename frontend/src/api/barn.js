import request from '@/utils/request'

export function getBarnList(params) {
  return request({
    url: '/barns',
    method: 'get',
    params
  })
}

export function getBarnDetail(id) {
  return request({
    url: `/barns/${id}`,
    method: 'get'
  })
}

export function createBarn(data) {
  return request({
    url: '/barns',
    method: 'post',
    data
  })
}

export function updateBarn(id, data) {
  return request({
    url: `/barns/${id}`,
    method: 'put',
    data
  })
}

export function deleteBarn(id) {
  return request({
    url: `/barns/${id}`,
    method: 'delete'
  })
}

export function getBarnOptions(farmId) {
  return request({
    url: '/barns/options',
    method: 'get',
    params: { farmId }
  })
}

export function getBarnStats(params) {
  return request({
    url: '/barns/stats',
    method: 'get',
    params
  })
}

export function getBarnCows(barnId, params) {
  return request({
    url: `/barns/${barnId}/cows`,
    method: 'get',
    params
  })
}

export function getBarnCowCount(barnId) {
  return request({
    url: `/barns/${barnId}/cow-count`,
    method: 'get'
  })
}

export function getBarnMilkingStats(barnId, params) {
  return request({
    url: `/barns/${barnId}/milking-stats`,
    method: 'get',
    params
  })
}

export function getBarnEnvironmentData(barnId, params) {
  return request({
    url: `/barns/${barnId}/environment`,
    method: 'get',
    params
  })
}

export function getBarnRealtimeEnvironment(barnId) {
  return request({
    url: `/barns/${barnId}/environment/realtime`,
    method: 'get'
  })
}

export function getBarnEnvironmentHistory(barnId, params) {
  return request({
    url: `/barns/${barnId}/environment/history`,
    method: 'get',
    params
  })
}

export function getBarnEquipment(barnId, params) {
  return request({
    url: `/barns/${barnId}/equipment`,
    method: 'get',
    params
  })
}

export function getBarnAlerts(barnId, params) {
  return request({
    url: `/barns/${barnId}/alerts`,
    method: 'get',
    params
  })
}

export function moveCowToBarn(barnId, data) {
  return request({
    url: `/barns/${barnId}/move-cows`,
    method: 'post',
    data
  })
}

export function batchMoveCows(data) {
  return request({
    url: '/barns/batch-move',
    method: 'post',
    data
  })
}

export function getBarnCapacity(barnId) {
  return request({
    url: `/barns/${barnId}/capacity`,
    method: 'get'
  })
}

export function getBarnLayout(barnId) {
  return request({
    url: `/barns/${barnId}/layout`,
    method: 'get'
  })
}

export function saveBarnLayout(barnId, data) {
  return request({
    url: `/barns/${barnId}/layout`,
    method: 'put',
    data
  })
}

export function getBarnProductionTrend(barnId, params) {
  return request({
    url: `/barns/${barnId}/production-trend`,
    method: 'get',
    params
  })
}

export function updateBarnStatus(id, status) {
  return request({
    url: `/barns/${id}/status`,
    method: 'put',
    data: { status }
  })
}

export function getBarnZones(barnId) {
  return request({
    url: `/barns/${barnId}/zones`,
    method: 'get'
  })
}

export function createBarnZone(barnId, data) {
  return request({
    url: `/barns/${barnId}/zones`,
    method: 'post',
    data
  })
}

export function updateBarnZone(barnId, zoneId, data) {
  return request({
    url: `/barns/${barnId}/zones/${zoneId}`,
    method: 'put',
    data
  })
}

export function deleteBarnZone(barnId, zoneId) {
  return request({
    url: `/barns/${barnId}/zones/${zoneId}`,
    method: 'delete'
  })
}
