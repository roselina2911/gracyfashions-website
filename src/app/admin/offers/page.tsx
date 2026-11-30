'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, Edit2, Clock } from 'lucide-react';
import AdminLogoutButton from '@/components/AdminLogoutButton';

interface Offer {
  _id: string;
  title: string;
  bannerText?: string;
  discountType: 'percent' | 'flat';
  value: number;
  categories: string[];
  productCodes: string[];
  startsAt: string;
  endsAt: string;
  active: boolean;
  announce?: boolean;
}

const CATEGORIES = [
  { slug: 'linen', label: 'Linen' },
  { slug: 'cotton', label: 'Cotton' },
  { slug: 'jamdani', label: 'Jamdani' },
  { slug: 'mysore-crepe', label: 'Mysore Crepe' },
];

// datetime-local wants "YYYY-MM-DDTHH:mm" in local time
function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function emptyForm() {
  const start = new Date();
  const end = new Date(Date.now() + 3 * 24 * 3600 * 1000);
  return {
    title: '',
    bannerText: '',
    discountType: 'percent' as 'percent' | 'flat',
    value: '',
    categories: [] as string[],
    productCodes: '',
    startsAt: toLocalInput(start),
    endsAt: toLocalInput(end),
    active: true,
    announce: false,
  };
}

