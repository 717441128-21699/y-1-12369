const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getFarms,
  getFarmById,
  createFarm,
  updateFarm,
  deleteFarm,
  getFarmStatistics
} = require('../controllers/farmController');

router.get('/', auth, requirePermission('cow:view'), getFarms);

router.get('/statistics', auth, requirePermission('cow:view'), getFarmStatistics);

router.get('/:id', auth, requirePermission('cow:view'), getFarmById);

router.post('/', auth, requireRole('admin'), createFarm);

router.put('/:id', auth, requirePermission('cow:update'), updateFarm);

router.delete('/:id', auth, requireRole('admin'), deleteFarm);

router.get('/:id/statistics', auth, requirePermission('cow:view'), getFarmStatistics);

module.exports = router;
