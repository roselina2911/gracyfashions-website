import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';

export async function POST(request: NextRequest) {
  try {
    await dbConnect();

    // Update all products to approved
    const result = await Product.updateMany(
      { approved: false },
      { $set: { approved: true } }
    );

    return NextResponse.json({
      success: true,
      data: {
        approvedCount: result.modifiedCount,
        message: `Successfully approved ${result.modifiedCount} products`,
      },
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
