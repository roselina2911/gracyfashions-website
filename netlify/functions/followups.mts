// Netlify Scheduled Function (free on all plans): every hour, ask the website to send
// due WhatsApp follow-ups (abandoned carts, price drops, back in stock, offers).
export default async () => {
  const base = process.env.URL; // the site's main address, set by Netlify
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) {
    console.error('followups: URL or CRON_SECRET not set');
    return;
  }
  const res = await fetch(`${base}/api/cron/followups`, { headers: { Authorization: `Bearer ${secret}` } });
  console.log('followups:', res.status, await res.text());
};

export const config = { schedule: '@hourly' };
