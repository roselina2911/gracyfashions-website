'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Package, DollarSign, TrendingUp, FileText, Eye, Check, X } from 'lucide-react';
import AdminLogoutButton from '@/components/AdminLogoutButton';

interface Order {
  _id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  notes?: string;
  products: Array<{
    productCode: string;
    productName: string;
    selectedColor?: string;
    quantity: number;
    price: number;
  }>;
}

interface Stats {
  today: { orders: number; sales: number };
  month: { orders: number; sales: number };
  dailySales: Array<{ _id: string; orders: number; sales: number }>;
  monthlySales: Array<{ _id: string; orders: number; sales: number }>;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'shipped' | 'delivered'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [tracking, setTracking] = useState({ courierName: '', trackingNumber: '', trackingUrl: '' });

  useEffect(() => {
    setTracking({
      courierName: selectedOrder?.courierName || '',
      trackingNumber: selectedOrder?.trackingNumber || '',
      trackingUrl: selectedOrder?.trackingUrl || '',
    });
  }, [selectedOrder]);

  useEffect(() => {
    fetchOrders();
    fetchStats();
  }, [filter]);

  const fetchOrders = async () => {
    try {
      const url = filter === 'all' 
        ? '/api/admin/orders'
        : `/api/admin/orders?status=${filter}`;
      
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setOrders(data.data);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/admin/orders?stats=true');
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    if (status === 'shipped' && !tracking.trackingNumber && !confirm('No tracking number entered. Mark as shipped anyway?')) return;
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        // Tracking details are saved with the status so the "shipped" WhatsApp includes them
        body: JSON.stringify({ status, ...tracking }),
      });
      
