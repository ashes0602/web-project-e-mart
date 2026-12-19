const vendorService = require('../services/vendorService');
const { asyncHandler } = require('../middleware/errorHandler');

const listVendors = asyncHandler(async (req, res) => {
  const vendors = await vendorService.listVendors(req.query);
  res.json({ success: true, data: vendors });
});

const getStorefront = asyncHandler(async (req, res) => {
  const vendor = await vendorService.getVendorStorefront(req.params.slugOrId);
  res.json({ success: true, data: vendor });
});

const getMyProfile = asyncHandler(async (req, res) => {
  const vendor = await vendorService.getMyVendorProfile(req.user.id);
  res.json({ success: true, data: vendor });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const docUrl = req.file ? `/uploads/vendors/${req.file.filename}` : null;
  const vendor = await vendorService.submitOrUpdateVendorProfile(req.user.id, req.body, docUrl);
  res.json({ success: true, data: vendor });
});

const updateVendorStatus = asyncHandler(async (req, res) => {
  const vendor = await vendorService.updateVendorStatus({
    vendorId: Number(req.params.id),
    newStatus: req.body.status,
    commissionRate: req.body.commission_rate,
    note: req.body.note,
    actorId: req.user.id,
    actorRole: req.user.role,
  });
  res.json({ success: true, data: vendor });
});

module.exports = {
  listVendors,
  getStorefront,
  getMyProfile,
  updateMyProfile,
  updateVendorStatus,
};
