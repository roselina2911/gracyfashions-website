import { track } from '@/lib/tracking';
// Browser-side cart & wishlist helpers (localStorage). Safe to import only from client components.

export interface CartLine {
  _id: string;
  productCode: string;
  name: string;
  category: string;
  price: number;
  imageUrl: string;
  quantity: number;
  stock: number;
  selectedColor?: string;
  offerTitle?: string;
}

export interface ShopProduct {
  _id: string;
  productCode: string;
  name: string;
  category: string;
  price: number;
  regularPrice?: number;
  mrp?: number;
  quantity: number;
  stock: number;
  imageUrl: string;
  images?: string[];
  description?: string;
  colors?: string[];
  colorStock?: Record<string, number>;
  salesCount?: number;
  createdAt?: string;
  offer?: { title: string; endsAt: string };
  occasions?: string[];
  ratingAvg?: number;
  ratingCount?: number;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(`gf:${key}`));
  } catch {
    /* storage unavailable */
  }
}

// ---- Account sync (only when logged in) ----
export const isLoggedIn = () => {
  try {
    return localStorage.getItem('gf_logged_in') === '1';
  } catch {
    return false;
  }
};
export function setLoggedIn(v: boolean) {
  try {
    if (v) localStorage.setItem('gf_logged_in', '1');
    else localStorage.removeItem('gf_logged_in');
    window.dispatchEvent(new Event('gf:auth'));
  } catch {
    /* ignore */
  }
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSync: Record<string, unknown> = {};
function queueSync(part: Record<string, unknown>) {
  if (typeof window === 'undefined' || !isLoggedIn()) return;
  pendingSync = { ...pendingSync, ...part };
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    const body = pendingSync;
    pendingSync = {};
    fetch('/api/account/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    }).then((r) => {
      if (r.status === 401) setLoggedIn(false);
    }).catch(() => {});
  }, 800);
}

export const getCart = () => read<CartLine[]>('cart', []);
export const saveCart = (cart: CartLine[]) => {
  write('cart', cart);
  queueSync({ cart: cart.map((i) => ({ productId: i._id, quantity: i.quantity, selectedColor: i.selectedColor })) });
};
export function clearCart() {
  try {
    localStorage.removeItem('cart');
  } catch {
    /* ignore */
  }
  queueSync({ cart: [] });
}

export function getColorStock(product: ShopProduct, color: string): number {
  const cs = product.colorStock || {};
  if (color in cs) return cs[color];
  return product.quantity || product.stock || 0;
}

export type AddResult = { ok: true } | { ok: false; message: string };

export function addToCart(product: ShopProduct, chosenColor?: string | null, qty = 1): AddResult {
  const totalStock = product.quantity || product.stock || 0;
  const hasColors = (product.colors || []).length > 0;
  if (totalStock === 0) return { ok: false, message: 'This product is out of stock.' };
  if (hasColors && !chosenColor) return { ok: false, message: 'Please select a color first.' };

  const available = chosenColor ? getColorStock(product, chosenColor) : totalStock;
  if (available === 0) return { ok: false, message: `Sorry, "${chosenColor}" is sold out.` };

  const cart = getCart();
  const existing = cart.find(
    (i) => i._id === product._id && (i.selectedColor || '') === (chosenColor || '')
  );
  if (existing) {
    if (existing.quantity + qty > available) {
      return { ok: false, message: `Only ${available} piece(s) available.` };
    }
    existing.quantity += qty;
    existing.price = product.price;
  } else {
    cart.push({
      _id: product._id,
      productCode: product.productCode,
      name: product.name,
      category: product.category,
      price: product.price,
      imageUrl: product.imageUrl,
      quantity: Math.min(qty, available),
      stock: available,
      ...(chosenColor ? { selectedColor: chosenColor } : {}),
      ...(product.offer ? { offerTitle: product.offer.title } : {}),
    });
  }
  saveCart(cart);
  track('add_to_cart', {
    items: [{ id: product._id, name: product.name, category: product.category, price: product.price, quantity: qty }],
  });
  return { ok: true };
}

// Re-prices the saved cart against the server (live offers, current price, stock).
export async function refreshCartPrices(): Promise<CartLine[]> {
  const cart = getCart();
  if (cart.length === 0) return cart;
  try {
    const res = await fetch('/api/cart/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.map((i) => ({ productId: i._id, quantity: i.quantity, selectedColor: i.selectedColor })),
      }),
    });
    const data = await res.json();
    if (!data.success) return cart;
    const lines: any[] = data.data.lines;
    const updated: CartLine[] = cart
      .map((item) => {
        const line = lines.find(
          (l) => l.productId === item._id && (l.selectedColor || '') === (item.selectedColor || '')
        );
        if (!line) return null; // product removed/unapproved
        return { ...item, price: line.price, stock: line.available, offerTitle: line.offerTitle };
      })
      .filter(Boolean) as CartLine[];
    saveCart(updated);
    return updated;
  } catch {
    return cart;
  }
}

// ---- Wishlist ----
export const getWishlist = () => read<string[]>('wishlist', []);
export function toggleWishlist(productId: string): boolean {
  const list = getWishlist();
  const idx = list.indexOf(productId);
  if (idx >= 0) list.splice(idx, 1);
  else list.unshift(productId);
  write('wishlist', list);
  queueSync({ wishlist: list });
  return idx < 0; // true = now in wishlist
}

// ---- Recently viewed ----
export const getRecentlyViewed = () => read<string[]>('recentlyViewed', []);
export function trackRecentlyViewed(productId: string) {
  const list = getRecentlyViewed().filter((id) => id !== productId);
  list.unshift(productId);
  write('recentlyViewed', list.slice(0, 12));
  queueSync({ viewed: productId });
}

// After login: merge the account's saved wishlist into this browser, then push the merged state up.
export function mergeAfterLogin(serverWishlist: string[]) {
  const local = getWishlist();
  const merged = [...new Set([...local, ...serverWishlist])];
  write('wishlist', merged);
  setLoggedIn(true);
  queueSync({
    wishlist: merged,
    cart: getCart().map((i) => ({ productId: i._id, quantity: i.quantity, selectedColor: i.selectedColor })),
  });
}

export function formatINR(n: number) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}
