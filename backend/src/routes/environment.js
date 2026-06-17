const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getMonitorData,
  createMonitorData,
  getEnvironmentThresholds,
  setEnvironmentThreshold,
  getEquipmentList,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  controlEquipment,
  getEquipmentStatus,
  getEnvironmentAlerts,
  getEnvironmentStatistics,
  getRealTimeData
} = require('../controllers/environmentController');

router.get('/monitor', auth, requirePermission('environment:view'), getMonitorData);

router.post('/monitor', auth, requirePermission('environment:manage'), createMonitorData);

router.get('/thresholds', auth, requirePermission('environment:view'), getEnvironmentThresholds);

router.post('/thresholds', auth, requirePermission('environment:manage'), setEnvironmentThreshold);

router.get('/equipment', auth, requirePermission('equipment:view'), getEquipmentList);

router.post('/equipment', auth, requirePermission('equipment:manage'), createEquipment);

router.put('/equipment/:id', auth, requirePermission('equipment:manage'), updateEquipment);

router.delete('/equipment/:id', auth, requireRole('admin'), deleteEquipment);

router.post('/equipment/:id/control', auth, requirePermission('equipment:control'), controlEquipment);

router.get('/equipment/:id/status', auth, requirePermission('equipment:view'), getEquipmentStatus);

router.get('/alerts', auth, requirePermission('alert:view'), getEnvironmentAlerts);

router.get('/statistics', auth, requirePermission('environment:view'), getEnvironmentStatistics);

router.get('/real-time', auth, requirePermission('environment:view'), getRealTimeData);

module.exports = router;
