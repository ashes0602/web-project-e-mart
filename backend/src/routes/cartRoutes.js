const express = require('express');
const { body } = require('express-validator');
const cartController = require('../controllers/cartController');
const { authenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.get('/cart', cartController.getCart);
router.post(
  '/cart/items',
  [
    body('variant_id').isInt({ min: 1 }).withMessage('Valid variant_id required.'),
    body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be >= 1.'),
    handleValidation,
  ],
  cartController.addToCart
);
router.patch('/cart/items/:itemId', cartController.updateCartItem);
router.delete('/cart/items/:itemId', cartController.removeCartItem);

router.get('/wishlist', cartController.getWishlist);
router.post('/wishlist/:productId/toggle', cartController.toggleWishlist);

module.exports = router;
