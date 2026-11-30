import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Review from '@/models/Review';
import Product from '@/models/Product';

export async function GET(request: NextRequest) {
  await dbConnect();
  const status = request.nextUrl.searchParams.get('status');
  const query = status === 'pending' ? { approved: false } : status === 'approved' ? { approved: true } : {};
  const reviews = await Review.find(query).sort({ createdAt: -1 }).limit(300).lean<any[]>();
  const products = await Product.find({ _id: { $in: [...new Set(reviews.map((r) => r.productId))] } })
    .select('name productCode imageUrl')
    .lean<any[]>();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  return NextResponse.json({
    success: true,
    data: reviews.map((r) => ({ ...r, product: byId.get(r.productId) || null })),
  });
}
