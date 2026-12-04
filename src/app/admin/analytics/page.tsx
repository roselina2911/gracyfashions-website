'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Copy, Check } from 'lucide-react';
import AdminLogoutButton from '@/components/AdminLogoutButton';

type Period = {
  visitors: number;
  productViewers: number;
  addToCartVisitors: number;
  checkoutVisitors: number;
  orders: number;
  revenue: number;
  avgOrderValue: number;
  addToCartRate: number | null;
  checkoutCompletionRate: number | null;
  conversionRate: number | null;
  paymentsOpened: number;
  paymentSuccessRate: number | null;
  buyers: number;
  repeatBuyers: number;
  repeatPurchaseRate: number | null;
};

interface Data {
  days: number;
  current: Period;
  previous: Period;
  sources: { source: string; visitors: number; orders: number; revenue: number }[];
  campaigns: { campaign: string; source: string; orders: number; revenue: number }[];
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const pctText = (n: number | null) => (n === null ? '–' : `${n}%`);

function Change({ now, before, isPct }: { now: number | null; before: number | null; isPct?: boolean }) {
  if (now === null || before === null) return null;
  const diff = isPct ? Math.round((now - before) * 10) / 10 : before === 0 ? null : Math.round(((now - before) / before) * 100);
  if (diff === null || diff === 0) return <span className="text-xs text-burgundy-400">no change</span>;
  const up = diff > 0;
  return (
    <span className={`text-xs ${up ? 'text-green-700' : 'text-red-700'}`}>
      {up ? '▲' : '▼'} {Math.abs(diff)}
      {isPct ? ' pts' : '%'} vs previous
    </span>
  );
}

const SOURCES = [
  { label: 'Instagram bio link', source: 'instagram', medium: 'social', campaign: 'bio' },
  { label: 'Instagram Reel / post', source: 'instagram', medium: 'social', campaign: 'reel' },
  { label: 'Instagram story', source: 'instagram', medium: 'social', campaign: 'story' },
  { label: 'Pinterest pin', source: 'pinterest', medium: 'social', campaign: 'pin' },
  { label: 'WhatsApp broadcast', source: 'whatsapp', medium: 'broadcast', campaign: 'offer' },
  { label: 'Facebook post', source: 'facebook', medium: 'social', campaign: 'post' },
  { label: 'Meta ad', source: 'facebook', medium: 'paid', campaign: 'ad' },
];

function LinkBuilder() {
  const [page, setPage] = useState('');
  const [preset, setPreset] = useState(0);
  const [campaign, setCampaign] = useState(SOURCES[0].campaign);
  const [content, setContent] = useState('');
  const [copied, setCopied] = useState(false);

  const url = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    let base = page.trim() || origin + '/';
    if (!/^https?:\/\//.test(base)) base = origin + (base.startsWith('/') ? base : `/${base}`);
    try {
      const u = new URL(base);
      const s = SOURCES[preset];
      u.searchParams.set('utm_source', s.source);
      u.searchParams.set('utm_medium', s.medium);
      if (campaign.trim()) u.searchParams.set('utm_campaign', campaign.trim().toLowerCase().replace(/\s+/g, '-'));
      if (content.trim()) u.searchParams.set('utm_content', content.trim().toLowerCase().replace(/\s+/g, '-'));
      return u.toString();
    } catch {
      return '';
    }
  }, [page, preset, campaign, content]);

