import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { quoteCart } from '@/lib/pricing';

const razorpay = new Razorpay({
  key_id: (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID)!, // public key id; either name works
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(request: NextRequest) {
  try {
    const { items, couponCode, currency = 'INR', receipt } = await request.json();

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: 'Cart is empty' }, { status: 400 });
    }

    // Amount is always computed on the server from current prices, live offers and coupon.
    const quote = await quoteCart(items, couponCode);
    if (quote.errors.length) {
      return NextResponse.json({ success: false, error: quote.errors.join(' ') }, { status: 400 });
    }
    if (quote.total <= 0) {
      return NextResponse.json({ success: false, error: 'Invalid amount' }, { status: 400 });
    }

    const order = await razorpay.orders.create({
      amount: Math.round(quote.total * 100), // paise
      currency,
      receipt: receipt || `receipt_${Date.now()}`,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        total: quote.total,
      },
    });
  } catch (error: any) {
    console.error('Razorpay order creation error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create payment order' },
      { status: 500 }
    );
  }
}
