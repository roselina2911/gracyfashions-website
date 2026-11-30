import dbConnect from '@/lib/mongodb';
import Review from '@/models/Review';
import Product from '@/models/Product';

// Keeps Product.ratingAvg / ratingCount in step with approved reviews.
export async function recomputeRating(productId: string) {
  await dbConnect();
  const [agg] = await Review.aggregate([
    { $match: { productId, approved: true } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { ratingAvg: agg ? Math.round(agg.avg * 10) / 10 : 0, ratingCount: agg?.count || 0 }
  );
}
