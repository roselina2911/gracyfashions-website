import Razorpay from 'razorpay';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import Customer from '@/models/Customer';
import PendingCheckout from '@/models/PendingCheckout';
import { quoteCart, type QuoteItemInput } from '@/lib/pricing';
import { sendOrderConfirmationEmail } from '@/lib/email';
import { sendOrderWhatsAppAlert, notifyCustomerOrderStatus } from '@/lib/whatsapp';
import { sendCapiEvents } from '@/lib/metaCapi';
import { siteUrl } from '@/lib/site';

export function razorpayClient() {
  return new Razorpay({
    key_id: (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID)!, // public key id; either name works
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });
}

export interface CheckoutCustomer {
  name: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export class CheckoutError extends Error {}

function cleanCustomer(c: any): CheckoutCustomer {
  const s = (v: unknown) => String(v ?? '').trim();
  const out = {
    name: s(c?.name),
    phone: s(c?.phone),
    email: s(c?.email) || undefined,
    address: s(c?.address),
    city: s(c?.city),
    state: s(c?.state),
    pincode: s(c?.pincode),
  };
  if (!out.name || !out.phone || !out.address || !out.city || !out.state || !out.pincode) {
    throw new CheckoutError('Please fill in your name, mobile number and full delivery address.');
  }
  return out;
}

// Step 1 (payment window opens): price the cart on the server, create the Razorpay order
// and remember everything needed to create our order later.
export async function startCheckout(input: {
  items: QuoteItemInput[];
  couponCode?: string;
  customer: unknown;
  whatsappOptIn?: boolean;
  customerId?: string;
  receipt?: string;
  attribution?: any;
  visitorId?: string;
  tracking?: { fbp?: string; fbc?: string; ip?: string; userAgent?: string };
}) {
  const customer = cleanCustomer(input.customer);
  if (!Array.isArray(input.items) || input.items.length === 0) throw new CheckoutError('Cart is empty');

  await dbConnect();
  const quote = await quoteCart(input.items, input.couponCode);
  if (quote.errors.length) throw new CheckoutError(quote.errors.join(' '));
  if (quote.lines.length === 0 || quote.total <= 0) throw new CheckoutError('Invalid amount');

  const amountPaise = Math.round(quote.total * 100);
  const rzpOrder: any = await razorpayClient().orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: (input.receipt || `gf_${Date.now()}`).slice(0, 40),
  });

  await PendingCheckout.create({
    razorpayOrderId: rzpOrder.id,
    amountPaise,
    customerId: input.customerId,
    customerName: customer.name,
    customerPhone: customer.phone,
    customerEmail: customer.email,
    shippingAddress: { address: customer.address, city: customer.city, state: customer.state, pincode: customer.pincode },
    whatsappOptIn: input.whatsappOptIn !== false,
    lines: quote.lines.map((l) => ({
      productId: l.productId,
      productCode: l.productCode,
      productName: l.productName,
      category: l.category,
      selectedColor: l.selectedColor,
      quantity: l.quantity,
      price: l.price,
      subtotal: l.subtotal,
    })),
    totalAmount: quote.total,
    couponCode: quote.couponCode,
    discountAmount: quote.discountAmount,
    attribution: cleanAttribution(input.attribution),
    visitorId: typeof input.visitorId === 'string' ? input.visitorId.slice(0, 40) : undefined,
    tracking: input.tracking,
  });

  return { id: rzpOrder.id as string, amount: amountPaise, currency: 'INR', total: quote.total };
}

function cleanAttribution(a: any) {
  if (!a || typeof a !== 'object') return undefined;
  const s = (v: unknown, n: number) => (typeof v === 'string' && v ? v.slice(0, n) : undefined);
  return {
    utmSource: s(a.utmSource, 60),
    utmMedium: s(a.utmMedium, 60),
    utmCampaign: s(a.utmCampaign, 80),
    utmContent: s(a.utmContent, 80),
    referrer: s(a.referrer, 200),
    landingPage: s(a.landingPage, 200),
  };
}

// Checks with Razorpay that this payment belongs to this order and was paid in full.
async function paymentIsValid(paymentId: string, razorpayOrderId: string, amountPaise: number) {
  try {
    const p: any = await razorpayClient().payments.fetch(paymentId);
    return (
      p.order_id === razorpayOrderId &&
      (p.status === 'captured' || p.status === 'authorized') &&
      Number(p.amount) === amountPaise
    );
  } catch (error) {
    console.error('Razorpay payment lookup failed:', error);
    return false;
  }
}

