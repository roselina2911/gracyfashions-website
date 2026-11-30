'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import { FadeIn } from '@/components/animations';
import { getCart, type ShopProduct } from '@/lib/cartClient';

const CATEGORIES = [
  { slug: 'all', label: 'All', title: 'All Sarees', desc: 'Explore our complete collection of graceful sarees' },
  { slug: 'linen', label: 'Linen', title: 'Linen Sarees', desc: 'Breathable, comfortable linen sarees for everyday elegance' },
  { slug: 'cotton', label: 'Cotton', title: 'Cotton Sarees', desc: 'Soft, lightweight cotton sarees for all-day comfort' },
  { slug: 'jamdani', label: 'Jamdani', title: 'Jamdani Sarees', desc: 'Heritage weave with timeless elegance' },
  { slug: 'mysore-crepe', label: 'Mysore Crepe', title: 'Mysore Crepe Sarees', desc: 'Festive sophistication with luxurious drape' },
];

const PRICE_BANDS = [
  { id: 'u1000', label: 'Under ₹1,000', min: 0, max: 999 },
  { id: '1to2', label: '₹1,000 – ₹2,000', min: 1000, max: 2000 },
  { id: '2to5', label: '₹2,000 – ₹5,000', min: 2001, max: 5000 },
  { id: 'o5000', label: 'Above ₹5,000', min: 5001, max: Infinity },
];

const OCCASIONS = [
  { id: 'daily', label: 'Daily wear' },
  { id: 'office', label: 'Office wear' },
  { id: 'festive', label: 'Festive' },
  { id: 'wedding', label: 'Wedding' },
  { id: 'party', label: 'Party' },
];

type SortKey = 'new' | 'popular' | 'low' | 'high' | 'discount';

