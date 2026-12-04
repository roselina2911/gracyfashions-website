import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Event from '@/models/Event';
import Order from '@/models/Order';
import PendingCheckout from '@/models/PendingCheckout';

export const dynamic = 'force-dynamic';

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
const last10 = (p: string) => String(p || '').replace(/\D/g, '').slice(-10);

async function funnel(from: Date, to: Date) {
  const range = { $gte: from, $lt: to };
  const byType = await Event.aggregate([
    { $match: { at: range } },
    { $group: { _id: { type: '$type', vid: '$vid' } } },
    { $group: { _id: '$_id.type', visitors: { $sum: 1 } } },
  ]);
  const visitorsAgg = await Event.aggregate([{ $match: { at: range } }, { $group: { _id: '$vid' } }, { $count: 'n' }]);
  const t = (k: string) => byType.find((x) => x._id === k)?.visitors || 0;
  const visitors = visitorsAgg[0]?.n || 0;

  const paidOrders = await Order.find(
    { createdAt: range, paymentStatus: 'paid', status: { $ne: 'cancelled' } },
    { totalAmount: 1, customerPhone: 1, createdAt: 1, attribution: 1 }
  ).lean<any[]>();
  const revenue = paidOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);

  const opened = await PendingCheckout.countDocuments({ createdAt: range });
  const openedPaid = await PendingCheckout.countDocuments({ createdAt: range, orderId: { $exists: true } });

  // Repeat purchase: buyers in this period who had also bought before their order in this period
  const phones = [...new Set(paidOrders.map((o) => last10(o.customerPhone)).filter(Boolean))];
  let repeatBuyers = 0;
  for (const ph of phones) {
    const firstHere = paidOrders.filter((o) => last10(o.customerPhone) === ph).sort((a, b) => +a.createdAt - +b.createdAt)[0];
    const earlier = await Order.exists({
      customerPhone: { $regex: `${ph}$` },
      paymentStatus: 'paid',
      createdAt: { $lt: firstHere.createdAt },
    });
    if (earlier) repeatBuyers++;
  }

  return {
    visitors,
    productViewers: t('view_item'),
    addToCartVisitors: t('add_to_cart'),
    checkoutVisitors: t('begin_checkout'),
    orders: paidOrders.length,
    revenue,
    avgOrderValue: paidOrders.length ? Math.round(revenue / paidOrders.length) : 0,
    addToCartRate: pct(t('add_to_cart'), visitors),
    checkoutCompletionRate: pct(paidOrders.length, t('begin_checkout')),
    conversionRate: pct(paidOrders.length, visitors),
    paymentsOpened: opened,
    paymentSuccessRate: pct(openedPaid, opened),
    buyers: phones.length,
    repeatBuyers,
    repeatPurchaseRate: pct(repeatBuyers, phones.length),
    paidOrders,
  };
}

async function sources(from: Date, to: Date, paidOrders: any[]) {
  const visits = await Event.aggregate([
    { $match: { at: { $gte: from, $lt: to } } },
    { $group: { _id: { s: { $ifNull: ['$utmSource', 'direct'] }, vid: '$vid' } } },
    { $group: { _id: '$_id.s', visitors: { $sum: 1 } } },
  ]);
  const map = new Map<string, { source: string; visitors: number; orders: number; revenue: number }>();
  for (const v of visits) map.set(v._id, { source: v._id, visitors: v.visitors, orders: 0, revenue: 0 });
  for (const o of paidOrders) {
    const s = o.attribution?.utmSource || 'direct';
    const row = map.get(s) || { source: s, visitors: 0, orders: 0, revenue: 0 };
    row.orders++;
    row.revenue += o.totalAmount || 0;
    map.set(s, row);
  }
  const campaigns = new Map<string, { campaign: string; source: string; orders: number; revenue: number }>();
  for (const o of paidOrders) {
    if (!o.attribution?.utmCampaign) continue;
    const key = `${o.attribution.utmSource}|${o.attribution.utmCampaign}`;
    const row = campaigns.get(key) || { campaign: o.attribution.utmCampaign, source: o.attribution.utmSource || '', orders: 0, revenue: 0 };
    row.orders++;
    row.revenue += o.totalAmount || 0;
    campaigns.set(key, row);
  }
  return {
    sources: [...map.values()].sort((a, b) => b.revenue - a.revenue || b.visitors - a.visitors),
    campaigns: [...campaigns.values()].sort((a, b) => b.revenue - a.revenue),
  };
}

// Weekly numbers for Admin → Analytics: this period vs the one before.
export async function GET(request: NextRequest) {
  const days = Math.min(Math.max(Number(request.nextUrl.searchParams.get('days')) || 7, 1), 90);
  await dbConnect();
  const now = new Date();
  const from = new Date(now.getTime() - days * 86400_000);
  const prevFrom = new Date(from.getTime() - days * 86400_000);

  const current = await funnel(from, now);
  const previous = await funnel(prevFrom, from);
  const bySource = await sources(from, now, current.paidOrders);

  const strip = ({ paidOrders, ...rest }: any) => (void paidOrders, rest);
  return NextResponse.json({ success: true, data: { days, current: strip(current), previous: strip(previous), ...bySource } });
}
