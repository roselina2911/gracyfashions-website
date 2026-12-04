import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { finalizeCheckout } from '@/lib/checkout';

export const dynamic = 'force-dynamic';

// Razorpay → Dashboard → Webhooks. Catches paid orders where the customer closed the
// browser before our confirmation page could save the order.
function validSignature(raw: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  return expected.length === signature.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get('x-razorpay-signature'))) {
    return NextResponse.json({ ok: false, error: 'Invalid signature' }, { status: 401 });
  }

  let event: any;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (event.event !== 'payment.captured' && event.event !== 'order.paid') {
    return NextResponse.json({ ok: true, ignored: event.event });
  }

  const payment = event.payload?.payment?.entity;
  const razorpayOrderId = payment?.order_id || event.payload?.order?.entity?.id;
  if (!razorpayOrderId || !payment?.id) return NextResponse.json({ ok: true, ignored: 'no order' });

  try {
    const result = await finalizeCheckout(razorpayOrderId, payment.id, 'webhook');
    // 'busy' → ask Razorpay to retry later; everything else is final
    if (result.status === 'busy') return NextResponse.json({ ok: false, status: 'busy' }, { status: 503 });
    return NextResponse.json({ ok: true, status: result.status });
  } catch (error) {
    console.error('Razorpay webhook failed:', error);
    return NextResponse.json({ ok: false }, { status: 500 }); // Razorpay retries
  }
}
