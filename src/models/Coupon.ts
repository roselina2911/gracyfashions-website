import mongoose, { Schema, model, models } from 'mongoose';

export interface ICoupon {
  _id: string;
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrderAmount: number;
  expiresAt?: Date;
  active: boolean;
  usageLimit?: number;
  usedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const CouponSchema = new Schema<ICoupon>(
  {
    code: {
      type: String,
      required: [true, 'Coupon code is required'],
      trim: true,
      uppercase: true,
      unique: true,
    },
    discountType: {
      type: String,
      enum: ['percent', 'flat'],
      required: true,
    },
    value: {
      type: Number,
      required: true,
      min: [0, 'Value cannot be negative'],
    },
    minOrderAmount: {
      type: Number,
      min: [0, 'Minimum order amount cannot be negative'],
      default: 0,
    },
    expiresAt: {
      type: Date,
    },
    active: {
      type: Boolean,
      default: true,
    },
    usageLimit: {
      type: Number,
      min: [1, 'Usage limit must be at least 1'],
    },
    usedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

CouponSchema.index({ active: 1 });

const Coupon = models.Coupon || model<ICoupon>('Coupon', CouponSchema);

export default Coupon;
