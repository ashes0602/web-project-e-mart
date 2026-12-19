const express = require('express');
const { body } = require('express-validator');
const catalogController = require('../controllers/catalogController');
const { authenticate, optionalAuth, authorizeRoles } = require('../middleware/auth');
const { productImageUpload } = require('../config/upload');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.get('/taxonomies', catalogController.getTaxonomies);
router.get('/recommendations', optionalAuth, catalogController.getRecommendations);
router.get('/vendor/mine', authenticate, authorizeRoles('vendor'), catalogController.listVendorOwnProducts);
router.get('/variants/list', authenticate, authorizeRoles('vendor', 'admin', 'operations'), catalogController.listActorVariants);
router.get('/', optionalAuth, catalogController.listProducts);
router.get('/:idOrSlug', optionalAuth, catalogController.getProductDetail);

router.post(
  '/',
  authenticate,
  authorizeRoles('vendor'),
  productImageUpload.array('images', 6),
  [
    body('title').trim().notEmpty().withMessage('Product title is required.'),
    body('description').trim().notEmpty().withMessage('Product description is required.'),
    body('category_id').notEmpty().withMessage('Category is required.'),
    handleValidation,
  ],
  catalogController.createProduct
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('vendor'),
  catalogController.updateProduct
);

router.post(
  '/:id/variants',
  authenticate,
  authorizeRoles('vendor'),
  catalogController.addVariant
);

router.post(
  '/:id/images',
  authenticate,
  authorizeRoles('vendor'),
  productImageUpload.array('images', 6),
  catalogController.uploadProductImages
);

router.patch(
  '/variants/:variantId',
  authenticate,
  authorizeRoles('vendor'),
  catalogController.updateVariant
);

router.patch(
  '/:id/moderate',
  authenticate,
  authorizeRoles('admin', 'operations'),
  catalogController.moderateProduct
);

module.exports = router;
