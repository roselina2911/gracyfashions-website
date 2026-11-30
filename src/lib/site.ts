// Public base URL of the shop, used in WhatsApp links and link previews.
export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  if (process.env.URL) return process.env.URL.replace(/\/$/, ''); // set automatically by Netlify
  return 'http://localhost:3000';
}

// Indian mobile numbers -> "91XXXXXXXXXX" (WhatsApp format). Returns null if invalid.
export function normalizePhone(input: string | undefined | null): string | null {
  if (!input) return null;
  let d = String(input).replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = `91${d}`;
  if (d.length === 12 && d.startsWith('91') && /^[6-9]/.test(d.slice(2))) return d;
  return null;
}
