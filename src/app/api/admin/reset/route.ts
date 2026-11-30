import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';

// Reset database - clear all orders
export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    // Auth is enforced by middleware.ts for this route.

    // Delete all orders
    const result = await Order.deleteMany({});

    return NextResponse.json({
      success: true,
      message: `Deleted ${result.deletedCount} orders successfully`,
      deletedCount: result.deletedCount,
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
