import crypto from 'crypto';

// Meta Conversions API: sends shop events from the server, so they still count when the
// browser blocks the Pixel (iOS, ad blockers). Uses the same event id as the Pixel so Meta
// de-duplicates them. Needs NEXT_PUBLIC_META_PIXEL_ID and META_CAPI_TOKEN.

const sha = (v?: string) => (v ? crypto.createHash('sha256').update(v.trim().toLowerCase()).digest('hex') : undefined);

export function capiEnabled() {
  return Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID && process.env.META_CAPI_TOKEN);
}

export interface CapiUser {
  email?: string;
  phone?: string; // any format; digits are used with country code
  name?: string;
  city?: string;
  state?: string;
  pincode?: string;
  externalId?: string;
  fbp?: string;
  fbc?: string;
  ip?: string;
  userAgent?: string;
}

export interface CapiEvent {
  name: string; // Purchase, AddToCart, ...
  eventId: string;
  sourceUrl?: string;
  time?: Date;
  value?: number;
  contentIds?: string[];
  numItems?: number;
  orderId?: string;
  user: CapiUser;
}

function phoneDigits(p?: string) {
  const d = (p || '').replace(/\D/g, '');
  if (!d) return undefined;
  return d.length === 10 ? `91${d}` : d;
}

export async function sendCapiEvents(events: CapiEvent[]) {
  if (!capiEnabled() || events.length === 0) return;
  const pixel = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const data = events.map((e) => {
    const [fn, ...ln] = (e.user.name || '').trim().split(/\s+/);
    return {
      event_name: e.name,
      event_time: Math.floor((e.time || new Date()).getTime() / 1000),
      event_id: e.eventId,
      action_source: 'website',
      event_source_url: e.sourceUrl,
      user_data: {
        em: e.user.email ? [sha(e.user.email)] : undefined,
        ph: phoneDigits(e.user.phone) ? [sha(phoneDigits(e.user.phone))] : undefined,
        fn: fn ? [sha(fn)] : undefined,
        ln: ln.length ? [sha(ln.join(' '))] : undefined,
        ct: e.user.city ? [sha(e.user.city.replace(/\s+/g, ''))] : undefined,
        st: e.user.state ? [sha(e.user.state.replace(/\s+/g, ''))] : undefined,
        zp: e.user.pincode ? [sha(e.user.pincode)] : undefined,
        country: [sha('in')],
        external_id: e.user.externalId ? [sha(e.user.externalId)] : undefined,
        fbp: e.user.fbp,
        fbc: e.user.fbc,
        client_ip_address: e.user.ip,
        client_user_agent: e.user.userAgent,
      },
      custom_data:
        e.value !== undefined
          ? {
              currency: 'INR',
              value: e.value,
              content_type: 'product',
              content_ids: e.contentIds,
              num_items: e.numItems,
              order_id: e.orderId,
            }
          : undefined,
    };
  });

  try {
    const body: Record<string, unknown> = { data };
    if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${pixel}/events?access_token=${encodeURIComponent(process.env.META_CAPI_TOKEN!)}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) console.error('Meta CAPI error:', res.status, await res.text().catch(() => ''));
  } catch (error) {
    console.error('Meta CAPI request failed:', error);
  }
}

// Pull Meta's browser ids and the visitor's IP / user agent from an incoming request.
export function capiContext(headers: Headers, cookies: { get(name: string): { value: string } | undefined }) {
  const ip = (headers.get('x-nf-client-connection-ip') || headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return {
    fbp: cookies.get('_fbp')?.value,
    fbc: cookies.get('_fbc')?.value,
    ip: ip || undefined,
    userAgent: headers.get('user-agent') || undefined,
  };
}
