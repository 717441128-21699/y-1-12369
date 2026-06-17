const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getBarns,
  getBarnById,
  createBarn,
  updateBarn,
  deleteBarn,
  getBarnCapacity
} = require('../controllers/barnController');

router.get('/', auth, requirePermission('cow:view'), getBarns);

router.get('/:id', auth, requirePermission('cow:view'), getBarnById);

router.post('/', auth, requirePermission('cow:create'), createBarn);

router.put('/:id', auth, requirePermission('cow:update'), updateBarn);

router.delete('/:id', auth, requireRole('admin'), deleteBarn);

router.get('/:id/capacity', auth, requirePermission('cow:view'), getBarnCapacity);

module.exports = router;
