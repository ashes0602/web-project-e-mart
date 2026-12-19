const authService = require('../services/authService');
const { asyncHandler } = require('../middleware/errorHandler');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json({ success: true, data: result });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.json({ success: true, data: result });
});

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user });
});

const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await authService.getAddresses(req.user.id);
  res.json({ success: true, data: addresses });
});

const addAddress = asyncHandler(async (req, res) => {
  const address = await authService.addAddress(req.user.id, req.body);
  res.status(201).json({ success: true, data: address });
});

const deleteAddress = asyncHandler(async (req, res) => {
  await authService.deleteAddress(req.user.id, Number(req.params.id));
  res.json({ success: true, message: 'Address deleted.' });
});

module.exports = {
  register,
  login,
  me,
  getAddresses,
  addAddress,
  deleteAddress,
};
