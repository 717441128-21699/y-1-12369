import request from '@/utils/request'

export function getMilkingRecords(params) {
  return request({
    url: '/milking/records',
    method: 'get',
    params
  })
}

export function createMilkingRecord(data) {
  return request({
    url: '/milking/records',
    method: 'post',
    data
  })
}

export function updateMilkingRecord(id, data) {
  return request({
    url: `/milking/records/${id}`,
    method: 'put',
    data
  })
}

export function deleteMilkingRecord(id) {
  return request({
    url: `/milking/records/${id}`,
    method: 'delete'
  })
}

export function getMilkingBatches(params) {
  return request({
    url: '/milking/batches',
    method: 'get',
    params
  })
}

export function createMilkingBatch(data) {
  return request({
    url: '/milking/batches',
    method: 'post',
    data
  })
}

export function updateMilkingBatch(id, data) {
  return request({
    url: `/milking/batches/${id}`,
    method: 'put',
    data
  })
}

export function getMilkingBatchDetail(id) {
  return request({
    url: `/milking/batches/${id}`,
    method: 'get'
  })
}

export function getMilkingBatchRecords(batchId, params) {
  return request({
    url: `/milking/batches/${batchId}/records`,
    method: 'get',
    params
  })
}

export function getMilkingStats(params) {
  return request({
    url: '/milking/stats',
    method: 'get',
    params
  })
}

export function getDailyMilkingTrend(params) {
  return request({
    url: '/milking/trend/daily',
    method: 'get',
    params
  })
}

export function getMilkingQualityAnalysis(batchId) {
  return request({
    url: `/milking/batches/${batchId}/quality`,
    method: 'get'
  })
}

export function submitBatchForTransport(batchId) {
  return request({
    url: `/milking/batches/${batchId}/submit-transport`,
    method: 'post'
  })
}
