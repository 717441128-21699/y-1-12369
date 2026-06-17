const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updateUserStatus,
  getUsersByRole
} = require('../controllers/userController');

router.get('/', auth, requirePermission('user:manage'), getUsers);

router.get('/role/:role', auth, requirePermission('user:manage'), getUsersByRole);

router.get('/:id', auth, requirePermission('user:manage'), getUserById);

router.post('/', auth, requirePermission('user:manage'), createUser);

router.put('/:id', auth, requirePermission('user:manage'), updateUser);

router.delete('/:id', auth, requireRole('admin'), deleteUser);

router.patch('/:id/status', auth, requirePermission('user:manage'), updateUserStatus);

module.exports = router;
