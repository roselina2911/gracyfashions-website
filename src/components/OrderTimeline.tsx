import Link from 'next/link';
import { Check, Package, Truck, Home, XCircle, Clock } from 'lucide-react';

export interface TrackedOrder {
  orderNumber: string;
  createdAt: string;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  statusHistory: { status: string; at: string }[];
  city?: string;
  products: { productId: string; productName: string; selectedColor?: string; quantity: number; price: number }[];
}

const STEPS = [
  { key: 'pending', label: 'Order placed', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', icon: Check },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Home },
];

const fmt = (d: string) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function OrderTimeline({ order }: { order: TrackedOrder }) {
  const reached = order.status === 'cancelled' ? -1 : STEPS.findIndex((s) => s.key === order.status);
  const when = (key: string) => {
    if (key === 'pending') return order.createdAt;
    return [...(order.statusHistory || [])].reverse().find((h) => h.status === key)?.at;
  };

  return (
    <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-5">
        <div>
          <p className="font-mono text-sm text-burgundy-600">#{order.orderNumber}</p>
          <p className="text-xs text-burgundy-500">Placed {fmt(order.createdAt)}</p>
        </div>
        <div className="text-right">
          <p className="font-semibold text-heading">₹{order.totalAmount.toLocaleString('en-IN')}</p>
          <p className="text-xs text-burgundy-500 uppercase">
            {order.paymentMethod} · {order.paymentStatus}
          </p>
        </div>
      </div>

      {order.status === 'cancelled' ? (
        <p className="flex items-center gap-2 text-red-700 bg-red-50 rounded-lg p-3 text-sm mb-4">
          <XCircle className="w-5 h-5" /> This order was cancelled.
        </p>
      ) : (
        <ol className="grid grid-cols-4 gap-1 mb-5">
          {STEPS.map((s, i) => {
            const done = i <= reached;
            const Icon = s.icon;
            const t = done ? when(s.key) : undefined;
            return (
              <li key={s.key} className="flex flex-col items-center text-center relative">
                {i > 0 && (
                  <span className={`absolute top-4 right-1/2 w-full h-0.5 -z-0 ${i <= reached ? 'bg-green-500' : 'bg-beige-200'}`} />
                )}
                <span
                  className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${
                    done ? 'bg-green-500 text-white' : 'bg-beige-100 text-beige-500'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className={`mt-2 text-xs ${done ? 'text-heading font-medium' : 'text-burgundy-400'}`}>{s.label}</span>
                {t && <span className="text-[10px] text-burgundy-500">{fmt(t)}</span>}
              </li>
            );
          })}
        </ol>
      )}

      {(order.courierName || order.trackingNumber) && (
        <div className="bg-beige-50 rounded-lg p-3 text-sm mb-4 flex flex-wrap items-center gap-2">
          <Package className="w-4 h-4 text-softgold-700" />
          <span>
            {order.courierName || 'Courier'}
            {order.trackingNumber && <> · AWB <span className="font-mono">{order.trackingNumber}</span></>}
          </span>
          {order.trackingUrl && (
            <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="ml-auto text-softgold-700 underline">
              Track with courier
            </a>
          )}
        </div>
      )}

      <ul className="divide-y divide-beige-100 text-sm">
        {order.products.map((p, i) => (
          <li key={i} className="py-2 flex justify-between gap-3">
            <Link href={`/product/${p.productId}`} className="text-heading hover:underline">
              {p.productName}
              {p.selectedColor && <span className="text-burgundy-500"> · {p.selectedColor}</span>} × {p.quantity}
            </Link>
            <span className="text-burgundy-700">₹{(p.price * p.quantity).toLocaleString('en-IN')}</span>
          </li>
        ))}
      </ul>

      {order.status === 'delivered' && order.products[0] && (
        <Link
          href={`/product/${order.products[0].productId}#reviews`}
          className="mt-4 inline-block text-sm text-softgold-700 underline"
        >
          Loved it? Write a review with photos
        </Link>
      )}
    </div>
  );
}
