import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage from '@/components/InfoPage';
import { BUSINESS } from '@/lib/business';

export const metadata: Metadata = { title: 'Terms & Conditions | GracyFashions' };

export default function TermsPage() {
  return (
    <InfoPage title="Terms & Conditions">
      <p>
        By using this website and placing an order with {BUSINESS.name}, you agree to these terms. Please read them
        together with our <Link href="/refund-policy">Cancellation, Return &amp; Refund Policy</Link>,{' '}
        <Link href="/shipping-policy">Shipping Policy</Link> and <Link href="/privacy-policy">Privacy Policy</Link>.
      </p>
      <section>
        <h2>Products</h2>
        <p>
          We try to show every saree as accurately as possible. Because sarees are often handloom or hand-finished,
          small variations in colour, weave and print are natural and are not defects. Colours on screen may differ
          slightly from the actual product.
        </p>
      </section>
      <section>
        <h2>Prices and payment</h2>
        <ul>
          <li>All prices are in Indian Rupees (₹) and include shipping within India.</li>
          <li>Sale prices and coupons apply only during the stated offer period.</li>
          <li>
            We accept online payment only (UPI, cards, net banking and wallets) through Razorpay. We do not offer Cash
            on Delivery.
          </li>
          <li>An order is confirmed only after the payment is successfully received.</li>
        </ul>
      </section>
      <section>
        <h2>Order acceptance</h2>
        <p>
          We may cancel an order if the saree is out of stock, if there is an obvious pricing error, or if we suspect
          fraud. In that case any amount paid is refunded in full to the original payment method.
        </p>
      </section>
      <section>
        <h2>Returns</h2>
        <p>
          All sales are final. We do not accept returns or exchanges. See the{' '}
          <Link href="/refund-policy">Cancellation, Return &amp; Refund Policy</Link> for details.
        </p>
      </section>
      <section>
        <h2>Reviews and content</h2>
        <p>
          Reviews and photos you post must be your own and truthful. We may remove content that is offensive,
          misleading or unrelated. All website content, photos and designs belong to {BUSINESS.name} and may not be
          copied without permission.
        </p>
      </section>
      <section>
        <h2>Liability and governing law</h2>
        <p>
          Our responsibility for any order is limited to the amount you paid for it. These terms are governed by the
          laws of India, and courts in Bangalore, Karnataka have jurisdiction.
        </p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>
          <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> · WhatsApp {BUSINESS.phone}
        </p>
      </section>
    </InfoPage>
  );
}
