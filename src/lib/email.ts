import nodemailer from 'nodemailer';
import type { IOrder } from '@/models/Order';

function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

function buildInvoiceHtml(order: IOrder): string {
  const rows = order.products
    .map(
      (item) => `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #eee;">${item.productName}${item.selectedColor ? ` (${item.selectedColor})` : ''}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">₹${item.subtotal}</td>
        </tr>`
    )
    .join('');

  return `
    <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;color:#3a1f1f;">
      <h2 style="color:#6b1f2b;">Thank you for your order, ${order.customerName}!</h2>
      <p>Your order <strong>${order.orderNumber}</strong> has been placed successfully.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <thead>
          <tr style="background:#f6efe6;">
            <th style="padding:8px;text-align:left;">Item</th>
            <th style="padding:8px;text-align:center;">Qty</th>
            <th style="padding:8px;text-align:right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="font-size:18px;"><strong>Total: ₹${order.totalAmount}</strong></p>
      <p>Payment: ${order.paymentStatus === 'paid' ? 'Paid online' : 'Online payment (being confirmed)'}</p>
      <p>Shipping to: ${order.shippingAddress.address}, ${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode}</p>
      <p style="margin-top:24px;color:#8a6d3b;">We'll notify you once your order ships. Thank you for shopping with Gracy Fashions!</p>
    </div>
  `;
}

export async function sendOrderConfirmationEmail(order: IOrder): Promise<void> {
  if (!order.customerEmail) return;

  const transporter = getTransporter();
  if (!transporter) {
    console.warn('Gmail credentials not configured; skipping order confirmation email.');
    return;
  }

  await transporter.sendMail({
    from: `Gracy Fashions <${process.env.GMAIL_USER}>`,
    to: order.customerEmail,
    subject: `Order Confirmed - ${order.orderNumber}`,
    html: buildInvoiceHtml(order),
  });
}