function offerStatus(o: Offer): { label: string; cls: string } {
  const now = Date.now();
  if (!o.active) return { label: 'Paused', cls: 'bg-gray-100 text-gray-700' };
  if (new Date(o.startsAt).getTime() > now) return { label: 'Scheduled', cls: 'bg-blue-100 text-blue-700' };
  if (new Date(o.endsAt).getTime() <= now) return { label: 'Ended', cls: 'bg-red-100 text-red-700' };
  return { label: 'LIVE', cls: 'bg-green-100 text-green-700' };
}

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    try {
      const res = await fetch('/api/admin/offers');
      const data = await res.json();
      if (data.success) setOffers(data.data);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setForm(emptyForm());
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  const startEdit = (o: Offer) => {
    setEditingId(o._id);
    setForm({
      title: o.title,
      bannerText: o.bannerText || '',
      discountType: o.discountType,
      value: String(o.value),
      categories: o.categories || [],
      productCodes: (o.productCodes || []).join(', '),
      startsAt: toLocalInput(new Date(o.startsAt)),
      endsAt: toLocalInput(new Date(o.endsAt)),
      active: o.active,
      announce: !!o.announce,
    });
    setShowForm(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const payload = {
      ...form,
      value: parseFloat(form.value),
      productCodes: form.productCodes.split(',').map((s) => s.trim()).filter(Boolean),
      startsAt: new Date(form.startsAt).toISOString(),
      endsAt: new Date(form.endsAt).toISOString(),
    };
    const res = await fetch(editingId ? `/api/admin/offers/${editingId}` : '/api/admin/offers', {
      method: editingId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.success) {
      setError(data.error || 'Could not save offer');
      return;
    }
    reset();
    fetchOffers();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this offer?')) return;
    await fetch(`/api/admin/offers/${id}`, { method: 'DELETE' });
    fetchOffers();
  };

  const toggleCategory = (slug: string) =>
    setForm((f) => ({
      ...f,
      categories: f.categories.includes(slug) ? f.categories.filter((c) => c !== slug) : [...f.categories, slug],
    }));

  return (
    <div className="min-h-screen bg-beige-50">
      <nav className="bg-white border-b border-beige-200 p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-burgundy-700 hover:text-burgundy-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <h1 className="font-serif text-2xl text-heading">Sale Offers</h1>
          </div>
          <AdminLogoutButton />
        </div>
      </nav>

      <div className="container mx-auto p-4 md:p-8 max-w-5xl">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm text-blue-900">
          Offers switch on and off automatically between their start and end time. While live, prices drop across
          the site, a banner with a countdown appears on the homepage, and products show a sale badge. If several
          offers match one product, the customer gets the best one (they don&apos;t stack). Coupons still apply on top.
        </div>

        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="mb-6 flex items-center gap-2 bg-heading text-white px-4 py-2 rounded-lg hover:bg-burgundy-800"
          >
            <Plus className="w-5 h-5" /> New Offer
          </button>
        )}

        {showForm && (
          <form onSubmit={submit} className="bg-white rounded-lg shadow-md p-6 mb-8 space-y-4">
            <h2 className="font-serif text-xl text-heading">{editingId ? 'Edit Offer' : 'New Offer'}</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-sm text-burgundy-700">Offer title *</span>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Diwali Festive Sale"
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="text-sm text-burgundy-700">Banner text</span>
                <input
                  value={form.bannerText}
                  onChange={(e) => setForm({ ...form, bannerText: e.target.value })}
                  placeholder="Flat 20% off all Linen sarees"
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="text-sm text-burgundy-700">Discount type</span>
                <select
                  value={form.discountType}
                  onChange={(e) => setForm({ ...form, discountType: e.target.value as 'percent' | 'flat' })}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat amount (₹ off each saree)</option>
                </select>
              </label>
              <label className="block">
                <span className="text-sm text-burgundy-700">Value *</span>
                <input
                  required
                  type="number"
                  min="1"
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="text-sm text-burgundy-700">Starts *</span>
                <input
                  required
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="text-sm text-burgundy-700">Ends *</span>
                <input
                  required
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                  className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2"
                />
              </label>
            </div>

            <div>
              <span className="text-sm text-burgundy-700">Applies to categories (none selected = all sarees)</span>
              <div className="flex flex-wrap gap-2 mt-2">
                {CATEGORIES.map((c) => (
                  <button
                    type="button"
                    key={c.slug}
                    onClick={() => toggleCategory(c.slug)}
                    className={`px-4 py-1.5 rounded-full text-sm border ${
                      form.categories.includes(c.slug)
                        ? 'bg-heading text-white border-heading'
                        : 'bg-white text-burgundy-700 border-beige-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="text-sm text-burgundy-700">Only these product codes (optional, comma separated)</span>
              <input
                value={form.productCodes}
                onChange={(e) => setForm({ ...form, productCodes: e.target.value })}
                placeholder="LIN001, LIN002"
                className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2"
              />
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              <span className="text-sm text-burgundy-700">Enabled</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.announce}
                onChange={(e) => setForm({ ...form, announce: e.target.checked })}
              />
              <span className="text-sm text-burgundy-700">
                Announce on WhatsApp to all opted-in customers once it&apos;s live (sent within the hour, once per customer)
              </span>
            </label>

            {error && <p className="text-red-600 text-sm">{error}</p>}

            <div className="flex gap-3">
              <button type="submit" className="bg-heading text-white px-6 py-2 rounded-lg hover:bg-burgundy-800">
                {editingId ? 'Save changes' : 'Create offer'}
              </button>
              <button type="button" onClick={reset} className="px-6 py-2 rounded-lg border border-beige-300">
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-burgundy-600">Loading…</p>
        ) : offers.length === 0 ? (
          <p className="text-burgundy-600">No offers yet.</p>
        ) : (
          <div className="space-y-3">
            {offers.map((o) => {
              const st = offerStatus(o);
              return (
                <div key={o._id} className="bg-white rounded-lg shadow-sm p-4 flex flex-wrap items-center gap-4">
                  <div className="flex-1 min-w-[220px]">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-heading">{o.title}</h3>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
                    </div>
                    <p className="text-sm text-burgundy-700">
                      {o.discountType === 'percent' ? `${o.value}% off` : `₹${o.value} off`} ·{' '}
                      {o.categories?.length ? o.categories.join(', ') : 'all sarees'}
                      {o.productCodes?.length ? ` · codes: ${o.productCodes.join(', ')}` : ''}
                    </p>
                    <p className="text-xs text-burgundy-500 flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3" />
                      {new Date(o.startsAt).toLocaleString('en-IN')} → {new Date(o.endsAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <button onClick={() => startEdit(o)} className="p-2 text-blue-600 hover:bg-blue-50 rounded" aria-label="Edit">
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button onClick={() => remove(o._id)} className="p-2 text-red-600 hover:bg-red-50 rounded" aria-label="Delete">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
