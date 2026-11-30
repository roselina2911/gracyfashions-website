import { Schema, model, models } from 'mongoose';

// A time-boxed sale. While `now` is between startsAt and endsAt (and active is true)
// the discount is applied automatically to matching products across the site,
// the homepage banner shows it with a countdown, and it switches off by itself at endsAt.
export interface IOffer {
  _id: string;
  title: string; // e.g. "Diwali Festive Sale"
  bannerText?: string; // e.g. "Flat 20% off all Linen sarees"
  discountType: 'percent' | 'flat';
  value: number;
  categories: string[]; // empty = all categories
  productCodes: string[]; // optional: restrict to specific products
  startsAt: Date;
  endsAt: Date;
  active: boolean;
  announce: boolean; // send a WhatsApp announcement to opted-in customers when it goes live
  announcedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OfferSchema = new Schema<IOffer>(
  {
    title: { type: String, required: [true, 'Offer title is required'], trim: true },
    bannerText: { type: String, trim: true },
    discountType: { type: String, enum: ['percent', 'flat'], required: true },
    value: { type: Number, required: true, min: [0, 'Value cannot be negative'] },
    categories: { type: [String], default: [] },
    productCodes: { type: [String], default: [] },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
    announce: { type: Boolean, default: false },
    announcedAt: { type: Date },
  },
  { timestamps: true }
);

OfferSchema.index({ active: 1, startsAt: 1, endsAt: 1 });

const Offer = models.Offer || model<IOffer>('Offer', OfferSchema);

export default Offer;
