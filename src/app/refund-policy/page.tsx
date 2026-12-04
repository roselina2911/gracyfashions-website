import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';
import { BUSINESS } from '@/lib/business';

export const metadata: Metadata = { title: 'Cancellation, Return & Refund Policy | GracyFashions' };

export default function RefundPolicyPage() {
  return (
    <InfoPage title="Cancellation, Return & Refund Policy">
      <section>
        <h2>No returns or exchanges</h2>
        <p>
          All sales at {BUSINESS.name} are final. We do not accept returns or exchanges once an order has been
          delivered. Please check the photos, description, colour and fabric details carefully before placing your
          order, and contact us before buying if you have any questions. Colours may vary slightly from what you see
          on screen because of lighting and display settings.
        </p>
      </section>
      <section>
        <h2>Cancellation</h2>
        <p>
          You can cancel an order only before it is dispatched. Message us on WhatsApp ({BUSINESS.phone}) or email{' '}
          <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> with your order number. Once an order has been
          dispatched it cannot be cancelled.
        </p>
      </section>
      <section>
        <h2>Refunds</h2>
        <p>Refunds are issued only in these cases:</p>
        <ul>
          <li>You cancelled the order before it was dispatched.</li>
          <li>We are unable to fulfil your order (for example, the saree went out of stock).</li>
          <li>Your payment was deducted but no order was created.</li>
        </ul>
        <p>
          Approved refunds are made to the original payment method (UPI, card, net banking or wallet) and usually
          reach your account within 5–7 working days, depending on your bank.
        </p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>
          For any questions about this policy, contact us at <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> or
          WhatsApp {BUSINESS.phone}.
        </p>
      </section>
    </InfoPage>
  );
}
