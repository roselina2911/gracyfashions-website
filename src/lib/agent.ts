// WhatsApp product agent: admins send photos + captions / commands to the business number.
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import Offer from '@/models/Offer';
import Customer from '@/models/Customer';
import AgentSession from '@/models/AgentSession';
import { uploadBufferToCloudinary } from '@/lib/cloudinary';
import { downloadMedia, sendText } from '@/lib/whatsapp';
import { announceOffers } from '@/lib/followups';
import { siteUrl, normalizePhone } from '@/lib/site';
import {
  parseProductCaption,
  parseOffer,
  looksLikeOffer,
  generateDescription,
  CATEGORY_LABEL,
  type Category,
} from '@/lib/agentParser';

const PENDING_WINDOW = 30 * 60_000; // photos wait 30 min for their caption
const ATTACH_WINDOW = 3 * 60_000; // caption-less photos within 3 min of a new product join it

export function agentNumbers(): string[] {
  const raw = process.env.WHATSAPP_AGENT_NUMBERS || process.env.WHATSAPP_ADMIN_NUMBER || '';
  return raw.split(',').map((n) => normalizePhone(n.trim())).filter(Boolean) as string[];
}

export interface IncomingMessage {
  id: string;
  from: string;
  type: string;
  text?: string;
  imageId?: string;
}

const HELP = `*GracyFashions agent* 🤖

*Add a saree* – send photo(s) with a caption, e.g.
Linen saree, green with gold border, ₹1499, mrp 1999, 5 pcs
or
ADD | Name | linen | 1499 | mrp 1999 | green:3, maroon:2 | description

Fabric words: linen, cotton, jamdani, mysore crepe
Optional: "colours: wine, navy", occasion words (festive, wedding, office, party, daily)

*Offers*
Diwali sale 20% off linen till Sunday
Flat ₹200 off all sarees for 2 days announce
OFFERS – list · END OFFER – stop live offers · ANNOUNCE – WhatsApp the live offer to customers

*Edit*
PRICE LIN012 1299 [mrp 1599]
STOCK LIN012 10 [colour]
HIDE LIN012 · SHOW LIN012
CANCEL – discard waiting photos`;

const PREFIX: Record<Category, string> = { linen: 'LIN', cotton: 'COT', jamdani: 'JAM', 'mysore-crepe': 'MYC' };

