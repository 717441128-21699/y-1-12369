const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requirePermission, requireRole } = require('../middleware/permission');
const {
  getFinanceReports,
  getReportById,
  generateMonthlyReport,
  generateAllMonthlyReports,
  downloadReportPDF,
  getReportStatistics,
  getComparisonAnalysis,
  getMetricsTrend,
  getDashboardData,
  sendReportNotification,
  checkAndGenerateMonthlyReports,
  getCostAnalysis
} = require('../controllers/financeController');

router.get('/reports', auth, requirePermission('finance:view'), getFinanceReports);

router.get('/reports/:id', auth, requirePermission('finance:view'), getReportById);

router.post('/reports/generate', auth, requirePermission('finance:manage'), generateMonthlyReport);

router.post('/reports/generate-all', auth, requireRole('admin'), generateAllMonthlyReports);

router.get('/reports/:id/download', auth, requirePermission('finance:view'), downloadReportPDF);

router.get('/statistics', auth, requirePermission('finance:view'), getReportStatistics);

router.get('/comparison', auth, requirePermission('finance:view'), getComparisonAnalysis);

router.get('/trend', auth, requirePermission('finance:view'), getMetricsTrend);

router.get('/dashboard', auth, requirePermission('finance:view'), getDashboardData);

router.post('/reports/:id/notify', auth, requirePermission('finance:manage'), sendReportNotification);

router.post('/check-and-generate', auth, requireRole('admin'), checkAndGenerateMonthlyReports);

router.get('/cost-analysis', auth, requirePermission('finance:view'), getCostAnalysis);

module.exports = router;
