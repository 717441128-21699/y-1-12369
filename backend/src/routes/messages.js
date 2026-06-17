const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getMessages,
  getMessageById,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  sendMessage,
  pushMessage,
  downloadVoucher,
  resendMessage,
  getMessageStatistics
} = require('../controllers/messageController');

router.get('/', auth, getMessages);

router.get('/unread-count', auth, getUnreadCount);

router.get('/statistics', auth, getMessageStatistics);

router.get('/:id', auth, getMessageById);

router.get('/:id/voucher', auth, downloadVoucher);

router.patch('/:id/read', auth, markAsRead);

router.patch('/read-all', auth, markAllAsRead);

router.post('/send', auth, requirePermission('alert:manage'), sendMessage);

router.post('/:id/push', auth, pushMessage);

router.post('/:id/resend', auth, resendMessage);

module.exports = router;
