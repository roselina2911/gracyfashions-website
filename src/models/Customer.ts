import { Schema, model, models } from 'mongoose';

export interface ICustomer {
  _id: string;
  phone: string; // normalised: 91XXXXXXXXXX
  name?: string;
  email?: string;
  address?: { address?: string; city?: string; state?: string; pincode?: string };
  whatsappOptIn: boolean; // marketing / follow-up messages (order updates are always sent)
  optInAt?: Date;
  wishlist: { productId: string; priceWhenSaved: number; addedAt: Date; lastNotifiedPrice?: number }[];
  recentlyViewed: { productId: string; viewedAt: Date; count: number }[];
  cart: {
    items: { productId: string; quantity: number; selectedColor?: string }[];
    updatedAt?: Date;
    remindedAt?: Date;
  };
  browseRemindedAt?: Date;
  lastSeenAt?: Date;
  lastMarketingAt?: Date; // frequency cap for promotional messages
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    phone: { type: String, required: true, unique: true, trim: true },
    name: { type: String, trim: true },
    email: { type: String, trim: true },
    address: {
      address: String,
      city: String,
      state: String,
      pincode: String,
    },
    whatsappOptIn: { type: Boolean, default: false },
    optInAt: Date,
    wishlist: {
      type: [{ productId: String, priceWhenSaved: Number, addedAt: Date, lastNotifiedPrice: Number }],
      default: [],
    },
    recentlyViewed: {
      type: [{ productId: String, viewedAt: Date, count: Number }],
      default: [],
    },
    cart: {
      items: { type: [{ productId: String, quantity: Number, selectedColor: String }], default: [] },
      updatedAt: Date,
      remindedAt: Date,
    },
    browseRemindedAt: Date,
    lastSeenAt: Date,
    lastMarketingAt: Date,
  },
  { timestamps: true }
);

CustomerSchema.index({ whatsappOptIn: 1, 'cart.updatedAt': 1 });

const Customer = models.Customer || model<ICustomer>('Customer', CustomerSchema);
export default Customer;
