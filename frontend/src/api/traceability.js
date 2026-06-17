import request from '@/utils/request'

export function getTraceabilityList(params) {
  return request({
    url: '/traceability',
    method: 'get',
    params
  })
}

export function getTraceabilityDetail(id) {
  return request({
    url: `/traceability/${id}`,
    method: 'get'
  })
}

export function createTraceability(data) {
  return request({
    url: '/traceability',
    method: 'post',
    data
  })
}

export function updateTraceability(id, data) {
  return request({
    url: `/traceability/${id}`,
    method: 'put',
    data
  })
}

export function deleteTraceability(id) {
  return request({
    url: `/traceability/${id}`,
    method: 'delete'
  })
}

export function getPublicTraceability(code) {
  return request({
    url: `/traceability/public/${code}`,
    method: 'get'
  })
}

export function getTraceabilityByBatch(batchCode) {
  return request({
    url: `/traceability/batch/${batchCode}`,
    method: 'get'
  })
}

export function getTraceabilityByCow(cowId) {
  return request({
    url: `/traceability/cow/${cowId}`,
    method: 'get'
  })
}

export function generateTraceabilityCode(data) {
  return request({
    url: '/traceability/generate-code',
    method: 'post',
    data
  })
}

export function batchGenerateTraceabilityCodes(data) {
  return request({
    url: '/traceability/batch-generate',
    method: 'post',
    data
  })
}

export function getTraceabilityQRCode(code) {
  return request({
    url: `/traceability/${code}/qrcode`,
    method: 'get',
    responseType: 'blob'
  })
}

export function getTraceabilityTimeline(code) {
  return request({
    url: `/traceability/${code}/timeline`,
    method: 'get'
  })
}

export function getTraceabilityStats(params) {
  return request({
    url: '/traceability/stats',
    method: 'get',
    params
  })
}

export function getPublicQueryCount(code) {
  return request({
    url: `/traceability/${code}/query-count`,
    method: 'get'
  })
}

export function recordPublicQuery(code, data) {
  return request({
    url: `/traceability/${code}/record-query`,
    method: 'post',
    data
  })
}

export function getTraceabilityQualityReport(code) {
  return request({
    url: `/traceability/${code}/quality-report`,
    method: 'get'
  })
}

export function getTraceabilityTransportInfo(code) {
  return request({
    url: `/traceability/${code}/transport`,
    method: 'get'
  })
}

export function getTraceabilityProcessingInfo(code) {
  return request({
    url: `/traceability/${code}/processing`,
    method: 'get'
  })
}

export function verifyTraceabilityCode(code) {
  return request({
    url: `/traceability/verify/${code}`,
    method: 'get'
  })
}

export function exportTraceabilityReport(id) {
  return request({
    url: `/traceability/${id}/export`,
    method: 'get',
    responseType: 'blob'
  })
}

export function getTraceabilityQueryHistory(params) {
  return request({
    url: '/traceability/query-history',
    method: 'get',
    params
  })
}
