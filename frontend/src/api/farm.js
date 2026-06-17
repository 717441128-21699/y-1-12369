import request from '@/utils/request'

export function getFarmList(params) {
  return request({
    url: '/farms',
    method: 'get',
    params
  })
}

export function getFarmDetail(id) {
  return request({
    url: `/farms/${id}`,
    method: 'get'
  })
}

export function createFarm(data) {
  return request({
    url: '/farms',
    method: 'post',
    data
  })
}

export function updateFarm(id, data) {
  return request({
    url: `/farms/${id}`,
    method: 'put',
    data
  })
}

export function deleteFarm(id) {
  return request({
    url: `/farms/${id}`,
    method: 'delete'
  })
}

export function getFarmStats(params) {
  return request({
    url: '/farms/stats',
    method: 'get',
    params
  })
}

export function getFarmDashboard(farmId) {
  return request({
    url: `/farms/${farmId}/dashboard`,
    method: 'get'
  })
}

export function getFarmCowCount(farmId) {
  return request({
    url: `/farms/${farmId}/cow-count`,
    method: 'get'
  })
}

export function getFarmMilkingStats(farmId, params) {
  return request({
    url: `/farms/${farmId}/milking-stats`,
    method: 'get',
    params
  })
}

export function getFarmEnvironmentStats(farmId, params) {
  return request({
    url: `/farms/${farmId}/environment-stats`,
    method: 'get',
    params
  })
}

export function getFarmFinanceStats(farmId, params) {
  return request({
    url: `/farms/${farmId}/finance-stats`,
    method: 'get',
    params
  })
}

export function getFarmBarns(farmId, params) {
  return request({
    url: `/farms/${farmId}/barns`,
    method: 'get',
    params
  })
}

export function getFarmEmployees(farmId, params) {
  return request({
    url: `/farms/${farmId}/employees`,
    method: 'get',
    params
  })
}

export function getFarmEquipment(farmId, params) {
  return request({
    url: `/farms/${farmId}/equipment`,
    method: 'get',
    params
  })
}

export function getFarmComparison(params) {
  return request({
    url: '/farms/comparison',
    method: 'get',
    params
  })
}

export function getFarmOptions() {
  return request({
    url: '/farms/options',
    method: 'get'
  })
}

export function updateFarmStatus(id, status) {
  return request({
    url: `/farms/${id}/status`,
    method: 'put',
    data: { status }
  })
}

export function getFarmCertifications(farmId) {
  return request({
    url: `/farms/${farmId}/certifications`,
    method: 'get'
  })
}

export function addFarmCertification(farmId, data) {
  return request({
    url: `/farms/${farmId}/certifications`,
    method: 'post',
    data
  })
}

export function removeFarmCertification(farmId, certId) {
  return request({
    url: `/farms/${farmId}/certifications/${certId}`,
    method: 'delete'
  })
}

export function getFarmProductionTrend(farmId, params) {
  return request({
    url: `/farms/${farmId}/production-trend`,
    method: 'get',
    params
  })
}

export function exportFarmData(params) {
  return request({
    url: '/farms/export',
    method: 'get',
    params,
    responseType: 'blob'
  })
}
