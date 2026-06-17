const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getCows,
  getCowById,
  createCow,
  updateCow,
  deleteCow,
  bindEarTag,
  getHealthRecords,
  addHealthRecord,
  analyzeHealth,
  getCowSensorData,
  getPredictions
} = require('../controllers/cowController');

router.get('/', auth, requirePermission('cow:view'), getCows);

router.get('/:id', auth, requirePermission('cow:view'), getCowById);

router.post('/', auth, requirePermission('cow:create'), createCow);

router.put('/:id', auth, requirePermission('cow:update'), updateCow);

router.delete('/:id', auth, requireRole('admin'), deleteCow);

router.patch('/:id/ear-tag', auth, requirePermission('cow:update'), bindEarTag);

router.get('/:id/health-records', auth, requirePermission('cow:view'), getHealthRecords);

router.post('/:id/health-records', auth, requirePermission('health:manage'), addHealthRecord);

router.post('/:id/analyze-health', auth, requirePermission('health:manage'), analyzeHealth);

router.get('/:id/sensor-data', auth, requirePermission('cow:view'), getCowSensorData);

router.get('/:id/predictions', auth, requirePermission('cow:view'), getPredictions);

module.exports = router;
