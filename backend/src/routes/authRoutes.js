const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required.'),
    body('email').isEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('role').optional().isIn(['buyer', 'vendor']).withMessage('Role must be buyer or vendor.'),
    handleValidation,
  ],
  authController.register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
    handleValidation,
  ],
  authController.login
);

router.get('/me', authenticate, authController.me);
router.get('/addresses', authenticate, authController.getAddresses);
router.post(
  '/addresses',
  authenticate,
  [
    body('recipient_name').trim().notEmpty().withMessage('Recipient name is required.'),
    body('phone').trim().notEmpty().withMessage('Phone is required.'),
    body('street_line1').trim().notEmpty().withMessage('Street address is required.'),
    body('city').trim().notEmpty().withMessage('City is required.'),
    body('state').trim().notEmpty().withMessage('State is required.'),
    body('postal_code').trim().notEmpty().withMessage('Postal code is required.'),
    handleValidation,
  ],
  authController.addAddress
);
router.delete('/addresses/:id', authenticate, authController.deleteAddress);

module.exports = router;
