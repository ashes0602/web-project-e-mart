import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function CheckoutPage() {
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    recipient_name: '',
    phone: '',
    street_line1: '',
    city: '',
    state: '',
    postal_code: '',
    is_default: true,
  });

  const [deliveryOption, setDeliveryOption] = useState('standard');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [cardDetails, setCardDetails] = useState({ number: '4242 •••• •••• 4242', expiry: '12/28', cvv: '424' });
  const [simulateFail, setSimulateFail] = useState(false);
  const [reservation, setReservation] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch('/auth/addresses').then((res) => {
      const list = res.data || [];
      setAddresses(list);
      if (list.length) setSelectedAddressId(list[0].id);
      else setShowNewAddress(true);
    });
  }, []);

  async function handleReserveStock() {
    try {
      const res = await apiFetch('/orders/reserve', { method: 'POST' });
      setReservation(res.data);
      showToast(`Stock reserved for ${res.data.ttl_minutes} minutes!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleSaveAddress(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/auth/addresses', { method: 'POST', body: newAddress });
      const created = res.data;
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(created.id);
      setShowNewAddress(false);
      showToast('Shipping address saved', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleApplyCoupon() {
    if (!couponCode.trim()) return;
    try {
      const res = await apiFetch('/orders/validate-coupon', {
        method: 'POST',
        body: { code: couponCode.trim() },
      });
      setAppliedCoupon(res.data);
      showToast(`Coupon ${res.data.coupon.code} applied (-$${res.data.discountAmount.toFixed(2)})`, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    }
  }

  const shippingFee =
    deliveryOption === 'standard'
      ? cart.subtotal >= 250
        ? 0
        : 5
      : deliveryOption === 'express'
      ? 12
      : 20;
  const discount = appliedCoupon ? Number(appliedCoupon.discountAmount) : 0;
  const total = Math.max(cart.subtotal + shippingFee - discount, 0);

  async function handlePlaceOrder() {
    const addr = addresses.find((a) => a.id === Number(selectedAddressId));
    if (!addr) {
      showToast('Please select or add a shipping address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/orders', {
        method: 'POST',
        body: {
          shipping_address: addr,
          delivery_option: deliveryOption,
          coupon_code: appliedCoupon?.coupon?.code || null,
          payment_method: paymentMethod,
          simulate_payment_failure: simulateFail,
        },
      });
      await refreshCart();
      showToast(
        `Order ${res.data.order.order_number} placed (${res.data.vendorOrders.length} vendor shipment(s))!`,
        'success'
      );
      navigate('/orders');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="container page">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          Your cart is empty. Add items before checking out.
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <h1 style={{ margin: 0 }}>Checkout & Payment</h1>
        <button className="btn btn-secondary btn-sm" onClick={handleReserveStock}>
          <Clock size={15} /> {reservation ? 'Stock Reserved (15m TTL)' : 'Lock / Reserve Stock Now'}
        </button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.45fr 0.95fr', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Shipping Address */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">1. Shipping Address</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowNewAddress((s) => !s)}>
                {showNewAddress ? 'Cancel' : '+ New Address'}
              </button>
            </div>

            {addresses.map((addr) => (
              <label
                key={addr.id}
                style={{
                  display: 'flex',
                  gap: 12,
                  padding: 12,
                  borderRadius: 10,
                  border: selectedAddressId === addr.id ? '2px solid var(--primary)' : '1px solid var(--border)',
                  marginBottom: 10,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="radio"
                  name="address"
                  checked={selectedAddressId === addr.id}
                  onChange={() => setSelectedAddressId(addr.id)}
                />
                <div>
                  <div style={{ fontWeight: 700 }}>
                    {addr.label} — {addr.recipient_name} ({addr.phone})
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                    {addr.street_line1}, {addr.city}, {addr.state} {addr.postal_code}
                  </div>
                </div>
              </label>
            ))}

            {showNewAddress && (
              <form onSubmit={handleSaveAddress} style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                <div className="grid grid-2">
                  <div className="field">
                    <label>Recipient Name *</label>
                    <input className="input" required value={newAddress.recipient_name} onChange={(e) => setNewAddress({ ...newAddress, recipient_name: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Phone *</label>
                    <input className="input" required value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>Street Address *</label>
                  <input className="input" required value={newAddress.street_line1} onChange={(e) => setNewAddress({ ...newAddress, street_line1: e.target.value })} />
                </div>
                <div className="grid grid-3">
                  <div className="field">
                    <label>City *</label>
                    <input className="input" required value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>State/Province *</label>
                    <input className="input" required value={newAddress.state} onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Postal Code *</label>
                    <input className="input" required value={newAddress.postal_code} onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })} />
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" type="submit">Save Address</button>
              </form>
            )}
          </div>

          {/* Delivery Option */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>
              <Truck size={16} style={{ verticalAlign: 'middle' }} /> 2. Delivery Option
            </h3>
            <div className="grid grid-3">
              {[
                { id: 'standard', label: 'Standard (3-5 days)', fee: cart.subtotal >= 250 ? 'FREE' : '$5.00' },
                { id: 'express', label: 'Express (1-2 days)', fee: '$12.00' },
                { id: 'same_day', label: 'Same-Day Courier', fee: '$20.00' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDeliveryOption(opt.id)}
                  className="card"
                  style={{
                    padding: 12,
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: deliveryOption === opt.id ? 'var(--primary)' : 'var(--border)',
                    background: deliveryOption === opt.id ? 'var(--primary-soft)' : '#fff',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{opt.label}</div>
                  <div style={{ fontWeight: 800, color: 'var(--primary)', marginTop: 4 }}>{opt.fee}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Simulated Payment Gateway */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>
              <CreditCard size={16} style={{ verticalAlign: 'middle' }} /> 3. Payment Gateway
            </h3>
            <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
              {[
                { id: 'card', label: 'Credit / Debit Card' },
                { id: 'wallet', label: 'MarketSphere Wallet' },
                { id: 'cod', label: 'Cash on Delivery' },
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  className={`btn btn-sm ${paymentMethod === pm.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPaymentMethod(pm.id)}
                >
                  {pm.label}
                </button>
              ))}
            </div>

            {paymentMethod === 'card' && (
              <div className="grid grid-3" style={{ background: 'var(--bg)', padding: 14, borderRadius: 10 }}>
                <div className="field" style={{ gridColumn: 'span 1' }}>
                  <label>Test Card Number</label>
                  <input className="input" value={cardDetails.number} onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value })} />
                </div>
                <div className="field">
                  <label>Expiry</label>
                  <input className="input" value={cardDetails.expiry} onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })} />
                </div>
                <div className="field">
                  <label>CVV</label>
                  <input className="input" value={cardDetails.cvv} onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value })} />
                </div>
              </div>
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              <input type="checkbox" checked={simulateFail} onChange={(e) => setSimulateFail(e.target.checked)} />
              Simulate gateway decline (for testing failed payment handling)
            </label>
          </div>
        </div>

        {/* Summary */}
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Order Summary ({cart.items.length} item types)</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            {cart.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span>
                  {item.product_title} × {item.quantity}
                </span>
                <strong>${Number(item.line_total).toFixed(2)}</strong>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              className="input"
              placeholder="Promo code (WELCOME10)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
            <button type="button" className="btn btn-secondary" onClick={handleApplyCoupon}>
              Apply
            </button>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal</span>
              <span>${Number(cart.subtotal).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Shipping ({deliveryOption})</span>
              <span>${shippingFee.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                <span>Discount ({appliedCoupon?.coupon?.code})</span>
                <span>-${discount.toFixed(2)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 800, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 16 }}
            disabled={submitting}
            onClick={handlePlaceOrder}
          >
            <Lock size={15} /> {submitting ? 'Processing Payment...' : `Pay $${total.toFixed(2)} & Place Order`}
          </button>

          <div style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)', marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={14} color="#059669" /> Atomic transaction reserves & deducts inventory safely.
          </div>
        </div>
      </div>
    </div>
  );
}
