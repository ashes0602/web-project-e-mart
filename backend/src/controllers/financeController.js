const financeService = require('../services/financeService');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const getMyLedger = asyncHandler(async (req, res) => {
  if (!req.user.vendor_id) throw new AppError('Vendor account required.', 403);
  const data = await financeService.getVendorLedger(req.user.vendor_id);
  res.json({ success: true, data });
});

const requestPayout = asyncHandler(async (req, res) => {
  if (!req.user.vendor_id) throw new AppError('Vendor account required.', 403);
  const entry = await financeService.requestPayout(
    req.user.vendor_id,
    req.user.id,
    req.body.amount
  );
  res.status(201).json({ success: true, data: entry });
});

const listAllPayouts = asyncHandler(async (_req, res) => {
  const data = await financeService.listAllPayoutRequests();
  res.json({ success: true, data });
});

const processPayout = asyncHandler(async (req, res) => {
  const entry = await financeService.processPayoutRequest(
    Number(req.params.id),
    req.user,
    req.body.status
  );
  res.json({ success: true, data: entry });
});

const getInvoice = asyncHandler(async (req, res) => {
  const invoice = await financeService.getInvoice(Number(req.params.orderId), req.user);
  res.json({ success: true, data: invoice });
});

module.exports = {
  getMyLedger,
  requestPayout,
  listAllPayouts,
  processPayout,
  getInvoice,
};
