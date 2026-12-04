import { NextRequest, NextResponse } from 'next/server';
import { startCheckout, CheckoutError } from '@/lib/checkout';
import { getCustomerSession } from '@/lib/customerAuth';
import { capiContext } from '@/lib/metaCapi';

export const dynamic = 'force-dynamic';

// Opens a payment: the amount is always computed on the server from current prices,
// live offers and the coupon, and the checkout details are saved so the order can be
// created even if the customer closes the page right after paying.
export async function POST(request: NextRequest) {
  try {
    const { items, couponCode, customer, whatsappOptIn, receipt, attribution, visitorId } = await request.json();
    const session = await getCustomerSession();
    const data = await startCheckout({
      items,
      couponCode,
      customer,
      whatsappOptIn,
      receipt,
      attribution,
      visitorId,
      customerId: session?.customerId,
      tracking: capiContext(request.headers, request.cookies),
    });
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    if (error instanceof CheckoutError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Razorpay order creation error:', error);
    return NextResponse.json(
      { success: false, error: error?.error?.description || error.message || 'Failed to create payment order' },
      { status: 500 }
    );
  }
}
