import request from '@/utils/request'

export function getFinanceDashboard(params) {
  return request({
    url: '/finance/dashboard',
    method: 'get',
    params
  })
}

export function getFinanceReports(params) {
  return request({
    url: '/finance/reports',
    method: 'get',
    params
  })
}

export function generateFinanceReport(data) {
  return request({
    url: '/finance/reports',
    method: 'post',
    data
  })
}

export function getFinanceReportDetail(id) {
  return request({
    url: `/finance/reports/${id}`,
    method: 'get'
  })
}

export function exportFinanceReport(id, format) {
  return request({
    url: `/finance/reports/${id}/export`,
    method: 'get',
    params: { format },
    responseType: 'blob'
  })
}

export function getIncomeRecords(params) {
  return request({
    url: '/finance/income',
    method: 'get',
    params
  })
}

export function createIncomeRecord(data) {
  return request({
    url: '/finance/income',
    method: 'post',
    data
  })
}

export function updateIncomeRecord(id, data) {
  return request({
    url: `/finance/income/${id}`,
    method: 'put',
    data
  })
}

export function deleteIncomeRecord(id) {
  return request({
    url: `/finance/income/${id}`,
    method: 'delete'
  })
}

export function getExpenseRecords(params) {
  return request({
    url: '/finance/expense',
    method: 'get',
    params
  })
}

export function createExpenseRecord(data) {
  return request({
    url: '/finance/expense',
    method: 'post',
    data
  })
}

export function updateExpenseRecord(id, data) {
  return request({
    url: `/finance/expense/${id}`,
    method: 'put',
    data
  })
}

export function deleteExpenseRecord(id) {
  return request({
    url: `/finance/expense/${id}`,
    method: 'delete'
  })
}

export function getIncomeTrend(params) {
  return request({
    url: '/finance/trend/income',
    method: 'get',
    params
  })
}

export function getExpenseTrend(params) {
  return request({
    url: '/finance/trend/expense',
    method: 'get',
    params
  })
}

export function getProfitAnalysis(params) {
  return request({
    url: '/finance/profit-analysis',
    method: 'get',
    params
  })
}

export function getCostAnalysis(params) {
  return request({
    url: '/finance/cost-analysis',
    method: 'get',
    params
  })
}

export function getFarmFinanceStats(farmId, params) {
  return request({
    url: `/finance/farms/${farmId}/stats`,
    method: 'get',
    params
  })
}

export function getBudgetRecords(params) {
  return request({
    url: '/finance/budgets',
    method: 'get',
    params
  })
}

export function createBudgetRecord(data) {
  return request({
    url: '/finance/budgets',
    method: 'post',
    data
  })
}

export function updateBudgetRecord(id, data) {
  return request({
    url: `/finance/budgets/${id}`,
    method: 'put',
    data
  })
}
