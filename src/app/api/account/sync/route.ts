import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Customer from '@/models/Customer';
import Product from '@/models/Product';
import { getCustomerSession } from '@/lib/customerAuth';
import { getLiveOffers, applyOffers } from '@/lib/pricing';

// Saves the logged-in shopper's wishlist, cart and product views so we can follow up on WhatsApp
// (abandoned cart, price drops, "still thinking about it?").
export async function POST(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ success: false, error: 'Not logged in' }, { status: 401 });

  const body = await request.json();
  await dbConnect();
  const customer = await Customer.findById(session.customerId);
  if (!customer) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

  const isId = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);

  if (Array.isArray(body.wishlist)) {
    const ids: string[] = [...new Set<string>(body.wishlist.filter(isId))].slice(0, 200);
    const existing = new Map<string, any>(customer.wishlist.map((w: any) => [w.productId, w]));
    const newIds = ids.filter((id) => !existing.has(id));
    const prices = new Map<string, number>();
    if (newIds.length) {
      const offers = await getLiveOffers();
      const products = await Product.find({ _id: { $in: newIds } }).lean<any[]>();
      products.forEach((p) => prices.set(String(p._id), applyOffers(p, offers).price));
    }
    customer.wishlist = ids
      .map((id) => existing.get(id) || (prices.has(id) ? { productId: id, priceWhenSaved: prices.get(id), addedAt: new Date() } : null))
      .filter(Boolean);
  }

  if (Array.isArray(body.cart)) {
    const items = body.cart
      .filter((i: any) => isId(i?.productId))
      .slice(0, 50)
      .map((i: any) => ({
        productId: i.productId,
        quantity: Math.max(1, Math.min(20, Number(i.quantity) || 1)),
        selectedColor: i.selectedColor ? String(i.selectedColor).slice(0, 60) : undefined,
      }));
    const before = JSON.stringify(customer.cart?.items?.map((i: any) => [i.productId, i.quantity, i.selectedColor]) || []);
    const after = JSON.stringify(items.map((i: any) => [i.productId, i.quantity, i.selectedColor]));
    if (before !== after) {
      customer.cart = { items, updatedAt: new Date(), remindedAt: undefined };
    }
  }

  if (isId(body.viewed)) {
    const list = customer.recentlyViewed || [];
    const hit = list.find((v: any) => v.productId === body.viewed);
    if (hit) {
      hit.count = (hit.count || 1) + 1;
      hit.viewedAt = new Date();
    } else {
      list.unshift({ productId: body.viewed, viewedAt: new Date(), count: 1 });
    }
    list.sort((a: any, b: any) => new Date(b.viewedAt).getTime() - new Date(a.viewedAt).getTime());
    customer.recentlyViewed = list.slice(0, 30);
  }

  customer.lastSeenAt = new Date();
  await customer.save();
  return NextResponse.json({ success: true });
}
