const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getMilkingRecords,
  getMilkingRecordById,
  createMilkingRecord,
  updateMilkingRecord,
  deleteMilkingRecord,
  getBatchRecords,
  getMilkBatches,
  getBatchById,
  createBatch,
  updateBatchStatus,
  getQualityAnalysis,
  getQualityStatistics
} = require('../controllers/milkingController');

router.get('/records', auth, requirePermission('milking:view'), getMilkingRecords);

router.get('/records/:id', auth, requirePermission('milking:view'), getMilkingRecordById);

router.post('/records', auth, requirePermission('milking:create'), createMilkingRecord);

router.put('/records/:id', auth, requirePermission('milking:update'), updateMilkingRecord);

router.delete('/records/:id', auth, requireRole('admin'), deleteMilkingRecord);

router.get('/batches/:batchId/records', auth, requirePermission('milking:view'), getBatchRecords);

router.get('/batches', auth, requirePermission('milking:view'), getMilkBatches);

router.get('/batches/:id', auth, requirePermission('milking:view'), getBatchById);

router.post('/batches', auth, requirePermission('milking:create'), createBatch);

router.patch('/batches/:id/status', auth, requirePermission('milking:update'), updateBatchStatus);

router.get('/quality/analysis', auth, requirePermission('milking:view'), getQualityAnalysis);

router.get('/quality/statistics', auth, requirePermission('milking:view'), getQualityStatistics);

module.exports = router;
