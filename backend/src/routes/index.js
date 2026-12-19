const express = require('express');
const authRoutes = require('./authRoutes');
const vendorRoutes = require('./vendorRoutes');
const catalogRoutes = require('./catalogRoutes');
const cartRoutes = require('./cartRoutes');
const orderRoutes = require('./orderRoutes');
const fulfillmentRoutes = require('./fulfillmentRoutes');
const financeRoutes = require('./financeRoutes');
const reviewRoutes = require('./reviewRoutes');
const adminRoutes = require('./adminRoutes');
const flashSaleRoutes = require('./flashSaleRoutes');
const chatRoutes = require('./chatRoutes');
const notificationRoutes = require('./notificationRoutes');
const analyticsRoutes = require('./analyticsRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, service: 'MarketSphere API', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/vendors', vendorRoutes);
router.use('/products', catalogRoutes);
router.use('/shop', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/fulfillment', fulfillmentRoutes);
router.use('/finance', financeRoutes);
router.use('/reviews', reviewRoutes);
router.use('/admin', adminRoutes);
router.use('/flash-sales', flashSaleRoutes);
router.use('/chat', chatRoutes);
router.use('/notifications', notificationRoutes);
router.use('/analytics', analyticsRoutes);

module.exports = router;
