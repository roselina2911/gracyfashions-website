// Rule-based reader for the WhatsApp product agent (no AI). Understands both the
// pipe format ("ADD | name | linen | 1499 | mrp 1999 | green:3, red:2 | description")
// and natural captions ("Linen saree, green with gold border, ₹1499, 5 pcs").

export type Category = 'linen' | 'cotton' | 'jamdani' | 'mysore-crepe';

export interface ParsedProduct {
  name: string;
  category: Category;
  price: number;
  mrp?: number;
  quantity: number;
  quantityGiven: boolean;
  colors: { name: string; qty?: number }[];
  occasions: string[];
  description?: string; // only if the admin wrote one
  notes: string[]; // human-readable extra segments, used for the generated description
}

export interface ParsedOffer {
  title: string;
  discountType: 'percent' | 'flat';
  value: number;
  categories: Category[];
  startsAt: Date;
  endsAt: Date;
  endsGiven: boolean;
  announce: boolean;
}

const CATEGORY_WORDS: [RegExp, Category][] = [
  [/mysore\s*crepe|\bcrepe\b/i, 'mysore-crepe'],
  [/jamdani/i, 'jamdani'],
  [/linen/i, 'linen'],
  [/cotton|\bmul\b/i, 'cotton'],
];

export const CATEGORY_LABEL: Record<Category, string> = {
  linen: 'Linen',
  cotton: 'Cotton',
  jamdani: 'Jamdani',
  'mysore-crepe': 'Mysore Crepe',
};

const OCCASION_WORDS: [RegExp, string][] = [
  [/festive|festival|diwali|pongal|onam|navratri|puja|pooja/i, 'festive'],
  [/wedding|bridal|marriage/i, 'wedding'],
  [/office|formal|work\s*wear/i, 'office'],
  [/party|evening/i, 'party'],
  [/daily|casual|everyday|regular/i, 'daily'],
];

export function detectCategories(text: string): Category[] {
  const found: Category[] = [];
  for (const [re, cat] of CATEGORY_WORDS) if (re.test(text) && !found.includes(cat)) found.push(cat);
  return found;
}

const num = (s: string) => Number(s.replace(/,/g, ''));