async function nextProductCode(category: Category) {
  const prefix = PREFIX[category];
  const codes = await Product.find({ productCode: { $regex: `^${prefix}\\d+$` } }).select('productCode').lean<any[]>();
  const max = codes.reduce((m, c) => Math.max(m, Number(c.productCode.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

function money(n: number) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

async function findByCode(code: string) {
  return Product.findOne({ productCode: { $regex: `^${code.replace(/[^a-z0-9-]/gi, '')}$`, $options: 'i' } });
}

async function createProduct(from: string, caption: string, initialImages: string[]): Promise<string> {
  let images = initialImages;
  const parsed = parseProductCaption(caption);
  if (!parsed.ok) {
    return `⚠️ I couldn't add this saree. Missing: ${parsed.missing.join(', ')}.\n\nYour ${images.length} photo(s) are saved – just send the details as a message.\nExample: Linen saree, green with gold border, ₹1499, 5 pcs`;
  }
  const p = parsed.product;
  const colorStock: Record<string, number> = {};
  p.colors.forEach((c) => {
    if (c.qty !== undefined) colorStock[c.name] = c.qty;
  });

  let product: any = null;
  for (let attempt = 0; attempt < 3 && !product; attempt++) {
    try {
      product = await Product.create({
        productCode: await nextProductCode(p.category),
        name: p.name,
        category: p.category,
        price: p.price,
        mrp: p.mrp,
        quantity: p.quantity,
        stock: p.quantity,
        imageUrl: images[0],
        images,
        description: p.description || generateDescription(p),
        colors: p.colors.map((c) => c.name),
        colorStock,
        occasions: p.occasions,
        approved: true, // publish immediately
      });
    } catch (e: any) {
      if (e?.code !== 11000) throw e; // retry only on duplicate product code
    }
  }
  if (!product) return '⚠️ Could not create the product (code clash). Please try again.';

  await AgentSession.updateOne(
    { phone: from },
    {
      $set: { lastProductId: String(product._id), lastProductAt: new Date() },
      $pull: { pendingImages: { url: { $in: images } } },
    }
  );
  // Album photos that finished uploading while this product was being created belong to it too
  const after = await AgentSession.findOne({ phone: from }).lean<any>();
  const extra = (after?.pendingImages || [])
    .filter((i: any) => Date.now() - new Date(i.at).getTime() < 2 * 60_000)
    .map((i: any) => i.url);
  if (extra.length) {
    await Product.updateOne({ _id: product._id }, { $push: { images: { $each: extra } } });
    await AgentSession.updateOne({ phone: from }, { $pull: { pendingImages: { url: { $in: extra } } } });
    images = [...images, ...extra];
  }

  return [
    `✅ *Live on the website:* ${product.name}`,
    `Code: ${product.productCode} · ${CATEGORY_LABEL[p.category]}`,
    `Price: ${money(p.price)}${p.mrp ? ` (MRP ${money(p.mrp)})` : ''}`,
    `Stock: ${p.quantity}${p.quantityGiven ? '' : ' (default – reply STOCK ' + product.productCode + ' <qty> to change)'}`,
    p.colors.length ? `Colours: ${p.colors.map((c) => (c.qty !== undefined ? `${c.name} (${c.qty})` : c.name)).join(', ')}` : '',
    `Photos: ${images.length} – more photos sent in the next 3 minutes will be added.`,
    `${siteUrl()}/product/${product._id}`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function createOffer(text: string): Promise<string> {
  const parsed = parseOffer(text);
  if (!parsed.ok) return `⚠️ Couldn't create the offer. Need: ${parsed.missing.join(', ')}.\nExample: Diwali sale 20% off linen till Sunday`;
  const o = parsed.offer;
  const offer = await Offer.create({
    title: o.title,
    bannerText: `${o.discountType === 'percent' ? `${o.value}% OFF` : `Flat ₹${o.value} OFF`} ${
      o.categories.length ? `on ${o.categories.map((c) => CATEGORY_LABEL[c]).join(' & ')} sarees` : 'on all sarees'
    }`,
    discountType: o.discountType,
    value: o.value,
    categories: o.categories,
    productCodes: [],
    startsAt: o.startsAt,
    endsAt: o.endsAt,
    active: true,
    announce: o.announce,
  });

  const fmt = (d: Date) => d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const live = o.startsAt.getTime() <= Date.now();
  let announced = '';
  if (o.announce && live) {
    const n = await announceOffers();
    announced = `\n📣 Announced to ${n} customer(s) on WhatsApp.`;
  } else if (!o.announce) {
    const optedIn = await Customer.countDocuments({ whatsappOptIn: true });
    announced = `\nReply ANNOUNCE to WhatsApp this offer to ${optedIn} opted-in customer(s).`;
  }

  return [
    `🎉 *Offer ${live ? 'is LIVE' : 'scheduled'}:* ${offer.title}`,
    offer.bannerText,
    `${live ? 'Started' : 'Starts'}: ${fmt(o.startsAt)}`,
    `Ends: ${fmt(o.endsAt)}${o.endsGiven ? '' : ' (default 3 days – say "till <date>" to change)'}`,
    `Sale prices, banner and countdown update automatically. ${siteUrl()}`,
  ].join('\n') + announced;
}

async function handleCommand(from: string, text: string): Promise<string | null> {
  const t = text.trim();
  let m: RegExpMatchArray | null;

  if (/^(help|hi|hello|menu|\?)$/i.test(t)) return HELP;

  if (/^cancel$|^clear$/i.test(t)) {
    await AgentSession.updateOne({ phone: from }, { $set: { pendingImages: [] } });
    return '🗑️ Waiting photos discarded.';
  }

  if (/^offers?$/i.test(t)) {
    const offers = await Offer.find({ active: true, endsAt: { $gt: new Date() } }).sort({ startsAt: 1 }).lean<any[]>();
    if (!offers.length) return 'No live or scheduled offers.';
    return offers
      .map((o) => {
        const live = new Date(o.startsAt).getTime() <= Date.now();
        return `${live ? '🟢' : '🕒'} ${o.title} – ${o.discountType === 'percent' ? `${o.value}%` : `₹${o.value}`} off ${
          o.categories?.length ? o.categories.join(', ') : 'all'
        } · ends ${new Date(o.endsAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`;
      })
      .join('\n');
  }

  if ((m = t.match(/^(?:end|stop)\s+offers?\s*(.*)$/i))) {
    const filter: any = { active: true, startsAt: { $lte: new Date() }, endsAt: { $gt: new Date() } };
    if (m[1]) filter.title = { $regex: m[1].replace(/[^a-z0-9 ]/gi, ''), $options: 'i' };
    const r = await Offer.updateMany(filter, { endsAt: new Date() });
    return r.modifiedCount ? `⏹️ Ended ${r.modifiedCount} offer(s). Prices are back to normal.` : 'No matching live offer.';
  }

  if (/^announce$/i.test(t)) {
    const offer = await Offer.findOne({ active: true, startsAt: { $lte: new Date() }, endsAt: { $gt: new Date() } }).sort({ createdAt: -1 });
    if (!offer) return 'No live offer to announce.';
    offer.announce = true;
    await offer.save();
    const n = await announceOffers();
    return `📣 "${offer.title}" sent to ${n} customer(s). (Anyone not reached yet will get it on the next scheduled run.)`;
  }

  if ((m = t.match(/^price\s+([a-z0-9-]+)\s+(?:₹|rs\.?)?\s*(\d[\d,]*)(?:\s+mrp\s*(?:₹|rs\.?)?\s*(\d[\d,]*))?$/i))) {
    const p = await findByCode(m[1]);
    if (!p) return `No product with code ${m[1]}.`;
    p.price = Number(m[2].replace(/,/g, ''));
    if (m[3]) p.mrp = Number(m[3].replace(/,/g, ''));
    await p.save();
    return `💰 ${p.name} (${p.productCode}) price is now ${money(p.price)}${p.mrp ? `, MRP ${money(p.mrp)}` : ''}.`;
  }

  if ((m = t.match(/^stock\s+([a-z0-9-]+)\s+(\d+)(?:\s+(.+))?$/i))) {
    const p = await findByCode(m[1]);
    if (!p) return `No product with code ${m[1]}.`;
    const qty = Number(m[2]);
    if (m[3]) {
      const color = m[3].trim().toLowerCase();
      const cs: Map<string, number> = p.colorStock || new Map();
      cs.set(color, qty);
      p.colorStock = cs;
      if (!(p.colors || []).includes(color)) p.colors = [...(p.colors || []), color];
      const total = [...cs.values()].reduce((s, n) => s + n, 0);
      p.quantity = total;
      p.stock = total;
    } else {
      p.quantity = qty;
      p.stock = qty;
    }
    await p.save();
    return `📦 ${p.name} (${p.productCode}) stock: ${m[3] ? `${m[3].trim()} = ${qty}, total ${p.quantity}` : qty}.`;
  }

  if ((m = t.match(/^(hide|show)\s+([a-z0-9-]+)$/i))) {
    const p = await findByCode(m[2]);
    if (!p) return `No product with code ${m[2]}.`;
    p.approved = m[1].toLowerCase() === 'show';
    await p.save();
    return p.approved ? `👁️ ${p.name} is visible again.` : `🙈 ${p.name} is hidden from the website.`;
  }

  return null;
}

// Main entry for a message from an admin number. Returns the reply text (or null for silence).
export async function handleAgentMessage(msg: IncomingMessage): Promise<string | null> {
  await dbConnect();
  const from = normalizePhone(msg.from) || msg.from;

  // De-duplicate webhook retries
  const fresh = await AgentSession.findOneAndUpdate(
    { phone: from, processedMessageIds: { $ne: msg.id } },
    { $push: { processedMessageIds: { $each: [msg.id], $slice: -100 } } },
    { new: true }
  );
  if (!fresh) {
    const exists = await AgentSession.exists({ phone: from });
    if (exists) return null; // already processed
    await AgentSession.create({ phone: from, processedMessageIds: [msg.id] });
  }

  if (msg.type === 'image' && msg.imageId) {
    const buffer = await downloadMedia(msg.imageId);
    const url = await uploadBufferToCloudinary(buffer);
    const session = await AgentSession.findOne({ phone: from }).lean<any>();
    const caption = (msg.text || '').trim();

    if (!caption) {
      // Part of an album whose caption already created a product
      if (session?.lastProductId && session.lastProductAt && Date.now() - new Date(session.lastProductAt).getTime() < ATTACH_WINDOW) {
        await Product.updateOne({ _id: session.lastProductId }, { $push: { images: url } });
        return null;
      }
      const pending = (session?.pendingImages || []).filter((i: any) => Date.now() - new Date(i.at).getTime() < PENDING_WINDOW);
      await AgentSession.updateOne({ phone: from }, { $set: { pendingImages: [...pending, { url, at: new Date() }] } });
      return pending.length === 0
        ? '📷 Photo received. Send more photos or the saree details (e.g. "Linen saree, green with gold border, ₹1499, 5 pcs").'
        : null;
    }

    const pending = (session?.pendingImages || [])
      .filter((i: any) => Date.now() - new Date(i.at).getTime() < PENDING_WINDOW)
      .map((i: any) => i.url);
    const images = [url, ...pending];
    const reply = await createProduct(from, caption, images);
    if (reply.startsWith('⚠️')) {
      await AgentSession.updateOne({ phone: from }, { $set: { pendingImages: images.map((u) => ({ url: u, at: new Date() })) } });
    }
    return reply;
  }

  if (msg.type === 'text' && msg.text) {
    const command = await handleCommand(from, msg.text);
    if (command) return command;

    const session = await AgentSession.findOne({ phone: from }).lean<any>();
    const pending = (session?.pendingImages || [])
      .filter((i: any) => Date.now() - new Date(i.at).getTime() < PENDING_WINDOW)
      .map((i: any) => i.url);

    if (pending.length) return createProduct(from, msg.text, pending);
    if (looksLikeOffer(msg.text)) return createOffer(msg.text);
    if (parseProductCaption(msg.text).ok) return '📷 Please send at least one photo with these details (as the photo caption, or send the photo first).';
    return `I didn't understand that. Send HELP for examples.`;
  }

  return 'I can read photos and text messages. Send HELP for examples.';
}

export async function replyToAgent(to: string, text: string | null) {
  if (text) await sendText(to, text);
}
