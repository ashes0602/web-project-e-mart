const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);

router.get('/coupons', authorizeRoles('admin', 'vendor'), adminController.listCoupons);
router.post(
  '/coupons',
  authorizeRoles('admin', 'vendor'),
  [
    body('code').trim().notEmpty().withMessage('Code is required.'),
    body('discount_type').isIn(['percentage', 'fixed']).withMessage('Invalid discount type.'),
    body('discount_value').isFloat({ gt: 0 }).withMessage('Discount value must be > 0.'),
    body('expires_at').notEmpty().withMessage('Expiry date is required.'),
    handleValidation,
  ],
  adminController.createCoupon
);
router.patch('/coupons/:id/toggle', authorizeRoles('admin', 'vendor'), adminController.toggleCoupon);

router.get('/users', authorizeRoles('admin'), adminController.listUsers);
router.patch('/users/:id/toggle', authorizeRoles('admin'), adminController.toggleUserStatus);

module.exports = router;
