import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: 0 });
  const [wishlist, setWishlist] = useState([]);

  async function refreshCart() {
    if (!user) {
      setCart({ items: [], subtotal: 0 });
      setWishlist([]);
      return;
    }
    try {
      const [cartRes, wishRes] = await Promise.all([
        apiFetch('/shop/cart'),
        apiFetch('/shop/wishlist'),
      ]);
      setCart(cartRes.data);
      setWishlist(wishRes.data);
    } catch {
      // Ignore if non-buyer or offline
    }
  }

  useEffect(() => {
    refreshCart();
  }, [user?.id]);

  async function addToCart(variantId, quantity = 1) {
    const res = await apiFetch('/shop/cart/items', {
      method: 'POST',
      body: { variant_id: variantId, quantity },
    });
    setCart(res.data);
    return res.data;
  }

  async function updateQty(itemId, quantity) {
    const res = await apiFetch(`/shop/cart/items/${itemId}`, {
      method: 'PATCH',
      body: { quantity },
    });
    setCart(res.data);
  }

  async function removeItem(itemId) {
    const res = await apiFetch(`/shop/cart/items/${itemId}`, {
      method: 'DELETE',
    });
    setCart(res.data);
  }

  async function toggleWishlist(productId) {
    const res = await apiFetch(`/shop/wishlist/${productId}/toggle`, {
      method: 'POST',
    });
    await refreshCart();
    return res.data.saved;
  }

  const cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        wishlist,
        refreshCart,
        addToCart,
        updateQty,
        removeItem,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
