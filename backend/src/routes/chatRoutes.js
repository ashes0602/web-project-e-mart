const express = require('express');
const chatController = require('../controllers/chatController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/:vendorOrderId', chatController.getOrderMessages);
router.post('/:vendorOrderId', chatController.postOrderMessage);

module.exports = router;
