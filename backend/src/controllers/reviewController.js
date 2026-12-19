const reviewService = require('../services/reviewService');
const { asyncHandler } = require('../middleware/errorHandler');

const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.getProductReviews(Number(req.params.productId));
  res.json({ success: true, data: reviews });
});

const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createVerifiedReview(req.user.id, req.body);
  res.status(201).json({ success: true, data: review });
});

const listAllForModeration = asyncHandler(async (_req, res) => {
  const reviews = await reviewService.listAllReviewsForModeration();
  res.json({ success: true, data: reviews });
});

const moderateReview = asyncHandler(async (req, res) => {
  const updated = await reviewService.moderateReview(Number(req.params.id), {
    moderationStatus: req.body.moderation_status,
    actorId: req.user.id,
    actorRole: req.user.role,
  });
  res.json({ success: true, data: updated });
});

module.exports = {
  getProductReviews,
  createReview,
  listAllForModeration,
  moderateReview,
};
