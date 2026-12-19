const express = require('express');
const { body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.get('/product/:productId', reviewController.getProductReviews);
router.post(
  '/',
  authenticate,
  authorizeRoles('buyer'),
  [
    body('product_id').isInt({ min: 1 }).withMessage('Valid product_id required.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('comment').trim().notEmpty().withMessage('Comment is required.'),
    handleValidation,
  ],
  reviewController.createReview
);
router.get('/moderation', authenticate, authorizeRoles('admin', 'operations'), reviewController.listAllForModeration);
router.patch('/:id/moderate', authenticate, authorizeRoles('admin', 'operations'), reviewController.moderateReview);

module.exports = router;