  return (
    <div className="bg-white rounded-lg p-6 space-y-4">
      <div>
        <h2 className="font-serif text-xl text-heading">Tracked link maker (UTM)</h2>
        <p className="text-sm text-burgundy-600">
          Use these links everywhere you post, so the table above shows which posts bring sales.
        </p>
      </div>
      <div className="grid md:grid-cols-2 gap-4 text-sm">
        <label className="space-y-1">
          <span className="text-burgundy-700">Page (paste a product link, or leave empty for the homepage)</span>
          <input value={page} onChange={(e) => setPage(e.target.value)} placeholder="https://…/product/…" className="w-full border border-beige-300 rounded-lg px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="text-burgundy-700">Where you will post it</span>
          <select
            value={preset}
            onChange={(e) => {
              setPreset(Number(e.target.value));
              setCampaign(SOURCES[Number(e.target.value)].campaign);
            }}
            className="w-full border border-beige-300 rounded-lg px-3 py-2"
          >
            {SOURCES.map((s, i) => (
              <option key={s.label} value={i}>{s.label}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-burgundy-700">Campaign name (e.g. diwali-sale, new-linen)</span>
          <input value={campaign} onChange={(e) => setCampaign(e.target.value)} className="w-full border border-beige-300 rounded-lg px-3 py-2" />
        </label>
        <label className="space-y-1">
          <span className="text-burgundy-700">Post name (optional, e.g. reel-12-dec)</span>
          <input value={content} onChange={(e) => setContent(e.target.value)} className="w-full border border-beige-300 rounded-lg px-3 py-2" />
        </label>
      </div>
      {url && (
        <div className="flex gap-2 items-center">
          <code className="flex-1 text-xs bg-beige-50 border border-beige-200 rounded-lg p-3 break-all">{url}</code>
          <button
            onClick={() => {
              navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="flex items-center gap-1 bg-heading text-white px-4 py-2 rounded-lg text-sm"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null);
    setError('');
    fetch(`/api/admin/analytics?days=${days}`)
      .then((r) => r.json())
      .then((d) => (d.success ? setData(d.data) : setError(d.error || 'Could not load analytics')))
      .catch(() => setError('Could not load analytics'));
  }, [days]);

  const cards = data
    ? [
        { label: 'Visitors', value: String(data.current.visitors), now: data.current.visitors, before: data.previous.visitors },
        { label: 'Add-to-cart rate', value: pctText(data.current.addToCartRate), now: data.current.addToCartRate, before: data.previous.addToCartRate, isPct: true, hint: 'visitors who added a saree to cart' },
        { label: 'Checkout completion', value: pctText(data.current.checkoutCompletionRate), now: data.current.checkoutCompletionRate, before: data.previous.checkoutCompletionRate, isPct: true, hint: 'paid orders ÷ visitors who started checkout' },
        { label: 'Payment success rate', value: pctText(data.current.paymentSuccessRate), now: data.current.paymentSuccessRate, before: data.previous.paymentSuccessRate, isPct: true, hint: `paid ÷ Razorpay windows opened (${data.current.paymentsOpened})` },
        { label: 'Repeat-purchase rate', value: pctText(data.current.repeatPurchaseRate), now: data.current.repeatPurchaseRate, before: data.previous.repeatPurchaseRate, isPct: true, hint: `${data.current.repeatBuyers} of ${data.current.buyers} buyers had bought before` },
        { label: 'Orders', value: String(data.current.orders), now: data.current.orders, before: data.previous.orders },
        { label: 'Revenue', value: inr(data.current.revenue), now: data.current.revenue, before: data.previous.revenue },
        { label: 'Average order', value: inr(data.current.avgOrderValue), now: data.current.avgOrderValue, before: data.previous.avgOrderValue },
        { label: 'Visitor → order', value: pctText(data.current.conversionRate), now: data.current.conversionRate, before: data.previous.conversionRate, isPct: true },
      ]
    : [];

  return (
    <div className="min-h-screen bg-beige-50">
      <nav className="bg-white border-b border-beige-200 p-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-burgundy-700 hover:text-burgundy-900">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <h1 className="font-serif text-2xl text-heading">Analytics</h1>
          </div>
          <AdminLogoutButton />
        </div>
      </nav>

      <div className="container mx-auto p-4 md:p-8 max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-4 py-2 rounded-full text-sm ${days === d ? 'bg-heading text-white' : 'bg-white text-burgundy-700 border border-beige-300'}`}
            >
              Last {d} days
            </button>
          ))}
          <span className="text-xs text-burgundy-500 ml-2">Compared with the {days} days before. Admin visits are not counted.</span>
        </div>

        {error && <p className="text-red-700">{error}</p>}
        {!data && !error && <p>Loading…</p>}

        {data && (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {cards.map((c) => (
                <div key={c.label} className="bg-white rounded-lg p-4">
                  <p className="text-sm text-burgundy-600">{c.label}</p>
                  <p className="text-2xl font-semibold text-heading">{c.value}</p>
                  <Change now={c.now} before={c.before} isPct={c.isPct} />
                  {c.hint && <p className="text-xs text-burgundy-400 mt-1">{c.hint}</p>}
                </div>
              ))}
            </div>

            <div className="bg-white rounded-lg p-6">
              <h2 className="font-serif text-xl text-heading mb-1">Funnel</h2>
              <p className="text-sm text-burgundy-600 mb-4">Unique visitors at each step.</p>
              {[
                ['Visited', data.current.visitors],
                ['Viewed a saree', data.current.productViewers],
                ['Added to cart', data.current.addToCartVisitors],
                ['Started checkout', data.current.checkoutVisitors],
                ['Paid', data.current.orders],
              ].map(([label, n]) => (
                <div key={label as string} className="flex items-center gap-3 mb-2 text-sm">
                  <span className="w-36 text-burgundy-700">{label}</span>
                  <div className="flex-1 bg-beige-100 rounded-full h-4 overflow-hidden">
                    <div
                      className="bg-softgold-500 h-4"
                      style={{ width: `${data.current.visitors ? Math.max(2, ((n as number) / data.current.visitors) * 100) : 0}%` }}
                    />
                  </div>
                  <span className="w-12 text-right font-medium">{n}</span>
                </div>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg p-6 overflow-x-auto">
                <h2 className="font-serif text-xl text-heading mb-4">Where sales come from</h2>
                <table className="w-full text-sm">
                  <thead className="text-left text-burgundy-600">
                    <tr><th className="pb-2">Source</th><th className="pb-2 text-right">Visitors</th><th className="pb-2 text-right">Orders</th><th className="pb-2 text-right">Revenue</th></tr>
                  </thead>
                  <tbody>
                    {data.sources.length === 0 && (
                      <tr><td colSpan={4} className="py-3 text-burgundy-500">No visits recorded yet.</td></tr>
                    )}
                    {data.sources.map((s) => (
                      <tr key={s.source} className="border-t border-beige-100">
                        <td className="py-2">{s.source}</td>
                        <td className="py-2 text-right">{s.visitors}</td>
                        <td className="py-2 text-right">{s.orders}</td>
                        <td className="py-2 text-right">{inr(s.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-white rounded-lg p-6 overflow-x-auto">
                <h2 className="font-serif text-xl text-heading mb-4">Campaigns that sold</h2>
                <table className="w-full text-sm">
                  <thead className="text-left text-burgundy-600">
                    <tr><th className="pb-2">Campaign</th><th className="pb-2">Source</th><th className="pb-2 text-right">Orders</th><th className="pb-2 text-right">Revenue</th></tr>
                  </thead>
                  <tbody>
                    {data.campaigns.length === 0 && (
                      <tr><td colSpan={4} className="py-3 text-burgundy-500">No orders from tracked links yet.</td></tr>
                    )}
                    {data.campaigns.map((c) => (
                      <tr key={`${c.source}|${c.campaign}`} className="border-t border-beige-100">
                        <td className="py-2">{c.campaign}</td>
                        <td className="py-2">{c.source}</td>
                        <td className="py-2 text-right">{c.orders}</td>
                        <td className="py-2 text-right">{inr(c.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        <LinkBuilder />
      </div>
    </div>
  );
}
