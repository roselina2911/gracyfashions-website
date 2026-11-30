import dbConnect from '@/lib/mongodb';
import Customer from '@/models/Customer';
import Product from '@/models/Product';
import Order from '@/models/Order';
import Offer from '@/models/Offer';
import StockAlert from '@/models/StockAlert';
import MessageLog from '@/models/MessageLog';
import { getLiveOffers, applyOffers } from '@/lib/pricing';
import { sendTemplate, templateEnabled } from '@/lib/whatsapp';
import { siteUrl } from '@/lib/site';

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const MARKETING_GAP = 20 * HOUR; // at most one promotional message per customer per ~day
const MAX_PER_RUN = 250; // keep each run inside the serverless time limit

export interface FollowupReport {
  cartReminders: number;
  browseReminders: number;
  backInStock: number;
  priceDrops: number;
  offerAnnouncements: number;
  skippedQuietHours: boolean;
}

function firstName(name?: string) {
  return (name || '').trim().split(/\s+/)[0] || 'there';
}

// Promotional messages only between 9am and 9pm India time
function inSendingHours(now = new Date()) {
  const istHour = new Date(now.getTime() + 5.5 * 3600_000).getUTCHours();
  return istHour >= 9 && istHour < 21;
}

function stockFor(product: any, color?: string) {
  const cs = product.colorStock || {};
  if (color && color in cs) return cs[color];
  return product.quantity || product.stock || 0;
}

// Netlify's free plan stops a request after ~10s, so each run works for ~8s and the
// next hourly run carries on where it stopped (every step remembers what it already sent).
const TIME_BUDGET_MS = 8000;

export async function runFollowups(opts: { ignoreQuietHours?: boolean } = {}): Promise<FollowupReport> {
  const deadline = Date.now() + TIME_BUDGET_MS;
  const outOfTime = () => Date.now() > deadline;
  await dbConnect();
  const report: FollowupReport = {
    cartReminders: 0,
    browseReminders: 0,
    backInStock: 0,
    priceDrops: 0,
    offerAnnouncements: 0,
    skippedQuietHours: false,
  };
  let budget = MAX_PER_RUN;
  const now = Date.now();
  const offers = await getLiveOffers();
  const site = siteUrl();

  // 1. Back in stock: the customer explicitly asked, so not subject to marketing caps
  if (templateEnabled('back_in_stock')) {
    const alerts = await StockAlert.find({ notifiedAt: null }).limit(500).lean<any[]>();
    const products = await Product.find({ _id: { $in: [...new Set(alerts.map((a) => a.productId))] }, approved: true }).lean<any[]>();
    const byId = new Map(products.map((p) => [String(p._id), p]));
    for (const a of alerts) {
      if (budget <= 0 || outOfTime()) break;
      const p = byId.get(a.productId);
      if (!p || stockFor(p, a.selectedColor) <= 0) continue;
      const c = await Customer.findById(a.customerId).select('name').lean<any>();
      const label = a.selectedColor ? `${p.name} (${a.selectedColor})` : p.name;
      const ok = await sendTemplate('back_in_stock', a.phone, [firstName(c?.name), label, `${site}/product/${p._id}`], { ref: String(p._id) });
      await StockAlert.updateOne({ _id: a._id }, { notifiedAt: new Date() });
      if (ok) {
        report.backInStock++;
        budget--;
      }
    }
  }

  if (!opts.ignoreQuietHours && !inSendingHours()) {
    report.skippedQuietHours = true;
    return report;
  }

  const capOk = (c: any) => !c.lastMarketingAt || now - new Date(c.lastMarketingAt).getTime() > MARKETING_GAP;
  const markSent = (id: string) => Customer.updateOne({ _id: id }, { lastMarketingAt: new Date() });

  // 2. Abandoned carts: cart untouched for 1h-3 days, not yet reminded, no order since
  if (templateEnabled('cart_reminder')) {
    const carts = await Customer.find({
      whatsappOptIn: true,
      'cart.items.0': { $exists: true },
      'cart.updatedAt': { $lt: new Date(now - HOUR), $gt: new Date(now - 3 * DAY) },
      'cart.remindedAt': null,
    })
      .limit(200)
      .lean<any[]>();
    for (const c of carts) {
      if (budget <= 0 || outOfTime()) break;
      if (!capOk(c)) continue;
      const ordered = await Order.exists({ customerPhone: { $regex: `${c.phone.slice(-10)}$` }, createdAt: { $gt: c.cart.updatedAt } });
      if (ordered) {
        await Customer.updateOne({ _id: c._id }, { 'cart.remindedAt': new Date() });
        continue;
      }
      const first = await Product.findById(c.cart.items[0].productId).select('name').lean<any>();
      if (!first) continue;
      const more = c.cart.items.length > 1 ? ` and ${c.cart.items.length - 1} more` : '';
      const ok = await sendTemplate('cart_reminder', c.phone, [firstName(c.name), `${first.name}${more}`, `${site}/cart?restore=1`], { ref: 'cart' });
      await Customer.updateOne({ _id: c._id }, { 'cart.remindedAt': new Date() });
      if (ok) {
        await markSent(c._id);
        report.cartReminders++;
        budget--;
      }
    }
  }

  // 3. Price drops on wishlisted sarees (>= 5% below the price when saved)
  if (templateEnabled('price_drop')) {
    const customers = await Customer.find({ whatsappOptIn: true, 'wishlist.0': { $exists: true } }).limit(500).lean<any[]>();
    const ids = [...new Set(customers.flatMap((c) => c.wishlist.map((w: any) => w.productId)))];
    const products = await Product.find({ _id: { $in: ids }, approved: true }).lean<any[]>();
    const byId = new Map(products.map((p) => [String(p._id), p]));
    for (const c of customers) {
      if (budget <= 0 || outOfTime()) break;
      if (!capOk(c)) continue;
      const drop = c.wishlist.find((w: any) => {
        const p = byId.get(w.productId);
        if (!p || stockFor(p) <= 0) return false;
        const price = applyOffers(p, offers).price;
        const ref = w.lastNotifiedPrice ?? w.priceWhenSaved;
        return price <= w.priceWhenSaved * 0.95 && price < ref;
      });
      if (!drop) continue;
      const p = byId.get(drop.productId);
      const price = applyOffers(p, offers).price;
      const ok = await sendTemplate('price_drop', c.phone, [firstName(c.name), p.name, `₹${price}`, `${site}/product/${p._id}`], { ref: String(p._id) });
      await Customer.updateOne({ _id: c._id, 'wishlist.productId': drop.productId }, { $set: { 'wishlist.$.lastNotifiedPrice': price } });
      if (ok) {
        await markSent(c._id);
        report.priceDrops++;
        budget--;
      }
    }
  }

  // 4. Browse reminders: viewed a saree 2+ times recently but didn't buy or add to cart
  if (templateEnabled('browse_reminder')) {
    const customers = await Customer.find({
      whatsappOptIn: true,
      'recentlyViewed.0': { $exists: true },
      $or: [{ browseRemindedAt: null }, { browseRemindedAt: { $lt: new Date(now - 7 * DAY) } }],
    })
      .limit(200)
      .lean<any[]>();
    for (const c of customers) {
      if (budget <= 0 || outOfTime()) break;
      if (!capOk(c)) continue;
      const inCart = new Set((c.cart?.items || []).map((i: any) => i.productId));
      const pick = (c.recentlyViewed || []).find((v: any) => {
        const t = new Date(v.viewedAt).getTime();
        return v.count >= 2 && now - t > 2 * HOUR && now - t < 3 * DAY && !inCart.has(v.productId);
      });
      if (!pick) continue;
      const bought = await Order.exists({ customerPhone: { $regex: `${c.phone.slice(-10)}$` }, 'products.productId': pick.productId });
      const p = await Product.findOne({ _id: pick.productId, approved: true }).lean<any>();
      if (bought || !p || stockFor(p) <= 0) continue;
      const ok = await sendTemplate('browse_reminder', c.phone, [firstName(c.name), p.name, `${site}/product/${p._id}`], { ref: String(p._id) });
      await Customer.updateOne({ _id: c._id }, { browseRemindedAt: new Date() });
      if (ok) {
        await markSent(c._id);
        report.browseReminders++;
        budget--;
      }
    }
  }

  // 5. Offer announcements (only offers marked "announce")
  if (templateEnabled('offer') && !outOfTime()) {
    report.offerAnnouncements += await announceOffers(budget, deadline);
  }

  return report;
}

