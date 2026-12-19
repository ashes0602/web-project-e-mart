const catalogService = require('../services/catalogService');
const recommendationService = require('../services/recommendationService');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const getTaxonomies = asyncHandler(async (_req, res) => {
  const data = await catalogService.getTaxonomies();
  res.json({ success: true, data });
});

const listProducts = asyncHandler(async (req, res) => {
  const isStaff = req.user && ['admin', 'operations'].includes(req.user.role);
  const filters = {
    ...req.query,
    includeAllStatuses: isStaff && req.query.includeAllStatuses === 'true',
  };
  const result = await catalogService.listProducts(filters);
  res.json({ success: true, ...result });
});

const listVendorOwnProducts = asyncHandler(async (req, res) => {
  if (!req.user.vendor_id) throw new AppError('Vendor profile not found.', 404);
  const result = await catalogService.listProducts({
    ...req.query,
    vendorId: req.user.vendor_id,
    includeAllStatuses: true,
    moderationStatus: 'all',
  });
  res.json({ success: true, ...result });
});

const getProductDetail = asyncHandler(async (req, res) => {
  const product = await catalogService.getProductDetail(
    req.params.idOrSlug,
    req.user ? req.user.id : null
  );
  const similar = await recommendationService.getSimilarProducts(product.id);
  res.json({ success: true, data: { ...product, similar_products: similar } });
});

const createProduct = asyncHandler(async (req, res) => {
  if (!req.user.vendor_id) throw new AppError('Vendor account required.', 403);
  const payload = { ...req.body };
  if (typeof payload.variants === 'string') payload.variants = JSON.parse(payload.variants);
  if (typeof payload.tag_ids === 'string') payload.tag_ids = JSON.parse(payload.tag_ids);
  if (typeof payload.image_urls === 'string') payload.image_urls = JSON.parse(payload.image_urls);
  if (typeof payload.attributes_summary === 'string') {
    payload.attributes_summary = JSON.parse(payload.attributes_summary);
  }
  const product = await catalogService.createProduct(
    req.user.vendor_id,
    req.user.id,
    payload,
    req.files || []
  );
  res.status(201).json({ success: true, data: product });
});

const updateProduct = asyncHandler(async (req, res) => {
  if (!req.user.vendor_id) throw new AppError('Vendor account required.', 403);
  const product = await catalogService.updateProduct(
    Number(req.params.id),
    req.user.vendor_id,
    { ...req.body, actorId: req.user.id }
  );
  res.json({ success: true, data: product });
});

const addVariant = asyncHandler(async (req, res) => {
  if (!req.user.vendor_id) throw new AppError('Vendor account required.', 403);
  const variant = await catalogService.addProductVariant(
    Number(req.params.id),
    req.user.vendor_id,
    req.body
  );
  res.status(201).json({ success: true, data: variant });
});

const listActorVariants = asyncHandler(async (req, res) => {
  const variants = await catalogService.listVariantsForActor(req.user);
  res.json({ success: true, data: variants });
});

const uploadProductImages = asyncHandler(async (req, res) => {
  if (!req.user.vendor_id) throw new AppError('Vendor account required.', 403);
  const images = await catalogService.addProductImages(
    Number(req.params.id),
    req.user.vendor_id,
    req.files || []
  );
  res.status(201).json({ success: true, data: images });
});

const updateVariant = asyncHandler(async (req, res) => {
  if (!req.user.vendor_id) throw new AppError('Vendor account required.', 403);
  const variant = await catalogService.updateVariantStockAndPrice(
    Number(req.params.variantId),
    req.user.vendor_id,
    req.body
  );
  res.json({ success: true, data: variant });
});

const moderateProduct = asyncHandler(async (req, res) => {
  const product = await catalogService.moderateProduct({
    productId: Number(req.params.id),
    moderationStatus: req.body.moderation_status,
    note: req.body.note,
    actorId: req.user.id,
    actorRole: req.user.role,
  });
  res.json({ success: true, data: product });
});

const getRecommendations = asyncHandler(async (req, res) => {
  const items = await recommendationService.getPersonalizedRecommendations(
    req.user ? req.user.id : null,
    Number(req.query.limit || 6)
  );
  res.json({ success: true, data: items });
});

module.exports = {
  getTaxonomies,
  listProducts,
  listVendorOwnProducts,
  getProductDetail,
  createProduct,
  updateProduct,
  addVariant,
  listActorVariants,
  uploadProductImages,
  updateVariant,
  moderateProduct,
  getRecommendations,
};
