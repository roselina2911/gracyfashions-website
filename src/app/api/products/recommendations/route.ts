import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import { getLiveOffers, withOfferPricing } from '@/lib/pricing';

export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get('category');
    const exclude = searchParams.get('exclude');
    const limit = Math.min(parseInt(searchParams.get('limit') || '4', 10), 12);

    const query: Record<string, unknown> = { approved: true };
    if (category) query.category = category;
    if (exclude) query._id = { $ne: exclude };

    const products = await Product.find(query)
      .sort({ salesCount: -1, createdAt: -1 })
      .limit(limit);

    return NextResponse.json({ success: true, data: withOfferPricing(products, await getLiveOffers()) });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
