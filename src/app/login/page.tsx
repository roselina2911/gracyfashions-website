'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MessageCircle, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { mergeAfterLogin } from '@/lib/cartClient';

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get('next') || '/account';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/account'; // no open redirects

  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [optIn, setOptIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error);
        return;
      }
      setInfo(`We sent a 6-digit code to ${data.data.phone} on WhatsApp.`);
      setStep('code');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code, name: name.trim() || undefined, whatsappOptIn: optIn }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error);
        return;
      }
      const me = await fetch('/api/account/me').then((r) => r.json());
      mergeAfterLogin(me?.data?.wishlist || []);
      router.push(next);
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-beige-50">
      <Navbar />
      <div className="container mx-auto px-4 pt-32 lg:pt-40 pb-16 flex justify-center">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm p-8">
          <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mb-4">
            <MessageCircle className="w-6 h-6 text-green-700" />
          </div>
          <h1 className="font-serif text-3xl text-heading mb-2">Login with WhatsApp</h1>
          <p className="text-burgundy-600 text-sm mb-6">
            Track orders, save your wishlist across devices and get early access to sales.
          </p>

          {step === 'phone' ? (
            <form onSubmit={sendCode} className="space-y-4">
              <label className="block">
                <span className="text-sm text-burgundy-700">Mobile number</span>
                <div className="mt-1 flex rounded-lg border border-beige-300 overflow-hidden focus-within:border-heading">
                  <span className="px-3 py-3 bg-beige-100 text-burgundy-700 text-sm">+91</span>
                  <input
                    required
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="98765 43210"
                    className="flex-1 px-3 py-3 outline-none"
                  />
                </div>
              </label>
              {error && <p className="text-red-600 text-sm">{error}</p>}
              <button
                disabled={loading || phone.length !== 10}
                className="w-full py-3 rounded-full bg-heading text-white font-medium disabled:opacity-50"
              >
                {loading ? 'Sending…' : 'Send code on WhatsApp'}
              </button>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-4">
              <p className="text-sm text-green-700 bg-green-50 rounded-lg p-3">{info}</p>
              <label className="block">
                <span className="text-sm text-burgundy-700">6-digit code</span>
                <input
                  required
                  autoFocus
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="mt-1 w-full px-3 py-3 rounded-lg border border-beige-300 tracking-[0.5em] text-center text-xl font-mono"
                />
              </label>
              <label className="block">
                <span className="text-sm text-burgundy-700">Your name (optional)</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  className="mt-1 w-full px-3 py-3 rounded-lg border border-beige-300"
                />
              </label>
              <label className="flex items-start gap-2 text-sm text-burgundy-700">
                <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-1" />
                Send me new arrivals, sale alerts and cart reminders on WhatsApp. Reply STOP anytime.
              </label>
              {error && <p className="text-red-600 text-sm">{error}</p>}
              <button
                disabled={loading || code.length !== 6}
                className="w-full py-3 rounded-full bg-heading text-white font-medium disabled:opacity-50"
              >
                {loading ? 'Verifying…' : 'Verify & continue'}
              </button>
              <div className="flex justify-between text-sm">
                <button type="button" onClick={() => setStep('phone')} className="text-burgundy-600 underline">
                  Change number
                </button>
                <button type="button" onClick={() => sendCode()} disabled={loading} className="text-burgundy-600 underline">
                  Resend code
                </button>
              </div>
            </form>
          )}

          <p className="mt-6 text-xs text-burgundy-500 flex items-center gap-1">
            <ShieldCheck className="w-4 h-4" /> We never share your number.
          </p>
        </div>
      </div>
      <Footer />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
