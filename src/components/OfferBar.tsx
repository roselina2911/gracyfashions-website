'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';

export interface LiveOffer {
  _id: string;
  title: string;
  bannerText?: string;
  discountType: 'percent' | 'flat';
  value: number;
  categories: string[];
  endsAt: string;
}

// Shared fetch so the bar and any page sections don't each hit the API.
let offersPromise: Promise<LiveOffer[]> | null = null;
export function fetchLiveOffers(): Promise<LiveOffer[]> {
  if (!offersPromise) {
    offersPromise = fetch('/api/offers/active')
      .then((r) => r.json())
      .then((d) => (d.success ? d.data : []))
      .catch(() => []);
  }
  return offersPromise;
}

export function useCountdown(endsAt?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [endsAt]);
  if (!endsAt) return null;
  const ms = Math.max(0, new Date(endsAt).getTime() - now);
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return { ms, d, h, m, s, label: `${d > 0 ? `${d}d ` : ''}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` };
}

export function offerHeadline(o: LiveOffer) {
  return o.bannerText || `${o.title}: ${o.discountType === 'percent' ? `${o.value}% OFF` : `₹${o.value} OFF`}`;
}

export default function OfferBar() {
  const [offers, setOffers] = useState<LiveOffer[]>([]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    fetchLiveOffers().then(setOffers);
  }, []);

  useEffect(() => {
    if (offers.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % offers.length), 5000);
    return () => clearInterval(t);
  }, [offers.length]);

  const offer = offers[idx];
  const countdown = useCountdown(offer?.endsAt);

  if (!offer || (countdown && countdown.ms === 0)) return null;

  const href = offer.categories?.length === 1 ? `/collections/${offer.categories[0]}` : '/collections/all?sale=1';

  return (
    <Link
      href={href}
      className="block bg-gradient-to-r from-heading via-burgundy-700 to-heading text-white text-xs sm:text-sm h-8 overflow-hidden"
    >
      <div className="container mx-auto px-4 h-full flex items-center justify-center gap-2 sm:gap-3 whitespace-nowrap">
        <Sparkles className="w-4 h-4 text-softgold-300 shrink-0" />
        <span className="font-medium truncate">{offerHeadline(offer)}</span>
        {countdown && (
          <span className="hidden sm:inline font-mono bg-white/15 rounded px-2 py-0.5">Ends in {countdown.label}</span>
        )}
        <span className="underline underline-offset-2 shrink-0">Shop now</span>
      </div>
    </Link>
  );
}
