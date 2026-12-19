const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateShippingFee,
  calculateCouponDiscount,
  calculateCommission,
  canBuyerCancelStatus,
} = require('../src/services/checkoutOrderService');
const { signToken, authorizeRoles } = require('../src/middleware/auth');

test('calculateShippingFee applies free standard shipping over $250 and tiers otherwise', () => {
  assert.equal(calculateShippingFee('standard', 100), 5);
  assert.equal(calculateShippingFee('standard', 250), 0);
  assert.equal(calculateShippingFee('express', 300), 12);
  assert.equal(calculateShippingFee('same_day', 300), 20);
});

test('calculateCouponDiscount enforces percentage cap, minimum order, and fixed cap', () => {
  const pctCoupon = {
    discount_type: 'percentage',
    discount_value: 15,
    min_order_amount: 50,
    max_discount_amount: 30,
  };
  assert.equal(calculateCouponDiscount(pctCoupon, 40), 0);
  assert.equal(calculateCouponDiscount(pctCoupon, 100), 15);
  assert.equal(calculateCouponDiscount(pctCoupon, 400), 30);

  const fixedCoupon = {
    discount_type: 'fixed',
    discount_value: 25,
    min_order_amount: 20,
  };
  assert.equal(calculateCouponDiscount(fixedCoupon, 20), 20);
  assert.equal(calculateCouponDiscount(fixedCoupon, 100), 25);
});

test('calculateCommission splits gross subtotal into commission and net vendor earnings', () => {
  const res = calculateCommission(150, 12);
  assert.equal(res.rate, 12);
  assert.equal(res.commission, 18);
  assert.equal(res.net, 132);
});

test('canBuyerCancelStatus restricts buyer self-cancellation to placed or confirmed stages', () => {
  assert.equal(canBuyerCancelStatus('placed'), true);
  assert.equal(canBuyerCancelStatus('confirmed'), true);
  assert.equal(canBuyerCancelStatus('packed'), false);
  assert.equal(canBuyerCancelStatus('shipped'), false);
  assert.equal(canBuyerCancelStatus('delivered'), false);
});

test('signToken and authorizeRoles enforce RBAC cleanly', () => {
  const token = signToken({ id: 7, email: 'ops@marketsphere.com', role: 'operations' });
  assert.equal(typeof token, 'string');
  assert.ok(token.split('.').length === 3);

  const mw = authorizeRoles('admin', 'operations');
  let err = null;
  mw({ user: { role: 'operations' } }, {}, (e) => {
    err = e || null;
  });
  assert.equal(err, null);

  mw({ user: { role: 'buyer' } }, {}, (e) => {
    err = e;
  });
  assert.equal(err.statusCode, 403);
});
