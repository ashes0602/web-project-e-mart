const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/vendor', authorizeRoles('vendor'), analyticsController.getVendorAnalytics);
router.get('/platform', authorizeRoles('admin', 'operations'), analyticsController.getPlatformAnalytics);
router.get('/audit-logs', authorizeRoles('admin', 'operations'), analyticsController.getAuditLogs);
router.get(
  '/reports/sales-commission',
  authorizeRoles('admin', 'operations', 'vendor'),
  analyticsController.getSalesCommissionReport
);
router.get(
  '/reports/fulfilment-returns',
  authorizeRoles('admin', 'operations', 'vendor'),
  analyticsController.getFulfilmentReturnsReport
);

module.exports = router;
