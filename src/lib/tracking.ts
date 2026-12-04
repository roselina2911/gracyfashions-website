'use client';

// One place for all shop tracking. Each event goes to:
//  - our own database (for the weekly numbers in Admin → Analytics), batched to save requests
//  - Google Analytics 4, Meta Pixel and Pinterest Tag, if their IDs are set
// Meta also receives the same events from the server (Conversions API) with the same event id,
// so Meta counts each one once even when the browser blocks the Pixel.

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    fbq?: (...args: any[]) => void;
    pintrk?: (...args: any[]) => void;
  }
}

export type ShopEvent = 'session_start' | 'view_item' | 'add_to_cart' | 'begin_checkout' | 'add_payment_info' | 'purchase';

export interface TrackItem {
  id: string;
  name: string;
  category?: string;
  price: number;
  quantity?: number;
}

export interface Attribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  referrer?: string;
  landingPage?: string;
  at?: number;
}

const ATTR_KEY = 'gf_attr';
const VID_KEY = 'gf_vid';
const SESSION_KEY = 'gf_session';
const ATTR_DAYS = 30;

function rid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function visitorId(): string {
  if (typeof window === 'undefined') return '';
  let v = localStorage.getItem(VID_KEY);
  if (!v) {
    v = rid();
    localStorage.setItem(VID_KEY, v);
  }
  return v;
}

// Last-click attribution: a visit with UTM tags (or from another website) replaces the
// previous source; a direct visit keeps the earlier source for 30 days.
export function captureAttribution() {
  if (typeof window === 'undefined') return;
  const q = new URLSearchParams(window.location.search);
  const ref = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : '';
  const fromUtm = q.get('utm_source');
  if (!fromUtm && !ref) return;
  let refHost = '';
  try {
    refHost = ref ? new URL(ref).hostname.replace(/^www\./, '') : '';
  } catch {}
  const attr: Attribution = {
    utmSource: (fromUtm || refHost || '').toLowerCase().slice(0, 60) || undefined,
    utmMedium: (q.get('utm_medium') || (fromUtm ? '' : 'referral')).toLowerCase().slice(0, 60) || undefined,
    utmCampaign: q.get('utm_campaign')?.slice(0, 80) || undefined,
    utmContent: q.get('utm_content')?.slice(0, 80) || undefined,
    referrer: ref.slice(0, 200) || undefined,
    landingPage: window.location.pathname.slice(0, 200),
    at: Date.now(),
  };
  localStorage.setItem(ATTR_KEY, JSON.stringify(attr));
}

export function getAttribution(): Attribution {
  if (typeof window === 'undefined') return {};
  try {
    const a = JSON.parse(localStorage.getItem(ATTR_KEY) || '{}') as Attribution;
    if (a.at && Date.now() - a.at > ATTR_DAYS * 86400_000) return {};
    return a;
  } catch {
    return {};
  }
}

// ---- batching to /api/events ----
let queue: any[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function flush() {
  if (!queue.length) return;
  const body = JSON.stringify({ vid: visitorId(), attribution: getAttribution(), events: queue });
  queue = [];
  if (timer) clearTimeout(timer);
  timer = null;
  if (navigator.sendBeacon) navigator.sendBeacon('/api/events', new Blob([body], { type: 'application/json' }));
  else fetch('/api/events', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
}

function enqueue(e: any, urgent: boolean) {
  queue.push(e);
  if (urgent) return flush();
  if (!timer) timer = setTimeout(flush, 8000);
}

export function startSession() {
  if (typeof window === 'undefined') return;
  const last = Number(sessionStorage.getItem(SESSION_KEY) || 0);
  if (!last) enqueue({ type: 'session_start', id: rid(), path: window.location.pathname }, false);
  sessionStorage.setItem(SESSION_KEY, String(Date.now()));
}

const META_NAMES: Record<ShopEvent, string | null> = {
  session_start: null,
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  add_payment_info: 'AddPaymentInfo',
  purchase: 'Purchase',
};
const PIN_NAMES: Partial<Record<ShopEvent, string>> = {
  view_item: 'pagevisit',
  add_to_cart: 'addtocart',
  begin_checkout: 'checkout_start',
  purchase: 'checkout',
};

export function track(
  type: Exclude<ShopEvent, 'session_start'>,
  data: { items: TrackItem[]; value?: number; orderNumber?: string }
) {
  if (typeof window === 'undefined') return;
  const value = data.value ?? data.items.reduce((s, i) => s + i.price * (i.quantity || 1), 0);
  // purchase uses the order number as event id so the server copy is de-duplicated by Meta
  const eventId = type === 'purchase' && data.orderNumber ? data.orderNumber : rid();

  try {
    window.gtag?.('event', type, {
      currency: 'INR',
      value,
      ...(data.orderNumber ? { transaction_id: data.orderNumber } : {}),
      items: data.items.map((i) => ({
        item_id: i.id,
        item_name: i.name,
        item_category: i.category,
        price: i.price,
        quantity: i.quantity || 1,
      })),
    });
  } catch {}

  const meta = META_NAMES[type];
  try {
    if (meta && type !== 'purchase') {
      window.fbq?.('track', meta, {
        currency: 'INR',
        value,
        content_type: 'product',
        content_ids: data.items.map((i) => i.id),
        num_items: data.items.reduce((s, i) => s + (i.quantity || 1), 0),
      }, { eventID: eventId });
    } else if (type === 'purchase') {
      window.fbq?.('track', 'Purchase', {
        currency: 'INR',
        value,
        content_type: 'product',
        content_ids: data.items.map((i) => i.id),
      }, { eventID: eventId });
    }
  } catch {}

  const pin = PIN_NAMES[type];
  try {
    if (pin) {
      window.pintrk?.('track', pin, {
        value,
        currency: 'INR',
        order_quantity: data.items.reduce((s, i) => s + (i.quantity || 1), 0),
        ...(data.orderNumber ? { order_id: data.orderNumber } : {}),
        line_items: data.items.map((i) => ({ product_id: i.id, product_name: i.name, product_price: i.price, product_quantity: i.quantity || 1 })),
        event_id: eventId,
      });
    }
  } catch {}

  // The server records purchases itself (from the paid order), so only funnel steps are sent here.
  if (type !== 'purchase') {
    enqueue(
      {
        type,
        id: eventId,
        path: window.location.pathname,
        productId: data.items[0]?.id,
        value,
        items: data.items.slice(0, 10).map((i) => ({ id: i.id, price: i.price, quantity: i.quantity || 1 })),
      },
      type === 'begin_checkout' || type === 'add_payment_info'
    );
  }
}
