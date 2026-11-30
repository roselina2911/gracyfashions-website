import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getShopProduct } from '@/lib/pricing';
import ProductDetail from './ProductDetail';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };


// Rich link previews when a product link is shared on WhatsApp / Instagram / Facebook
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await getShopProduct(id);
  if (!product) return { title: 'Saree not found | GracyFashions' };
  const title = `${product.name} - ₹${product.price} | GracyFashions`;
  const description =
    product.description?.slice(0, 160) ||
    `${product.name} from GracyFashions. Premium ${product.category} saree, free shipping across India.`;
  return {
    metadataBase: new URL(siteUrl()),
    title,
    description,
    openGraph: { title, description, images: [{ url: product.imageUrl }], type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images: [product.imageUrl] },
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = await getShopProduct(id);
  if (!product) notFound();

  // Structured data so Google can show price & availability in search results
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.images?.length ? product.images : [product.imageUrl],
    description: product.description,
    sku: product.productCode,
    brand: { '@type': 'Brand', name: 'GracyFashions' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: product.price,
      availability:
        (product.quantity || product.stock) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductDetail product={product} />
    </>
  );
}
