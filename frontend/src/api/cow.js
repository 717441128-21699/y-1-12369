import request from '@/utils/request'

export function getCowList(params) {
  return request({
    url: '/cows',
    method: 'get',
    params
  })
}

export function getCowDetail(id) {
  return request({
    url: `/cows/${id}`,
    method: 'get'
  })
}

export function createCow(data) {
  return request({
    url: '/cows',
    method: 'post',
    data
  })
}

export function updateCow(id, data) {
  return request({
    url: `/cows/${id}`,
    method: 'put',
    data
  })
}

export function deleteCow(id) {
  return request({
    url: `/cows/${id}`,
    method: 'delete'
  })
}

export function getCowHealthRecords(cowId, params) {
  return request({
    url: `/cows/${cowId}/health-records`,
    method: 'get',
    params
  })
}

export function getCowMilkingRecords(cowId, params) {
  return request({
    url: `/cows/${cowId}/milking-records`,
    method: 'get',
    params
  })
}

export function getCowBreedingRecords(cowId, params) {
  return request({
    url: `/cows/${cowId}/breeding-records`,
    method: 'get',
    params
  })
}

export function getCowStats(params) {
  return request({
    url: '/cows/stats',
    method: 'get',
    params
  })
}

export function batchUpdateCowStatus(data) {
  return request({
    url: '/cows/batch-status',
    method: 'put',
    data
  })
}

export function getCowByEarTag(earTag) {
  return request({
    url: `/cows/ear-tag/${earTag}`,
    method: 'get'
  })
}
