import type { ICoupon } from '@/models/Coupon';

export interface CouponValidationResult {
  valid: boolean;
  error?: string;
  discountAmount?: number;
}

export function evaluateCoupon(coupon: ICoupon | null, cartTotal: number): CouponValidationResult {
  if (!coupon) {
    return { valid: false, error: 'Invalid coupon code' };
  }
  if (!coupon.active) {
    return { valid: false, error: 'This coupon is no longer active' };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, error: 'This coupon has expired' };
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, error: 'This coupon has reached its usage limit' };
  }
  if (cartTotal < coupon.minOrderAmount) {
    return {
      valid: false,
      error: `Minimum order amount for this coupon is ₹${coupon.minOrderAmount}`,
    };
  }

  const discountAmount =
    coupon.discountType === 'percent'
      ? Math.round((cartTotal * coupon.value) / 100)
      : Math.min(coupon.value, cartTotal);

  return { valid: true, discountAmount };
}
