'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Check, Trash2, EyeOff, BadgeCheck } from 'lucide-react';
import AdminLogoutButton from '@/components/AdminLogoutButton';
import { Stars } from '@/components/Reviews';

interface AdminReview {
  _id: string;
  name: string;
  rating: number;
  title?: string;
  text?: string;
  photos: string[];
  verifiedPurchase: boolean;
  approved: boolean;
  createdAt: string;
  productId: string;
  product: { name: string; productCode: string; imageUrl: string } | null;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'all'>('pending');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetch(`/api/admin/reviews?status=${filter}`)
      .then((r) => r.json())
      .then((d) => d.success && setReviews(d.data))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [filter]);

  const setApproved = async (id: string, approved: boolean) => {
    await fetch(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved }),
    });
    load();
  };
  const remove = async (id: string) => {
    if (!confirm('Delete this review permanently?')) return;
    await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="min-h-screen bg-beige-50">
      <nav className="bg-white border-b border-beige-200 p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-burgundy-700 hover:text-burgundy-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <h1 className="font-serif text-2xl text-heading">Customer Reviews</h1>
          </div>
          <AdminLogoutButton />
        </div>
      </nav>

      <div className="container mx-auto p-4 md:p-8 max-w-5xl">
        <p className="text-sm text-burgundy-600 mb-4">
          Reviews from verified buyers go live automatically. Others wait here for approval.
        </p>
        <div className="flex gap-2 mb-6">
          {(['pending', 'approved', 'all'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg capitalize ${filter === f ? 'bg-heading text-white' : 'bg-white text-burgundy-700'}`}
            >
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <p>Loading…</p>
        ) : reviews.length === 0 ? (
          <p className="text-burgundy-600">No reviews here.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r._id} className="bg-white rounded-lg shadow-sm p-4 flex flex-col md:flex-row gap-4">
                <div className="md:w-48 shrink-0 text-sm">
                  {r.product ? (
                    <Link href={`/product/${r.productId}`} target="_blank" className="text-heading hover:underline">
                      {r.product.name} <span className="text-burgundy-500">#{r.product.productCode}</span>
                    </Link>
                  ) : (
                    <span className="text-burgundy-500">Deleted product</span>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Stars value={r.rating} />
                    <span className="font-medium text-heading">{r.title}</span>
                  </div>
                  <p className="text-xs text-burgundy-500 mb-2 flex items-center gap-2">
                    {r.name} · {new Date(r.createdAt).toLocaleString('en-IN')}
                    {r.verifiedPurchase && (
                      <span className="text-green-700 inline-flex items-center gap-1">
                        <BadgeCheck className="w-3 h-3" /> verified
                      </span>
                    )}
                  </p>
                  {r.text && <p className="text-sm text-burgundy-700">{r.text}</p>}
                  {r.photos.length > 0 && (
                    <div className="flex gap-2 mt-2">
                      {r.photos.map((p) => (
                        <a key={p} href={p} target="_blank" rel="noopener noreferrer" className="relative w-16 h-20 rounded overflow-hidden">
                          <Image src={p} alt="" fill className="object-cover" unoptimized />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex md:flex-col gap-2 shrink-0">
                  {r.approved ? (
                    <button onClick={() => setApproved(r._id, false)} className="flex items-center gap-1 px-3 py-2 rounded bg-gray-100 text-sm">
                      <EyeOff className="w-4 h-4" /> Hide
                    </button>
                  ) : (
                    <button onClick={() => setApproved(r._id, true)} className="flex items-center gap-1 px-3 py-2 rounded bg-green-600 text-white text-sm">
                      <Check className="w-4 h-4" /> Approve
                    </button>
                  )}
                  <button onClick={() => remove(r._id)} className="flex items-center gap-1 px-3 py-2 rounded bg-red-50 text-red-700 text-sm">
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
