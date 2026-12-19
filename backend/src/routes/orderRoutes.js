const express = require('express');
const { body } = require('express-validator');
const orderController = require('../controllers/orderController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);

router.post('/reserve', authorizeRoles('buyer'), orderController.reserveStock);
router.post(
  '/validate-coupon',
  [body('code').trim().notEmpty().withMessage('Coupon code is required.'), handleValidation],
  orderController.validateCoupon
);
router.post(
  '/',
  authorizeRoles('buyer'),
  [
    body('shipping_address').isObject().withMessage('Shipping address object is required.'),
    body('delivery_option').isIn(['standard', 'express', 'same_day']).withMessage('Invalid delivery option.'),
    body('payment_method').isIn(['card', 'wallet', 'cod']).withMessage('Invalid payment method.'),
    handleValidation,
  ],
  orderController.createOrder
);
router.get('/my', authorizeRoles('buyer'), orderController.getMyOrders);
router.post('/:vendorOrderId/cancel', orderController.cancelVendorOrder);

module.exports = router;
