import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Event from '@/models/Event';
import { getCustomerSession } from '@/lib/customerAuth';
import Customer from '@/models/Customer';
import { capiContext, capiEnabled, sendCapiEvents, type CapiEvent } from '@/lib/metaCapi';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

const ALLOWED = new Set(['session_start', 'view_item', 'add_to_cart', 'begin_checkout', 'add_payment_info']);
const META_NAME: Record<string, string> = {
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  add_payment_info: 'AddPaymentInfo',
};
const clip = (v: unknown, n: number) => (typeof v === 'string' && v ? v.slice(0, n) : undefined);

// Receives batched shop events from the browser (src/lib/tracking.ts).
export async function POST(request: NextRequest) {
  let body: any;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const vid = clip(body?.vid, 40);
  const events: any[] = Array.isArray(body?.events) ? body.events.slice(0, 30) : [];
  if (!vid || events.length === 0) return NextResponse.json({ ok: true });

  const a = body.attribution || {};
  const now = new Date();
  const docs = events
    .filter((e) => ALLOWED.has(e?.type))
    .map((e) => ({
      vid,
      type: e.type,
      productId: clip(e.productId, 40),
      value: typeof e.value === 'number' && e.value >= 0 && e.value < 10_000_000 ? e.value : undefined,
      utmSource: clip(a.utmSource, 60),
      utmMedium: clip(a.utmMedium, 60),
      utmCampaign: clip(a.utmCampaign, 80),
      path: clip(e.path, 200),
      at: now,
    }));
  if (docs.length === 0) return NextResponse.json({ ok: true });

  try {
    await dbConnect();
    await Event.insertMany(docs, { ordered: false });

    if (capiEnabled()) {
      const ctx = capiContext(request.headers, request.cookies);
      const session = await getCustomerSession();
      const customer: any = session ? await Customer.findById(session.customerId).lean() : null;
      const capi: CapiEvent[] = events
        .filter((e) => META_NAME[e?.type] && typeof e.id === 'string')
        .map((e) => ({
          name: META_NAME[e.type],
          eventId: e.id.slice(0, 60),
          sourceUrl: `${siteUrl()}${clip(e.path, 200) || ''}`,
          value: typeof e.value === 'number' ? e.value : undefined,
          contentIds: Array.isArray(e.items) ? e.items.map((i: any) => String(i?.id || '')).filter(Boolean).slice(0, 10) : undefined,
          user: {
            ...ctx,
            externalId: vid,
            phone: customer?.phone,
            email: customer?.email,
            name: customer?.name,
          },
        }));
      await sendCapiEvents(capi);
    }
  } catch (error) {
    console.error('Event logging failed:', error);
  }
  return NextResponse.json({ ok: true });
}
