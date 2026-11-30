'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import { getCart, getWishlist, type ShopProduct } from '@/lib/cartClient';

export default function WishlistPage() {
  const [items, setItems] = useState<ShopProduct[]>([]);
  const [all, setAll] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    setCartCount(getCart().length);
    fetch('/api/products?category=all')
      .then((r) => r.json())
      .then((d) => d.success && setAll(d.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const sync = () => {
      const byId = new Map(all.map((p) => [p._id, p]));
      setItems(getWishlist().map((id) => byId.get(id)).filter(Boolean) as ShopProduct[]);
    };
    sync();
    window.addEventListener('gf:wishlist', sync);
    return () => window.removeEventListener('gf:wishlist', sync);
  }, [all]);

  return (
    <main className="min-h-screen bg-beige-50">
      <Navbar cartCount={cartCount} />
      <div className="container mx-auto px-4 lg:px-8 pt-32 lg:pt-36 pb-16">
        <h1 className="font-serif text-4xl text-heading mb-2">My Wishlist</h1>
        <p className="text-burgundy-600 mb-8">Sarees you&apos;ve saved. Prices update automatically during sales.</p>

        {loading ? (
          <p className="text-burgundy-600">Loading…</p>
        ) : items.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl">
            <Heart className="w-12 h-12 mx-auto text-burgundy-300 mb-4" />
            <p className="text-lg text-burgundy-700 mb-4">Your wishlist is empty.</p>
            <Link href="/collections/all" className="inline-block bg-heading text-white px-6 py-3 rounded-full">
              Explore sarees
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {items.map((p) => (
              <ProductCard key={p._id} product={p} onAdded={() => setCartCount(getCart().length)} />
            ))}
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
}
