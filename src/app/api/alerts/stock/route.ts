import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import StockAlert from '@/models/StockAlert';
import Customer from '@/models/Customer';
import { getCustomerSession } from '@/lib/customerAuth';

// "Notify me on WhatsApp when this is back in stock"
export async function POST(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ success: false, error: 'Please log in first' }, { status: 401 });

  const { productId, selectedColor } = await request.json();
  if (!/^[a-f0-9]{24}$/i.test(String(productId))) {
    return NextResponse.json({ success: false, error: 'Invalid product' }, { status: 400 });
  }

  await dbConnect();
  await StockAlert.updateOne(
    { customerId: session.customerId, productId, selectedColor: selectedColor || undefined },
    { $set: { phone: session.phone }, $unset: { notifiedAt: 1 } },
    { upsert: true }
  );
  // Asking for an alert is consent to receive it
  await Customer.updateOne({ _id: session.customerId, whatsappOptIn: false }, { whatsappOptIn: true, optInAt: new Date() });
  return NextResponse.json({ success: true });
}
