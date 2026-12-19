const express = require('express');
const flashSaleController = require('../controllers/flashSaleController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/active', flashSaleController.listActive);
router.post('/', authenticate, authorizeRoles('admin', 'operations'), flashSaleController.createSale);
router.post('/:id/items', authenticate, authorizeRoles('admin', 'operations', 'vendor'), flashSaleController.addItem);

module.exports = router;
