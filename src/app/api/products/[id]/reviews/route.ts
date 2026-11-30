import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Review from '@/models/Review';
import Customer from '@/models/Customer';
import { getCustomerSession } from '@/lib/customerAuth';
import { findCustomerOrders } from '@/lib/customers';
import { uploadBufferToCloudinary } from '@/lib/cloudinary';
import { recomputeRating } from '@/lib/reviews';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

const MAX_PHOTOS = 3;
const MAX_BYTES = 5 * 1024 * 1024;

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  await dbConnect();
  const reviews = await Review.find({ productId: id, approved: true }).sort({ createdAt: -1 }).limit(100).lean<any[]>();
  const distribution = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const session = await getCustomerSession();
  const mine = session ? await Review.findOne({ productId: id, customerId: session.customerId }).lean<any>() : null;

  return NextResponse.json({
    success: true,
    data: {
      avg: Math.round(avg * 10) / 10,
      count: reviews.length,
      distribution,
      reviews: reviews.map((r) => ({
        _id: r._id,
        name: r.name,
        rating: r.rating,
        title: r.title,
        text: r.text,
        photos: r.photos,
        verifiedPurchase: r.verifiedPurchase,
        createdAt: r.createdAt,
      })),
      mine: mine ? { rating: mine.rating, approved: mine.approved } : null,
      loggedIn: !!session,
    },
  });
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ success: false, error: 'Please log in to write a review' }, { status: 401 });

  const { id } = await ctx.params;
  const form = await req.formData();
  const rating = Number(form.get('rating'));
  const title = String(form.get('title') || '').trim().slice(0, 120);
  const text = String(form.get('text') || '').trim().slice(0, 2000);
  if (!(rating >= 1 && rating <= 5)) {
    return NextResponse.json({ success: false, error: 'Please choose a star rating' }, { status: 400 });
  }

  const files = (form.getAll('photos') as File[]).filter((f) => f && f.size > 0).slice(0, MAX_PHOTOS);
  for (const f of files) {
    if (!f.type.startsWith('image/') || f.size > MAX_BYTES) {
      return NextResponse.json({ success: false, error: 'Photos must be images under 5 MB' }, { status: 400 });
    }
  }

  await dbConnect();
  if (await Review.exists({ productId: id, customerId: session.customerId })) {
    return NextResponse.json({ success: false, error: 'You have already reviewed this saree' }, { status: 409 });
  }

  const photos: string[] = [];
  for (const f of files) {
    photos.push(await uploadBufferToCloudinary(Buffer.from(await f.arrayBuffer()), 'gracyfashions/reviews'));
  }

  const orders = await findCustomerOrders(session.customerId, session.phone);
  const verifiedPurchase = orders.some(
    (o: any) => o.status !== 'cancelled' && (o.products || []).some((p: any) => p.productId === id)
  );
  const customer = await Customer.findById(session.customerId).lean<any>();

  // Reviews from verified buyers go live straight away; others wait for admin approval.
  const review = await Review.create({
    productId: id,
    customerId: session.customerId,
    name: (customer?.name || 'Customer').split(/\s+/)[0],
    rating,
    title,
    text,
    photos,
    verifiedPurchase,
    approved: verifiedPurchase,
  });
  if (review.approved) await recomputeRating(id);

  return NextResponse.json({ success: true, data: { approved: review.approved } });
}
