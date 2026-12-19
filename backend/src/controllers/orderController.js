const checkoutOrderService = require('../services/checkoutOrderService');
const cartWishlistService = require('../services/cartWishlistService');
const { asyncHandler } = require('../middleware/errorHandler');

const reserveStock = asyncHandler(async (req, res) => {
  const reservation = await checkoutOrderService.reserveCheckoutStock(req.user.id);
  res.json({ success: true, data: reservation });
});

const validateCoupon = asyncHandler(async (req, res) => {
  const cart = await cartWishlistService.getCart(req.user.id);
  const vendorSubtotals = {};
  for (const item of cart.items) {
    vendorSubtotals[item.vendor_id] = (vendorSubtotals[item.vendor_id] || 0) + item.line_total;
  }
  const result = await checkoutOrderService.previewCoupon(
    req.body.code,
    cart.subtotal,
    vendorSubtotals
  );
  res.json({ success: true, data: result });
});

const createOrder = asyncHandler(async (req, res) => {
  const result = await checkoutOrderService.placeOrder(req.user.id, req.body);
  res.status(201).json({ success: true, data: result });
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await checkoutOrderService.getBuyerOrders(req.user.id);
  res.json({ success: true, data: orders });
});

const cancelVendorOrder = asyncHandler(async (req, res) => {
  const vo = await checkoutOrderService.cancelVendorOrder(
    Number(req.params.vendorOrderId),
    req.user,
    req.body.reason
  );
  res.json({ success: true, data: vo });
});

module.exports = {
  reserveStock,
  validateCoupon,
  createOrder,
  getMyOrders,
  cancelVendorOrder,
};
