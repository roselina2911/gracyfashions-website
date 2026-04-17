import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';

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
    
    // Generate order number
    const date = new Date();
    const orderNumber = `GF${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}${String(date.getSeconds()).padStart(2, '0')}`;
    
    // Create order
    const order = await Order.create({
      ...body,
      orderNumber,
    });

    // Reduce stock for each product in the order
    if (body.products && Array.isArray(body.products)) {
      const Product = (await import('@/models/Product')).default;
      
      for (const item of body.products) {
        if (item.productId && item.quantity) {
          await Product.findByIdAndUpdate(
            item.productId,
            { 
              $inc: { 
                quantity: -item.quantity,
                stock: -item.quantity
              } 
            }
          );
        }
      }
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
