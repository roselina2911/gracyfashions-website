import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/account', '/cart', '/checkout', '/payment', '/order-success', '/login'] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
