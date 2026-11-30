import { Schema, model, models } from 'mongoose';

export interface IReview {
  _id: string;
  productId: string;
  customerId: string;
  name: string;
  rating: number; // 1-5
  title?: string;
  text?: string;
  photos: string[];
  verifiedPurchase: boolean;
  approved: boolean; // admin moderation
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    productId: { type: String, required: true },
    customerId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 120 },
    text: { type: String, trim: true, maxlength: 2000 },
    photos: { type: [String], default: [] },
    verifiedPurchase: { type: Boolean, default: false },
    approved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ReviewSchema.index({ productId: 1, approved: 1, createdAt: -1 });
ReviewSchema.index({ productId: 1, customerId: 1 }, { unique: true }); // one review per customer per product

const Review = models.Review || model<IReview>('Review', ReviewSchema);
export default Review;
