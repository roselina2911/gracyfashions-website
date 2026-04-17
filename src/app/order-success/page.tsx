'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle, Home, Package, Instagram } from 'lucide-react';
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
    quantity: number;
    price: number;
    subtotal: number;
  }>;
  totalAmount: number;
  paymentMethod: string;
}

export default function OrderSuccessPage() {
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('lastOrder');
    if (stored) {
      setOrderDetails(JSON.parse(stored));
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
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h2 className="font-serif text-3xl text-heading mb-2">Invoice</h2>
                    <p className="text-burgundy-700">Order #{orderDetails.orderNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-serif text-2xl text-heading">GracyFashions</p>
                    <p className="text-sm text-burgundy-700">Premium Sarees</p>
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
                        <td className="px-4 py-3 text-burgundy-900">{item.productName}</td>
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
                      <span>₹{orderDetails.totalAmount.toLocaleString()}</span>
                    </div>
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
                      <strong>Payment Method:</strong> {orderDetails.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                    </p>
                  </div>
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
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl shadow-sm p-8 mb-6 border border-purple-200">
          <div className="text-center mb-6">
            <h2 className="font-serif text-3xl text-heading mb-2">Follow Us on Instagram! ✨</h2>
            <p className="text-burgundy-700">Stay updated with new arrivals, exclusive offers & styling tips</p>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-8">
            {/* Instagram QR Code */}
            <div className="bg-white p-6 rounded-2xl shadow-xl">
              <div className="relative w-64 h-64 mb-4">
                <Image
                  src="https://i.postimg.cc/L8hpkD7C/grace-qr.png"
                  alt="Instagram QR Code"
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
              <p className="text-center font-medium text-burgundy-900">Scan to Follow</p>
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
        <div className="flex gap-4 justify-center flex-wrap">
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
        </div>
      </div>
      </div>
      <Footer />
    </main>
  );
}
