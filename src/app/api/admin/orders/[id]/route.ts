import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import { notifyCustomerOrderStatus } from '@/lib/whatsapp';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    await dbConnect();

    const { id } = await context.params;
    const order = await Order.findById(id);

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order not found',
        },
        { status: 404 }
      );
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

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    await dbConnect();

    const { id } = await context.params;
    const body = await request.json();

    const ALLOWED = ['status', 'paymentStatus', 'notes', 'courierName', 'trackingNumber', 'trackingUrl'];
    const update: Record<string, unknown> = {};
    for (const k of ALLOWED) if (k in body) update[k] = body[k];

    const before = await Order.findById(id).select('status').lean<any>();
    const statusChanged = !!before && typeof body.status === 'string' && body.status !== before.status;

    const order = await Order.findByIdAndUpdate(
      id,
      statusChanged
        ? { $set: update, $push: { statusHistory: { status: body.status, at: new Date() } } }
        : { $set: update },
      { new: true, runValidators: true }
    );

    if (order && statusChanged && body.notifyCustomer !== false) {
      try {
        await notifyCustomerOrderStatus(order);
      } catch (error) {
        console.error('Customer status WhatsApp failed:', error);
      }
    }

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order not found',
        },
        { status: 404 }
      );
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

export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    await dbConnect();

    const { id } = await context.params;
    const order = await Order.findByIdAndDelete(id);

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          error: 'Order not found',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Order deleted successfully',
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
