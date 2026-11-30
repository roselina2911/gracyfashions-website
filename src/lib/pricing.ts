import dbConnect from '@/lib/mongodb';
import Offer, { type IOffer } from '@/models/Offer';
import Product from '@/models/Product';
import Coupon from '@/models/Coupon';
import { evaluateCoupon } from '@/lib/coupons';

// Offers that are switched on and inside their time window right now.
export async function getLiveOffers(): Promise<IOffer[]> {
  await dbConnect();
  const now = new Date();
  return Offer.find({ active: true, startsAt: { $lte: now }, endsAt: { $gt: now } })
    .sort({ endsAt: 1 })
    .lean<IOffer[]>();
}

interface PriceableProduct {
  productCode: string;
  category: string;
  price: number;
  mrp?: number;
}

export interface EffectivePrice {
  price: number; // what the customer pays now
  mrp?: number; // strike-through price
  offer?: { title: string; endsAt: Date };
}

function offerMatches(offer: IOffer, product: PriceableProduct): boolean {
  if (offer.productCodes?.length && !offer.productCodes.includes(product.productCode)) return false;
  if (offer.categories?.length && !offer.categories.includes(product.category)) return false;
  return true;
}

// Picks the single best (lowest-price) live offer for the product. Offers don't stack.
export function applyOffers(product: PriceableProduct, offers: IOffer[]): EffectivePrice {
  let best: EffectivePrice = { price: product.price, mrp: product.mrp };

  for (const offer of offers) {
    if (!offerMatches(offer, product)) continue;
    const discounted =
      offer.discountType === 'percent'
        ? Math.round(product.price * (1 - offer.value / 100))
        : Math.max(0, product.price - offer.value);

    if (discounted < best.price) {
      best = {
        price: discounted,
        // Show the higher of MRP and the regular price struck through, so the saving is visible
        mrp: Math.max(product.mrp || 0, product.price),
        offer: { title: offer.title, endsAt: offer.endsAt },
      };
    }
  }

  return best;
}

// Returns plain product objects with `price`/`mrp` replaced by the live offer price
// and an `offer` field added. Use on every customer-facing product response.
export function withOfferPricing<T extends PriceableProduct>(
  products: T[],
  offers: IOffer[]
): (T & { regularPrice: number; offer?: EffectivePrice['offer'] })[] {
  return products.map((p) => {
    const plain = typeof (p as any).toObject === 'function' ? (p as any).toObject({ flattenMaps: true }) : p;
    const eff = applyOffers(plain, offers);
    return { ...plain, regularPrice: plain.price, price: eff.price, mrp: eff.mrp, offer: eff.offer };
  });
}

// One approved product with live offer pricing, as a plain JSON-safe object (or null).
export async function getShopProduct(id: string) {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await dbConnect();
  const product = await Product.findOne({ _id: id, approved: true }).lean<any>();
  if (!product) return null;
  const [priced] = withOfferPricing([product], await getLiveOffers());
  return JSON.parse(JSON.stringify(priced));
}

export interface QuoteItemInput {
  productId: string;
  quantity: number;
  selectedColor?: string;
}

export interface QuoteLine {
  productId: string;
  productCode: string;
  productName: string;
  category: string;
  imageUrl: string;
  selectedColor?: string;
  quantity: number;
  price: number;
  subtotal: number;
  available: number;
  offerTitle?: string;
}

export interface CartQuote {
  lines: QuoteLine[];
  itemsTotal: number;
  couponCode?: string;
  discountAmount: number;
  couponError?: string;
  total: number;
  errors: string[];
}

// Server-side source of truth for what a cart costs. Never trust prices sent by the browser.
export async function quoteCart(items: QuoteItemInput[], couponCode?: string): Promise<CartQuote> {
  await dbConnect();
  const offers = await getLiveOffers();
  const ids = [...new Set(items.map((i) => i.productId))];
  const products = await Product.find({ _id: { $in: ids }, approved: true }).lean<any[]>();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines: QuoteLine[] = [];
  const errors: string[] = [];

  for (const item of items) {
    const product = byId.get(String(item.productId));
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    if (!product) {
      errors.push('An item in your cart is no longer available.');
      continue;
    }
    const colorStock = product.colorStock || {};
    const available =
      item.selectedColor && item.selectedColor in colorStock
        ? colorStock[item.selectedColor]
        : product.quantity || product.stock || 0;
    if (available < qty) {
      errors.push(`Only ${available} of "${product.name}${item.selectedColor ? ` (${item.selectedColor})` : ''}" left in stock.`);
    }
    const eff = applyOffers(product, offers);
    lines.push({
      productId: String(product._id),
      productCode: product.productCode,
      productName: product.name,
      category: product.category,
      imageUrl: product.imageUrl,
      selectedColor: item.selectedColor || undefined,
      quantity: qty,
      price: eff.price,
      subtotal: eff.price * qty,
      available,
      offerTitle: eff.offer?.title,
    });
  }

  const itemsTotal = lines.reduce((s, l) => s + l.subtotal, 0);
  let discountAmount = 0;
  let appliedCode: string | undefined;
  let couponError: string | undefined;

  if (couponCode) {
    const coupon = await Coupon.findOne({ code: String(couponCode).trim().toUpperCase() });
    const result = evaluateCoupon(coupon, itemsTotal);
    if (result.valid) {
      discountAmount = result.discountAmount || 0;
      appliedCode = coupon!.code;
    } else {
      couponError = result.error;
    }
  }

  return {
    lines,
    itemsTotal,
    couponCode: appliedCode,
    discountAmount,
    couponError,
    total: Math.max(0, itemsTotal - discountAmount),
    errors,
  };
}
