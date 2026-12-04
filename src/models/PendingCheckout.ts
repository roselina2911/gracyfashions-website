import { Schema, model, models } from 'mongoose';

// Everything needed to create the order, saved when the Razorpay payment window is opened.
// The order is then created exactly once: by the browser after payment, or by the Razorpay
// webhook if the customer closed the page before that happened.
export interface IPendingCheckout {
  razorpayOrderId: string;
  amountPaise: number;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: { address: string; city: string; state: string; pincode: string };
  whatsappOptIn: boolean;
  lines: {
    productId: string;
    productCode: string;
    productName: string;
    category: string;
    selectedColor?: string;
    quantity: number;
    price: number;
    subtotal: number;
  }[];
  totalAmount: number;
  couponCode?: string;
  discountAmount: number;
  stockWarning?: string;
  attribution?: { utmSource?: string; utmMedium?: string; utmCampaign?: string; utmContent?: string; referrer?: string; landingPage?: string };
  visitorId?: string;
  tracking?: { fbp?: string; fbc?: string; ip?: string; userAgent?: string };
  claimedAt?: Date | null;
  orderId?: string;
  createdAt: Date;
}

const PendingCheckoutSchema = new Schema<IPendingCheckout>(
  {
    razorpayOrderId: { type: String, required: true, unique: true },
    amountPaise: { type: Number, required: true },
    customerId: String,
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true },
    customerEmail: String,
    shippingAddress: {
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    whatsappOptIn: { type: Boolean, default: true },
    lines: [
      {
        productId: String,
        productCode: String,
        productName: String,
        category: String,
        selectedColor: String,
        quantity: Number,
        price: Number,
        subtotal: Number,
      },
    ],
    totalAmount: { type: Number, required: true },
    couponCode: String,
    discountAmount: { type: Number, default: 0 },
    stockWarning: String,
    attribution: {
      utmSource: String,
      utmMedium: String,
      utmCampaign: String,
      utmContent: String,
      referrer: String,
      landingPage: String,
    },
    visitorId: String,
    tracking: { fbp: String, fbc: String, ip: String, userAgent: String },
    claimedAt: { type: Date, default: null },
    orderId: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Kept 30 days (long enough for Razorpay webhook retries), then removed automatically
PendingCheckoutSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 3600 });

const PendingCheckout = models.PendingCheckout || model<IPendingCheckout>('PendingCheckout', PendingCheckoutSchema);
export default PendingCheckout;
