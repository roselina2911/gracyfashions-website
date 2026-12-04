'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Minus, Plus, Share2, ShoppingBag, ShoppingCart, Truck, ShieldCheck, BadgeCheck, MessageCircle, Clock, Bell } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { track } from '@/lib/tracking';
import Footer from '@/components/Footer';
import ProductCard, { WishlistButton, discountPercent } from '@/components/ProductCard';
import { useCountdown } from '@/components/OfferBar';
import Reviews, { Stars } from '@/components/Reviews';
import { addToCart, getCart, getColorStock, trackRecentlyViewed, getRecentlyViewed, formatINR, type ShopProduct } from '@/lib/cartClient';

const CATEGORY_LABELS: Record<string, string> = {
  linen: 'Linen Sarees',
  cotton: 'Cotton Sarees',
  jamdani: 'Jamdani Sarees',
  'mysore-crepe': 'Mysore Crepe Sarees',
};

const OCCASION_LABELS: Record<string, string> = {
  daily: 'Daily wear',
  office: 'Office wear',
  festive: 'Festive',
  wedding: 'Wedding',
  party: 'Party',
};

function deliveryWindow() {
  const fmt = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const from = new Date(Date.now() + 3 * 86400000);
  const to = new Date(Date.now() + 5 * 86400000);
  return `${fmt(from)} – ${fmt(to)}`;
}

