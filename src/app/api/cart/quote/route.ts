import { NextRequest, NextResponse } from 'next/server';
import { quoteCart } from '@/lib/pricing';

// Recalculates the cart with current prices, live offers, stock and coupon.
// Cart/checkout pages call this so a cart saved before an offer started/ended shows the right price.
export async function POST(request: NextRequest) {
  try {
    const { items, couponCode } = await request.json();
    if (!Array.isArray(items)) {
      return NextResponse.json({ success: false, error: 'items must be an array' }, { status: 400 });
    }
    const quote = await quoteCart(items, couponCode);
    return NextResponse.json({ success: true, data: quote });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
