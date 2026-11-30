'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Shield, ChevronRight, CreditCard, Smartphone, Wallet, Landmark, X, Tag, Sparkles, ShoppingBag, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { FadeIn } from '@/components/animations';
import Script from 'next/script';

interface CartItem {
  _id: string;
  productCode: string;
  name: string;
  price: number;
  quantity: number;
  selectedColor?: string;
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
  couponCode?: string;
  discountAmount?: number;
  paymentMethod: string;
  whatsappOptIn?: boolean;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

type PayMethod = 'upi' | 'card' | 'netbanking' | 'wallet';

export default function PaymentPage() {
  const router = useRouter();
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [upiId, setUpiId] = useState('');
  const [, setRazorpayLoaded] = useState(false);
  const [showBillDetails, setShowBillDetails] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15 * 60); // 15 minute countdown

  useEffect(() => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      setRazorpayLoaded(true);
    }
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('orderData');
    if (!stored) {
      router.push('/cart');
      return;
    }
    setOrderData(JSON.parse(stored));
  }, [router]);

  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0) return;
    const t = setInterval(() => setTimeLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [timeLeft]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const ensureRazorpayLoaded = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    if (window.Razorpay) {
      setRazorpayLoaded(true);
      return true;
    }
    return new Promise((resolve) => {
      const existing = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      ) as HTMLScriptElement | null;

      const onReady = () => {
        if (window.Razorpay) {
          setRazorpayLoaded(true);
          resolve(true);
        } else {
          resolve(false);
        }
      };

      if (existing) {
        existing.addEventListener('load', onReady, { once: true });
        existing.addEventListener('error', () => resolve(false), { once: true });
      } else {
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.onload = onReady;
        s.onerror = () => resolve(false);
        document.body.appendChild(s);
      }
    });
  }, []);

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
        selectedColor: item.selectedColor,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity,
      })),
      totalAmount: orderData.total,
      couponCode: orderData.couponCode,
      discountAmount: orderData.discountAmount || 0,
      paymentMethod: 'online',
      whatsappOptIn: orderData.whatsappOptIn !== false,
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

  const openRazorpay = useCallback(async (method: PayMethod, upiVpa?: string) => {
    if (!orderData || processing) return;
    setProcessing(true);
    setError('');

    const loaded = await ensureRazorpayLoaded();
    if (!loaded) {
      setError('Could not load Razorpay. Check your internet and try again.');
      setProcessing(false);
      return;
    }

    try {
      const orderResponse = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: orderData.cartItems.map((item) => ({
            productId: item._id,
            quantity: item.quantity,
            selectedColor: item.selectedColor,
          })),
          couponCode: orderData.couponCode,
          receipt: `gf_${Date.now()}`,
        }),
      });

      const orderResult = await orderResponse.json();
      if (!orderResult.success) {
        setError(orderResult.error || 'Failed to create payment order. Please try again.');
        setProcessing(false);
        return;
      }

      const options: Record<string, unknown> = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderResult.data.amount,
        currency: orderResult.data.currency,
        name: 'GracyFashions',
        description: `Order - ${orderData.cartItems.length} item(s)`,
        order_id: orderResult.data.id,
        image: '/images/GracyFashions_Brand_Logo.png',
        prefill: {
          name: orderData.customerDetails.name,
          email: orderData.customerDetails.email,
          contact: orderData.customerDetails.phone,
          method: method,
          ...(upiVpa ? { vpa: upiVpa } : {}),
        },
        theme: { color: '#4d103a' },
        handler: async function (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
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
              const saveResult = await saveOrder(
                orderData,
                'paid',
                response.razorpay_payment_id,
                response.razorpay_order_id
              );

              if (saveResult.success) {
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
                    selectedColor: item.selectedColor,
                    quantity: item.quantity,
                    price: item.price,
                    subtotal: item.price * item.quantity,
                  })),
                  totalAmount: saveResult.data.totalAmount,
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
      rzp.on('payment.failed', function (response: { error?: { description?: string } }) {
        setError(response.error?.description || 'Payment failed. Please try again.');
        setProcessing(false);
      });
      rzp.open();
    } catch {
      setError('Something went wrong. Please try again.');
      setProcessing(false);
    }
  }, [orderData, processing, router, saveOrder, ensureRazorpayLoaded]);

  if (!orderData) return null;

  const upiApps = [
    { name: 'GPay', color: 'from-blue-500 to-green-500', initial: 'G', offers: 2 },
    { name: 'PhonePe', color: 'from-purple-600 to-indigo-600', initial: 'P', offers: 1 },
    { name: 'Paytm', color: 'from-cyan-500 to-blue-600', initial: '₹', offers: 1 },
    { name: 'BHIM', color: 'from-orange-500 to-red-500', initial: 'B', offers: 0 },
  ];

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setRazorpayLoaded(true)}
        onError={() => console.error('Razorpay script failed to load')}
      />

      <main className="min-h-screen bg-beige-50">
        {/* ─────────── Top header ─────────── */}
        <div className="bg-white border-b border-beige-200 sticky top-0 z-30">
          <div className="container mx-auto px-4 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Link href="/checkout" className="text-burgundy-700 hover:text-heading transition-colors">
                  <ArrowLeft className="w-5 h-5" />
                </Link>
                <div>
                  <p className="text-xs text-burgundy-500">Delivering to {orderData.customerDetails.name}</p>
                  <h1 className="font-serif text-xl text-heading">Payment Options</h1>
                </div>
              </div>
              <button
                onClick={() => setShowBillDetails(true)}
                className="text-right hover:opacity-80 transition"
              >
                <p className="text-xs text-burgundy-500">To Pay</p>
                <p className="font-serif text-2xl text-heading font-semibold flex items-center gap-1">
                  ₹{orderData.total.toLocaleString()}
                  <span className="text-xs text-softgold-600 underline ml-1">View Bill</span>
                </p>
              </button>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 lg:px-8 py-6">
          <div className="grid lg:grid-cols-[380px_1fr] gap-6 max-w-6xl mx-auto">
            {/* ═══════════ LEFT BRAND PANEL ═══════════ */}
            <FadeIn direction="left">
              <div className="bg-gradient-to-br from-heading via-burgundy-800 to-burgundy-900 rounded-3xl p-6 text-white relative overflow-hidden lg:sticky lg:top-24">
                {/* Decorative orbs */}
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-softgold-400/20 rounded-full blur-3xl" />
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-pastel-peach/10 rounded-full blur-3xl" />

                {/* Brand header */}
                <div className="relative flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center">
                    <Image
                      src="/images/GracyFashions_Brand_Logo.png"
                      alt="GracyFashions"
                      width={36}
                      height={36}
                      className="object-contain"
                    />
                  </div>
                  <div>
                    <p className="font-serif text-xl text-white">GracyFashions</p>
                    <div className="inline-flex items-center gap-1 bg-softgold-500/20 text-softgold-300 text-[10px] px-2 py-0.5 rounded-full mt-0.5">
                      <Shield className="w-2.5 h-2.5" />
                      <span>Razorpay Trusted Business</span>
                    </div>
                  </div>
                </div>

                {/* Trust signal */}
                <div className="relative bg-white/10 backdrop-blur-sm rounded-xl p-3 mb-4 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-softgold-300" />
                  <p className="text-xs text-beige-100">
                    <span className="font-semibold">Trusted by saree lovers</span> across India
                  </p>
                </div>

                {/* Price summary */}
                <div className="relative mb-5">
                  <p className="text-xs text-beige-200 mb-1">Price Summary</p>
                  <p className="font-serif text-4xl text-white font-medium">
                    ₹{orderData.total.toLocaleString()}
                  </p>
                </div>

                {/* Contact pill */}
                <button
                  onClick={() => router.push('/checkout')}
                  className="relative w-full bg-white/10 hover:bg-white/15 transition rounded-xl px-4 py-3 flex items-center justify-between mb-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-xs font-medium">
                      {orderData.customerDetails.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] text-beige-300">Using as</p>
                      <p className="text-sm font-medium">+91 {orderData.customerDetails.phone}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-beige-300" />
                </button>

                {/* Offer banner */}
                <div className="relative bg-gradient-to-r from-softgold-500/30 to-softgold-400/20 border border-softgold-400/30 rounded-xl px-4 py-3 mb-5 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-softgold-300 flex-shrink-0" />
                  <p className="text-xs text-beige-100">
                    <span className="font-semibold text-softgold-200">Free Shipping</span> applied · Save ₹100
                  </p>
                </div>

                {/* Saree woman illustration */}
                <div className="relative h-64 flex items-end justify-center mt-4">
                  <SareeWomanIllustration />
                </div>

                {/* Footer */}
                <div className="relative text-center mt-4 pt-4 border-t border-white/10">
                  <p className="text-xs text-beige-300 flex items-center justify-center gap-1.5">
                    <Shield className="w-3 h-3" />
                    Secured by Razorpay
                  </p>
                </div>
              </div>
            </FadeIn>

            {/* ═══════════ RIGHT PAYMENT OPTIONS ═══════════ */}
            <div className="space-y-4">
              {error && (
                <FadeIn>
                  <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm flex items-center gap-2">
                    <X className="w-4 h-4 flex-shrink-0" />
                    {error}
                  </div>
                </FadeIn>
              )}

              {/* Available Offers banner */}
              <FadeIn delay={0.05}>
                <div className="bg-gradient-to-r from-softgold-50 to-beige-100 border border-softgold-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs uppercase tracking-wider text-softgold-700 font-semibold">Available Offers</p>
                    <span className="text-xs text-softgold-600">View all</span>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    <div className="flex-shrink-0 bg-white px-3 py-2 rounded-xl border border-softgold-200 flex items-center gap-2">
                      <Tag className="w-3.5 h-3.5 text-softgold-600" />
                      <span className="text-xs text-burgundy-700 font-medium whitespace-nowrap">Upto ₹50 cashback via UPI</span>
                    </div>
                    <div className="flex-shrink-0 bg-white px-3 py-2 rounded-xl border border-softgold-200 flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-softgold-600" />
                      <span className="text-xs text-burgundy-700 font-medium whitespace-nowrap">2 more offers</span>
                    </div>
                  </div>
                </div>
              </FadeIn>

              {/* UPI Section */}
              <FadeIn delay={0.1}>
                <Section
                  icon={<Smartphone className="w-4 h-4" />}
                  title="UPI"
                  badge={
                    <span className="bg-softgold-100 text-softgold-700 text-[10px] px-2 py-0.5 rounded-full font-medium">
                      4 Offers
                    </span>
                  }
                >
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {upiApps.map((app) => (
                      <motion.button
                        key={app.name}
                        onClick={() => openRazorpay('upi')}
                        disabled={processing}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        className="relative flex flex-col items-center gap-2 p-3 rounded-xl border border-beige-200 hover:border-softgold-400 hover:bg-beige-50 transition disabled:opacity-50"
                      >
                        {app.offers > 0 && (
                          <span className="absolute -top-1 -right-1 bg-softgold-600 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                            {app.offers}
                          </span>
                        )}
                        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${app.color} flex items-center justify-center text-white font-bold`}>
                          {app.initial}
                        </div>
                        <span className="text-[11px] text-burgundy-700 font-medium">{app.name}</span>
                      </motion.button>
                    ))}
                  </div>

                  {/* Enter UPI ID */}
                  <div className="border-t border-beige-200 pt-4">
                    <label className="text-xs uppercase tracking-wider text-burgundy-500 font-medium mb-2 block">
                      Or enter UPI ID
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@upi"
                        className="flex-1 px-4 py-3 border border-beige-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-softgold-400 text-sm bg-beige-50"
                      />
                      <motion.button
                        onClick={() => openRazorpay('upi', upiId || undefined)}
                        disabled={processing}
                        whileTap={{ scale: 0.95 }}
                        className="bg-heading text-white px-5 py-3 rounded-xl hover:bg-burgundy-800 transition font-medium text-sm disabled:opacity-50"
                      >
                        Pay
                      </motion.button>
                    </div>
                    <p className="text-[11px] text-burgundy-500 mt-2 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-softgold-600" />
                      Test mode: type <code className="bg-beige-100 px-1.5 py-0.5 rounded text-burgundy-700 font-mono">success@razorpay</code>
                    </p>
                  </div>
                </Section>
              </FadeIn>

              {/* UPI QR with timer */}
              <FadeIn delay={0.15}>
                <button
                  onClick={() => openRazorpay('upi')}
                  disabled={processing}
                  className="w-full bg-white border border-beige-200 rounded-2xl p-4 flex items-center justify-between hover:border-softgold-400 transition disabled:opacity-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-burgundy-50 to-beige-100 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-heading" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M3 3h6v6H3V3zm0 12h6v6H3v-6zm12-12h6v6h-6V3zm-2 12h2v2h-2v-2zm0 4h2v2h-2v-2zm2-2h2v2h-2v-2zm0 4h2v2h-2v-2zm-2-8h2v2h-2v-2zm2-2h2v2h-2v-2zm2 2h2v2h-2v-2zm2 2h2v2h-2v-2zm-2 4h2v2h-2v-2zm-2 2h2v2h-2v-2zm4-4h2v2h-2v-2zm0 4h2v2h-2v-2zM5 5v2h2V5H5zm0 12v2h2v-2H5zm12-12v2h2V5h-2z"/>
                      </svg>
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-burgundy-900">UPI QR</p>
                      <p className="text-xs text-burgundy-500">Scan & pay using any UPI app</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-burgundy-500 text-xs">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="font-mono">{formatTime(timeLeft)}</span>
                  </div>
                </button>
              </FadeIn>

              {/* Cards Section */}
              <FadeIn delay={0.2}>
                <Section
                  icon={<CreditCard className="w-4 h-4" />}
                  title="Cards"
                  badge={
                    <div className="flex gap-1">
                      <span className="bg-white text-[10px] px-1.5 py-0.5 rounded border border-beige-200 text-burgundy-700 font-semibold">VISA</span>
                      <span className="bg-red-50 text-[10px] px-1.5 py-0.5 rounded text-red-700 font-bold">MC</span>
                      <span className="bg-orange-50 text-[10px] px-1.5 py-0.5 rounded text-orange-700 font-bold">RuPay</span>
                    </div>
                  }
                >
                  <PaymentRow
                    onClick={() => openRazorpay('card')}
                    disabled={processing}
                    left={
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center">
                        <CreditCard className="w-6 h-6 text-white" />
                      </div>
                    }
                    title="Credit / Debit Card"
                    subtitle="Visa, Mastercard, RuPay, Amex"
                  />
                  <p className="text-[11px] text-burgundy-500 mt-2 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-softgold-600" />
                    Test: <code className="bg-beige-100 px-1.5 py-0.5 rounded text-burgundy-700 font-mono">4111 1111 1111 1111</code>
                  </p>
                </Section>
              </FadeIn>

              {/* Wallets */}
              <FadeIn delay={0.25}>
                <Section icon={<Wallet className="w-4 h-4" />} title="Wallets">
                  <PaymentRow
                    onClick={() => openRazorpay('wallet')}
                    disabled={processing}
                    left={
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                        <Wallet className="w-6 h-6 text-white" />
                      </div>
                    }
                    title="Choose a Wallet"
                    subtitle="Paytm, PhonePe, Mobikwik, Amazon Pay"
                  />
                </Section>
              </FadeIn>

              {/* Netbanking */}
              <FadeIn delay={0.3}>
                <Section icon={<Landmark className="w-4 h-4" />} title="Netbanking">
                  <div className="grid grid-cols-4 gap-3 mb-3">
                    {[
                      { short: 'HDFC', name: 'HDFC' },
                      { short: 'ICICI', name: 'ICICI' },
                      { short: 'SBI', name: 'SBI' },
                      { short: 'AXIS', name: 'Axis' },
                    ].map((bank) => (
                      <motion.button
                        key={bank.short}
                        onClick={() => openRazorpay('netbanking')}
                        disabled={processing}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        className="flex flex-col items-center gap-2 p-3 rounded-xl border border-beige-200 hover:border-softgold-400 hover:bg-beige-50 transition disabled:opacity-50"
                      >
                        <div className="w-11 h-11 rounded-xl bg-burgundy-50 flex items-center justify-center text-heading font-bold text-xs">
                          {bank.short}
                        </div>
                        <span className="text-[11px] text-burgundy-700 font-medium">{bank.name}</span>
                      </motion.button>
                    ))}
                  </div>
                  <PaymentRow
                    onClick={() => openRazorpay('netbanking')}
                    disabled={processing}
                    left={
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center">
                        <Landmark className="w-6 h-6 text-white" />
                      </div>
                    }
                    title="View All Banks"
                    subtitle="50+ banks supported"
                  />
                </Section>
              </FadeIn>

              {/* Security footer */}
              <FadeIn delay={0.35}>
                <div className="bg-white rounded-2xl border border-beige-200 p-4 flex items-center justify-center gap-3">
                  <motion.div
                    animate={{ scale: [1, 1.08, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <Shield className="w-4 h-4 text-softgold-600" />
                  </motion.div>
                  <p className="text-xs text-burgundy-600">
                    Secured by <span className="font-semibold text-heading">Razorpay</span> · 256-bit SSL encryption
                  </p>
                </div>
              </FadeIn>
            </div>
          </div>
        </div>

        {/* ═══════════ Bill Details Modal ═══════════ */}
        {showBillDetails && (
          <div
            className="fixed inset-0 bg-black/50 z-50 flex items-end lg:items-center justify-center p-4"
            onClick={() => setShowBillDetails(false)}
          >
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-serif text-xl text-heading">Order Bill</h3>
                <button
                  onClick={() => setShowBillDetails(false)}
                  className="text-burgundy-400 hover:text-heading"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
                {orderData.cartItems.map((item, idx) => (
                  <div key={`${item._id}__${item.selectedColor || ''}__${idx}`} className="text-sm pb-2 border-b border-beige-100">
                    <div className="flex justify-between">
                      <span className="text-burgundy-700 flex-1 truncate mr-2">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="text-burgundy-900 font-medium">
                        ₹{(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                    {item.selectedColor && (
                      <div className="text-xs text-burgundy-500 mt-0.5">Color: {item.selectedColor}</div>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm text-burgundy-600">
                  <span>Subtotal</span>
                  <span>₹{orderData.total.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-burgundy-600">
                  <span>Shipping</span>
                  <span className="text-green-600 font-medium">Free</span>
                </div>
                <div className="flex justify-between font-semibold text-heading pt-2 border-t border-beige-200">
                  <span>Total</span>
                  <span className="font-serif text-xl">₹{orderData.total.toLocaleString()}</span>
                </div>
              </div>

              <div className="border-t border-beige-200 pt-4">
                <p className="text-xs uppercase tracking-wider text-burgundy-500 mb-2 font-medium">Deliver to</p>
                <p className="text-sm text-burgundy-700 leading-relaxed">
                  {orderData.customerDetails.name}<br />
                  {orderData.customerDetails.phone}<br />
                  {orderData.customerDetails.address}<br />
                  {orderData.customerDetails.city}, {orderData.customerDetails.state} - {orderData.customerDetails.pincode}
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </main>
    </>
  );
}

/* ─────────── Sub-components ─────────── */

function Section({
  icon,
  title,
  badge,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-beige-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-softgold-100 text-softgold-700 flex items-center justify-center">
            {icon}
          </div>
          <h2 className="font-serif text-lg text-heading">{title}</h2>
        </div>
        {badge}
      </div>
      {children}
    </div>
  );
}

function PaymentRow({
  onClick,
  disabled,
  left,
  title,
  subtitle,
}: {
  onClick: () => void;
  disabled?: boolean;
  left: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={{ x: 4 }}
      whileTap={{ scale: 0.99 }}
      className="w-full flex items-center gap-4 p-3 rounded-xl border border-beige-200 hover:border-softgold-400 hover:bg-beige-50 transition disabled:opacity-50 text-left"
    >
      {left}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-burgundy-900">{title}</p>
        {subtitle && <p className="text-xs text-burgundy-500">{subtitle}</p>}
      </div>
      <ChevronRight className="w-5 h-5 text-burgundy-400 flex-shrink-0" />
    </motion.button>
  );
}

/* ─────────── Saree Woman Illustration (image) ─────────── */

function SareeWomanIllustration() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.3 }}
      className="relative w-full h-full flex items-end justify-center"
    >
      {/* Background decorative orbs */}
      <motion.div
        className="absolute top-0 right-4 w-24 h-24 bg-softgold-400/20 rounded-full blur-2xl"
        animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.8, 0.5] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-8 left-2 w-20 h-20 bg-pastel-peach/15 rounded-full blur-2xl"
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      />

      {/* Floating gold sparkles around her */}
      <motion.div
        className="absolute top-4 right-8"
        animate={{ y: [0, -8, 0], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="w-2 h-2 bg-softgold-300 rounded-full" />
      </motion.div>
      <motion.div
        className="absolute top-12 left-4"
        animate={{ y: [0, -6, 0], opacity: [0.5, 0.9, 0.5] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
      >
        <div className="w-1.5 h-1.5 bg-softgold-200 rounded-full" />
      </motion.div>
      <motion.div
        className="absolute bottom-20 right-2"
        animate={{ y: [0, -10, 0], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <div className="w-1.5 h-1.5 bg-pastel-peach rounded-full" />
      </motion.div>

      {/* The woman in saree image - with subtle sway animation */}
      <motion.div
        animate={{
          y: [0, -4, 0],
          rotate: [-0.5, 0.5, -0.5],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="relative z-10"
        style={{
          filter: 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.25))',
        }}
      >
        <Image
          src="/images/saree-woman-transparent.png"
          alt="Woman in elegant saree"
          width={260}
          height={400}
          className="object-contain max-h-[260px] w-auto"
          priority
        />
      </motion.div>
    </motion.div>
  );
}

