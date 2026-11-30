'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, BadgeCheck, Camera, X } from 'lucide-react';

export function Stars({ value, size = 'w-4 h-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${size} ${i <= Math.round(value) ? 'fill-softgold-500 text-softgold-500' : 'text-beige-300'}`}
        />
      ))}
    </span>
  );
}

interface ReviewData {
  avg: number;
  count: number;
  distribution: { star: number; count: number }[];
  reviews: {
    _id: string;
    name: string;
    rating: number;
    title?: string;
    text?: string;
    photos: string[];
    verifiedPurchase: boolean;
    createdAt: string;
  }[];
  mine: { rating: number; approved: boolean } | null;
  loggedIn: boolean;
}

export default function Reviews({ productId }: { productId: string }) {
  const [data, setData] = useState<ReviewData | null>(null);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [lightbox, setLightbox] = useState<string | null>(null);

  const load = () =>
    fetch(`/api/products/${productId}/reviews`)
      .then((r) => r.json())
      .then((d) => d.success && setData(d.data))
      .catch(() => {});

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) {
      setMsg('Please choose a star rating.');
      return;
    }
    setBusy(true);
    setMsg('');
    const fd = new FormData();
    fd.append('rating', String(rating));
    fd.append('title', title);
    fd.append('text', text);
    photos.forEach((p) => fd.append('photos', p));
    const d = await fetch(`/api/products/${productId}/reviews`, { method: 'POST', body: fd })
      .then((r) => r.json())
      .catch(() => ({ success: false, error: 'Network error' }));
    setBusy(false);
    if (!d.success) {
      setMsg(d.error);
      return;
    }
    setOpen(false);
    setMsg(d.data.approved ? 'Thank you! Your review is live.' : 'Thank you! Your review will appear after a quick check.');
    load();
  };

  const allPhotos = (data?.reviews || []).flatMap((r) => r.photos);

  return (
    <section id="reviews" className="mt-16 scroll-mt-32">
      <h2 className="font-serif text-2xl md:text-3xl text-heading mb-6">Customer reviews</h2>

      <div className="grid md:grid-cols-[260px_1fr] gap-8">
        <div className="bg-white rounded-2xl p-6 h-fit">
          {data && data.count > 0 ? (
            <>
              <div className="flex items-end gap-2 mb-1">
                <span className="text-4xl font-semibold text-heading">{data.avg.toFixed(1)}</span>
                <span className="text-burgundy-500 mb-1">/ 5</span>
              </div>
              <Stars value={data.avg} size="w-5 h-5" />
              <p className="text-sm text-burgundy-600 mt-1 mb-4">{data.count} review{data.count > 1 ? 's' : ''}</p>
              {data.distribution.map((d) => (
                <div key={d.star} className="flex items-center gap-2 text-xs text-burgundy-700 mb-1">
                  <span className="w-3">{d.star}</span>
                  <Star className="w-3 h-3 fill-softgold-500 text-softgold-500" />
                  <span className="flex-1 h-2 bg-beige-100 rounded-full overflow-hidden">
                    <span className="block h-full bg-softgold-500" style={{ width: `${(d.count / data.count) * 100}%` }} />
                  </span>
                  <span className="w-5 text-right">{d.count}</span>
                </div>
              ))}
            </>
          ) : (
            <p className="text-burgundy-600 text-sm mb-2">No reviews yet. Be the first!</p>
          )}

          <div className="mt-5">
            {data?.mine ? (
              <p className="text-sm text-green-700">
                You rated this {data.mine.rating}★{data.mine.approved ? '' : ' (awaiting approval)'}.
              </p>
            ) : data?.loggedIn ? (
              <button onClick={() => setOpen(true)} className="w-full py-2.5 rounded-full bg-heading text-white text-sm">
                Write a review
              </button>
            ) : (
              <Link
                href={`/login?next=${encodeURIComponent(`/product/${productId}#reviews`)}`}
                className="block text-center w-full py-2.5 rounded-full bg-heading text-white text-sm"
              >
                Log in to write a review
              </Link>
            )}
            {msg && <p className="text-sm text-burgundy-700 mt-2">{msg}</p>}
          </div>
        </div>

        <div>
          {allPhotos.length > 0 && (
            <div className="flex gap-2 overflow-x-auto mb-6 pb-1">
              {allPhotos.slice(0, 12).map((src) => (
                <button key={src} onClick={() => setLightbox(src)} className="relative w-20 h-24 shrink-0 rounded-lg overflow-hidden">
                  <Image src={src} alt="Customer photo" fill className="object-cover" unoptimized />
                </button>
              ))}
            </div>
          )}

          <div className="space-y-4">
            {(data?.reviews || []).map((r) => (
              <article key={r._id} className="bg-white rounded-2xl p-5">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Stars value={r.rating} />
                  {r.title && <h3 className="font-medium text-heading">{r.title}</h3>}
                </div>
                <p className="text-xs text-burgundy-500 mb-2 flex items-center gap-2">
                  {r.name} · {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  {r.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-green-700">
                      <BadgeCheck className="w-3.5 h-3.5" /> Verified buyer
                    </span>
                  )}
                </p>
                {r.text && <p className="text-burgundy-700 text-sm whitespace-pre-line">{r.text}</p>}
                {r.photos.length > 0 && (
                  <div className="flex gap-2 mt-3">
                    {r.photos.map((src) => (
                      <button key={src} onClick={() => setLightbox(src)} className="relative w-16 h-20 rounded-lg overflow-hidden">
                        <Image src={src} alt="Customer photo" fill className="object-cover" unoptimized />
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
          <form onSubmit={submit} className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-serif text-xl text-heading">Your review</h3>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <button type="button" key={i} onClick={() => setRating(i)} aria-label={`${i} stars`}>
                  <Star className={`w-8 h-8 ${i <= rating ? 'fill-softgold-500 text-softgold-500' : 'text-beige-300'}`} />
                </button>
              ))}
            </div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Headline (e.g. Beautiful drape!)"
              className="w-full border border-beige-300 rounded-lg px-3 py-2"
            />
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              rows={4}
              placeholder="How was the fabric, colour and fit?"
              className="w-full border border-beige-300 rounded-lg px-3 py-2"
            />
            <label className="flex items-center gap-2 text-sm text-burgundy-700 cursor-pointer">
              <Camera className="w-5 h-5" />
              <span>Add up to 3 photos</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => setPhotos(Array.from(e.target.files || []).slice(0, 3))}
              />
            </label>
            {photos.length > 0 && <p className="text-xs text-burgundy-600">{photos.map((p) => p.name).join(', ')}</p>}
            {msg && <p className="text-sm text-red-600">{msg}</p>}
            <button disabled={busy} className="w-full py-3 rounded-full bg-heading text-white disabled:opacity-50">
              {busy ? 'Submitting…' : 'Submit review'}
            </button>
          </form>
        </div>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <div className="relative w-full max-w-lg aspect-[3/4]">
            <Image src={lightbox} alt="Customer photo" fill className="object-contain" unoptimized />
          </div>
        </div>
      )}
    </section>
  );
}
