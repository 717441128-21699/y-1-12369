import request from '@/utils/request'

export function getMessageList(params) {
  return request({
    url: '/messages',
    method: 'get',
    params
  })
}

export function getMessageDetail(id) {
  return request({
    url: `/messages/${id}`,
    method: 'get'
  })
}

export function sendMessage(data) {
  return request({
    url: '/messages',
    method: 'post',
    data
  })
}

export function deleteMessage(id) {
  return request({
    url: `/messages/${id}`,
    method: 'delete'
  })
}

export function batchDeleteMessages(data) {
  return request({
    url: '/messages/batch-delete',
    method: 'post',
    data
  })
}

export function markMessageAsRead(id) {
  return request({
    url: `/messages/${id}/read`,
    method: 'put'
  })
}

export function markAllMessagesAsRead() {
  return request({
    url: '/messages/read-all',
    method: 'put'
  })
}

export function getUnreadMessageCount() {
  return request({
    url: '/messages/unread-count',
    method: 'get'
  })
}

export function getMessageTypes() {
  return request({
    url: '/messages/types',
    method: 'get'
  })
}

export function getMessageStats(params) {
  return request({
    url: '/messages/stats',
    method: 'get',
    params
  })
}

export function getInboxMessages(params) {
  return request({
    url: '/messages/inbox',
    method: 'get',
    params
  })
}

export function getSentMessages(params) {
  return request({
    url: '/messages/sent',
    method: 'get',
    params
  })
}

export function getDraftMessages(params) {
  return request({
    url: '/messages/drafts',
    method: 'get',
    params
  })
}

export function saveDraftMessage(data) {
  return request({
    url: '/messages/drafts',
    method: 'post',
    data
  })
}

export function updateDraftMessage(id, data) {
  return request({
    url: `/messages/drafts/${id}`,
    method: 'put',
    data
  })
}

export function sendDraftMessage(id) {
  return request({
    url: `/messages/drafts/${id}/send`,
    method: 'post'
  })
}

export function getMessageTemplates(params) {
  return request({
    url: '/messages/templates',
    method: 'get',
    params
  })
}

export function createMessageTemplate(data) {
  return request({
    url: '/messages/templates',
    method: 'post',
    data
  })
}

export function updateMessageTemplate(id, data) {
  return request({
    url: `/messages/templates/${id}`,
    method: 'put',
    data
  })
}

export function deleteMessageTemplate(id) {
  return request({
    url: `/messages/templates/${id}`,
    method: 'delete'
  })
}

export function getRecentMessages(limit) {
  return request({
    url: '/messages/recent',
    method: 'get',
    params: { limit }
  })
}

export function replyMessage(id, data) {
  return request({
    url: `/messages/${id}/reply`,
    method: 'post',
    data
  })
}

export function forwardMessage(id, data) {
  return request({
    url: `/messages/${id}/forward`,
    method: 'post',
    data
  })
}
