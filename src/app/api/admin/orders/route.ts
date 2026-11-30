import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import { sendOrderConfirmationEmail } from '@/lib/email';
import { sendOrderWhatsAppAlert, notifyCustomerOrderStatus } from '@/lib/whatsapp';
import { getCustomerSession } from '@/lib/customerAuth';
import Customer from '@/models/Customer';
import { quoteCart } from '@/lib/pricing';
import Razorpay from 'razorpay';

// Confirms with Razorpay that the payment really happened and for the right amount.
async function verifyRazorpayPayment(paymentId: string, expectedRupees: number): Promise<boolean> {
  try {
    const rzp = new Razorpay({
      key_id: (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID)!, // public key id; either name works
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });
    const payment: any = await rzp.payments.fetch(paymentId);
    const okStatus = payment.status === 'captured' || payment.status === 'authorized';
    return okStatus && Number(payment.amount) === Math.round(expectedRupees * 100);
  } catch (error) {
    console.error('Razorpay payment lookup failed:', error);
    return false;
  }
}

// Get all orders with optional filters and statistics
export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const stats = searchParams.get('stats'); // For dashboard statistics

    // Return statistics if requested
    if (stats === 'true') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      
      // Today's orders
      const todayOrders = await Order.countDocuments({
        createdAt: { $gte: today }
      });
      
      // Today's sales
      const todaySales = await Order.aggregate([
        { $match: { createdAt: { $gte: today } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]);
      
      // This month's orders
      const monthOrders = await Order.countDocuments({
        createdAt: { $gte: thisMonth }
      });
      
      // This month's sales
      const monthSales = await Order.aggregate([
        { $match: { createdAt: { $gte: thisMonth } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]);
      
      // Daily sales for last 30 days
      const thirtyDaysAgo = new Date(today);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const dailySales = await Order.aggregate([
        { 
          $match: { 
            createdAt: { $gte: thirtyDaysAgo } 
          } 
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
            },
            orders: { $sum: 1 },
            sales: { $sum: '$totalAmount' }
          }
        },
        { $sort: { _id: 1 } }
      ]);
      
      // Monthly sales for last 12 months
      const twelveMonthsAgo = new Date(thisMonth);
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
      
      const monthlySales = await Order.aggregate([
        { 
          $match: { 
            createdAt: { $gte: twelveMonthsAgo } 
          } 
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m', date: '$createdAt' }
            },
            orders: { $sum: 1 },
            sales: { $sum: '$totalAmount' }
          }
        },
        { $sort: { _id: 1 } }
      ]);

      return NextResponse.json({
        success: true,
        data: {
          today: {
            orders: todayOrders,
            sales: todaySales[0]?.total || 0
          },
          month: {
            orders: monthOrders,
            sales: monthSales[0]?.total || 0
          },
          dailySales,
          monthlySales
        }
      });
    }

    // Build query for regular order list
    const query: any = {};
    
    if (status) {
      query.status = status;
    }
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(200);

    return NextResponse.json({
      success: true,
      data: orders,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// Create new order
export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    const body = await request.json();

    // Never trust prices from the browser: re-price every line on the server
    // using current product prices, live offers and the coupon.
    const quote = await quoteCart(
      (body.products || []).map((p: any) => ({
        productId: p.productId,
        quantity: p.quantity,
        selectedColor: p.selectedColor,
      })),
      body.couponCode
    );
    if (quote.lines.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Your cart is empty or the items are no longer available.' },
        { status: 400 }
      );
    }

    let paymentStatus: 'pending' | 'paid' | 'failed' = 'pending';
    let status: 'pending' | 'confirmed' = 'pending';
    const notes: string[] = body.notes ? [String(body.notes)] : [];

    if (body.paymentMethod === 'online') {
      if (body.paymentStatus === 'paid' && body.razorpayPaymentId) {
        const verified = await verifyRazorpayPayment(body.razorpayPaymentId, quote.total);
        paymentStatus = verified ? 'paid' : 'pending';
        status = verified ? 'confirmed' : 'pending';
        if (!verified) notes.push('Payment could not be verified with Razorpay - check before shipping.');
      } else if (body.paymentStatus === 'failed') {
        paymentStatus = 'failed';
      }
    } else if (quote.errors.length) {
      // COD: nothing has been paid, so block orders we can't fulfil
      return NextResponse.json({ success: false, error: quote.errors.join(' ') }, { status: 400 });
    }
    if (quote.errors.length) notes.push(`Stock warning: ${quote.errors.join(' ')}`);

    const session = await getCustomerSession();

    const pricedOrder = {
      customerId: session?.customerId,
      whatsappOptIn: body.whatsappOptIn !== false,
      statusHistory: [{ status, at: new Date() }],
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      customerEmail: body.customerEmail,
      shippingAddress: body.shippingAddress,
      paymentMethod: body.paymentMethod === 'online' ? 'online' : 'cod',
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: body.razorpayPaymentId,
      products: quote.lines.map((l) => ({
        productId: l.productId,
        productCode: l.productCode,
        productName: l.productName,
        category: l.category,
        selectedColor: l.selectedColor,
        quantity: l.quantity,
        price: l.price,
        subtotal: l.subtotal,
      })),
      totalAmount: quote.total,
      couponCode: quote.couponCode,
      discountAmount: quote.discountAmount,
      paymentStatus,
      status,
      notes: notes.join(' | ') || undefined,
    };

    // Generate order number
    const date = new Date();
    const orderNumber = `GF${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}${String(date.getSeconds()).padStart(2, '0')}`;
    
    // Create order
    const order = await Order.create({
      ...pricedOrder,
      orderNumber,
    });

    // Reduce stock for each product in the order
    {
      const Product = (await import('@/models/Product')).default;

      for (const item of pricedOrder.products) {
        if (item.productId && item.quantity) {
          const inc: Record<string, number> = {
            quantity: -item.quantity,
            stock: -item.quantity,
            salesCount: item.quantity,
          };

          // If color selected, also deduct from that color's stock bucket
          if (item.selectedColor) {
            inc[`colorStock.${item.selectedColor}`] = -item.quantity;
          }

          await Product.findByIdAndUpdate(item.productId, { $inc: inc });
        }
      }
    }

    if (pricedOrder.couponCode) {
      const Coupon = (await import('@/models/Coupon')).default;
      await Coupon.updateOne({ code: pricedOrder.couponCode }, { $inc: { usedCount: 1 } });
    }

    // Notifications must never block or fail the order itself.
    try {
      await sendOrderConfirmationEmail(order);
    } catch (error) {
      console.error('Order confirmation email failed:', error);
    }
    try {
      await sendOrderWhatsAppAlert(order);
    } catch (error) {
      console.error('WhatsApp order alert failed:', error);
    }
    try {
      await notifyCustomerOrderStatus(order);
    } catch (error) {
      console.error('Customer WhatsApp confirmation failed:', error);
    }
    if (session) {
      // Order placed, so the saved cart is no longer "abandoned"; remember address for next time
      await Customer.updateOne(
        { _id: session.customerId },
        {
          cart: { items: [], updatedAt: new Date() },
          ...(body.customerName ? { name: body.customerName } : {}),
          ...(body.shippingAddress ? { address: body.shippingAddress } : {}),
          ...(body.customerEmail ? { email: body.customerEmail } : {}),
        }
      ).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      data: order,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
