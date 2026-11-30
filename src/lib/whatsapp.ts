import type { IOrder } from '@/models/Order';
import dbConnect from '@/lib/mongodb';
import MessageLog from '@/models/MessageLog';
import { siteUrl, normalizePhone } from '@/lib/site';

const GRAPH = 'https://graph.facebook.com/v19.0';

function creds() {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  return phoneNumberId && accessToken ? { phoneNumberId, accessToken } : null;
}

export function whatsappConfigured() {
  return creds() !== null;
}

async function log(phone: string, kind: string, ref: string | undefined, ok: boolean, error?: string) {
  try {
    await dbConnect();
    await MessageLog.create({ phone, kind, ref, ok, error: error?.slice(0, 500) });
  } catch (e) {
    console.error('MessageLog write failed', e);
  }
}

async function post(body: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  const c = creds();
  if (!c) return { ok: false, error: 'WhatsApp not configured' };
  const res = await fetch(`${GRAPH}/${c.phoneNumberId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${c.accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
  });
  if (res.ok) return { ok: true };
  return { ok: false, error: await res.text() };
}

// ---------------------------------------------------------------------------
// Customer message templates. Each must be created & approved in Meta Business
// Manager with exactly these body variables (see WHATSAPP_TEMPLATES.md).
// A template whose env var is empty is simply skipped.
// ---------------------------------------------------------------------------
export const TEMPLATES = {
  otp: 'WHATSAPP_TPL_OTP',
  order_confirmed: 'WHATSAPP_TPL_ORDER_CONFIRMED',
  order_shipped: 'WHATSAPP_TPL_ORDER_SHIPPED',
  order_delivered: 'WHATSAPP_TPL_ORDER_DELIVERED',
  cart_reminder: 'WHATSAPP_TPL_CART_REMINDER',
  browse_reminder: 'WHATSAPP_TPL_BROWSE_REMINDER',
  back_in_stock: 'WHATSAPP_TPL_BACK_IN_STOCK',
  price_drop: 'WHATSAPP_TPL_PRICE_DROP',
  offer: 'WHATSAPP_TPL_OFFER',
} as const;
export type TemplateKind = keyof typeof TEMPLATES;

export function templateEnabled(kind: TemplateKind) {
  return whatsappConfigured() && !!process.env[TEMPLATES[kind]];
}

export async function sendTemplate(
  kind: TemplateKind,
  to: string,
  params: (string | number)[],
  opts: { ref?: string; buttonParam?: string } = {}
): Promise<boolean> {
  const templateName = process.env[TEMPLATES[kind]];
  const phone = normalizePhone(to);
  if (!templateName || !phone || !whatsappConfigured()) return false;

  const components: Record<string, unknown>[] = [
    {
      type: 'body',
      // WhatsApp rejects empty parameters and newlines in them
      parameters: params.map((p) => ({ type: 'text', text: String(p || '-').replace(/\s*\n\s*/g, ' ').slice(0, 900) })),
    },
  ];
  if (opts.buttonParam) {
    components.push({
      type: 'button',
      sub_type: 'url',
      index: '0',
      parameters: [{ type: 'text', text: opts.buttonParam }],
    });
  }

  const result = await post({
    to: phone,
    type: 'template',
    template: { name: templateName, language: { code: process.env.WHATSAPP_TPL_LANG || 'en' }, components },
  });
  if (!result.ok) console.error(`WhatsApp ${kind} to ${phone} failed:`, result.error);
  await log(phone, kind, opts.ref, result.ok, result.error);
  return result.ok;
}

// Free-form text. Only delivered within 24h of the recipient's last message to us (used for agent replies).
export async function sendText(to: string, text: string, kind = 'agent_reply'): Promise<boolean> {
  const phone = normalizePhone(to) || to;
  const result = await post({ to: phone, type: 'text', text: { body: text.slice(0, 4000), preview_url: true } });
  if (!result.ok) console.error('WhatsApp text failed:', result.error);
  await log(phone, kind, undefined, result.ok, result.error);
  return result.ok;
}

// Downloads an image a user sent us (webhook gives a media id).
export async function downloadMedia(mediaId: string): Promise<Buffer> {
  const c = creds();
  if (!c) throw new Error('WhatsApp not configured');
  const meta = await fetch(`${GRAPH}/${mediaId}`, { headers: { Authorization: `Bearer ${c.accessToken}` } });
  if (!meta.ok) throw new Error(`Media lookup failed: ${await meta.text()}`);
  const { url } = await meta.json();
  const file = await fetch(url, { headers: { Authorization: `Bearer ${c.accessToken}` } });
  if (!file.ok) throw new Error(`Media download failed: ${file.status}`);
  return Buffer.from(await file.arrayBuffer());
}

// ---------------------------------------------------------------------------
// Order notifications
// ---------------------------------------------------------------------------
export async function sendOrderWhatsAppAlert(order: IOrder): Promise<void> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const adminNumber = process.env.WHATSAPP_ADMIN_NUMBER;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME;

  if (!whatsappConfigured() || !accessToken || !adminNumber || !templateName) {
    console.warn('WhatsApp Cloud API not configured; skipping order alert.');
    return;
  }

  const paymentStatusLabel =
    order.paymentStatus === 'paid' ? 'Paid' : order.paymentStatus === 'failed' ? 'Failed' : 'Pending';

  const result = await post({
    to: adminNumber,
    type: 'template',
    template: {
      name: templateName,
      language: { code: 'en' },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: order.orderNumber },
            { type: 'text', text: order.customerName },
            { type: 'text', text: `₹${order.totalAmount}` },
            { type: 'text', text: `${order.paymentMethod.toUpperCase()} - ${paymentStatusLabel}` },
          ],
        },
      ],
    },
  });
  if (!result.ok) console.error('WhatsApp order alert failed:', result.error);
}

function trackLink(order: IOrder) {
  return `${siteUrl()}/track-order?order=${encodeURIComponent(order.orderNumber)}`;
}

function firstName(name?: string) {
  return (name || '').trim().split(/\s+/)[0] || 'there';
}

// Sends the customer the right update for the order's current status (transactional, no opt-in needed
// beyond giving their number at checkout, but respects an explicit opt-out on the order).
export async function notifyCustomerOrderStatus(order: IOrder): Promise<void> {
  if (order.whatsappOptIn === false) return;
  const name = firstName(order.customerName);
  switch (order.status) {
    case 'confirmed':
    case 'pending':
      await sendTemplate('order_confirmed', order.customerPhone, [name, order.orderNumber, `₹${order.totalAmount}`, trackLink(order)], { ref: order.orderNumber });
      break;
    case 'shipped':
      await sendTemplate(
        'order_shipped',
        order.customerPhone,
        [name, order.orderNumber, order.courierName || 'our courier partner', order.trackingNumber || '-', order.trackingUrl || trackLink(order)],
        { ref: order.orderNumber }
      );
      break;
    case 'delivered': {
      const first = order.products?.[0];
      const reviewLink = first ? `${siteUrl()}/product/${first.productId}#reviews` : siteUrl();
      await sendTemplate('order_delivered', order.customerPhone, [name, order.orderNumber, reviewLink], { ref: order.orderNumber });
      break;
    }
  }
}
