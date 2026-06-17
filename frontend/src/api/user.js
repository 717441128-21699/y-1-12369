import request from '@/utils/request'

export function getUserList(params) {
  return request({
    url: '/users',
    method: 'get',
    params
  })
}

export function getUserDetail(id) {
  return request({
    url: `/users/${id}`,
    method: 'get'
  })
}

export function createUser(data) {
  return request({
    url: '/users',
    method: 'post',
    data
  })
}

export function updateUser(id, data) {
  return request({
    url: `/users/${id}`,
    method: 'put',
    data
  })
}

export function deleteUser(id) {
  return request({
    url: `/users/${id}`,
    method: 'delete'
  })
}

export function resetUserPassword(id, data) {
  return request({
    url: `/users/${id}/reset-password`,
    method: 'put',
    data
  })
}

export function updateUserStatus(id, status) {
  return request({
    url: `/users/${id}/status`,
    method: 'put',
    data: { status }
  })
}

export function batchUpdateUserStatus(data) {
  return request({
    url: '/users/batch-status',
    method: 'put',
    data
  })
}

export function getUserRoles() {
  return request({
    url: '/users/roles',
    method: 'get'
  })
}

export function getUserPermissions() {
  return request({
    url: '/users/permissions',
    method: 'get'
  })
}

export function assignUserRole(id, data) {
  return request({
    url: `/users/${id}/roles`,
    method: 'put',
    data
  })
}

export function getUserProfile() {
  return request({
    url: '/users/profile',
    method: 'get'
  })
}

export function updateUserProfile(data) {
  return request({
    url: '/users/profile',
    method: 'put',
    data
  })
}

export function changeUserPassword(data) {
  return request({
    url: '/users/password',
    method: 'put',
    data
  })
}

export function uploadUserAvatar(data) {
  return request({
    url: '/users/avatar',
    method: 'post',
    data,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

export function getUserOptions(params) {
  return request({
    url: '/users/options',
    method: 'get',
    params
  })
}

export function getUserStats(params) {
  return request({
    url: '/users/stats',
    method: 'get',
    params
  })
}

export function getUserActivityLog(id, params) {
  return request({
    url: `/users/${id}/activity-log`,
    method: 'get',
    params
  })
}

export function exportUserList(params) {
  return request({
    url: '/users/export',
    method: 'get',
    params,
    responseType: 'blob'
  })
}

export function importUserList(data) {
  return request({
    url: '/users/import',
    method: 'post',
    data,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

export function getRoleList(params) {
  return request({
    url: '/roles',
    method: 'get',
    params
  })
}

export function createRole(data) {
  return request({
    url: '/roles',
    method: 'post',
    data
  })
}

export function updateRole(id, data) {
  return request({
    url: `/roles/${id}`,
    method: 'put',
    data
  })
}

export function deleteRole(id) {
  return request({
    url: `/roles/${id}`,
    method: 'delete'
  })
}

export function getRoleDetail(id) {
  return request({
    url: `/roles/${id}`,
    method: 'get'
  })
}

export function getRolePermissions(id) {
  return request({
    url: `/roles/${id}/permissions`,
    method: 'get'
  })
}

export function assignRolePermissions(id, data) {
  return request({
    url: `/roles/${id}/permissions`,
    method: 'put',
    data
  })
}

export function getRoleOptions() {
  return request({
    url: '/roles/options',
    method: 'get'
  })
}
