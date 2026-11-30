'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, XCircle, Play } from 'lucide-react';
import AdminLogoutButton from '@/components/AdminLogoutButton';

interface Data {
  configured: boolean;
  templates: { kind: string; env: string; enabled: boolean }[];
  logs: { _id: string; phone: string; kind: string; ref?: string; ok: boolean; error?: string; createdAt: string }[];
  customers: number;
  optedIn: number;
}

const KIND_LABEL: Record<string, string> = {
  otp: 'Login code',
  order_confirmed: 'Order confirmed',
  order_shipped: 'Order shipped',
  order_delivered: 'Order delivered',
  cart_reminder: 'Abandoned cart',
  browse_reminder: 'Viewed, not bought',
  back_in_stock: 'Back in stock',
  price_drop: 'Wishlist price drop',
  offer: 'Offer announcement',
  agent_reply: 'Agent reply',
  auto_reply: 'Auto-reply',
  opt_in: 'Subscribed',
  opt_out: 'Unsubscribed',
};

export default function AdminWhatsAppPage() {
  const [data, setData] = useState<Data | null>(null);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState('');

  const load = () =>
    fetch('/api/admin/messages')
      .then((r) => r.json())
      .then((d) => d.success && setData(d.data));
  useEffect(() => {
    load();
  }, []);

  const runNow = async () => {
    setRunning(true);
    const d = await fetch('/api/admin/messages', { method: 'POST' }).then((r) => r.json());
    setRunning(false);
    if (d.success) {
      const r = d.data;
      setReport(
        `Sent: ${r.cartReminders} cart reminders, ${r.browseReminders} browse reminders, ${r.backInStock} back-in-stock, ${r.priceDrops} price drops, ${r.offerAnnouncements} offer announcements.`
      );
      load();
    }
  };

  return (
    <div className="min-h-screen bg-beige-50">
      <nav className="bg-white border-b border-beige-200 p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-burgundy-700 hover:text-burgundy-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <h1 className="font-serif text-2xl text-heading">WhatsApp</h1>
          </div>
          <AdminLogoutButton />
        </div>
      </nav>

      {!data ? (
        <p className="p-8">Loading…</p>
      ) : (
        <div className="container mx-auto p-4 md:p-8 max-w-5xl space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-4">
              <p className="text-sm text-burgundy-600">WhatsApp API</p>
              <p className={`font-semibold ${data.configured ? 'text-green-700' : 'text-red-700'}`}>
                {data.configured ? 'Connected' : 'Not configured'}
              </p>
            </div>
            <div className="bg-white rounded-lg p-4">
              <p className="text-sm text-burgundy-600">Registered customers</p>
              <p className="font-semibold text-heading text-xl">{data.customers}</p>
            </div>
            <div className="bg-white rounded-lg p-4">
              <p className="text-sm text-burgundy-600">Opted in to offers</p>
              <p className="font-semibold text-heading text-xl">{data.optedIn}</p>
            </div>
          </div>

          <div className="bg-white rounded-lg p-5">
            <h2 className="font-serif text-xl text-heading mb-3">Message templates</h2>
            <p className="text-sm text-burgundy-600 mb-4">
              Each message type needs a template approved by Meta and its name in the environment variable shown. See
              WHATSAPP_TEMPLATES.md for the exact wording to submit.
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              {data.templates.map((t) => (
                <div key={t.kind} className="flex items-center gap-2 text-sm">
                  {t.enabled ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <XCircle className="w-4 h-4 text-gray-400" />}
                  <span className="text-heading">{KIND_LABEL[t.kind] || t.kind}</span>
                  <code className="text-xs text-burgundy-500">{t.env}</code>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <h2 className="font-serif text-xl text-heading">Automatic follow-ups</h2>
              <button
                onClick={runNow}
                disabled={running}
                className="flex items-center gap-2 bg-heading text-white px-4 py-2 rounded-lg disabled:opacity-50"
              >
                <Play className="w-4 h-4" /> {running ? 'Running…' : 'Run follow-ups now'}
              </button>
            </div>
            <p className="text-sm text-burgundy-600">
              Runs automatically every hour. Abandoned carts (1h–3 days old), wishlist price drops (5%+),
              back-in-stock alerts, &ldquo;viewed twice but didn&apos;t buy&rdquo; reminders and offer announcements. Promotional
              messages go out only 9am–9pm, at most once a day per customer, and only to customers who opted in.
            </p>
            {report && <p className="mt-3 text-sm text-green-700">{report}</p>}
          </div>

          <div className="bg-white rounded-lg p-5 overflow-x-auto">
            <h2 className="font-serif text-xl text-heading mb-3">Recent messages</h2>
            {data.logs.length === 0 ? (
              <p className="text-sm text-burgundy-600">No messages yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-burgundy-600">
                    <th className="py-2">When</th>
                    <th>To</th>
                    <th>Type</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.logs.map((l) => (
                    <tr key={l._id} className="border-t border-beige-100">
                      <td className="py-2 whitespace-nowrap">{new Date(l.createdAt).toLocaleString('en-IN')}</td>
                      <td>+{l.phone}</td>
                      <td>{KIND_LABEL[l.kind] || l.kind}</td>
                      <td className={l.ok ? 'text-green-700' : 'text-red-700'} title={l.error}>
                        {l.ok ? 'Sent' : 'Failed'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
