'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Shield, Loader2, Heart, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { FadeIn, ScaleIn } from '@/components/animations';
import Script from 'next/script';

interface CartItem {
  _id: string;
  productCode: string;
  name: string;
  price: number;
  quantity: number;
}

interface OrderData {
  customerDetails: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
  cartItems: CartItem[];
  total: number;
  paymentMethod: string;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function PaymentPage() {
  const router = useRouter();
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('orderData');
    if (!stored) {
      router.push('/cart');
      return;
    }
    setOrderData(JSON.parse(stored));
  }, [router]);

  const saveOrder = useCallback(async (
    orderData: OrderData,
    paymentStatus: 'paid' | 'pending' | 'failed',
    razorpayPaymentId?: string,
    razorpayOrderId?: string
  ) => {
    const orderPayload = {
      customerName: orderData.customerDetails.name,
      customerPhone: orderData.customerDetails.phone,
      customerEmail: orderData.customerDetails.email,
      shippingAddress: {
        address: orderData.customerDetails.address,
        city: orderData.customerDetails.city,
        state: orderData.customerDetails.state,
        pincode: orderData.customerDetails.pincode,
      },
      products: orderData.cartItems.map((item) => ({
        productId: item._id,
        productCode: item.productCode,
        productName: item.name,
        category: 'all',
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity,
      })),
      totalAmount: orderData.total,
      paymentMethod: 'online',
      paymentStatus,
      razorpayOrderId: razorpayOrderId || '',
      razorpayPaymentId: razorpayPaymentId || '',
      status: paymentStatus === 'paid' ? 'confirmed' : 'pending',
    };

    const response = await fetch('/api/admin/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload),
    });

    return response.json();
  }, []);

  const initiatePayment = useCallback(async () => {
    if (!orderData || processing) return;

    setProcessing(true);
    setError('');

    try {
      // Step 1: Create Razorpay order
      const orderResponse = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: orderData.total,
          receipt: `gf_${Date.now()}`,
        }),
      });

      const orderResult = await orderResponse.json();

      if (!orderResult.success) {
        setError(orderResult.error || 'Failed to create payment order. Please try again.');
        setProcessing(false);
        return;
      }

      // Step 2: Open Razorpay checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderResult.data.amount,
        currency: orderResult.data.currency,
        name: 'GracyFashions',
        description: `Order - ${orderData.cartItems.length} item(s)`,
        order_id: orderResult.data.id,
        prefill: {
          name: orderData.customerDetails.name,
          email: orderData.customerDetails.email,
          contact: orderData.customerDetails.phone,
        },
        theme: {
          color: '#4d103a',
        },
        handler: async function (response: any) {
          // Step 3: Verify payment
          try {
            const verifyResponse = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyResult = await verifyResponse.json();

            if (verifyResult.success) {
              // Step 4: Save order to DB with payment details
              const saveResult = await saveOrder(
                orderData,
                'paid',
                response.razorpay_payment_id,
                response.razorpay_order_id
              );

              if (saveResult.success) {
                // Save for invoice display
                const orderForInvoice = {
                  orderNumber: saveResult.data.orderNumber,
                  customerName: orderData.customerDetails.name,
                  customerPhone: orderData.customerDetails.phone,
                  customerEmail: orderData.customerDetails.email,
                  shippingAddress: {
                    address: orderData.customerDetails.address,
                    city: orderData.customerDetails.city,
                    state: orderData.customerDetails.state,
                    pincode: orderData.customerDetails.pincode,
                  },
                  products: orderData.cartItems.map((item) => ({
                    productCode: item.productCode,
                    productName: item.name,
                    quantity: item.quantity,
                    price: item.price,
                    subtotal: item.price * item.quantity,
                  })),
                  totalAmount: orderData.total,
                  paymentMethod: 'online',
                  razorpayPaymentId: response.razorpay_payment_id,
                };

                localStorage.setItem('lastOrder', JSON.stringify(orderForInvoice));
                localStorage.removeItem('cart');
                localStorage.removeItem('orderData');

                router.push('/order-success');
              } else {
                setError('Payment successful but order saving failed. Please contact support.');
                setProcessing(false);
              }
            } else {
              setError('Payment verification failed. If money was deducted, please contact support.');
              setProcessing(false);
            }
          } catch {
            setError('Payment verification error. Please contact support.');
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: function () {
            setProcessing(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on('payment.failed', function (response: any) {
        setError(
          response.error?.description ||
          'Payment failed. Please try again.'
        );
        setProcessing(false);
      });

      rzp.open();
    } catch {
      setError('Something went wrong. Please try again.');
      setProcessing(false);
    }
  }, [orderData, processing, router, saveOrder]);

  if (!orderData) {
    return null;
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={() => setRazorpayLoaded(true)}
      />

      <main className="min-h-screen bg-beige-50">
        {/* Header */}
        <div className="bg-white border-b border-beige-200">
          <div className="container mx-auto px-4 lg:px-8 py-4">
            <div className="flex items-center gap-4">
              <Link href="/checkout" className="text-burgundy-700 hover:text-heading transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <h1 className="font-serif text-2xl text-heading">Complete Payment</h1>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 lg:px-8 py-12 max-w-4xl">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Order Summary */}
            <FadeIn direction="left">
            <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-6 lg:p-8">
              <h2 className="font-serif text-2xl text-heading mb-6">Order Summary</h2>

              <div className="space-y-3 mb-6 border-b border-beige-200 pb-6">
                {orderData.cartItems.map((item) => (
                  <div key={item._id} className="space-y-1">
                    <div className="flex justify-between items-start">
                      <span className="text-burgundy-900 font-medium text-sm">{item.name}</span>
                      <span className="text-xs bg-beige-100 text-burgundy-600 px-2 py-0.5 rounded font-mono ml-2">
                        #{item.productCode}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm text-burgundy-600">
                      <span>
                        ₹{item.price.toLocaleString()} x {item.quantity}
                      </span>
                      <span className="font-medium">₹{(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex justify-between text-burgundy-600 text-sm">
                  <span>Subtotal ({orderData.cartItems.reduce((s, i) => s + i.quantity, 0)} items)</span>
                  <span>₹{orderData.total.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-burgundy-600 text-sm">
                  <span>Shipping</span>
                  <span className="text-green-600 font-medium">Free</span>
                </div>
                <div className="border-t border-beige-200 pt-3 flex justify-between text-xl font-semibold text-heading">
                  <span>Total</span>
                  <span>₹{orderData.total.toLocaleString()}</span>
                </div>
              </div>

              {/* Warm Personal Message */}
              <div className="border-t border-beige-200 pt-5 mt-2">
                <div className="bg-gradient-to-br from-softgold-50 to-pastel-peach/30 rounded-xl p-5 text-center">
                  <Heart className="w-5 h-5 text-softgold-600 mx-auto mb-2" />
                  <p className="font-serif text-heading text-base italic leading-relaxed">
                    &ldquo;Dear {orderData.customerDetails.name.split(' ')[0]}, thank you for choosing GracyFashions. Every saree we send carries our heartfelt wish that it brings you joy, confidence, and countless compliments.&rdquo;
                  </p>
                  <p className="text-xs text-burgundy-500 mt-2">
                    &mdash; With love, Team GracyFashions
                  </p>
                </div>
              </div>

              {/* Delivery Details */}
              <div className="border-t border-beige-200 pt-4 mt-4">
                <h3 className="font-medium text-burgundy-900 mb-2 text-sm">Delivery Address</h3>
                <p className="text-sm text-burgundy-600 leading-relaxed">
                  {orderData.customerDetails.name}
                  <br />
                  {orderData.customerDetails.phone}
                  <br />
                  {orderData.customerDetails.address}
                  <br />
                  {orderData.customerDetails.city}, {orderData.customerDetails.state} -{' '}
                  {orderData.customerDetails.pincode}
                </p>
              </div>
            </div>
            </FadeIn>

            {/* Payment Section */}
            <FadeIn direction="right" delay={0.2}>
            <div className="space-y-6">
              {/* Grace Promise Banner */}
              <div className="bg-gradient-to-r from-heading to-burgundy-800 rounded-2xl p-5 text-center">
                <Sparkles className="w-5 h-5 text-softgold-400 mx-auto mb-2" />
                <p className="text-white font-serif text-sm leading-relaxed">
                  You&apos;re not just buying a saree &mdash; you&apos;re choosing grace, comfort, and a little bit of magic for your wardrobe.
                </p>
                <p className="text-softgold-300 text-xs mt-1.5">We can&apos;t wait for you to drape it!</p>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-6 lg:p-8">
                <h2 className="font-serif text-2xl text-heading mb-6">Payment</h2>

                <div className="text-center py-6">
                  <motion.div
                    className="w-20 h-20 bg-softgold-100 rounded-full mx-auto mb-6 flex items-center justify-center"
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Shield className="w-10 h-10 text-softgold-600" />
                  </motion.div>

                  <p className="text-burgundy-900 font-medium text-lg mb-2">
                    Secure Payment via Razorpay
                  </p>
                  <p className="text-burgundy-600 text-sm mb-8 max-w-xs mx-auto">
                    Pay securely using UPI, Credit/Debit Card, Net Banking, or Wallets
                  </p>

                {error && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                    {error}
                  </div>
                )}

                <button
                  onClick={initiatePayment}
                  disabled={processing || !razorpayLoaded}
                  className="w-full bg-heading text-white py-4 rounded-full hover:bg-burgundy-800 transition font-medium text-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    `Pay ₹${orderData.total.toLocaleString()}`
                  )}
                </button>

                <p className="text-xs text-burgundy-500 mt-4 flex items-center justify-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  Secured with 256-bit SSL encryption
                </p>
              </div>

              {/* Payment methods info */}
              <div className="border-t border-beige-200 pt-6 mt-4">
                <p className="text-xs text-burgundy-500 text-center mb-3">Accepted Payment Methods</p>
                <div className="flex justify-center gap-4 text-xs text-burgundy-600">
                  <span className="bg-beige-50 px-3 py-1.5 rounded">UPI</span>
                  <span className="bg-beige-50 px-3 py-1.5 rounded">Cards</span>
                  <span className="bg-beige-50 px-3 py-1.5 rounded">Net Banking</span>
                  <span className="bg-beige-50 px-3 py-1.5 rounded">Wallets</span>
                </div>
              </div>
              </div>

              {/* Thank You Note */}
              <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-5 text-center">
                <p className="text-burgundy-700 text-sm leading-relaxed">
                  <span className="font-serif text-heading">GracyFashions Promise:</span>{' '}
                  Every saree is carefully inspected, lovingly packed, and shipped with free delivery across India. If anything isn&apos;t perfect, we&apos;re just a WhatsApp message away.
                </p>
                <div className="flex items-center justify-center gap-4 mt-3 text-xs text-burgundy-500">
                  <span className="flex items-center gap-1"><Heart className="w-3 h-3 text-softgold-500" /> Handpicked Quality</span>
                  <span>|</span>
                  <span>Free Shipping</span>
                  <span>|</span>
                  <span>Packed with Care</span>
                </div>
              </div>
            </div>
            </FadeIn>
          </div>
        </div>
      </main>
    </>
  );
}
