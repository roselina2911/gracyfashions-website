import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';

// Orders belonging to a customer: linked by id, or placed as a guest with the same mobile number.
export async function findCustomerOrders(customerId: string, phone: string, limit = 50) {
  await dbConnect();
  const last10 = phone.slice(-10);
  return Order.find({
    $or: [{ customerId }, { customerPhone: { $regex: `${last10}$` } }],
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}

// Public-safe view of an order for tracking pages.
export function trackingView(o: any) {
  return {
    orderNumber: o.orderNumber,
    createdAt: o.createdAt,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    totalAmount: o.totalAmount,
    discountAmount: o.discountAmount,
    courierName: o.courierName,
    trackingNumber: o.trackingNumber,
    trackingUrl: o.trackingUrl,
    statusHistory: o.statusHistory || [],
    city: o.shippingAddress?.city,
    products: (o.products || []).map((p: any) => ({
      productId: p.productId,
      productName: p.productName,
      selectedColor: p.selectedColor,
      quantity: p.quantity,
      price: p.price,
    })),
  };
}
