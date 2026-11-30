'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, LogOut, Package, User } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import OrderTimeline, { type TrackedOrder } from '@/components/OrderTimeline';
import { getCart, setLoggedIn } from '@/lib/cartClient';

interface Me {
  name: string;
  phone: string;
  email: string;
  address: { address?: string; city?: string; state?: string; pincode?: string };
  whatsappOptIn: boolean;
  orders: TrackedOrder[];
}

export default function AccountPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', address: '', city: '', state: '', pincode: '' });
  const [saved, setSaved] = useState('');
  const [tab, setTab] = useState<'orders' | 'profile'>('orders');
  const [cartCount, setCartCount] = useState(0);
  useEffect(() => setCartCount(getCart().length), []);

  useEffect(() => {
    fetch('/api/account/me')
      .then((r) => r.json())
      .then((d) => {
        if (!d.data) {
          setLoggedIn(false);
          router.replace('/login?next=/account');
          return;
        }
        setLoggedIn(true);
        setMe(d.data);
        setForm({
          name: d.data.name,
          email: d.data.email,
          address: d.data.address?.address || '',
          city: d.data.address?.city || '',
          state: d.data.address?.state || '',
          pincode: d.data.address?.pincode || '',
        });
      })
      .finally(() => setLoading(false));
  }, [router]);

  const save = async (extra: Record<string, unknown> = {}) => {
    await fetch('/api/account/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        email: form.email,
        address: { address: form.address, city: form.city, state: form.state, pincode: form.pincode },
        ...extra,
      }),
    });
    setSaved('Saved');
    setTimeout(() => setSaved(''), 2000);
  };

  const toggleOptIn = async () => {
    if (!me) return;
    const v = !me.whatsappOptIn;
    setMe({ ...me, whatsappOptIn: v });
    await save({ whatsappOptIn: v });
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setLoggedIn(false);
    router.push('/');
    router.refresh();
  };

  return (
    <main className="min-h-screen bg-beige-50">
      <Navbar cartCount={cartCount} />
      <div className="container mx-auto px-4 lg:px-8 pt-32 lg:pt-36 pb-16 max-w-4xl">
        {loading || !me ? (
          <p className="text-burgundy-600">Loading…</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <h1 className="font-serif text-3xl md:text-4xl text-heading">Hello{me.name ? `, ${me.name.split(' ')[0]}` : ''} 🌸</h1>
                <p className="text-burgundy-600 text-sm">+{me.phone}</p>
              </div>
              <div className="flex gap-2">
                <Link href="/wishlist" className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-beige-300 text-sm">
                  <Heart className="w-4 h-4" /> Wishlist
                </Link>
                <button onClick={logout} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-beige-300 text-sm">
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </div>
            </div>

            <div className="flex gap-2 mb-6">
              {(['orders', 'profile'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm ${tab === t ? 'bg-heading text-white' : 'bg-white text-burgundy-700'}`}
                >
                  {t === 'orders' ? <Package className="w-4 h-4" /> : <User className="w-4 h-4" />}
                  {t === 'orders' ? `My orders (${me.orders.length})` : 'Profile & alerts'}
                </button>
              ))}
            </div>

            {tab === 'orders' ? (
              me.orders.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center">
                  <p className="text-burgundy-700 mb-4">No orders yet.</p>
                  <Link href="/collections/all" className="inline-block bg-heading text-white px-6 py-3 rounded-full">
                    Start shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {me.orders.map((o) => (
                    <OrderTimeline key={o.orderNumber} order={o} />
                  ))}
                </div>
              )
            ) : (
              <div className="bg-white rounded-2xl p-6 space-y-5">
                <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-green-50">
                  <div>
                    <p className="font-medium text-heading">WhatsApp offers & reminders</p>
                    <p className="text-sm text-burgundy-600">
                      Sale alerts, price drops on your wishlist and cart reminders. Order updates are always sent.
                    </p>
                  </div>
                  <button
                    onClick={toggleOptIn}
                    role="switch"
                    aria-checked={me.whatsappOptIn}
                    className={`shrink-0 w-12 h-7 rounded-full relative transition ${me.whatsappOptIn ? 'bg-green-600' : 'bg-gray-300'}`}
                  >
                    <span className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${me.whatsappOptIn ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {(
                    [
                      ['name', 'Full name'],
                      ['email', 'Email'],
                      ['address', 'Address'],
                      ['city', 'City'],
                      ['state', 'State'],
                      ['pincode', 'Pincode'],
                    ] as const
                  ).map(([k, label]) => (
                    <label key={k} className={k === 'address' ? 'md:col-span-2' : ''}>
                      <span className="text-sm text-burgundy-700">{label}</span>
                      <input
                        value={form[k]}
                        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                        className="mt-1 w-full border border-beige-300 rounded-lg px-3 py-2"
                      />
                    </label>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => save()} className="bg-heading text-white px-6 py-2.5 rounded-full">
                    Save details
                  </button>
                  {saved && <span className="text-green-700 text-sm">{saved}</span>}
                </div>
                <p className="text-xs text-burgundy-500">Your saved address is filled in automatically at checkout.</p>
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </main>
  );
}
