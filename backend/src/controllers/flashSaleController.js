const flashSaleService = require('../services/flashSaleService');
const { asyncHandler } = require('../middleware/errorHandler');

const listActive = asyncHandler(async (_req, res) => {
  const sales = await flashSaleService.listActiveFlashSales();
  res.json({ success: true, data: sales });
});

const createSale = asyncHandler(async (req, res) => {
  const sale = await flashSaleService.createFlashSale(req.user, req.body);
  res.status(201).json({ success: true, data: sale });
});

const addItem = asyncHandler(async (req, res) => {
  const item = await flashSaleService.addItemToFlashSale(
    Number(req.params.id),
    req.user,
    req.body
  );
  res.status(201).json({ success: true, data: item });
});

module.exports = {
  listActive,
  createSale,
  addItem,
};
