import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Coupon from '@/models/Coupon';
import { evaluateCoupon } from '@/lib/coupons';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const { code, cartTotal } = await request.json();

    if (!code || typeof cartTotal !== 'number') {
      return NextResponse.json(
        { success: false, error: 'Coupon code and cart total are required' },
        { status: 400 }
      );
    }

    const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase() });
    const result = evaluateCoupon(coupon, cartTotal);

    if (!result.valid) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      data: {
        code: coupon!.code,
        discountAmount: result.discountAmount,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
