import dayjs from 'dayjs'
import { saveAs } from 'file-saver'
import * as XLSX from 'xlsx'

export function formatDate(date, format = 'YYYY-MM-DD') {
  if (!date) return ''
  return dayjs(date).format(format)
}

export function formatDateTime(date, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return ''
  return dayjs(date).format(format)
}

export function formatNumber(num, decimals = 2) {
  if (num === null || num === undefined || isNaN(num)) return '0'
  return Number(num).toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })
}

export function formatCurrency(num, decimals = 2) {
  if (num === null || num === undefined || isNaN(num)) return '¥0.00'
  return '¥' + formatNumber(num, decimals)
}

export function formatPercent(num, decimals = 2) {
  if (num === null || num === undefined || isNaN(num)) return '0%'
  return (Number(num) * 100).toFixed(decimals) + '%'
}

export function hasPermission(permissions, permission) {
  if (!permissions || permissions.length === 0) return false
  if (permissions.includes('*')) return true
  return permissions.includes(permission)
}

export function hasRole(roles, role) {
  if (!roles || roles.length === 0) return false
  if (roles.includes('admin')) return true
  return roles.includes(role)
}

export function hasAnyRole(roles, targetRoles) {
  if (!roles || roles.length === 0) return false
  if (roles.includes('admin')) return true
  return targetRoles.some(r => roles.includes(r))
}

export function downloadFile(data, filename, type = 'application/octet-stream') {
  const blob = new Blob([data], { type })
  saveAs(blob, filename)
}

export function exportToExcel(data, filename, sheetName = 'Sheet1') {
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName)
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  downloadFile(excelBuffer, `${filename}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
}

export function downloadTemplate(columns, filename = '导入模板') {
  const headers = {}
  columns.forEach(col => {
    headers[col.prop] = col.label
  })
  const data = [headers]
  exportToExcel(data, filename)
}

export function parseQueryString(queryString) {
  const params = {}
  const search = queryString.substring(1)
  if (!search) return params
  const pairs = search.split('&')
  pairs.forEach(pair => {
    const [key, value] = pair.split('=')
    params[decodeURIComponent(key)] = decodeURIComponent(value || '')
  })
  return params
}

export function buildQueryString(params) {
  if (!params) return ''
  const pairs = []
  Object.keys(params).forEach(key => {
    const value = params[key]
    if (value !== undefined && value !== null && value !== '') {
      pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    }
  })
  return pairs.length > 0 ? '?' + pairs.join('&') : ''
}

export function debounce(func, wait = 300) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

export function throttle(func, limit = 300) {
  let inThrottle
  return function executedFunction(...args) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

export function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj
  if (obj instanceof Date) return new Date(obj.getTime())
  if (obj instanceof Array) return obj.map(item => deepClone(item))
  const cloned = {}
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      cloned[key] = deepClone(obj[key])
    }
  }
  return cloned
}

export function getFileExtension(filename) {
  if (!filename) return ''
  const index = filename.lastIndexOf('.')
  return index > -1 ? filename.substring(index + 1).toLowerCase() : ''
}

export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

export function truncate(str, length = 30, suffix = '...') {
  if (!str) return ''
  if (str.length <= length) return str
  return str.substring(0, length) + suffix
}