function titleCase(s: string) {
  return s
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((w) => (/^(with|and|of|in|on|the|a)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ')
    .replace(/^./, (c) => c.toUpperCase());
}

function parseColorList(s: string): { name: string; qty?: number }[] {
  return s
    .split(/[,/;&]|\band\b(?=\s*\w+\s*[:\-]?\s*\d)/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const m = part.match(/^(.+?)\s*[:\-=x]?\s*(\d+)\s*(?:pcs?|pieces?|nos)?$/i);
      return m ? { name: m[1].trim().toLowerCase(), qty: Number(m[2]) } : { name: part.toLowerCase() };
    })
    .filter((c) => c.name && !/^\d+$/.test(c.name));
}

export function parseProductCaption(input: string): { ok: true; product: ParsedProduct } | { ok: false; missing: string[] } {
  const text = input.replace(/^\s*(add|new|product)\b\s*[:|\-]?\s*/i, '').trim();
  let colors: { name: string; qty?: number }[] = [];

  // Split on lines / pipes first; colour lists are read whole, everything else is split on commas
  // (but not the thousands comma in "1,499").
  const segments: string[] = [];
  for (const big of text.split(/\n|\|/).map((s) => s.trim()).filter(Boolean)) {
    const labelled = big.match(/^colou?rs?\s*[:\-=]?\s*(.+)$/i);
    if (labelled) {
      colors.push(...parseColorList(labelled[1]));
      continue;
    }
    if (/^([a-z][a-z ]*\s*[:=]\s*\d+\s*(,|\/|&|$)\s*)+$/i.test(big)) {
      colors.push(...parseColorList(big));
      continue;
    }
    segments.push(...big.split(/,(?!\d{3}\b)/).map((s) => s.trim()).filter(Boolean));
  }

  let name: string | undefined;
  let price: number | undefined;
  let mrp: number | undefined;
  let quantity: number | undefined;
  let description: string | undefined;
  const notes: string[] = [];
  const category = detectCategories(text)[0];
  const occasions = OCCASION_WORDS.filter(([re]) => re.test(text)).map(([, o]) => o);

  for (const raw of segments) {
    let seg = raw;
    let m: RegExpMatchArray | null;

    if ((m = seg.match(/^(?:name|title)\s*[:\-=]\s*(.+)$/i))) {
      name = m[1].trim();
      continue;
    }
    if ((m = seg.match(/^(?:desc|description|details)\s*[:\-=]\s*(.+)$/i))) {
      description = m[1].trim();
      continue;
    }
    if ((m = seg.match(/\bmrp\s*[:\-=]?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)/i))) {
      mrp = num(m[1]);
      seg = seg.replace(m[0], '').trim();
    }
    if ((m = seg.match(/(?:(?:qty|quantity|stock)\s*[:\-=]?\s*(\d+))|(?:(\d+)\s*(?:pcs|pc|pieces|piece|nos|qty|in stock)\b)/i))) {
      quantity = Number(m[1] || m[2]);
      seg = seg.replace(m[0], '').trim();
    }
    if ((m = seg.match(/(?:(?:price|offer price|selling|sp)\s*[:\-=]?\s*)?(?:₹|rs\.?|inr)\s*(\d[\d,]*)|(?:price|selling|sp)\s*[:\-=]?\s*(\d[\d,]*)/i))) {
      price = num(m[1] || m[2]);
      seg = seg.replace(m[0], '').trim();
    } else if (price === undefined && (m = seg.match(/(?:^|\s)(\d[\d,]{2,})\s*(?:\/-)?$/)) && num(m[1]) >= 100) {
      // a bare number at the end of a segment ("cotton saree yellow 899")
      price = num(m[1]);
      seg = seg.slice(0, seg.length - m[0].length).trim();
    }
    // "green:3, red:2" style segment without a "colours:" label
    if (/^[a-z ]+\s*[:=]\s*\d+$/i.test(seg)) {
      colors.push(...parseColorList(seg));
      continue;
    }
    seg = seg.replace(/^[\s\-–:]+|[\s\-–:]+$/g, '');
    if (!seg) continue;
    if (/^(linen|cotton|jamdani|mysore\s*crepe|crepe|mul)$/i.test(seg)) continue; // bare category
    if (!name) name = seg;
    else notes.push(seg);
  }

  // A short generic first segment ("Linen saree") plus a descriptive one -> combine into a nicer name
  const isOccasionOnly = (s: string) => OCCASION_WORDS.some(([re]) => re.test(s)) && /\b(wear|use|occasions?)\b/i.test(s);
  if (
    name &&
    notes.length &&
    name.split(/\s+/).length <= 3 &&
    !/\d/.test(notes[0]) &&
    notes[0].split(/\s+/).length <= 6 &&
    !isOccasionOnly(notes[0])
  ) {
    name = `${name} - ${notes.shift()}`;
  }

  const colorTotal = colors.reduce((s, c) => s + (c.qty || 0), 0);
  if (quantity === undefined && colorTotal > 0) quantity = colorTotal;

  const missing: string[] = [];
  if (!price) missing.push('price (e.g. ₹1499)');
  if (!category) missing.push('fabric (linen / cotton / jamdani / mysore crepe)');
  if (!name) missing.push('name');
  if (missing.length) return { ok: false, missing };

  return {
    ok: true,
    product: {
      name: titleCase(name!).slice(0, 120),
      category: category!,
      price: price!,
      mrp: mrp && mrp > price! ? mrp : undefined,
      quantity: quantity ?? 1,
      quantityGiven: quantity !== undefined,
      colors,
      occasions,
      description,
      notes,
    },
  };
}

