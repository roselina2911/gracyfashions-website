'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import OrderTimeline, { type TrackedOrder } from '@/components/OrderTimeline';

function TrackInner() {
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lookup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!orderNumber.trim()) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ order: orderNumber.trim(), phone });
      const d = await fetch(`/api/orders/track?${qs}`).then((r) => r.json());
      if (d.success) setOrder(d.data);
      else {
        setOrder(null);
        if (e) setError(d.error); // silent on the automatic attempt
      }
    } finally {
      setLoading(false);
    }
  };

  // Logged-in owners opening a WhatsApp link see their order straight away
  useEffect(() => {
    if (params.get('order')) lookup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="min-h-screen bg-beige-50">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 lg:pt-36 pb-16 max-w-2xl">
        <h1 className="font-serif text-4xl text-heading mb-2">Track your order</h1>
        <p className="text-burgundy-600 mb-6">
          Enter your order number and the mobile number used at checkout, or{' '}
          <Link href="/login?next=/account" className="underline">log in</Link> to see all your orders.
        </p>
        <form onSubmit={lookup} className="bg-white rounded-2xl p-5 shadow-sm grid sm:grid-cols-[1fr_1fr_auto] gap-3 mb-8">
          <input
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="Order no. e.g. GF20261130…"
            className="border border-beige-300 rounded-lg px-3 py-2.5"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="Mobile number"
            inputMode="numeric"
            className="border border-beige-300 rounded-lg px-3 py-2.5"
          />
          <button disabled={loading} className="flex items-center justify-center gap-2 bg-heading text-white rounded-lg px-5 py-2.5">
            <Search className="w-4 h-4" /> Track
          </button>
        </form>
        {error && <p className="text-red-600 mb-6">{error}</p>}
        {order && <OrderTimeline order={order} />}
      </div>
      <Footer />
    </main>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={null}>
      <TrackInner />
    </Suspense>
  );
}
