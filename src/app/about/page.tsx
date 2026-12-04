import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage from '@/components/InfoPage';
import { BUSINESS } from '@/lib/business';

export const metadata: Metadata = { title: 'About Us | GracyFashions', description: 'Premium sarees directly from manufacturers.' };

export default function AboutPage() {
  return (
    <InfoPage title="About GracyFashions" showUpdated={false}>
      <p>
        GracyFashions was founded with the belief that sarees should feel as graceful as they look. We focus on
        comfort, durability and honest pricing, bringing you premium-quality Linen, Cotton, Jamdani and Mysore Crepe
        sarees directly from manufacturers, without the middleman markup.
      </p>
      <p>
        Every piece is chosen with care, so you feel confident and comfortable whether it&apos;s a busy workday or a
        special celebration.
      </p>
      <section>
        <h2>Why shop with us</h2>
        <ul>
          <li>Direct from manufacturers: fair prices, no middlemen</li>
          <li>Hand-picked sarees, checked before dispatch</li>
          <li>Free shipping across India</li>
          <li>Secure online payment through Razorpay (UPI, cards, net banking, wallets)</li>
        </ul>
      </section>
      <p>
        We are based in {BUSINESS.city}. Questions? Visit our <Link href="/contact">Contact page</Link> or follow us on{' '}
        <a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer">Instagram {BUSINESS.instagramHandle}</a>.
      </p>
    </InfoPage>
  );
}
