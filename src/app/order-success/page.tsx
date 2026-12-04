'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle, Home, Package, Instagram, Printer } from 'lucide-react';
import { BUSINESS } from '@/lib/business';
import { track } from '@/lib/tracking';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

interface OrderDetails {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: {
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
  products: Array<{
    productCode: string;
    productName: string;
    selectedColor?: string;
    quantity: number;
    price: number;
    subtotal: number;
  }>;
  totalAmount: number;
  couponCode?: string;
  discountAmount?: number;
  createdAt?: string;
  razorpayPaymentId?: string;
  paymentMethod: string;
}

export default function OrderSuccessPage() {
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('lastOrder');
    if (stored) {
      const o = JSON.parse(stored);
      setOrderDetails(o);
      track('purchase', {
        orderNumber: o.orderNumber,
        value: o.totalAmount,
        items: (o.products || []).map((p: any) => ({ id: p.productId || p.productCode, name: p.productName, price: p.price, quantity: p.quantity })),
      });
      // Clear after reading
      localStorage.removeItem('lastOrder');
    }
  }, []);

  return (
    <main className="min-h-screen bg-beige-50 flex flex-col">
      <Navbar />
      <div className="flex-grow pt-24 pb-12 px-4">
      <div className="container mx-auto max-w-4xl">
        <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-8 mb-6">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>

            <h1 className="font-serif text-4xl text-heading mb-4">Thank You for Shopping!</h1>
            
            <p className="text-2xl text-softgold-700 mb-2">Gracefully Yours! 💐</p>
            
            <p className="text-lg text-burgundy-700">
              Your order has been placed successfully
            </p>
          </div>

          {orderDetails && (
            <div className="border-t border-beige-200 pt-8">
              {/* Invoice Header */}
              <div className="mb-8">
                <div className="flex justify-between items-start mb-4 gap-4">
                  <div>
                    <h2 className="font-serif text-3xl text-heading mb-2">Invoice</h2>
                    <p className="text-burgundy-700">Order #{orderDetails.orderNumber}</p>
                    <p className="text-sm text-burgundy-600">
                      Date: {new Date(orderDetails.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="text-right text-sm text-burgundy-700">
                    <p className="font-serif text-2xl text-heading">{BUSINESS.name}</p>
                    {BUSINESS.legalName && <p>{BUSINESS.legalName}</p>}
                    <p>{BUSINESS.address || BUSINESS.city}</p>
                    <p>{BUSINESS.phone} · {BUSINESS.email}</p>
                  </div>
                </div>
              </div>

              {/* Customer Details */}
              <div className="grid md:grid-cols-2 gap-6 mb-8 bg-beige-50 p-6 rounded-lg">
                <div>
                  <h3 className="font-medium text-burgundy-900 mb-3">Bill To:</h3>
                  <p className="text-burgundy-900 font-medium">{orderDetails.customerName}</p>
                  <p className="text-sm text-burgundy-700">{orderDetails.customerPhone}</p>
                  <p className="text-sm text-burgundy-700">{orderDetails.customerEmail}</p>
                </div>
                <div>
                  <h3 className="font-medium text-burgundy-900 mb-3">Ship To:</h3>
                  <p className="text-sm text-burgundy-700">{orderDetails.shippingAddress.address}</p>
                  <p className="text-sm text-burgundy-700">
                    {orderDetails.shippingAddress.city}, {orderDetails.shippingAddress.state}
                  </p>
                  <p className="text-sm text-burgundy-700">{orderDetails.shippingAddress.pincode}</p>
                </div>
              </div>

              {/* Order Items */}
              <div className="mb-8">
                <table className="w-full">
                  <thead className="bg-beige-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-burgundy-700">Item</th>
                      <th className="px-4 py-3 text-left text-burgundy-700">Code</th>
                      <th className="px-4 py-3 text-center text-burgundy-700">Qty</th>
                      <th className="px-4 py-3 text-right text-burgundy-700">Price</th>
                      <th className="px-4 py-3 text-right text-burgundy-700">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderDetails.products.map((item, idx) => (
                      <tr key={idx} className="border-b border-beige-100">
                        <td className="px-4 py-3 text-burgundy-900">
                          {item.productName}
                          {item.selectedColor && (
                            <div className="text-xs text-burgundy-500 mt-0.5">Color: {item.selectedColor}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm text-burgundy-700">#{item.productCode}</td>
                        <td className="px-4 py-3 text-center text-burgundy-700">{item.quantity}</td>
                        <td className="px-4 py-3 text-right text-burgundy-700">₹{item.price.toLocaleString()}</td>
                        <td className="px-4 py-3 text-right text-burgundy-900 font-medium">
                          ₹{item.subtotal.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="flex justify-end mb-8">
                <div className="w-full md:w-1/2">
                  <div className="space-y-2">
                    <div className="flex justify-between text-burgundy-700">
                      <span>Subtotal:</span>
                      <span>₹{(orderDetails.totalAmount + (orderDetails.discountAmount || 0)).toLocaleString()}</span>
                    </div>
                    {(orderDetails.discountAmount || 0) > 0 && (
                      <div className="flex justify-between text-green-700">
                        <span>Coupon{orderDetails.couponCode ? ` (${orderDetails.couponCode})` : ''}:</span>
                        <span>−₹{(orderDetails.discountAmount || 0).toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-burgundy-700">
                      <span>Shipping:</span>
                      <span className="text-green-600">Free</span>
                    </div>
                    <div className="border-t border-beige-200 pt-2 flex justify-between text-xl font-bold">
                      <span className="text-burgundy-900">Total:</span>
                      <span className="text-burgundy-900">₹{orderDetails.totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-700">
                      <strong>Payment:</strong> Paid online (Razorpay)
                      {orderDetails.razorpayPaymentId && <span className="block text-xs mt-1">Payment ID: {orderDetails.razorpayPaymentId}</span>}
                    </p>
                  </div>
                  {!BUSINESS.gstRegistered && (
                    <p className="text-xs text-burgundy-500 mt-3">
                      {BUSINESS.name} is not registered under GST; no GST has been charged on this invoice.
                    </p>
                  )}
                  <p className="text-xs text-burgundy-500 mt-1">All sales are final: no returns or exchanges.</p>
                  <button
                    onClick={() => window.print()}
                    className="print:hidden mt-4 inline-flex items-center gap-2 border-2 border-heading text-heading px-5 py-2 rounded-full hover:bg-beige-50 transition text-sm font-medium"
                  >
                    <Printer className="w-4 h-4" /> Print / Save as PDF
                  </button>
                </div>
              </div>
            </div>
          )}

          {!orderDetails && (
            <div className="text-center py-8">
              <p className="text-burgundy-700 mb-4">No order details available</p>
            </div>
          )}
        </div>

        {/* Instagram Follow Section with QR Code */}
        <div className="print:hidden bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl shadow-sm p-8 mb-6 border border-purple-200">
          <div className="text-center mb-6">
            <h2 className="font-serif text-3xl text-heading mb-2">Follow Us on Instagram! ✨</h2>
            <p className="text-burgundy-700">Stay updated with new arrivals, exclusive offers & styling tips</p>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-8">
            {/* Instagram QR Code — drop /public/images/instagram-qr.png to replace */}
            <div className="bg-white p-6 rounded-2xl shadow-xl">
              <InstagramQrPlaceholder />
              <p className="text-center font-medium text-burgundy-900 mt-4">Scan to Follow</p>
            </div>

            {/* Or Link */}
            <div className="text-center">
              <div className="mb-4">
                <Instagram className="w-16 h-16 mx-auto mb-3 text-softgold-600" />
                <p className="text-2xl font-bold text-burgundy-900 mb-2">@gracyfashions88</p>
                <p className="text-sm text-burgundy-700 mb-6">Join our fashion community!</p>
              </div>
              
              <a
                href="https://www.instagram.com/gracyfashions88/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-heading text-white px-8 py-4 rounded-full hover:bg-burgundy-800 transition font-medium shadow-lg"
              >
                <Instagram className="w-6 h-6" />
                Follow on Instagram
              </a>
              
              <p className="text-xs text-burgundy-600 mt-4">
                📱 Get exclusive early access to new collections
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="print:hidden flex gap-4 justify-center flex-wrap">
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-heading text-white px-8 py-3 rounded-full hover:bg-burgundy-800 transition font-medium"
          >
            <Home className="w-5 h-5" />
            Back to Home
          </Link>
          
          <Link
            href="/collections/all"
            className="inline-flex items-center gap-2 border-2 border-heading text-heading px-8 py-3 rounded-full hover:bg-beige-50 transition font-medium"
          >
            <Package className="w-5 h-5" />
            Continue Shopping
          </Link>

          {orderDetails && (
            <Link
              href={`/track-order?order=${encodeURIComponent(orderDetails.orderNumber)}`}
              className="inline-flex items-center gap-2 border-2 border-green-600 text-green-700 px-8 py-3 rounded-full hover:bg-green-50 transition font-medium"
            >
              <Package className="w-5 h-5" />
              Track Order
            </Link>
          )}
        </div>
      </div>
      </div>
      <Footer />
    </main>
  );
}

/* ─────────── Instagram QR placeholder ─────────── */
// Shows a clean decorative QR-style placeholder until you drop your real
// QR image at /public/images/instagram-qr.png. After uploading, this
// component automatically displays it.
function InstagramQrPlaceholder() {
  const [imageError, setImageError] = useState(false);

  if (!imageError) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/images/instagram-qr.png"
        alt="Instagram QR Code"
        width={256}
        height={256}
        className="w-64 h-64 object-contain"
        onError={() => setImageError(true)}
      />
    );
  }

  // Fallback decorative placeholder (when no QR image uploaded yet)
  return (
    <div className="relative w-64 h-64 rounded-xl border-2 border-dashed border-burgundy-300 bg-gradient-to-br from-beige-50 to-ivory-50 flex flex-col items-center justify-center p-4">
      <svg
        viewBox="0 0 100 100"
        className="w-28 h-28 text-burgundy-300"
        fill="currentColor"
      >
        {/* Stylized QR-like pattern (decorative only) */}
        <rect x="5" y="5" width="25" height="25" rx="3" />
        <rect x="11" y="11" width="13" height="13" rx="1" fill="white" />
        <rect x="14" y="14" width="7" height="7" rx="0.5" />
        <rect x="70" y="5" width="25" height="25" rx="3" />
        <rect x="76" y="11" width="13" height="13" rx="1" fill="white" />
        <rect x="79" y="14" width="7" height="7" rx="0.5" />
        <rect x="5" y="70" width="25" height="25" rx="3" />
        <rect x="11" y="76" width="13" height="13" rx="1" fill="white" />
        <rect x="14" y="79" width="7" height="7" rx="0.5" />
        <rect x="40" y="5" width="6" height="6" />
        <rect x="50" y="5" width="6" height="6" />
        <rect x="60" y="5" width="6" height="6" />
        <rect x="35" y="35" width="6" height="6" />
        <rect x="45" y="35" width="6" height="6" />
        <rect x="55" y="35" width="6" height="6" />
        <rect x="65" y="35" width="6" height="6" />
        <rect x="75" y="35" width="6" height="6" />
        <rect x="40" y="45" width="6" height="6" />
        <rect x="50" y="45" width="6" height="6" />
        <rect x="65" y="45" width="6" height="6" />
        <rect x="35" y="55" width="6" height="6" />
        <rect x="55" y="55" width="6" height="6" />
        <rect x="75" y="55" width="6" height="6" />
        <rect x="40" y="65" width="6" height="6" />
        <rect x="60" y="65" width="6" height="6" />
        <rect x="70" y="65" width="6" height="6" />
        <rect x="40" y="75" width="6" height="6" />
        <rect x="50" y="75" width="6" height="6" />
        <rect x="65" y="75" width="6" height="6" />
        <rect x="75" y="75" width="6" height="6" />
        <rect x="55" y="85" width="6" height="6" />
        <rect x="65" y="85" width="6" height="6" />
      </svg>
      <p className="text-xs text-burgundy-500 text-center mt-3 px-2 leading-tight">
        Your Instagram QR will appear here.<br />
        Add image as <code className="bg-beige-100 px-1 rounded">/images/instagram-qr.png</code>
      </p>
    </div>
  );
}
