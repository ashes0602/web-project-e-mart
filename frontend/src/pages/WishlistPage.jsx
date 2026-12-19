import { useCart } from '../context/CartContext';
import ProductCard from '../components/product/ProductCard';

export default function WishlistPage() {
  const { wishlist } = useCart();

  return (
    <div className="container page">
      <h1 style={{ marginBottom: 20 }}>My Wishlist ({wishlist.length})</h1>
      {wishlist.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          No saved items yet. Click the heart icon on any product to save it here.
        </div>
      ) : (
        <div className="grid grid-4">
          {wishlist.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