function newOrderNumber() {
  const d = new Date(Date.now() + 5.5 * 3600_000); // IST
  const p = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
  return `GF${stamp}${Math.floor(Math.random() * 90 + 10)}`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Step 2 (payment done): create the order exactly once. Safe to call from both the browser
// and the Razorpay webhook, in any order and any number of times.
export async function finalizeCheckout(razorpayOrderId: string, paymentId: string, source: 'browser' | 'webhook') {
  await dbConnect();
  const pending = await PendingCheckout.findOne({ razorpayOrderId });
  if (!pending) return { status: 'unknown' as const };
  if (pending.orderId) return { status: 'exists' as const, order: await Order.findById(pending.orderId) };

  // Claim it; if someone else is already creating the order, wait for theirs.
  const claimed = await PendingCheckout.findOneAndUpdate(
    // a claim older than 60s belongs to a run that died (function timeout) and can be taken over
    { _id: pending._id, orderId: { $exists: false }, $or: [{ claimedAt: null }, { claimedAt: { $lt: new Date(Date.now() - 60_000) } }] },
    { claimedAt: new Date() },
    { new: true }
  );
  if (!claimed) {
    for (let i = 0; i < 12; i++) {
      await sleep(500);
      const again = await PendingCheckout.findById(pending._id).lean<any>();
      if (again?.orderId) return { status: 'exists' as const, order: await Order.findById(again.orderId) };
      if (!again?.claimedAt) return finalizeCheckout(razorpayOrderId, paymentId, source);
    }
    return { status: 'busy' as const };
  }

  try {
    const already = await Order.findOne({ razorpayOrderId });
    if (already) {
      await PendingCheckout.updateOne({ _id: claimed._id }, { orderId: String(already._id) });
      return { status: 'exists' as const, order: already };
    }
    if (!(await paymentIsValid(paymentId, razorpayOrderId, claimed.amountPaise))) {
      await PendingCheckout.updateOne({ _id: claimed._id }, { claimedAt: null });
      return { status: 'unpaid' as const };
    }

    const stockNote = await stockWarning(claimed.lines);
    const notes = [stockNote, source === 'webhook' ? 'Order saved from Razorpay webhook (customer left before the confirmation page).' : '']
      .filter(Boolean)
      .join(' | ');

    const order = await Order.create({
      orderNumber: newOrderNumber(),
      customerId: claimed.customerId,
      customerName: claimed.customerName,
      customerPhone: claimed.customerPhone,
      customerEmail: claimed.customerEmail,
      shippingAddress: claimed.shippingAddress,
      whatsappOptIn: claimed.whatsappOptIn,
      paymentMethod: 'online',
      paymentStatus: 'paid',
      status: 'confirmed',
      statusHistory: [{ status: 'confirmed', at: new Date() }],
      razorpayOrderId,
      razorpayPaymentId: paymentId,
      products: claimed.lines,
      totalAmount: claimed.totalAmount,
      couponCode: claimed.couponCode,
      discountAmount: claimed.discountAmount,
      attribution: claimed.attribution,
      visitorId: claimed.visitorId,
      notes: notes || undefined,
    });
    await PendingCheckout.updateOne({ _id: claimed._id }, { orderId: String(order._id) });

    for (const item of claimed.lines) {
      const inc: Record<string, number> = { quantity: -item.quantity, stock: -item.quantity, salesCount: item.quantity };
      if (item.selectedColor) inc[`colorStock.${item.selectedColor}`] = -item.quantity;
      await Product.findByIdAndUpdate(item.productId, { $inc: inc });
    }
    if (claimed.couponCode) {
      const Coupon = (await import('@/models/Coupon')).default;
      await Coupon.updateOne({ code: claimed.couponCode }, { $inc: { usedCount: 1 } });
    }
    if (claimed.customerId) {
      await Customer.updateOne(
        { _id: claimed.customerId },
        {
          cart: { items: [], updatedAt: new Date() },
          name: claimed.customerName,
          address: claimed.shippingAddress,
          ...(claimed.customerEmail ? { email: claimed.customerEmail } : {}),
        }
      ).catch(() => {});
    }

    // Notifications must never fail the order itself.
    await Promise.allSettled([
      sendCapiEvents([
        {
          name: 'Purchase',
          eventId: order.orderNumber, // same id the browser Pixel uses on the thank-you page
          sourceUrl: `${siteUrl()}/order-success`,
          value: claimed.totalAmount,
          contentIds: claimed.lines.map((l: any) => String(l.productId)),
          numItems: claimed.lines.reduce((s: number, l: any) => s + l.quantity, 0),
          orderId: order.orderNumber,
          user: {
            fbp: claimed.tracking?.fbp,
            fbc: claimed.tracking?.fbc,
            ip: claimed.tracking?.ip,
            userAgent: claimed.tracking?.userAgent,
            email: claimed.customerEmail,
            phone: claimed.customerPhone,
            name: claimed.customerName,
            city: claimed.shippingAddress?.city,
            state: claimed.shippingAddress?.state,
            pincode: claimed.shippingAddress?.pincode,
            externalId: claimed.visitorId,
          },
        },
      ]),
      sendOrderConfirmationEmail(order),
      sendOrderWhatsAppAlert(order),
      notifyCustomerOrderStatus(order),
    ]).then((rs) => rs.forEach((r) => r.status === 'rejected' && console.error('Order notification failed:', r.reason)));

    return { status: 'created' as const, order };
  } catch (error) {
    await PendingCheckout.updateOne({ _id: claimed._id, orderId: { $exists: false } }, { claimedAt: null }).catch(() => {});
    throw error;
  }
}

// Paid already, so we never refuse the order - just flag anything that has sold out meanwhile.
async function stockWarning(lines: { productId: string; productName: string; quantity: number; selectedColor?: string }[]) {
  const problems: string[] = [];
  for (const l of lines) {
    const p: any = await Product.findById(l.productId).lean();
    if (!p) continue;
    const colorStock = p.colorStock && l.selectedColor ? p.colorStock[l.selectedColor] : undefined;
    const available = typeof colorStock === 'number' ? colorStock : Number(p.quantity ?? p.stock ?? 0);
    if (available < l.quantity) problems.push(`${l.productName}${l.selectedColor ? ` (${l.selectedColor})` : ''}: only ${available} left`);
  }
  return problems.length ? `Stock warning: ${problems.join('; ')}` : '';
}
