const express = require('express');
const { body } = require('express-validator');
const fulfillmentController = require('../controllers/fulfillmentController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { evidenceUpload } = require('../config/upload');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);

router.get(
  '/vendor-orders',
  authorizeRoles('vendor', 'operations', 'admin'),
  fulfillmentController.listVendorOrders
);
router.patch(
  '/vendor-orders/:vendorOrderId/status',
  authorizeRoles('vendor', 'operations', 'admin'),
  [body('status').trim().notEmpty().withMessage('Target status is required.'), handleValidation],
  fulfillmentController.advanceStatus
);

router.get('/returns', fulfillmentController.listReturns);
router.post(
  '/returns',
  authorizeRoles('buyer'),
  evidenceUpload.array('evidence', 4),
  [
    body('vendor_order_id').isInt({ min: 1 }).withMessage('Valid order ID required.'),
    body('request_type').isIn(['refund', 'replacement']).withMessage('Type must be refund or replacement.'),
    body('reason').trim().notEmpty().withMessage('Reason is required.'),
    handleValidation,
  ],
  fulfillmentController.createReturn
);
router.patch(
  '/returns/:id/status',
  authorizeRoles('vendor', 'operations', 'admin'),
  fulfillmentController.updateReturnStatus
);

router.get('/disputes', fulfillmentController.listDisputes);
router.post(
  '/disputes',
  authorizeRoles('buyer', 'vendor'),
  [
    body('vendor_order_id').isInt({ min: 1 }).withMessage('Valid vendor_order_id required.'),
    body('category').trim().notEmpty().withMessage('Dispute category is required.'),
    body('description').trim().notEmpty().withMessage('Description is required.'),
    handleValidation,
  ],
  fulfillmentController.createDispute
);
router.patch(
  '/disputes/:id/resolve',
  authorizeRoles('admin', 'operations'),
  fulfillmentController.resolveDispute
);

module.exports = router;
