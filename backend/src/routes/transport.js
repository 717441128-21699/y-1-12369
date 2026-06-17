const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getRequirements,
  createRequirement,
  updateRequirement,
  allocateTransport,
  getTransportOrders,
  getTransportOrderById,
  updateTransportStatus,
  downloadVoucher,
  confirmDelivery
} = require('../controllers/transportController');

router.get('/vehicles', auth, requirePermission('transport:view'), getVehicles);

router.post('/vehicles', auth, requirePermission('transport:create'), createVehicle);

router.put('/vehicles/:id', auth, requirePermission('transport:update'), updateVehicle);

router.delete('/vehicles/:id', auth, requireRole('admin'), deleteVehicle);

router.get('/requirements', auth, requirePermission('transport:view'), getRequirements);

router.post('/requirements', auth, requirePermission('transport:create'), createRequirement);

router.put('/requirements/:id', auth, requirePermission('transport:update'), updateRequirement);

router.post('/requirements/:requirementId/allocate', auth, requirePermission('transport:update'), allocateTransport);

router.get('/orders', auth, requirePermission('transport:view'), getTransportOrders);

router.get('/orders/:id', auth, requirePermission('transport:view'), getTransportOrderById);

router.patch('/orders/:id/status', auth, requirePermission('transport:update'), updateTransportStatus);

router.get('/orders/:id/voucher', auth, requirePermission('transport:view'), downloadVoucher);

router.post('/orders/:id/confirm', auth, requirePermission('transport:update'), confirmDelivery);

module.exports = router;
