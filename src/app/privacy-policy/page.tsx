import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';
import { BUSINESS } from '@/lib/business';

export const metadata: Metadata = { title: 'Privacy Policy | GracyFashions' };

export default function PrivacyPolicyPage() {
  return (
    <InfoPage title="Privacy Policy">
      <p>
        This policy explains what information {BUSINESS.name} collects when you use this website, and how we use it.
      </p>
      <section>
        <h2>Information we collect</h2>
        <ul>
          <li>Your name, mobile number, email address and delivery address when you place an order or log in.</li>
          <li>Your order history, wishlist, cart and the sarees you view, when you are logged in.</li>
          <li>Reviews and photos you choose to post.</li>
          <li>Basic technical information such as browser type, collected by our hosting provider for security.</li>
        </ul>
        <p>
          Payments are processed by Razorpay. Your card, UPI and bank details are entered on Razorpay&apos;s secure page
          and are never seen or stored by us.
        </p>
      </section>
      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To process, deliver and support your orders.</li>
          <li>To send order updates (confirmation, shipping, delivery) by WhatsApp, SMS or email.</li>
          <li>
            If you agree at checkout or reply START on WhatsApp: reminders about items in your cart or wishlist, price
            drops, back-in-stock alerts and offers. Reply STOP on WhatsApp at any time to stop these.
          </li>
          <li>To prevent fraud and keep the website secure.</li>
        </ul>
      </section>
      <section>
        <h2>Who we share it with</h2>
        <p>
          We do not sell your personal information. We share only what is needed with the services that help us run
          the shop: Razorpay (payments), courier partners (delivery), Meta WhatsApp (messages), our email provider, and
          our website hosting and database providers, and analytics/advertising partners (Google, Meta, Pinterest) as described under Cookies. We may also disclose information if required by law.
        </p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>
          We use essential cookies and your browser&apos;s local storage to keep you logged in and remember your cart,
          wishlist and recently viewed sarees. We also use analytics and advertising tools (Google Analytics, Meta Pixel
          and Conversions API, and Pinterest Tag) to understand which pages and posts people find useful and to measure
          our ads. These tools may set cookies and receive information such as pages viewed, items added to cart and
          purchases. When you place an order, your email and mobile number may be shared with Meta only in an
          irreversible scrambled (hashed) form, to match the purchase to our ads. You can block these cookies in your
          browser settings.
        </p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>
          You can update your details on the My Account page, unsubscribe from WhatsApp offers by replying STOP, or ask
          us to delete your account and data by emailing <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>. We
          keep order records as long as required for accounting and legal purposes.
        </p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>
          Questions about your privacy: <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> or WhatsApp {BUSINESS.phone}.
        </p>
      </section>
    </InfoPage>
  );
}
