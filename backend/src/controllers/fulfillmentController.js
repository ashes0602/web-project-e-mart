const fulfillmentService = require('../services/fulfillmentService');
const { asyncHandler } = require('../middleware/errorHandler');

const listVendorOrders = asyncHandler(async (req, res) => {
  const data = await fulfillmentService.listVendorOrdersForActor(req.user, req.query);
  res.json({ success: true, data });
});

const advanceStatus = asyncHandler(async (req, res) => {
  const updated = await fulfillmentService.advanceOrderStatus(
    Number(req.params.vendorOrderId),
    req.user,
    {
      newStatus: req.body.status,
      note: req.body.note,
      carrier: req.body.carrier,
      tracking_number: req.body.tracking_number,
      tracking_url: req.body.tracking_url,
      estimated_delivery: req.body.estimated_delivery,
    }
  );
  res.json({ success: true, data: updated });
});

const createReturn = asyncHandler(async (req, res) => {
  const rr = await fulfillmentService.createReturnRequest(
    req.user.id,
    {
      vendor_order_id: Number(req.body.vendor_order_id),
      request_type: req.body.request_type,
      reason: req.body.reason,
      description: req.body.description,
    },
    req.files || []
  );
  res.status(201).json({ success: true, data: rr });
});

const listReturns = asyncHandler(async (req, res) => {
  const data = await fulfillmentService.listReturnRequests(req.user);
  res.json({ success: true, data });
});

const updateReturnStatus = asyncHandler(async (req, res) => {
  const updated = await fulfillmentService.updateReturnStatus(
    Number(req.params.id),
    req.user,
    { newStatus: req.body.status, resolution_note: req.body.resolution_note }
  );
  res.json({ success: true, data: updated });
});

const createDispute = asyncHandler(async (req, res) => {
  const dispute = await fulfillmentService.createDispute(req.user, req.body);
  res.status(201).json({ success: true, data: dispute });
});

const listDisputes = asyncHandler(async (req, res) => {
  const data = await fulfillmentService.listDisputes(req.user);
  res.json({ success: true, data });
});

const resolveDispute = asyncHandler(async (req, res) => {
  const updated = await fulfillmentService.resolveDispute(
    Number(req.params.id),
    req.user,
    req.body
  );
  res.json({ success: true, data: updated });
});

module.exports = {
  listVendorOrders,
  advanceStatus,
  createReturn,
  listReturns,
  updateReturnStatus,
  createDispute,
  listDisputes,
  resolveDispute,
};
