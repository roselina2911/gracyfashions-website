import mongoose, { Schema, model, models } from 'mongoose';

export interface IOrder {
  _id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: {
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
  products: {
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
  paymentMethod: 'cod' | 'online';
  paymentStatus: 'pending' | 'paid' | 'failed';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  notes?: string;
  customerId?: string;
  whatsappOptIn?: boolean;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  statusHistory?: { status: string; at: Date }[];
  attribution?: { utmSource?: string; utmMedium?: string; utmCampaign?: string; utmContent?: string; referrer?: string; landingPage?: string };
  visitorId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    customerPhone: {
      type: String,
      required: [true, 'Customer phone is required'],
      trim: true,
    },
    customerEmail: {
      type: String,
      trim: true,
    },
    shippingAddress: {
      address: {
        type: String,
        required: true,
        trim: true,
      },
      city: {
        type: String,
        required: true,
        trim: true,
      },
      state: {
        type: String,
        required: true,
        trim: true,
      },
      pincode: {
        type: String,
        required: true,
        trim: true,
      },
    },
    products: [
      {
        productId: {
          type: String,
          required: true,
        },
        productCode: {
          type: String,
          required: true,
        },
        productName: {
          type: String,
          required: true,
        },
        category: {
          type: String,
          required: true,
        },
        selectedColor: {
          type: String,
          trim: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        subtotal: {
          type: Number,
          required: true,
          min: 0,
        },
      },
    ],
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    discountAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['cod', 'online'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
    },
    razorpayOrderId: {
      type: String,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    notes: {
      type: String,
      trim: true,
    },
    customerId: { type: String },
    whatsappOptIn: { type: Boolean, default: true },
    courierName: { type: String, trim: true },
    trackingNumber: { type: String, trim: true },
    trackingUrl: { type: String, trim: true },
    statusHistory: {
      type: [{ status: String, at: Date }],
      default: [],
    },
    attribution: {
      utmSource: String,
      utmMedium: String,
      utmCampaign: String,
      utmContent: String,
      referrer: String,
      landingPage: String,
    },
    visitorId: String,
  },
  {
    timestamps: true,
  }
);

// Indexes
OrderSchema.index({ status: 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ customerPhone: 1 });
OrderSchema.index({ customerId: 1 });
OrderSchema.index({ paymentStatus: 1 });

const Order = models.Order || model<IOrder>('Order', OrderSchema);

export default Order;
