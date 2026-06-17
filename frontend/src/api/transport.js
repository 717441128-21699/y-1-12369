import request from '@/utils/request'

export function getTransportRequirements(params) {
  return request({
    url: '/transport/requirements',
    method: 'get',
    params
  })
}

export function createTransportRequirement(data) {
  return request({
    url: '/transport/requirements',
    method: 'post',
    data
  })
}

export function updateTransportRequirement(id, data) {
  return request({
    url: `/transport/requirements/${id}`,
    method: 'put',
    data
  })
}

export function deleteTransportRequirement(id) {
  return request({
    url: `/transport/requirements/${id}`,
    method: 'delete'
  })
}

export function getVehicles(params) {
  return request({
    url: '/transport/vehicles',
    method: 'get',
    params
  })
}

export function createVehicle(data) {
  return request({
    url: '/transport/vehicles',
    method: 'post',
    data
  })
}

export function updateVehicle(id, data) {
  return request({
    url: `/transport/vehicles/${id}`,
    method: 'put',
    data
  })
}

export function deleteVehicle(id) {
  return request({
    url: `/transport/vehicles/${id}`,
    method: 'delete'
  })
}

export function getTransportOrders(params) {
  return request({
    url: '/transport/orders',
    method: 'get',
    params
  })
}

export function createTransportOrder(data) {
  return request({
    url: '/transport/orders',
    method: 'post',
    data
  })
}

export function updateTransportOrder(id, data) {
  return request({
    url: `/transport/orders/${id}`,
    method: 'put',
    data
  })
}

export function getTransportOrderDetail(id) {
  return request({
    url: `/transport/orders/${id}`,
    method: 'get'
  })
}

export function updateTransportOrderStatus(id, status, data) {
  return request({
    url: `/transport/orders/${id}/status`,
    method: 'put',
    data: { status, ...data }
  })
}

export function getTransportOrderTracking(id) {
  return request({
    url: `/transport/orders/${id}/tracking`,
    method: 'get'
  })
}

export function addTransportTracking(id, data) {
  return request({
    url: `/transport/orders/${id}/tracking`,
    method: 'post',
    data
  })
}

export function getTransportStats(params) {
  return request({
    url: '/transport/stats',
    method: 'get',
    params
  })
}

export function getVehicleRealTimeLocation(vehicleId) {
  return request({
    url: `/transport/vehicles/${vehicleId}/location`,
    method: 'get'
  })
}

export function confirmDelivery(orderId, data) {
  return request({
    url: `/transport/orders/${orderId}/confirm-delivery`,
    method: 'post',
    data
  })
}
