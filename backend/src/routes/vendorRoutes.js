const express = require('express');
const { body } = require('express-validator');
const vendorController = require('../controllers/vendorController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { vendorDocUpload } = require('../config/upload');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.get('/', vendorController.listVendors);
router.get('/me/profile', authenticate, authorizeRoles('vendor'), vendorController.getMyProfile);
router.put(
  '/me/profile',
  authenticate,
  authorizeRoles('vendor'),
  vendorDocUpload.single('verification_doc'),
  vendorController.updateMyProfile
);
router.patch(
  '/:id/status',
  authenticate,
  authorizeRoles('admin', 'operations'),
  [
    body('status').isIn(['under_review', 'approved', 'rejected', 'suspended']).withMessage('Invalid vendor status.'),
    handleValidation,
  ],
  vendorController.updateVendorStatus
);
router.get('/:slugOrId', vendorController.getStorefront);

module.exports = router;
