import { NextResponse } from 'next/server';
import { getLiveOffers } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

// Public: offers live right now, for the site banner and countdown.
export async function GET() {
  try {
    const offers = await getLiveOffers();
    return NextResponse.json({
      success: true,
      data: offers.map((o) => ({
        _id: o._id,
        title: o.title,
        bannerText: o.bannerText,
        discountType: o.discountType,
        value: o.value,
        categories: o.categories,
        endsAt: o.endsAt,
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
