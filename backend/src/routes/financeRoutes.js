const express = require('express');
const financeController = require('../controllers/financeController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/ledger', authorizeRoles('vendor'), financeController.getMyLedger);
router.post('/payouts', authorizeRoles('vendor'), financeController.requestPayout);
router.get('/payouts/all', authorizeRoles('admin', 'operations'), financeController.listAllPayouts);
router.patch('/payouts/:id', authorizeRoles('admin'), financeController.processPayout);
router.get('/invoices/:orderId', financeController.getInvoice);

module.exports = router;