      if (res.ok) {
        fetchOrders();
        setSelectedOrder(null);
        alert('Order status updated successfully');
      }
    } catch (error) {
      console.error('Error updating order:', error);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-orange-100 text-orange-700',
      confirmed: 'bg-blue-100 text-blue-700',
      shipped: 'bg-purple-100 text-purple-700',
      delivered: 'bg-green-100 text-green-700',
      cancelled: 'bg-red-100 text-red-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  return (
    <main className="min-h-screen bg-beige-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-beige-200 p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-burgundy-700 hover:text-burgundy-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <h1 className="font-serif text-2xl text-heading">Orders & Sales Dashboard</h1>
          </div>
          <AdminLogoutButton />
        </div>
      </nav>

      <div className="container mx-auto p-8">
        {/* Statistics Cards */}
        {stats && (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm text-burgundy-700">Today&apos;s Orders</h3>
                <Package className="w-5 h-5 text-softgold-600" />
              </div>
              <p className="text-3xl font-bold text-burgundy-900">{stats.today.orders}</p>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm text-burgundy-700">Today&apos;s Sales</h3>
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-3xl font-bold text-burgundy-900">₹{stats.today.sales.toLocaleString()}</p>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm text-burgundy-700">Monthly Orders</h3>
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-3xl font-bold text-burgundy-900">{stats.month.orders}</p>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm text-burgundy-700">Monthly Sales</h3>
                <FileText className="w-5 h-5 text-purple-600" />
              </div>
              <p className="text-3xl font-bold text-burgundy-900">₹{stats.month.sales.toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Sales Register - Monthly */}
        {stats && stats.monthlySales.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="font-serif text-2xl text-heading mb-4">Monthly Sales Register</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-beige-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-burgundy-700">Month</th>
                    <th className="px-4 py-3 text-right text-burgundy-700">Orders</th>
                    <th className="px-4 py-3 text-right text-burgundy-700">Total Sales</th>
                    <th className="px-4 py-3 text-right text-burgundy-700">Avg Order Value</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.monthlySales.map((month) => (
                    <tr key={month._id} className="border-b border-beige-100">
                      <td className="px-4 py-3 text-burgundy-900 font-medium">{month._id}</td>
                      <td className="px-4 py-3 text-right text-burgundy-700">{month.orders}</td>
                      <td className="px-4 py-3 text-right text-burgundy-900 font-medium">
                        ₹{month.sales.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-burgundy-700">
                        ₹{Math.round(month.sales / month.orders).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Orders List */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl text-heading">Recent Orders</h2>
            <div className="flex gap-2">
              {['all', 'pending', 'confirmed', 'shipped', 'delivered'].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status as any)}
                  className={`px-4 py-2 rounded-lg font-medium capitalize transition ${
                    filter === status
                      ? 'bg-heading text-white'
                      : 'bg-beige-100 text-burgundy-700 hover:bg-beige-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="text-center py-12 text-burgundy-700">Loading orders...</p>
          ) : orders.length === 0 ? (
            <p className="text-center py-12 text-burgundy-700">No orders found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-beige-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-burgundy-700">Order #</th>
                    <th className="px-4 py-3 text-left text-burgundy-700">Customer</th>
                    <th className="px-4 py-3 text-left text-burgundy-700">Date</th>
                    <th className="px-4 py-3 text-right text-burgundy-700">Amount</th>
                    <th className="px-4 py-3 text-left text-burgundy-700">Payment</th>
                    <th className="px-4 py-3 text-left text-burgundy-700">Status</th>
                    <th className="px-4 py-3 text-center text-burgundy-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id} className="border-b border-beige-100 hover:bg-beige-50">
                      <td className="px-4 py-3 font-mono text-sm text-burgundy-900">{order.orderNumber}</td>
                      <td className="px-4 py-3">
                        <div className="text-burgundy-900 font-medium">{order.customerName}</div>
                        <div className="text-sm text-burgundy-700">{order.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-burgundy-700">{formatDate(order.createdAt)}</td>
                      <td className="px-4 py-3 text-right text-burgundy-900 font-medium">
                        ₹{order.totalAmount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-1 rounded bg-beige-200 text-burgundy-700 capitalize">
                          {order.paymentMethod}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-3 py-1 rounded-full font-medium capitalize ${getStatusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="text-blue-600 hover:text-blue-700 p-2"
                            title="View Details"
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                          {order.status === 'pending' && (
                            <button
                              onClick={() => updateOrderStatus(order._id, 'confirmed')}
                              className="text-green-600 hover:text-green-700 p-2"
                              title="Confirm Order"
                            >
                              <Check className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-beige-200 p-6 flex items-center justify-between">
              <h2 className="font-serif text-2xl text-heading">Order Details</h2>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-burgundy-700 hover:text-burgundy-900"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Order Info */}
              <div>
                <h3 className="font-medium text-burgundy-900 mb-2">Order #{selectedOrder.orderNumber}</h3>
                <p className="text-sm text-burgundy-700">{formatDate(selectedOrder.createdAt)}</p>
              </div>

              {/* Customer Details */}
              <div>
                <h3 className="font-medium text-burgundy-900 mb-2">Customer Information</h3>
                <div className="text-sm text-burgundy-700 space-y-1">
                  <p><strong>Name:</strong> {selectedOrder.customerName}</p>
                  <p><strong>Phone:</strong> {selectedOrder.customerPhone}</p>
                </div>
              </div>

              {/* Products */}
              <div>
                <h3 className="font-medium text-burgundy-900 mb-2">Order Items</h3>
                <div className="space-y-2">
                  {selectedOrder.products.map((product, idx) => (
                    <div key={idx} className="flex justify-between text-sm border-b border-beige-100 pb-2">
                      <div>
                        <p className="text-burgundy-900 font-medium">{product.productName}</p>
                        <p className="text-burgundy-700">#{product.productCode} × {product.quantity}</p>
                        {product.selectedColor && (
                          <p className="text-xs">
                            <span className="text-burgundy-500">Color: </span>
                            <span className="inline-block bg-heading text-white px-2 py-0.5 rounded-full font-medium">
                              {product.selectedColor}
                            </span>
                          </p>
                        )}
                      </div>
                      <p className="text-burgundy-900 font-medium">₹{(product.price * product.quantity).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-beige-200 flex justify-between text-lg font-bold">
                  <span className="text-burgundy-900">Total</span>
                  <span className="text-burgundy-900">₹{selectedOrder.totalAmount.toLocaleString()}</span>
                </div>
              </div>

              {selectedOrder.notes && (
                <p className="mb-4 text-sm bg-yellow-50 border border-yellow-200 text-yellow-900 rounded-lg p-3">{selectedOrder.notes}</p>
              )}

              {/* Shipping / tracking */}
              <div className="mb-6">
                <h3 className="font-medium text-burgundy-900 mb-2">Courier & tracking</h3>
                <div className="grid sm:grid-cols-3 gap-2">
                  <input
                    value={tracking.courierName}
                    onChange={(e) => setTracking({ ...tracking, courierName: e.target.value })}
                    placeholder="Courier (e.g. DTDC)"
                    className="border border-beige-300 rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    value={tracking.trackingNumber}
                    onChange={(e) => setTracking({ ...tracking, trackingNumber: e.target.value })}
                    placeholder="AWB / tracking no."
                    className="border border-beige-300 rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    value={tracking.trackingUrl}
                    onChange={(e) => setTracking({ ...tracking, trackingUrl: e.target.value })}
                    placeholder="Tracking link (optional)"
                    className="border border-beige-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Status Update */}
              <div>
                <h3 className="font-medium text-burgundy-900 mb-1">Update Status</h3>
                <p className="text-xs text-burgundy-500 mb-2">
                  Confirmed / shipped / delivered automatically sends the customer a WhatsApp update.
                </p>
                <div className="flex gap-2 flex-wrap">
                  {['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((status) => (
                    <button
                      key={status}
                      onClick={() => updateOrderStatus(selectedOrder._id, status)}
                      className={`px-4 py-2 rounded-lg capitalize font-medium transition ${
                        selectedOrder.status === status
                          ? 'bg-heading text-white'
                          : 'bg-beige-100 text-burgundy-700 hover:bg-beige-200'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
