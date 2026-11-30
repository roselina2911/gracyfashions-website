import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Offer from '@/models/Offer';
import { offerFromBody } from '@/lib/offers';

export async function GET() {
  try {
    await dbConnect();
    const offers = await Offer.find().sort({ startsAt: -1 });
    return NextResponse.json({ success: true, data: offers });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const data = offerFromBody(await request.json());
    if (data.endsAt <= data.startsAt) {
      return NextResponse.json({ success: false, error: 'End time must be after start time' }, { status: 400 });
    }
    if (data.discountType === 'percent' && data.value > 90) {
      return NextResponse.json({ success: false, error: 'Percent discount cannot exceed 90%' }, { status: 400 });
    }
    const offer = await Offer.create(data);
    return NextResponse.json({ success: true, data: offer });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
