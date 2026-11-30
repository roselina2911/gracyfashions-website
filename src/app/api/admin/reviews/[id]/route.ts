import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Review from '@/models/Review';
import { recomputeRating } from '@/lib/reviews';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  const { approved } = await request.json();
  await dbConnect();
  const review = await Review.findByIdAndUpdate(id, { approved: !!approved }, { new: true });
  if (!review) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
  await recomputeRating(review.productId);
  return NextResponse.json({ success: true, data: review });
}

export async function DELETE(_request: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  await dbConnect();
  const review = await Review.findByIdAndDelete(id);
  if (review) await recomputeRating(review.productId);
  return NextResponse.json({ success: true });
}