export default function ProductDetail({ product }: { product: ShopProduct }) {
  const router = useRouter();
  const images = product.images?.length ? product.images : [product.imageUrl];
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState<string | null>(product.colors?.length === 1 ? product.colors[0] : null);
  const [qty, setQty] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [toast, setToast] = useState('');
  const [pincode, setPincode] = useState('');
  const [pinMsg, setPinMsg] = useState('');
  const [related, setRelated] = useState<ShopProduct[]>([]);
  const [recent, setRecent] = useState<ShopProduct[]>([]);
  const [alertMsg, setAlertMsg] = useState('');
  const countdown = useCountdown(product.offer?.endsAt);

  const totalStock = product.quantity || product.stock || 0;
  const hasColors = (product.colors || []).length > 0;
  const available = color ? getColorStock(product, color) : totalStock;
  const off = discountPercent(product);

  useEffect(() => {
    setCartCount(getCart().length);
    const before = getRecentlyViewed().filter((id) => id !== product._id).slice(0, 8);
    trackRecentlyViewed(product._id);
    track('view_item', { items: [{ id: product._id, name: product.name, category: product.category, price: product.price }] });

    fetch(`/api/products/recommendations?category=${product.category}&exclude=${product._id}&limit=4`)
      .then((r) => r.json())
      .then((d) => d.success && setRelated(d.data))
      .catch(() => {});

    if (before.length) {
      fetch('/api/products?category=all')
        .then((r) => r.json())
        .then((d) => {
          if (!d.success) return;
          const byId = new Map<string, ShopProduct>(d.data.map((p: ShopProduct) => [p._id, p]));
          setRecent(before.map((id) => byId.get(id)).filter(Boolean).slice(0, 4) as ShopProduct[]);
        })
        .catch(() => {});
    }
  }, [product._id, product.category]);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const handleAdd = (goToCheckout: boolean) => {
    const res = addToCart(product, color, qty);
    if (!res.ok) {
      flash(res.message);
      return;
    }
    setCartCount(getCart().length);
    if (goToCheckout) router.push('/checkout');
    else flash('Added to cart');
  };

  const pageUrl = typeof window !== 'undefined' ? window.location.href : '';

  const share = async () => {
    const text = `${product.name} - ${formatINR(product.price)} at GracyFashions`;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text, url: pageUrl });
      } catch {
        /* cancelled */
      }
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${pageUrl}`)}`, '_blank');
    }
  };

  const notifyMe = async () => {
    const res = await fetch('/api/alerts/stock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: product._id, selectedColor: color || undefined }),
    });
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(`/product/${product._id}`)}`);
      return;
    }
    setAlertMsg("Done! We'll WhatsApp you as soon as it's back.");
  };

  const enquire = () => {
    const msg = `Hi! I'm interested in:\n\n${product.name} (#${product.productCode})${color ? `\nColour: ${color}` : ''}\nPrice: ${formatINR(product.price)}\n${pageUrl}`;
    window.open(`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const checkPincode = () => {
    if (!/^[1-9][0-9]{5}$/.test(pincode)) {
      setPinMsg('Please enter a valid 6-digit pincode.');
      return;
    }
    setPinMsg(`Free delivery to ${pincode} by ${deliveryWindow()}.`);
  };

  return (
    <main className="min-h-screen bg-beige-50">
      <Navbar cartCount={cartCount} />

      <div className="container mx-auto px-4 lg:px-8 pt-28 lg:pt-32 pb-16">
        {/* Breadcrumb */}
        <nav className="text-sm text-burgundy-600 mb-6 flex flex-wrap gap-1">
          <Link href="/" className="hover:text-heading">Home</Link> /
          <Link href={`/collections/${product.category}`} className="hover:text-heading">
            {CATEGORY_LABELS[product.category] || 'Collection'}
          </Link>{' '}
          / <span className="text-heading line-clamp-1">{product.name}</span>
        </nav>

        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Gallery */}
          <div className="flex flex-col-reverse md:flex-row gap-3">
            {images.length > 1 && (
              <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto md:max-h-[640px]">
                {images.map((src, i) => (
                  <button
                    key={src + i}
                    onClick={() => setActive(i)}
                    className={`relative w-16 h-20 md:w-20 md:h-24 shrink-0 rounded-lg overflow-hidden border-2 ${
                      i === active ? 'border-heading' : 'border-transparent'
                    }`}
                    aria-label={`View image ${i + 1}`}
                  >
                    <Image src={src} alt="" fill className="object-cover" unoptimized />
                  </button>
                ))}
              </div>
            )}
            <div
              className="relative flex-1 aspect-[3/4] bg-white rounded-2xl overflow-hidden cursor-zoom-in"
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
              }}
              onMouseLeave={() => setZoom(null)}
            >
              <Image
                src={images[active]}
                alt={product.name}
                fill
                priority
                className="object-cover transition-transform duration-200"
                style={zoom ? { transform: 'scale(2)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
                unoptimized
              />
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setActive((active - 1 + images.length) % images.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 p-2 rounded-full shadow"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-5 h-5 text-heading" />
                  </button>
                  <button
                    onClick={() => setActive((active + 1) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 p-2 rounded-full shadow"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-5 h-5 text-heading" />
                  </button>
                </>
              )}
              <WishlistButton productId={product._id} className="absolute top-4 right-4" />
            </div>
          </div>

          {/* Info */}
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-softgold-600 font-medium mb-2">
              {CATEGORY_LABELS[product.category] || product.category} · #{product.productCode}
            </p>
            <h1 className="font-serif text-3xl md:text-4xl text-heading mb-2">{product.name}</h1>
            {(product.ratingCount || 0) > 0 ? (
              <a href="#reviews" className="inline-flex items-center gap-2 text-sm text-burgundy-700 mb-4">
                <Stars value={product.ratingAvg || 0} /> {product.ratingAvg?.toFixed(1)} · {product.ratingCount} review
                {product.ratingCount === 1 ? '' : 's'}
              </a>
            ) : (
              <div className="mb-4" />
            )}

            <div className="flex items-baseline gap-3 mb-2">
              <span className="text-3xl font-semibold text-softgold-700">{formatINR(product.price)}</span>
              {product.mrp && product.mrp > product.price && (
                <>
                  <span className="text-lg text-burgundy-400 line-through">{formatINR(product.mrp)}</span>
                  <span className="text-green-700 font-semibold">{off}% OFF</span>
                </>
              )}
            </div>
            <p className="text-xs text-burgundy-500 mb-4">Inclusive of all taxes · Free shipping</p>

            {product.offer && countdown && countdown.ms > 0 && (
              <div className="flex items-center gap-2 bg-heading/5 border border-heading/20 text-heading rounded-xl px-4 py-3 mb-6">
                <Clock className="w-5 h-5" />
                <span className="text-sm">
                  <strong>{product.offer.title}</strong> price ends in{' '}
                  <span className="font-mono font-semibold">{countdown.label}</span>
                </span>
              </div>
            )}

            {hasColors && (
              <div className="mb-6">
                <p className="text-sm font-medium text-heading mb-2">
                  Colour: <span className="font-normal text-burgundy-700">{color || 'Select a colour'}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors!.map((c) => {
                    const left = getColorStock(product, c);
                    return (
                      <button
                        key={c}
                        disabled={left === 0}
                        onClick={() => {
                          setColor(c);
                          setQty(1);
                        }}
                        className={`px-4 py-2 rounded-full text-sm border transition ${
                          color === c
                            ? 'bg-heading text-white border-heading'
                            : left === 0
                              ? 'bg-gray-100 text-gray-400 border-gray-200 line-through cursor-not-allowed'
                              : 'bg-white text-burgundy-700 border-beige-300 hover:border-heading'
                        }`}
                      >
                        {c}
                        {left > 0 && left <= 3 && <span className="ml-1 text-orange-500">({left} left)</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {available > 0 ? (
              <>
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex items-center border border-beige-300 rounded-full bg-white">
                    <button onClick={() => setQty(Math.max(1, qty - 1))} className="p-3" aria-label="Decrease">
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center font-medium">{qty}</span>
                    <button onClick={() => setQty(Math.min(available, qty + 1))} className="p-3" aria-label="Increase">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  {available <= 5 && <span className="text-orange-600 text-sm font-semibold">Hurry, only {available} left!</span>}
                </div>
                <div className="grid sm:grid-cols-2 gap-3 mb-3">
                  <button
                    onClick={() => handleAdd(false)}
                    className="py-3.5 rounded-full border-2 border-heading text-heading font-medium hover:bg-heading hover:text-white transition flex items-center justify-center gap-2"
                  >
                    <ShoppingCart className="w-5 h-5" /> Add to cart
                  </button>
                  <button
                    onClick={() => handleAdd(true)}
                    className="py-3.5 rounded-full bg-heading text-white font-medium hover:bg-burgundy-800 transition flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="w-5 h-5" /> Buy now
                  </button>
                </div>
              </>
            ) : (
              <div className="mb-3 p-4 rounded-xl bg-red-50">
                <p className="text-red-700 font-medium mb-3">
                  {hasColors && color ? `"${color}" is sold out.` : 'Sold out'}
                </p>
                {alertMsg ? (
                  <p className="text-green-700 text-sm">{alertMsg}</p>
                ) : (
                  <button
                    onClick={notifyMe}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-heading text-white text-sm"
                  >
                    <Bell className="w-4 h-4" /> Notify me on WhatsApp when it&apos;s back
                  </button>
                )}
              </div>
            )}

            <div className="flex gap-3 mb-8">
              <button
                onClick={enquire}
                className="flex-1 py-3 rounded-full bg-green-600 text-white font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-5 h-5" /> Ask on WhatsApp
              </button>
              <button
                onClick={share}
                className="px-5 py-3 rounded-full border border-beige-300 bg-white text-burgundy-700 hover:border-heading flex items-center gap-2"
              >
                <Share2 className="w-5 h-5" /> Share
              </button>
            </div>

            {/* Delivery check */}
            <div className="bg-white rounded-xl p-4 mb-6 border border-beige-200">
              <p className="text-sm font-medium text-heading mb-2 flex items-center gap-2">
                <Truck className="w-4 h-4" /> Check delivery
              </p>
              <div className="flex gap-2">
                <input
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter pincode"
                  inputMode="numeric"
                  className="flex-1 border border-beige-300 rounded-lg px-3 py-2 text-sm"
                />
                <button onClick={checkPincode} className="px-4 py-2 rounded-lg bg-beige-100 text-heading text-sm font-medium">
                  Check
                </button>
              </div>
              {pinMsg && <p className="text-sm text-burgundy-700 mt-2">{pinMsg}</p>}
            </div>

            <div className="grid grid-cols-3 gap-3 mb-8 text-center text-xs text-burgundy-700">
              <div className="bg-white rounded-xl p-3 border border-beige-200">
                <Truck className="w-5 h-5 mx-auto mb-1 text-softgold-600" /> Free shipping
              </div>
              <div className="bg-white rounded-xl p-3 border border-beige-200">
                <ShieldCheck className="w-5 h-5 mx-auto mb-1 text-softgold-600" /> Secure payment
              </div>
              <div className="bg-white rounded-xl p-3 border border-beige-200">
                <BadgeCheck className="w-5 h-5 mx-auto mb-1 text-softgold-600" /> Direct from makers
              </div>
            </div>

            <p className="text-xs text-burgundy-600 -mt-5 mb-6">
              All sales are final: no returns or exchanges.{' '}
              <Link href="/refund-policy" className="underline hover:text-heading">See policy</Link>
            </p>

            {(product.occasions || []).length > 0 && (
              <p className="text-sm text-burgundy-700 mb-4">
                <span className="font-medium text-heading">Perfect for:</span>{' '}
                {product.occasions!.map((o) => OCCASION_LABELS[o] || o).join(', ')}
              </p>
            )}

            {product.description && (
              <div>
                <h2 className="font-serif text-xl text-heading mb-2">About this saree</h2>
                <p className="text-burgundy-700 whitespace-pre-line leading-relaxed">{product.description}</p>
              </div>
            )}
          </div>
        </div>

        <Reviews productId={product._id} />

        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="font-serif text-2xl md:text-3xl text-heading mb-6">You may also like</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {related.map((p) => (
                <ProductCard key={p._id} product={p} onAdded={() => setCartCount(getCart().length)} />
              ))}
            </div>
          </section>
        )}

        {recent.length > 0 && (
          <section className="mt-16">
            <h2 className="font-serif text-2xl md:text-3xl text-heading mb-6">Recently viewed</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {recent.map((p) => (
                <ProductCard key={p._id} product={p} onAdded={() => setCartCount(getCart().length)} />
              ))}
            </div>
          </section>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-heading text-white px-5 py-3 rounded-full shadow-lg text-sm flex items-center gap-3">
          {toast}
          {toast === 'Added to cart' && (
            <Link href="/cart" className="underline font-semibold">View cart</Link>
          )}
        </div>
      )}

      <Footer />
    </main>
  );
}