const OCCASION_TEXT: Record<string, string> = {
  festive: 'festive celebrations',
  wedding: 'weddings and family functions',
  office: 'office wear',
  party: 'parties and evening events',
  daily: 'everyday wear',
};

const FABRIC_TEXT: Record<Category, string> = {
  linen: 'Breathable, lightweight linen that stays cool and comfortable all day.',
  cotton: 'Soft, airy cotton that feels gentle on the skin and is easy to drape.',
  jamdani: 'A heritage Jamdani weave with fine, intricate motifs and a graceful fall.',
  'mysore-crepe': 'Luxurious Mysore crepe with a fluid drape and a subtle sheen.',
};

// Template-written product description (no AI)
export function generateDescription(p: ParsedProduct): string {
  const lines: string[] = [];
  lines.push(`${p.name} from GracyFashions. ${FABRIC_TEXT[p.category]}`);
  if (p.notes.length) lines.push(`Highlights: ${p.notes.map((n) => n.replace(/\.$/, '')).join('; ')}.`);
  if (p.colors.length) lines.push(`Available in ${p.colors.map((c) => c.name).join(', ')}.`);
  const occ = p.occasions.map((o) => OCCASION_TEXT[o]).filter(Boolean);
  lines.push(`Perfect for ${occ.length ? occ.join(', ') : 'everyday elegance as well as special occasions'}.`);
  lines.push('Sourced directly from the weavers, so you get premium quality at an honest price. Free shipping across India.');
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Dates (India time)
// ---------------------------------------------------------------------------
const IST_OFFSET = 5.5 * 3600_000;
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function istParts(now: Date) {
  const d = new Date(now.getTime() + IST_OFFSET);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() };
}
function istDate(y: number, m: number, d: number, h: number, min: number) {
  return new Date(Date.UTC(y, m, d, h, min) - IST_OFFSET);
}

function parseTime(s: string): { h: number; m: number } | null {
  const m = s.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i) || s.match(/\b(\d{1,2}):(\d{2})\b/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] || 0);
  const ap = m[3]?.toLowerCase();
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  return h < 24 && min < 60 ? { h, m: min } : null;
}

