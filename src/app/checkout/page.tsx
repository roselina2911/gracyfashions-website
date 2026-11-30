'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CreditCard, Wallet, ArrowLeft, Tag, X } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/Navbar';
import { FadeIn } from '@/components/animations';
import { refreshCartPrices } from '@/lib/cartClient';

interface CartItem {
  _id: string;
  productCode: string;
  name: string;
  category?: string;
  price: number;
  quantity: number;
  selectedColor?: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('online');
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);

  // Logged-in customers: fill in their saved details
  useEffect(() => {
    fetch('/api/account/me')
      .then((r) => r.json())
      .then((d) => {
        const me = d?.data;
        if (!me) return;
        setFormData((f) => ({
          name: f.name || me.name || '',
          email: f.email || me.email || '',
          phone: f.phone || String(me.phone || '').slice(-10),
          address: f.address || me.address?.address || '',
          city: f.city || me.address?.city || '',
          state: f.state || me.address?.state || '',
          pincode: f.pincode || me.address?.pincode || '',
        }));
      })
      .catch(() => {});
  }, []);
  const [loading, setLoading] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('cart');
    if (stored) {
      setCartItems(JSON.parse(stored));
      refreshCartPrices().then((fresh) => {
        if (fresh.length) setCartItems(fresh);
        else router.push('/cart');
      });
    } else {
      router.push('/cart');
    }
  }, [router]);

  const getTotal = () => {
    return cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  const getFinalTotal = () => {
    return Math.max(0, getTotal() - (appliedCoupon?.discountAmount || 0));
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    setCouponError('');

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), cartTotal: getTotal() }),
      });
      const data = await res.json();

      if (data.success) {
        setAppliedCoupon({ code: data.data.code, discountAmount: data.data.discountAmount });
      } else {
        setAppliedCoupon(null);
        setCouponError(data.error || 'Invalid coupon');
      }
    } catch {
      setCouponError('Could not validate coupon. Please try again.');
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const orderData = {
      customerDetails: formData,
      cartItems,
      total: getFinalTotal(),
      couponCode: appliedCoupon?.code,
      discountAmount: appliedCoupon?.discountAmount || 0,
      paymentMethod,
      whatsappOptIn,
    };
    localStorage.setItem('orderData', JSON.stringify(orderData));

    setTimeout(() => {
      if (paymentMethod === 'online') {
        router.push('/payment');
      } else {
        completeOrder();
      }
    }, 500);
  };

  const completeOrder = async () => {
    try {
      const orderPayload = {
        customerName: formData.name,
        customerPhone: formData.phone,
        customerEmail: formData.email,
        shippingAddress: {
          address: formData.address,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode
        },
        products: cartItems.map(item => ({
          productId: item._id,
          productCode: item.productCode,
          productName: item.name,
          category: item.category || 'all',
          selectedColor: item.selectedColor,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.price * item.quantity
        })),
        totalAmount: getFinalTotal(),
        couponCode: appliedCoupon?.code,
        discountAmount: appliedCoupon?.discountAmount || 0,
        paymentMethod,
        whatsappOptIn,
        paymentStatus: 'pending',
        status: 'pending'
      };

      const response = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });

      const data = await response.json();

      if (data.success) {
        const orderForInvoice = {
          orderNumber: data.data.orderNumber,
          customerName: formData.name,
          customerPhone: formData.phone,
          customerEmail: formData.email,
          shippingAddress: {
            address: formData.address,
            city: formData.city,
            state: formData.state,
            pincode: formData.pincode
          },
          products: cartItems.map(item => ({
            productCode: item.productCode,
            productName: item.name,
            selectedColor: item.selectedColor,
            quantity: item.quantity,
            price: item.price,
            subtotal: item.price * item.quantity
          })),
          totalAmount: data.data.totalAmount,
          couponCode: data.data.couponCode,
          discountAmount: data.data.discountAmount || 0,
          paymentMethod: paymentMethod
        };

        localStorage.setItem('lastOrder', JSON.stringify(orderForInvoice));
        localStorage.removeItem('cart');
        localStorage.removeItem('orderData');
        router.push('/order-success');
      } else {
        alert(data.error || 'Failed to place order. Please try again.');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error placing order:', error);
      alert('Failed to place order. Please try again.');
      setLoading(false);
    }
  };

  if (cartItems.length === 0) {
    return null;
  }

  const inputClass = "w-full px-4 py-3 border border-beige-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-softgold-400 focus:border-transparent bg-white text-burgundy-900 transition-all";

  return (
    <main className="min-h-screen bg-beige-50">
      <Navbar cartCount={cartItems.length} />

      <div className="pt-20 lg:pt-24 pb-16">
        <div className="container mx-auto px-4 lg:px-8 max-w-6xl">
          {/* Back & Title */}
          <FadeIn>
            <div className="flex items-center gap-4 mb-8">
              <Link href="/cart" className="text-burgundy-600 hover:text-heading transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <h1 className="font-serif text-4xl md:text-5xl text-heading">Checkout</h1>
            </div>
          </FadeIn>

          <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-8">
            {/* Customer Details */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-6 lg:p-8">
                <h2 className="font-serif text-2xl text-heading mb-6">Contact Information</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-burgundy-700 mb-2 text-sm font-medium">Full Name *</label>
                    <input type="text" name="name" required value={formData.name} onChange={handleInputChange} className={inputClass} placeholder="Enter your full name" />
                  </div>
                  <div>
                    <label className="block text-burgundy-700 mb-2 text-sm font-medium">Phone Number *</label>
                    <input type="tel" name="phone" required value={formData.phone} onChange={handleInputChange} className={inputClass} placeholder="10-digit WhatsApp number" />
                    <label className="flex items-center gap-2 mt-2 text-xs text-burgundy-700">
                      <input type="checkbox" checked={whatsappOptIn} onChange={(e) => setWhatsappOptIn(e.target.checked)} />
                      Send order updates & tracking on WhatsApp
                    </label>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-burgundy-700 mb-2 text-sm font-medium">Email</label>
                    <input type="email" name="email" value={formData.email} onChange={handleInputChange} className={inputClass} placeholder="your@email.com (optional)" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-6 lg:p-8">
                <h2 className="font-serif text-2xl text-heading mb-6">Shipping Address</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-burgundy-700 mb-2 text-sm font-medium">Address *</label>
                    <textarea name="address" required rows={3} value={formData.address} onChange={handleInputChange} className={inputClass + " resize-none"} placeholder="House/flat number, street, landmark" />
                  </div>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-burgundy-700 mb-2 text-sm font-medium">City *</label>
                      <input type="text" name="city" required value={formData.city} onChange={handleInputChange} className={inputClass} placeholder="City" />
                    </div>
                    <div>
                      <label className="block text-burgundy-700 mb-2 text-sm font-medium">State *</label>
                      <input type="text" name="state" required value={formData.state} onChange={handleInputChange} className={inputClass} placeholder="State" />
                    </div>
                    <div>
                      <label className="block text-burgundy-700 mb-2 text-sm font-medium">Pincode *</label>
                      <input type="text" name="pincode" required value={formData.pincode} onChange={handleInputChange} className={inputClass} placeholder="6-digit pincode" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-6 lg:p-8">
                <h2 className="font-serif text-2xl text-heading mb-6">Payment Method</h2>
                <div className="space-y-3">
                  <motion.label
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    className={`flex items-center gap-4 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                    paymentMethod === 'online' ? 'border-softgold-500 bg-softgold-50' : 'border-beige-200 hover:border-beige-300'
                  }`}>
                    <input
                      type="radio" name="payment" value="online"
                      checked={paymentMethod === 'online'}
                      onChange={() => setPaymentMethod('online')}
                      className="w-5 h-5 text-softgold-600 accent-softgold-600"
                    />
                    <CreditCard className="w-6 h-6 text-softgold-600" />
                    <div className="flex-grow">
                      <p className="font-medium text-burgundy-900">Online Payment</p>
                      <p className="text-sm text-burgundy-600">Pay securely via UPI, Card, or Net Banking (Razorpay)</p>
                    </div>
                  </motion.label>

                  <motion.label
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    className={`flex items-center gap-4 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                    paymentMethod === 'cod' ? 'border-softgold-500 bg-softgold-50' : 'border-beige-200 hover:border-beige-300'
                  }`}>
                    <input
                      type="radio" name="payment" value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="w-5 h-5 text-softgold-600 accent-softgold-600"
                    />
                    <Wallet className="w-6 h-6 text-softgold-600" />
                    <div className="flex-grow">
                      <p className="font-medium text-burgundy-900">Cash on Delivery</p>
                      <p className="text-sm text-burgundy-600">Pay when you receive the order</p>
                    </div>
                  </motion.label>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-6 sticky top-24">
                <h2 className="font-serif text-2xl text-heading mb-6">Order Summary</h2>

                <div className="space-y-3 mb-6 max-h-64 overflow-y-auto">
                  {cartItems.map((item, idx) => (
                    <div key={`${item._id}__${item.selectedColor || ''}__${idx}`} className="border-b border-beige-100 pb-2">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-burgundy-900 font-medium truncate mr-2">{item.name}</span>
                        <span className="text-xs bg-beige-100 text-burgundy-600 px-2 py-0.5 rounded font-mono">#{item.productCode}</span>
                      </div>
                      {item.selectedColor && (
                        <div className="text-xs text-burgundy-600 mb-1">Color: <span className="font-medium">{item.selectedColor}</span></div>
                      )}
                      <div className="flex justify-between text-sm text-burgundy-600">
                        <span>₹{item.price.toLocaleString()} x {item.quantity}</span>
                        <span className="font-medium">₹{(item.price * item.quantity).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coupon */}
                <div className="border-t border-beige-200 pt-4 mb-2">
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-3 py-2">
                      <div className="flex items-center gap-2 text-sm text-green-700">
                        <Tag className="w-4 h-4" />
                        <span className="font-medium">{appliedCoupon.code}</span>
                        <span>applied</span>
                      </div>
                      <button type="button" onClick={removeCoupon} className="text-green-700 hover:text-green-900">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="Have a coupon?"
                          className="flex-1 px-3 py-2 border border-beige-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-softgold-400"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          disabled={couponLoading || !couponInput.trim()}
                          className="px-4 py-2 bg-heading text-white rounded-xl text-sm font-medium hover:bg-burgundy-800 disabled:opacity-50"
                        >
                          {couponLoading ? 'Checking...' : 'Apply'}
                        </button>
                      </div>
                      {couponError && <p className="text-xs text-red-600 mt-1">{couponError}</p>}
                    </div>
                  )}
                </div>

                <div className="border-t border-beige-200 pt-4 space-y-2">
                  <div className="flex justify-between text-burgundy-600 text-sm">
                    <span>Subtotal ({cartItems.reduce((sum, item) => sum + item.quantity, 0)} items)</span>
                    <span>₹{getTotal().toLocaleString()}</span>
                  </div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-green-700 text-sm">
                      <span>Coupon discount ({appliedCoupon.code})</span>
                      <span>-₹{appliedCoupon.discountAmount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-burgundy-600 text-sm">
                    <span>Shipping</span>
                    <span className="text-green-600 font-medium">Free</span>
                  </div>
                  <div className="border-t border-beige-200 pt-3 flex justify-between text-xl font-semibold text-heading">
                    <span>Total</span>
                    <span>₹{getFinalTotal().toLocaleString()}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-6 bg-heading text-white py-4 rounded-full hover:bg-burgundy-800 transition font-medium text-lg disabled:opacity-50"
                >
                  {loading ? 'Processing...' : paymentMethod === 'online' ? 'Proceed to Payment' : 'Place Order'}
                </button>

                <Link
                  href="/cart"
                  className="block text-center mt-3 text-burgundy-600 hover:text-heading transition text-sm"
                >
                  Back to Cart
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
