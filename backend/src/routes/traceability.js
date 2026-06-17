const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  generateTraceability,
  generateBatchTraceability,
  getTraceabilityList,
  queryTraceability,
  getConsumerTraceInfo,
  getTraceabilityDetail,
  downloadQRCode,
  getTraceStatistics,
  recallProduct,
  updateTraceabilityStatus
} = require('../controllers/traceabilityController');

router.get('/query/:traceCode', queryTraceability);

router.get('/consumer/:traceCode', getConsumerTraceInfo);

router.get('/', auth, requirePermission('traceability:view'), getTraceabilityList);

router.get('/statistics', auth, requirePermission('traceability:view'), getTraceStatistics);

router.get('/:id', auth, requirePermission('traceability:view'), getTraceabilityDetail);

router.get('/:id/qrcode', auth, requirePermission('traceability:view'), downloadQRCode);

router.post('/generate', auth, requireRole('admin'), generateTraceability);

router.post('/batch-generate', auth, requireRole('admin'), generateBatchTraceability);

router.post('/:id/recall', auth, requireRole('admin'), recallProduct);

router.patch('/:id/status', auth, requireRole('admin'), updateTraceabilityStatus);

module.exports = router;
