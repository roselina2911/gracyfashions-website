'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CreditCard, Wallet, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/Navbar';
import { FadeIn } from '@/components/animations';

interface CartItem {
  _id: string;
  productCode: string;
  name: string;
  category?: string;
  price: number;
  quantity: number;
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
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('cart');
    if (stored) {
      setCartItems(JSON.parse(stored));
    } else {
      router.push('/cart');
    }
  }, [router]);

  const getTotal = () => {
    return cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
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
      total: getTotal(),
      paymentMethod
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
          quantity: item.quantity,
          price: item.price,
          subtotal: item.price * item.quantity
        })),
        totalAmount: getTotal(),
        paymentMethod,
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
            quantity: item.quantity,
            price: item.price,
            subtotal: item.price * item.quantity
          })),
          totalAmount: getTotal(),
          paymentMethod: paymentMethod
        };

        localStorage.setItem('lastOrder', JSON.stringify(orderForInvoice));
        localStorage.removeItem('cart');
        localStorage.removeItem('orderData');
        router.push('/order-success');
      } else {
        alert('Failed to place order. Please try again.');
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
                    <input type="tel" name="phone" required value={formData.phone} onChange={handleInputChange} className={inputClass} placeholder="10-digit phone number" />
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
                  {cartItems.map((item) => (
                    <div key={item._id} className="border-b border-beige-100 pb-2">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-burgundy-900 font-medium truncate mr-2">{item.name}</span>
                        <span className="text-xs bg-beige-100 text-burgundy-600 px-2 py-0.5 rounded font-mono">#{item.productCode}</span>
                      </div>
                      <div className="flex justify-between text-sm text-burgundy-600">
                        <span>₹{item.price.toLocaleString()} x {item.quantity}</span>
                        <span className="font-medium">₹{(item.price * item.quantity).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-beige-200 pt-4 space-y-2">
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
