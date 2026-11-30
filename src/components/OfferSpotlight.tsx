'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame } from 'lucide-react';
import { fetchLiveOffers, offerHeadline, useCountdown, type LiveOffer } from '@/components/OfferBar';

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="bg-white/10 backdrop-blur rounded-xl px-3 py-2 sm:px-5 sm:py-3 min-w-[64px]">
      <div className="font-mono text-2xl sm:text-4xl font-semibold">{String(value).padStart(2, '0')}</div>
      <div className="text-[10px] sm:text-xs uppercase tracking-widest text-white/70">{label}</div>
    </div>
  );
}

// Big homepage sale section. Renders nothing unless an offer is live right now.
export default function OfferSpotlight() {
  const [offer, setOffer] = useState<LiveOffer | null>(null);
  useEffect(() => {
    fetchLiveOffers().then((o) => setOffer(o[0] || null));
  }, []);
  const c = useCountdown(offer?.endsAt);
  if (!offer || !c || c.ms === 0) return null;

  const href = offer.categories?.length === 1 ? `/collections/${offer.categories[0]}` : '/collections/all?sale=1';

  return (
    <section className="bg-gradient-to-br from-heading via-burgundy-800 to-heading text-white py-14">
      <div className="container mx-auto px-4 lg:px-8 text-center">
        <p className="inline-flex items-center gap-2 text-softgold-300 uppercase tracking-[0.3em] text-xs sm:text-sm mb-3">
          <Flame className="w-4 h-4" /> Limited time
        </p>
        <h2 className="font-serif text-3xl sm:text-5xl mb-3">{offer.title}</h2>
        <p className="text-white/85 text-base sm:text-lg mb-8">{offerHeadline(offer)}</p>
        <div className="flex justify-center gap-2 sm:gap-4 mb-8">
          <Unit value={c.d} label="Days" />
          <Unit value={c.h} label="Hours" />
          <Unit value={c.m} label="Mins" />
          <Unit value={c.s} label="Secs" />
        </div>
        <Link
          href={href}
          className="inline-block bg-softgold-500 hover:bg-softgold-600 text-heading font-semibold px-8 py-3.5 rounded-full transition"
        >
          Shop the sale
        </Link>
      </div>
    </section>
  );
}
