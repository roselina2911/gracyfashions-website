import type { MetadataRoute } from 'next';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import { siteUrl } from '@/lib/site';

export const revalidate = 3600; // rebuilt at most once an hour

// Tells Google (Search Console) which pages exist.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const fixed = ['', '/collections/all', '/collections/linen', '/collections/cotton', '/collections/jamdani', '/collections/mysore-crepe',
    '/about', '/contact', '/shipping-policy', '/refund-policy', '/privacy-policy', '/terms'];
  const pages: MetadataRoute.Sitemap = fixed.map((p) => ({ url: `${base}${p}`, changeFrequency: 'weekly', priority: p === '' ? 1 : 0.6 }));
  try {
    await dbConnect();
    const products = await Product.find({ approved: true }, { _id: 1, updatedAt: 1 }).lean<any[]>();
    for (const p of products) {
      pages.push({ url: `${base}/product/${p._id}`, lastModified: p.updatedAt, changeFrequency: 'weekly', priority: 0.8 });
    }
  } catch (error) {
    console.error('Sitemap product lookup failed:', error);
  }
  return pages;
}
