const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getEarTags,
  createEarTag,
  updateEarTag,
  deleteEarTag,
  getEarTagLogs,
  activateEarTag,
  deactivateEarTag
} = require('../controllers/earTagController');

router.get('/', auth, requirePermission('cow:view'), getEarTags);

router.get('/:id/logs', auth, requirePermission('cow:view'), getEarTagLogs);

router.post('/', auth, requirePermission('cow:create'), createEarTag);

router.put('/:id', auth, requirePermission('cow:update'), updateEarTag);

router.delete('/:id', auth, requireRole('admin'), deleteEarTag);

router.patch('/:id/activate', auth, requirePermission('cow:update'), activateEarTag);

router.patch('/:id/deactivate', auth, requirePermission('cow:update'), deactivateEarTag);

module.exports = router;
