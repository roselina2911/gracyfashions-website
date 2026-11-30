'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, Edit2, Tag } from 'lucide-react';
import AdminLogoutButton from '@/components/AdminLogoutButton';

interface Coupon {
  _id: string;
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrderAmount: number;
  expiresAt?: string;
  active: boolean;
  usageLimit?: number;
  usedCount: number;
}

const emptyForm = {
  code: '',
  discountType: 'percent' as 'percent' | 'flat',
  value: '',
  minOrderAmount: '',
  expiresAt: '',
  usageLimit: '',
  active: true,
};

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    fetchCoupons();
  }, []);

  const fetchCoupons = async () => {
    try {
      const res = await fetch('/api/admin/coupons');
      const data = await res.json();
      if (data.success) setCoupons(data.data);
    } catch (error) {
      console.error('Error fetching coupons:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const startEdit = (coupon: Coupon) => {
    setEditingId(coupon._id);
    setFormData({
      code: coupon.code,
      discountType: coupon.discountType,
      value: String(coupon.value),
      minOrderAmount: String(coupon.minOrderAmount || ''),
      expiresAt: coupon.expiresAt ? coupon.expiresAt.slice(0, 10) : '',
      usageLimit: coupon.usageLimit ? String(coupon.usageLimit) : '',
      active: coupon.active,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      code: formData.code.trim().toUpperCase(),
      discountType: formData.discountType,
      value: parseFloat(formData.value),
      minOrderAmount: formData.minOrderAmount ? parseFloat(formData.minOrderAmount) : 0,
      expiresAt: formData.expiresAt || undefined,
      usageLimit: formData.usageLimit ? parseInt(formData.usageLimit, 10) : undefined,
      active: formData.active,
    };

    try {
      const url = editingId ? `/api/admin/coupons/${editingId}` : '/api/admin/coupons';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        resetForm();
        fetchCoupons();
      } else {
        alert('Error: ' + data.error);
      }
    } catch (error) {
      console.error('Error saving coupon:', error);
      alert('Failed to save coupon');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this coupon?')) return;
    try {
      const res = await fetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
      if (res.ok) fetchCoupons();
    } catch (error) {
      console.error('Error deleting coupon:', error);
    }
  };

  const toggleActive = async (coupon: Coupon) => {
    try {
      const res = await fetch(`/api/admin/coupons/${coupon._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !coupon.active }),
      });
      if (res.ok) fetchCoupons();
    } catch (error) {
      console.error('Error updating coupon:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-beige-50 flex items-center justify-center">
        <p className="text-burgundy-700">Loading coupons...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-beige-50 p-4">
      <div className="container mx-auto max-w-5xl pt-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-burgundy-700 hover:text-burgundy-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <div>
              <h1 className="font-serif text-3xl text-heading">Coupons</h1>
              <p className="text-burgundy-700 text-sm">Create and manage discount codes</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="flex items-center gap-2 bg-heading text-white px-6 py-2 rounded-lg hover:bg-burgundy-800"
            >
              <Plus className="w-4 h-4" />
              New Coupon
            </button>
            <AdminLogoutButton />
          </div>
        </div>

        {showForm && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <h2 className="font-serif text-2xl text-heading mb-6">
              {editingId ? 'Edit Coupon' : 'New Coupon'}
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-burgundy-700 mb-2">Code *</label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="WELCOME10"
                  className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500 uppercase"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-burgundy-700 mb-2">Discount Type *</label>
                <select
                  value={formData.discountType}
                  onChange={(e) =>
                    setFormData({ ...formData, discountType: e.target.value as 'percent' | 'flat' })
                  }
                  className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat amount (₹)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-burgundy-700 mb-2">
                  Value * {formData.discountType === 'percent' ? '(%)' : '(₹)'}
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={formData.value}
                  onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                  className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-burgundy-700 mb-2">
                  Minimum Order Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.minOrderAmount}
                  onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                  className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-burgundy-700 mb-2">Expires On</label>
                <input
                  type="date"
                  value={formData.expiresAt}
                  onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                  className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-burgundy-700 mb-2">Usage Limit</label>
                <input
                  type="number"
                  min="1"
                  value={formData.usageLimit}
                  onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                  placeholder="Unlimited"
                  className="w-full px-4 py-2 border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-softgold-500"
                />
              </div>

              <div className="md:col-span-2 flex gap-4">
                <button
                  type="submit"
                  className="flex-1 bg-heading text-white py-3 rounded-lg hover:bg-burgundy-800"
                >
                  {editingId ? 'Update Coupon' : 'Create Coupon'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 bg-gray-200 text-burgundy-700 py-3 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-lg shadow divide-y divide-beige-100">
          {coupons.map((coupon) => (
            <div key={coupon._id} className="p-6 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <Tag className="w-5 h-5 text-softgold-600" />
                  <span className="font-mono font-semibold text-heading">{coupon.code}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      coupon.active ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {coupon.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-sm text-burgundy-700 mt-1">
                  {coupon.discountType === 'percent' ? `${coupon.value}% off` : `₹${coupon.value} off`}
                  {coupon.minOrderAmount ? ` on orders above ₹${coupon.minOrderAmount}` : ''}
                  {coupon.usageLimit ? ` • ${coupon.usedCount}/${coupon.usageLimit} used` : ` • ${coupon.usedCount} used`}
                  {coupon.expiresAt ? ` • expires ${new Date(coupon.expiresAt).toLocaleDateString()}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleActive(coupon)}
                  className="text-sm px-3 py-1 border border-beige-300 rounded-lg hover:bg-beige-50"
                >
                  {coupon.active ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  onClick={() => startEdit(coupon)}
                  className="text-heading hover:text-burgundy-800 p-2"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(coupon._id)}
                  className="text-red-600 hover:text-red-700 p-2"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          {coupons.length === 0 && (
            <div className="p-12 text-center text-burgundy-600">
              No coupons yet. Create one to offer discounts at checkout.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