// Sends each live "announce" offer to every opted-in customer once. Resumable across runs.
export async function announceOffers(budget = MAX_PER_RUN, deadline = Date.now() + TIME_BUDGET_MS): Promise<number> {
  await dbConnect();
  if (!templateEnabled('offer')) return 0;
  const now = new Date();
  const offers = await Offer.find({ active: true, announce: true, announcedAt: null, startsAt: { $lte: now }, endsAt: { $gt: now } }).lean<any[]>();
  let sent = 0;
  for (const o of offers) {
    const already = new Set(await MessageLog.distinct('phone', { kind: 'offer', ref: String(o._id) }));
    const customers = await Customer.find({ whatsappOptIn: true }).select('phone name lastMarketingAt').lean<any[]>();
    const pending = customers.filter((c) => !already.has(c.phone));
    const link = o.categories?.length === 1 ? `${siteUrl()}/collections/${o.categories[0]}` : `${siteUrl()}/collections/all?sale=1`;
    const ends = new Date(o.endsAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    const headline = o.bannerText || (o.discountType === 'percent' ? `${o.value}% off` : `₹${o.value} off`);
    for (const c of pending) {
      if (budget - sent <= 0 || Date.now() > deadline) return sent; // resumes on the next run
      const ok = await sendTemplate('offer', c.phone, [firstName(c.name), o.title, headline, ends, link], { ref: String(o._id) });
      if (ok) {
        sent++;
        await Customer.updateOne({ _id: c._id }, { lastMarketingAt: new Date() });
      }
    }
    await Offer.updateOne({ _id: o._id }, { announcedAt: new Date() });
  }
  return sent;
}
