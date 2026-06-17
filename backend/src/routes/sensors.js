const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission } = require('../middleware/permission');
const {
  getSensorData,
  createSensorData,
  getSensorDataByCow,
  getSensorDataByTag,
  getSensorStatistics
} = require('../controllers/sensorController');

router.get('/', auth, requirePermission('cow:view'), getSensorData);

router.get('/statistics', auth, requirePermission('cow:view'), getSensorStatistics);

router.post('/', auth, requirePermission('cow:create'), createSensorData);

router.get('/cow/:cowId', auth, requirePermission('cow:view'), getSensorDataByCow);

router.get('/tag/:tagId', auth, requirePermission('cow:view'), getSensorDataByTag);

module.exports = router;
