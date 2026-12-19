const cartWishlistService = require('../services/cartWishlistService');
const { asyncHandler } = require('../middleware/errorHandler');

const getCart = asyncHandler(async (req, res) => {
  const cart = await cartWishlistService.getCart(req.user.id);
  res.json({ success: true, data: cart });
});

const addToCart = asyncHandler(async (req, res) => {
  const cart = await cartWishlistService.addCartItem(
    req.user.id,
    Number(req.body.variant_id),
    Number(req.body.quantity || 1)
  );
  res.status(201).json({ success: true, data: cart });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await cartWishlistService.updateCartItemQty(
    req.user.id,
    Number(req.params.itemId),
    Number(req.body.quantity)
  );
  res.json({ success: true, data: cart });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await cartWishlistService.removeCartItem(
    req.user.id,
    Number(req.params.itemId)
  );
  res.json({ success: true, data: cart });
});

const getWishlist = asyncHandler(async (req, res) => {
  const items = await cartWishlistService.getWishlist(req.user.id);
  res.json({ success: true, data: items });
});

const toggleWishlist = asyncHandler(async (req, res) => {
  const result = await cartWishlistService.toggleWishlist(
    req.user.id,
    Number(req.params.productId)
  );
  res.json({ success: true, data: result });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  getWishlist,
  toggleWishlist,
};
