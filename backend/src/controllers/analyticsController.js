const analyticsReportService = require('../services/analyticsReportService');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const getVendorAnalytics = asyncHandler(async (req, res) => {
  if (!req.user.vendor_id) throw new AppError('Vendor account required.', 403);
  const data = await analyticsReportService.getVendorDashboardAnalytics(req.user.vendor_id);
  res.json({ success: true, data });
});

const getPlatformAnalytics = asyncHandler(async (_req, res) => {
  const data = await analyticsReportService.getAdminPlatformAnalytics();
  res.json({ success: true, data });
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await analyticsReportService.getAuditLogs(req.query.limit);
  res.json({ success: true, data: logs });
});

const getSalesCommissionReport = asyncHandler(async (req, res) => {
  const format = req.query.format === 'csv' ? 'csv' : 'json';
  const result = await analyticsReportService.generateSalesCommissionReport(req.user, format);
  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="marketsphere-sales-commission-report.csv"');
    return res.send(result);
  }
  return res.json({ success: true, data: result });
});

const getFulfilmentReturnsReport = asyncHandler(async (req, res) => {
  const format = req.query.format === 'csv' ? 'csv' : 'json';
  const result = await analyticsReportService.generateFulfilmentReturnsReport(req.user, format);
  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="marketsphere-fulfilment-returns-report.csv"');
    return res.send(result);
  }
  return res.json({ success: true, data: result });
});

module.exports = {
  getVendorAnalytics,
  getPlatformAnalytics,
  getAuditLogs,
  getSalesCommissionReport,
  getFulfilmentReturnsReport,
};
