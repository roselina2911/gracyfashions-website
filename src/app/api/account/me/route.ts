import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { getCustomerSession } from '@/lib/customerAuth';
import { findCustomerOrders, trackingView } from '@/lib/customers';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ success: true, data: null });

  await dbConnect();
  const customer = await Customer.findById(session.customerId).lean<any>();
  if (!customer) return NextResponse.json({ success: true, data: null });

  await Customer.updateOne({ _id: customer._id }, { lastSeenAt: new Date() });
  const orders = await findCustomerOrders(session.customerId, session.phone);

  return NextResponse.json({
    success: true,
    data: {
      name: customer.name || '',
      phone: customer.phone,
      email: customer.email || '',
      address: customer.address || {},
      whatsappOptIn: !!customer.whatsappOptIn,
      wishlist: (customer.wishlist || []).map((w: any) => w.productId),
      cart: (customer.cart?.items || []).map((i: any) => ({ productId: i.productId, quantity: i.quantity, selectedColor: i.selectedColor })),
      orders: orders.map(trackingView),
    },
  });
}

export async function PATCH(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ success: false, error: 'Please log in' }, { status: 401 });

  const body = await request.json();
  const update: Record<string, unknown> = {};
  if (typeof body.name === 'string') update.name = body.name.trim().slice(0, 80);
  if (typeof body.email === 'string') update.email = body.email.trim().slice(0, 120);
  if (body.address && typeof body.address === 'object') {
    update.address = {
      address: String(body.address.address || '').slice(0, 300),
      city: String(body.address.city || '').slice(0, 80),
      state: String(body.address.state || '').slice(0, 80),
      pincode: String(body.address.pincode || '').slice(0, 10),
    };
  }
  if (typeof body.whatsappOptIn === 'boolean') {
    update.whatsappOptIn = body.whatsappOptIn;
    if (body.whatsappOptIn) update.optInAt = new Date();
  }

  await dbConnect();
  await Customer.updateOne({ _id: session.customerId }, update);
  return NextResponse.json({ success: true });
}