// Parses "sunday", "today", "tomorrow", "5 dec", "dec 5", "05-12", "5/12/2026" (+ optional time).
export function parseWhen(s: string, now = new Date(), endOfDay = true): Date | null {
  const t = s.toLowerCase();
  const time = parseTime(t) || (endOfDay ? { h: 23, m: 59 } : { h: 0, m: 0 });
  const p = istParts(now);
  let y = p.y, mo = p.m, d = p.d;
  let m: RegExpMatchArray | null;

  if (/\b(today|tonight)\b/.test(t)) {
    /* today */
  } else if (/\btomorrow\b/.test(t)) {
    d += 1;
  } else if ((m = t.match(new RegExp(`\\b(${WEEKDAYS.map((w) => w.slice(0, 3)).join('|')})[a-z]*\\b`)))) {
    const target = WEEKDAYS.findIndex((w) => w.startsWith(m![1]));
    d += (target - p.wd + 7) % 7;
  } else if ((m = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s\\-/]*(${MONTHS.join('|')})[a-z]*(?:[\\s\\-/,]*(\\d{4}))?`)))) {
    d = Number(m[1]);
    mo = MONTHS.indexOf(m[2]);
    if (m[3]) y = Number(m[3]);
  } else if ((m = t.match(new RegExp(`\\b(${MONTHS.join('|')})[a-z]*[\\s\\-/]*(\\d{1,2})(?:st|nd|rd|th)?(?:[\\s\\-/,]*(\\d{4}))?`)))) {
    mo = MONTHS.indexOf(m[1]);
    d = Number(m[2]);
    if (m[3]) y = Number(m[3]);
  } else if ((m = t.match(/\b(\d{1,2})[\-/.](\d{1,2})(?:[\-/.](\d{2,4}))?\b/))) {
    d = Number(m[1]);
    mo = Number(m[2]) - 1; // Indian order: day-month
    if (m[3]) y = Number(m[3].length === 2 ? `20${m[3]}` : m[3]);
  } else if (!parseTime(t)) {
    return null;
  }

  let result = istDate(y, mo, d, time.h, time.m);
  // A date without a year that has already passed means next year
  if (result.getTime() < now.getTime() - 86400_000 && !/\d{4}/.test(t)) result = istDate(y + 1, mo, d, time.h, time.m);
  return isNaN(result.getTime()) ? null : result;
}

export function looksLikeOffer(text: string) {
  return /^\s*(offer|sale)\b/i.test(text) || (/\b(sale|offer|discount)\b/i.test(text) && /(\d+\s*%|₹\s*\d+\s*off|rs\.?\s*\d+\s*off|flat\s*₹?\s*\d+)/i.test(text));
}

export function parseOffer(input: string, now = new Date()): { ok: true; offer: ParsedOffer } | { ok: false; missing: string[] } {
  const text = input.replace(/^\s*offer\b\s*[:|\-]?\s*/i, '').trim();
  let discountType: 'percent' | 'flat' | undefined;
  let value: number | undefined;
  let m: RegExpMatchArray | null;

  if ((m = text.match(/(\d+(?:\.\d+)?)\s*%/))) {
    discountType = 'percent';
    value = Number(m[1]);
  } else if ((m = text.match(/(?:flat\s*)?(?:₹|rs\.?|inr)\s*(\d[\d,]*)\s*off|flat\s*(\d[\d,]*)/i))) {
    discountType = 'flat';
    value = num(m[1] || m[2]);
  }

  // End time
  let endsAt: Date | null = null;
  let endsGiven = false;
  if ((m = text.match(/\bfor\s+(\d+)\s*(day|days|hour|hours|hrs?|week|weeks)\b/i))) {
    const n = Number(m[1]);
    const unit = m[2].toLowerCase();
    const ms = unit.startsWith('h') ? 3600_000 : unit.startsWith('w') ? 7 * 86400_000 : 86400_000;
    endsAt = new Date(now.getTime() + n * ms);
    endsGiven = true;
  } else if ((m = text.match(/\b(?:till|until|upto|up to|ends?|ending|to|through)\s+(?:on\s+)?(.+?)(?:\||$|\bfrom\b)/i))) {
    endsAt = parseWhen(m[1], now, true);
    endsGiven = !!endsAt;
  }
  if (!endsAt) endsAt = new Date(now.getTime() + 3 * 86400_000);

  let startsAt = now;
  if ((m = text.match(/\b(?:from|starting|starts?)\s+(?:on\s+)?(.+?)(?:\||$|\b(?:till|until|to|upto)\b)/i))) {
    const s = parseWhen(m[1], now, false);
    if (s) startsAt = s;
  }

  // Title: the words before the discount, minus filler
  const head = text.split(/\||\d+(?:\.\d+)?\s*%|(?:flat\s*)?(?:₹|rs\.?)\s*\d|flat\s*\d/i)[0] || '';
  let title = head
    .replace(/\b(get|enjoy|on|all|upto|up to)\b/gi, ' ')
    .replace(/[:\-–,]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!title || title.length < 3) title = discountType === 'percent' ? `${value}% OFF Sale` : `Flat ₹${value} OFF Sale`;
  title = titleCase(title).slice(0, 60);

  const missing: string[] = [];
  if (!discountType || !value) missing.push('discount (e.g. 20% or flat ₹200 off)');
  if (discountType === 'percent' && value! > 90) missing.push('a percent discount of 90% or less');
  if (endsAt.getTime() <= startsAt.getTime()) missing.push('an end date after the start date');
  if (missing.length) return { ok: false, missing };

  return {
    ok: true,
    offer: {
      title,
      discountType: discountType!,
      value: value!,
      categories: detectCategories(text),
      startsAt,
      endsAt,
      endsGiven,
      announce: /\b(announce|notify|broadcast)\b/i.test(text),
    },
  };
}
