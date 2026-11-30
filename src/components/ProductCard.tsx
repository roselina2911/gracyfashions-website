'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { addToCart, getWishlist, toggleWishlist, formatINR, type ShopProduct } from '@/lib/cartClient';

export function discountPercent(p: { price: number; mrp?: number }) {
  return p.mrp && p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
}

export function WishlistButton({ productId, className = '' }: { productId: string; className?: string }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const sync = () => setSaved(getWishlist().includes(productId));
    sync();
    window.addEventListener('gf:wishlist', sync);
    return () => window.removeEventListener('gf:wishlist', sync);
  }, [productId]);

  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setSaved(toggleWishlist(productId));
      }}
      aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
      className={`rounded-full bg-white/90 hover:bg-white shadow p-2 transition ${className}`}
    >
      <Heart className={`w-5 h-5 ${saved ? 'fill-burgundy-500 text-burgundy-500' : 'text-burgundy-700'}`} />
    </button>
  );
}

export default function ProductCard({ product, onAdded }: { product: ShopProduct; onAdded?: () => void }) {
  const router = useRouter();
  const images = product.images?.length ? product.images : [product.imageUrl];
  const stock = product.quantity || product.stock || 0;
  const soldOut = stock === 0;
  const off = discountPercent(product);
  const href = `/product/${product._id}`;

  const quickAdd = () => {
    if ((product.colors || []).length > 0) {
      router.push(href); // colour must be chosen on the product page
      return;
    }
    const res = addToCart(product);
    if (!res.ok) alert(res.message);
    else onAdded?.();
  };

  return (
    <motion.div
      className={`bg-white rounded-2xl overflow-hidden shadow-sm group h-full flex flex-col ${soldOut ? 'opacity-70' : ''}`}
      whileHover={{ y: -6, boxShadow: '0 20px 40px rgba(0,0,0,0.08)' }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <Link href={href} className="relative block aspect-[3/4] bg-beige-100 overflow-hidden">
        <Image
          src={images[0]}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 50vw, 25vw"
          className={`object-cover transition-opacity duration-500 ${images[1] ? 'group-hover:opacity-0' : 'group-hover:scale-105 transition-transform'}`}
          unoptimized
        />
        {images[1] && (
          <Image
            src={images[1]}
            alt=""
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            unoptimized
          />
        )}

        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
          {product.offer && (
            <span className="bg-heading text-white px-2.5 py-1 rounded-full text-[11px] font-bold shadow">
              {product.offer.title}
            </span>
          )}
          {off > 0 && (
            <span className="bg-green-600 text-white px-2.5 py-1 rounded-full text-[11px] font-bold shadow">{off}% OFF</span>
          )}
        </div>
        <WishlistButton productId={product._id} className="absolute top-3 right-3" />

        {soldOut ? (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <span className="bg-red-600 text-white px-5 py-2 rounded-full font-bold shadow">SOLD OUT</span>
          </div>
        ) : stock <= 5 ? (
          <span className="absolute bottom-3 left-3 bg-orange-500 text-white px-2.5 py-1 rounded-full text-[11px] font-bold shadow">
            Only {stock} left
          </span>
        ) : null}
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <Link href={href} className="font-serif text-lg text-heading hover:text-softgold-600 transition line-clamp-2">
          {product.name}
        </Link>
        {(product.ratingCount || 0) > 0 && (
          <p className="flex items-center gap-1 text-xs text-burgundy-700 mt-1">
            <Star className="w-3.5 h-3.5 fill-softgold-500 text-softgold-500" />
            {product.ratingAvg?.toFixed(1)} ({product.ratingCount})
          </p>
        )}
        {product.colors && product.colors.length > 0 && (
          <p className="text-xs text-burgundy-600 mt-1 line-clamp-1">{product.colors.length} colour{product.colors.length > 1 ? 's' : ''}: {product.colors.join(', ')}</p>
        )}
        <div className="flex items-baseline gap-2 mt-2 mb-3">
          <span className="text-xl font-semibold text-softgold-700">{formatINR(product.price)}</span>
          {product.mrp && product.mrp > product.price && (
            <span className="text-sm text-burgundy-400 line-through">{formatINR(product.mrp)}</span>
          )}
        </div>
        <button
          onClick={quickAdd}
          disabled={soldOut}
          className={`mt-auto w-full py-2.5 rounded-full text-sm font-medium transition flex items-center justify-center gap-2 ${
            soldOut ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-heading text-white hover:bg-burgundy-800'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          {soldOut ? 'Sold out' : (product.colors || []).length > 0 ? 'Choose colour' : 'Add to cart'}
        </button>
      </div>
    </motion.div>
  );
}
