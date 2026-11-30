import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import { getCustomerSession } from '@/lib/customerAuth';
import { trackingView } from '@/lib/customers';

export const dynamic = 'force-dynamic';

// Track an order by order number + the mobile number used at checkout (or by a logged-in owner).
export async function GET(request: NextRequest) {
  const orderNumber = (request.nextUrl.searchParams.get('order') || '').trim().toUpperCase();
  const phone = (request.nextUrl.searchParams.get('phone') || '').replace(/\D/g, '').slice(-10);
  if (!orderNumber) {
    return NextResponse.json({ success: false, error: 'Enter your order number' }, { status: 400 });
  }

  await dbConnect();
  const order = await Order.findOne({ orderNumber }).lean<any>();
  const session = await getCustomerSession();
  const orderPhone = String(order?.customerPhone || '').replace(/\D/g, '').slice(-10);

  const allowed =
    order &&
    ((phone.length === 10 && phone === orderPhone) ||
      (session && (order.customerId === session.customerId || session.phone.slice(-10) === orderPhone)));

  if (!allowed) {
    // Same message either way so order numbers can't be probed
    return NextResponse.json(
      { success: false, error: 'No order found with that order number and mobile number' },
      { status: 404 }
    );
  }
  return NextResponse.json({ success: true, data: trackingView(order) });
}