function CollectionsInner() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const category = (params?.category as string) || 'all';
  const meta = CATEGORIES.find((c) => c.slug === category) || CATEGORIES[0];

  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [sort, setSort] = useState<SortKey>('new');
  const [bands, setBands] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [occasions, setOccasions] = useState<string[]>([]);
  const [fabrics, setFabrics] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [saleOnly, setSaleOnly] = useState(searchParams.get('sale') === '1');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => setCartCount(getCart().length), []);
  useEffect(() => setQuery(searchParams.get('q') || ''), [searchParams]);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/products?category=${category}`)
      .then((r) => r.json())
      .then((d) => d.success && setProducts(d.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category]);

  // Colour options built from what's actually in stock in this collection
  const colorOptions = useMemo(() => {
    const set = new Map<string, string>();
    products.forEach((p) => (p.colors || []).forEach((c) => set.set(c.toLowerCase(), c)));
    return [...set.values()].sort();
  }, [products]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    let list = products.filter((p) => {
      const stock = p.quantity || p.stock || 0;
      if (inStockOnly && stock === 0) return false;
      if (saleOnly && !(p.offer || (p.mrp && p.mrp > p.price))) return false;
      if (bands.length) {
        const ok = bands.some((id) => {
          const b = PRICE_BANDS.find((x) => x.id === id)!;
          return p.price >= b.min && p.price <= b.max;
        });
        if (!ok) return false;
      }
      if (fabrics.length && !fabrics.includes(p.category)) return false;
      if (occasions.length && !(p.occasions || []).some((o) => occasions.includes(o))) return false;
      if (colors.length) {
        const pc = (p.colors || []).map((c) => c.toLowerCase());
        if (!colors.some((c) => pc.some((x) => x.includes(c.toLowerCase())))) return false;
      }
      if (words.length) {
        const hay = `${p.name} ${p.productCode} ${p.category} ${(p.colors || []).join(' ')} ${p.description || ''}`.toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });

    const off = (p: ShopProduct) => (p.mrp && p.mrp > p.price ? (p.mrp - p.price) / p.mrp : 0);
    list = [...list].sort((a, b) => {
      // Sold-out items always sink to the bottom
      const sa = (a.quantity || a.stock || 0) === 0 ? 1 : 0;
      const sb = (b.quantity || b.stock || 0) === 0 ? 1 : 0;
      if (sa !== sb) return sa - sb;
      switch (sort) {
        case 'low': return a.price - b.price;
        case 'high': return b.price - a.price;
        case 'popular': return (b.salesCount || 0) - (a.salesCount || 0);
        case 'discount': return off(b) - off(a);
        default: return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
    });
    return list;
  }, [products, query, sort, bands, colors, occasions, fabrics, inStockOnly, saleOnly]);

  const activeFilterCount =
    bands.length + colors.length + occasions.length + fabrics.length + (inStockOnly ? 1 : 0) + (saleOnly ? 1 : 0);
  // Only offer occasion chips that at least one saree in this collection is tagged with
  const occasionOptions = OCCASIONS.filter((o) => products.some((p) => (p.occasions || []).includes(o.id)));
  const clearAll = () => {
    setBands([]);
    setColors([]);
    setOccasions([]);
    setFabrics([]);
    setInStockOnly(false);
    setSaleOnly(false);
    setQuery('');
    if (searchParams.get('q') || searchParams.get('sale')) router.replace(`/collections/${category}`);
  };

  const toggle = (list: string[], set: (v: string[]) => void, v: string) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const Filters = (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-heading mb-3">Price</h3>
        {PRICE_BANDS.map((b) => (
          <label key={b.id} className="flex items-center gap-2 py-1 text-sm text-burgundy-700 cursor-pointer">
            <input type="checkbox" checked={bands.includes(b.id)} onChange={() => toggle(bands, setBands, b.id)} />
            {b.label}
          </label>
        ))}
      </div>
      {category === 'all' && (
        <div>
          <h3 className="text-sm font-semibold text-heading mb-3">Fabric</h3>
          {CATEGORIES.filter((c) => c.slug !== 'all').map((c) => (
            <label key={c.slug} className="flex items-center gap-2 py-1 text-sm text-burgundy-700 cursor-pointer">
              <input type="checkbox" checked={fabrics.includes(c.slug)} onChange={() => toggle(fabrics, setFabrics, c.slug)} />
              {c.label}
            </label>
          ))}
        </div>
      )}
      {occasionOptions.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-heading mb-3">Occasion</h3>
          {occasionOptions.map((o) => (
            <label key={o.id} className="flex items-center gap-2 py-1 text-sm text-burgundy-700 cursor-pointer">
              <input type="checkbox" checked={occasions.includes(o.id)} onChange={() => toggle(occasions, setOccasions, o.id)} />
              {o.label}
            </label>
          ))}
        </div>
      )}
      {colorOptions.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-heading mb-3">Colour</h3>
          <div className="flex flex-wrap gap-2">
            {colorOptions.map((c) => (
              <button
                key={c}
                onClick={() => toggle(colors, setColors, c)}
                className={`px-3 py-1 rounded-full text-xs border ${
                  colors.includes(c) ? 'bg-heading text-white border-heading' : 'bg-white text-burgundy-700 border-beige-300'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm text-burgundy-700 cursor-pointer">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
          In stock only
        </label>
        <label className="flex items-center gap-2 text-sm text-burgundy-700 cursor-pointer">
          <input type="checkbox" checked={saleOnly} onChange={(e) => setSaleOnly(e.target.checked)} />
          On sale
        </label>
      </div>
      {activeFilterCount > 0 && (
        <button onClick={clearAll} className="text-sm text-softgold-700 underline">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <main className="min-h-screen bg-beige-50">
      <Navbar cartCount={cartCount} />

      <section className="pt-28 lg:pt-36 pb-10 bg-gradient-to-br from-beige-50 via-beige-100 to-ivory-50">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <FadeIn>
            <p className="text-sm uppercase tracking-[0.3em] text-softgold-600 font-medium mb-3">Our Collection</p>
            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-heading mb-4">{meta.title}</h1>
            <p className="text-lg text-burgundy-600 max-w-2xl mx-auto">{meta.desc}</p>
          </FadeIn>
        </div>
      </section>

      <section className="py-6 bg-white border-b border-beige-200">
        <div className="container mx-auto px-4 flex flex-wrap gap-3 justify-center">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/collections/${cat.slug}`}
              className={`px-5 py-2 rounded-full text-sm transition ${
                category === cat.slug ? 'bg-heading text-white' : 'bg-beige-100 text-beige-700 hover:bg-beige-200'
              }`}
            >
              {cat.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="py-10">
        <div className="container mx-auto px-4 lg:px-8">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-burgundy-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sarees, colours, codes…"
                className="w-full pl-9 pr-3 py-2.5 rounded-full border border-beige-300 bg-white text-sm focus:outline-none focus:border-heading"
              />
            </div>
            <button
              onClick={() => setFiltersOpen(true)}
              className="lg:hidden flex items-center gap-2 px-4 py-2.5 rounded-full border border-beige-300 bg-white text-sm"
            >
              <SlidersHorizontal className="w-4 h-4" /> Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
            </button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="px-4 py-2.5 rounded-full border border-beige-300 bg-white text-sm"
              aria-label="Sort"
            >
              <option value="new">Newest first</option>
              <option value="popular">Best sellers</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
              <option value="discount">Biggest discount</option>
            </select>
            <span className="text-sm text-burgundy-600">{visible.length} saree{visible.length === 1 ? '' : 's'}</span>
          </div>

          <div className="flex gap-8">
            <aside className="hidden lg:block w-56 shrink-0">
              <div className="sticky top-32 bg-white rounded-2xl p-5 shadow-sm">{Filters}</div>
            </aside>

            <div className="flex-1">
              {loading ? (
                <div className="text-center py-20">
                  <div className="inline-block w-12 h-12 border-4 border-heading border-t-transparent rounded-full animate-spin" />
                  <p className="mt-4 text-beige-600">Loading beautiful sarees...</p>
                </div>
              ) : visible.length === 0 ? (
                <div className="text-center py-20">
                  <p className="text-xl text-beige-600 mb-4">No sarees match your selection.</p>
                  <button onClick={clearAll} className="text-softgold-600 underline">
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                  {visible.map((p) => (
                    <ProductCard key={p._id} product={p} onAdded={() => setCartCount(getCart().length)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile filter drawer */}
      {filtersOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setFiltersOpen(false)} />
          <div className="absolute bottom-0 inset-x-0 bg-white rounded-t-2xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl text-heading">Filters</h2>
              <button onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                <X className="w-6 h-6" />
              </button>
            </div>
            {Filters}
            <button
              onClick={() => setFiltersOpen(false)}
              className="mt-6 w-full py-3 rounded-full bg-heading text-white font-medium"
            >
              Show {visible.length} saree{visible.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}

export default function CollectionsPage() {
  return (
    <Suspense fallback={null}>
      <CollectionsInner />
    </Suspense>
  );
}
