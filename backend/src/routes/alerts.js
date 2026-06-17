const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getAlerts,
  getAlertById,
  updateAlertStatus,
  assignAlert,
  batchAssign,
  getAlertStatistics,
  resolveAlert,
  closeAlert,
  getAlertHistory
} = require('../controllers/alertController');

router.get('/', auth, requirePermission('alert:view'), getAlerts);

router.get('/statistics', auth, requirePermission('alert:view'), getAlertStatistics);

router.get('/:id', auth, requirePermission('alert:view'), getAlertById);

router.get('/:id/history', auth, requirePermission('alert:view'), getAlertHistory);

router.patch('/:id/status', auth, requirePermission('alert:update'), updateAlertStatus);

router.patch('/:id/assign', auth, requirePermission('alert:manage'), assignAlert);

router.patch('/batch/assign', auth, requirePermission('alert:manage'), batchAssign);

router.patch('/:id/resolve', auth, requirePermission('alert:update'), resolveAlert);

router.patch('/:id/close', auth, requirePermission('alert:manage'), closeAlert);

module.exports = router;
