'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Trash2, ShoppingBag, Plus, Minus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { FadeIn, ScaleIn, MagneticButton } from '@/components/animations';
import { refreshCartPrices, saveCart, clearCart as clearSavedCart, type CartLine } from '@/lib/cartClient';

interface CartItem {
  _id: string;
  productCode: string;
  name: string;
  category: string;
  price: number;
  imageUrl: string;
  quantity: number;
  selectedColor?: string;
  stock?: number;
}

export default function CartPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const router = useRouter();

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = () => {
    const stored = localStorage.getItem('cart');
    if (stored) {
      setCartItems(JSON.parse(stored));
    }
    // Re-price against live offers/stock so an old cart never shows a stale price
    refreshCartPrices().then(async (fresh) => {
      setCartItems(fresh);
      // Opened from a WhatsApp cart reminder on another device: rebuild the cart from the account
      if (fresh.length === 0 && new URLSearchParams(window.location.search).get('restore') === '1') {
        const me = await fetch('/api/account/me').then((r) => r.json()).catch(() => null);
        if (me && me.data === null) {
          window.location.href = `/login?next=${encodeURIComponent('/cart?restore=1')}`;
          return;
        }
        const items = me?.data?.cart || [];
        if (!items.length) return;
        const q = await fetch('/api/cart/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items }),
        }).then((r) => r.json()).catch(() => null);
        const restored: CartLine[] = (q?.data?.lines || [])
          .filter((l: any) => l.available > 0)
          .map((l: any) => ({
            _id: l.productId,
            productCode: l.productCode,
            name: l.productName,
            category: l.category,
            price: l.price,
            imageUrl: l.imageUrl,
            quantity: Math.min(l.quantity, l.available),
            stock: l.available,
            selectedColor: l.selectedColor,
            offerTitle: l.offerTitle,
          }));
        saveCart(restored);
        setCartItems(restored);
      }
    });
  };

  // Unique row key = product id + selected color (different colors = different rows)
  const rowKey = (item: CartItem) => `${item._id}__${item.selectedColor || ''}`;

  const updateQuantity = (key: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    const updated = cartItems.map(item => {
      if (rowKey(item) !== key) return item;
      // Cap at this color's stock
      const max = item.stock ?? newQuantity;
      const capped = Math.min(newQuantity, max);
      return { ...item, quantity: capped };
    });
    setCartItems(updated);
    saveCart(updated as CartLine[]);
  };

  const removeItem = (key: string) => {
    const updated = cartItems.filter(item => rowKey(item) !== key);
    setCartItems(updated);
    saveCart(updated as CartLine[]);
  };

  const clearCart = () => {
    setCartItems([]);
    clearSavedCart();
  };

  const getTotal = () => {
    return cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) return;
    router.push('/checkout');
  };

  return (
    <main className="min-h-screen bg-beige-50 flex flex-col">
      <Navbar cartCount={cartItems.length} />

      <div className="flex-grow pt-20 lg:pt-24 pb-16">
        <div className="container mx-auto px-4 lg:px-8">
          <FadeIn>
            <h1 className="font-serif text-4xl md:text-5xl text-heading mb-8">Shopping Cart</h1>
          </FadeIn>

          {cartItems.length === 0 ? (
            <ScaleIn>
            <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-12 text-center max-w-lg mx-auto">
              <motion.div
                className="w-20 h-20 bg-beige-100 rounded-full flex items-center justify-center mx-auto mb-6"
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ShoppingBag className="w-10 h-10 text-beige-400" />
              </motion.div>
              <h2 className="font-serif text-2xl text-heading mb-3">Your cart is empty</h2>
              <p className="text-burgundy-600 mb-8">Start adding some beautiful sarees to your cart!</p>
              <MagneticButton>
                <Link
                  href="/collections/all"
                  className="inline-block bg-heading text-white px-8 py-3 rounded-full hover:bg-burgundy-800 transition font-medium"
                >
                  Browse Collections
                </Link>
              </MagneticButton>
            </div>
            </ScaleIn>
          ) : (
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Cart Items */}
              <div className="lg:col-span-2 space-y-4">
                <AnimatePresence>
                {cartItems.map((item, index) => {
                  const key = rowKey(item);
                  return (
                  <motion.div
                    key={key}
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50, height: 0, marginBottom: 0, padding: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="bg-white rounded-2xl shadow-sm border border-beige-200 p-5 flex gap-5 transition-all hover:shadow-md">
                    <div className="relative w-28 h-28 flex-shrink-0 bg-beige-100 rounded-xl overflow-hidden">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>

                    <div className="flex-grow min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-serif text-lg text-heading truncate">{item.name}</h3>
                        <button
                          onClick={() => removeItem(key)}
                          className="text-burgundy-400 hover:text-red-600 p-1 flex-shrink-0 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="text-xs text-burgundy-600 capitalize">{item.category}</span>
                        <span className="text-xs bg-beige-100 text-burgundy-600 px-2 py-0.5 rounded font-mono">#{item.productCode}</span>
                        {item.selectedColor && (
                          <span className="text-xs bg-heading text-white px-2 py-0.5 rounded-full">
                            {item.selectedColor}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xl font-semibold text-softgold-700">₹{item.price.toLocaleString()}</p>
                        <div className="flex items-center gap-3 bg-beige-50 rounded-full px-3 py-1.5 border border-beige-200">
                          <button
                            onClick={() => updateQuantity(key, item.quantity - 1)}
                            className="text-burgundy-600 hover:text-heading transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-6 text-center font-medium text-sm">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(key, item.quantity + 1)}
                            className="text-burgundy-600 hover:text-heading transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                  );
                })}
                </AnimatePresence>

                <button
                  onClick={clearCart}
                  className="text-burgundy-500 hover:text-red-600 text-sm font-medium transition-colors"
                >
                  Clear Cart
                </button>
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-6 sticky top-24">
                  <h2 className="font-serif text-2xl text-heading mb-6">Order Summary</h2>

                  <div className="space-y-2 mb-4 border-b border-beige-200 pb-4">
                    {cartItems.map((item) => (
                      <div key={rowKey(item)} className="flex justify-between text-sm text-burgundy-600">
                        <span className="flex-1 truncate mr-2">
                          {item.name}
                          {item.selectedColor && (
                            <span className="text-xs text-burgundy-500"> · {item.selectedColor}</span>
                          )}
                        </span>
                        <span className="text-right whitespace-nowrap">
                          ₹{(item.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 mb-6">
                    <div className="flex justify-between text-burgundy-600 text-sm">
                      <span>Subtotal ({cartItems.reduce((sum, item) => sum + item.quantity, 0)} items)</span>
                      <span>₹{getTotal().toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-burgundy-600 text-sm">
                      <span>Shipping</span>
                      <span className="text-green-600 font-medium">Free</span>
                    </div>
                    <div className="border-t border-beige-200 pt-3 flex justify-between text-xl font-semibold text-heading">
                      <span>Total</span>
                      <span>₹{getTotal().toLocaleString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={handleCheckout}
                    className="w-full bg-heading text-white py-4 rounded-full hover:bg-burgundy-800 transition font-medium text-lg mb-3"
                  >
                    Proceed to Checkout
                  </button>

                  <Link
                    href="/collections/all"
                    className="block text-center text-burgundy-600 hover:text-heading transition text-sm"
                  >
                    Continue Shopping
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </main>
  );
}
