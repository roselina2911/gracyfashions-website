import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';
import { BUSINESS } from '@/lib/business';

export const metadata: Metadata = { title: 'Shipping Policy | GracyFashions' };

export default function ShippingPolicyPage() {
  return (
    <InfoPage title="Shipping Policy">
      <section>
        <h2>Where we ship</h2>
        <p>We ship across India. We do not ship internationally at the moment.</p>
      </section>
      <section>
        <h2>Shipping charges</h2>
        <p>Shipping is free on all orders within India.</p>
      </section>
      <section>
        <h2>Delivery time</h2>
        <ul>
          <li>Orders are usually delivered within {BUSINESS.deliveryDays} after payment is confirmed.</li>
          <li>Remote areas, festivals, weather or courier delays can occasionally take longer.</li>
        </ul>
      </section>
      <section>
        <h2>Tracking your order</h2>
        <p>
          Once your order ships, we send the courier name and tracking number on WhatsApp. You can also check the
          status any time on the <a href="/track-order">Track Order</a> page with your order number and mobile number.
        </p>
      </section>
      <section>
        <h2>Address and delivery issues</h2>
        <p>
          Please make sure your address, pincode and mobile number are correct. If a parcel is returned to us because
          of an incorrect address or because nobody was available to receive it, we will contact you to arrange
          re-delivery; additional shipping charges may apply.
        </p>
        <p>
          If your parcel arrives open or damaged, please email us at{' '}
          <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> within 24 hours of delivery, with your order
          number and photos of the parcel and the saree.
        </p>
      </section>
    </InfoPage>
  );
}
