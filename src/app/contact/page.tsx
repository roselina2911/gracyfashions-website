import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';
import { BUSINESS } from '@/lib/business';

export const metadata: Metadata = { title: 'Contact Us | GracyFashions', description: 'Get in touch with GracyFashions.' };

export default function ContactPage() {
  return (
    <InfoPage title="Contact Us" intro="We're happy to help with orders, sarees and payments." showUpdated={false}>
      <ul className="!list-none !pl-0 !space-y-4">
        <li>
          <strong className="text-heading">WhatsApp / Phone:</strong>{' '}
          <a href={`https://wa.me/${BUSINESS.whatsapp}`} target="_blank" rel="noopener noreferrer">{BUSINESS.phone}</a>
        </li>
        <li>
          <strong className="text-heading">Email:</strong> <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
        </li>
        <li>
          <strong className="text-heading">Instagram:</strong>{' '}
          <a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer">{BUSINESS.instagramHandle}</a>
        </li>
        <li>
          <strong className="text-heading">Address:</strong> {BUSINESS.legalName ? `${BUSINESS.legalName}, ` : ''}
          {BUSINESS.address || BUSINESS.city}
        </li>
        <li>
          <strong className="text-heading">Support hours:</strong> {BUSINESS.supportHours}
        </li>
      </ul>
      <p>
        For an existing order, please mention your order number (it starts with &ldquo;GF&rdquo;). You can also check its status
        any time on the <a href="/track-order">Track Order</a> page.
      </p>
    </InfoPage>
  );
}
