import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import dbConnect from '@/lib/mongodb';
import Customer from '@/models/Customer';
import MessageLog from '@/models/MessageLog';
import { agentNumbers, handleAgentMessage, replyToAgent, type IncomingMessage } from '@/lib/agent';
import { sendText } from '@/lib/whatsapp';
import { normalizePhone, siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

// Meta calls this once when you register the webhook URL.
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  if (p.get('hub.mode') === 'subscribe' && p.get('hub.verify_token') === process.env.WHATSAPP_VERIFY_TOKEN && process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(p.get('hub.challenge') || '', { status: 200 });
  }
  return new NextResponse('Forbidden', { status: 403 });
}

function validSignature(raw: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return process.env.NODE_ENV !== 'production'; // signature check is mandatory in production
  if (!header?.startsWith('sha256=')) return false;
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  const got = header.slice(7);
  return expected.length === got.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got));
}

async function handleCustomerMessage(m: IncomingMessage) {
  const phone = normalizePhone(m.from);
  if (!phone) return;
  await dbConnect();
  const text = (m.text || '').trim().toUpperCase();

  if (/^(STOP|UNSUBSCRIBE|STOP ALL)$/.test(text)) {
    await Customer.updateOne({ phone }, { whatsappOptIn: false });
    await sendText(phone, 'You have been unsubscribed from GracyFashions offers and reminders. Order updates will still be sent. Reply START to subscribe again.', 'opt_out');
    return;
  }
  if (/^(START|SUBSCRIBE)$/.test(text)) {
    await Customer.updateOne({ phone }, { whatsappOptIn: true, optInAt: new Date() }, { upsert: true });
    await sendText(phone, `You're subscribed to GracyFashions offers 🎉\nShop: ${siteUrl()}`, 'opt_in');
    return;
  }

  // Friendly auto-reply, at most once every 12 hours per customer
  const recent = await MessageLog.exists({ phone, kind: 'auto_reply', createdAt: { $gt: new Date(Date.now() - 12 * 3600_000) } });
  if (!recent) {
    const support = process.env.WHATSAPP_SUPPORT_TEXT || '';
    await sendText(
      phone,
      `Thank you for messaging GracyFashions 🌸\nBrowse our latest sarees and offers: ${siteUrl()}\nTrack your order: ${siteUrl()}/track-order${support ? `\n${support}` : ''}`,
      'auto_reply'
    );
  }
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get('x-hub-signature-256'))) {
    return new NextResponse('Invalid signature', { status: 401 });
  }

  let body: any;
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse('Bad request', { status: 400 });
  }

  const messages: IncomingMessage[] = [];
  for (const entry of body.entry || []) {
    for (const change of entry.changes || []) {
      for (const m of change.value?.messages || []) {
        messages.push({
          id: m.id,
          from: m.from,
          type: m.type,
          text: m.type === 'text' ? m.text?.body : m.type === 'image' ? m.image?.caption : undefined,
          imageId: m.type === 'image' ? m.image?.id : undefined,
        });
      }
    }
  }

  const admins = new Set(agentNumbers());

  // Processed inline (Netlify's free plan has no background work after the response).
  // Meta retries if we're slow; handleAgentMessage ignores message ids it has already seen.
  for (const m of messages) {
    const from = normalizePhone(m.from) || m.from;
    try {
      if (admins.has(from)) {
        await replyToAgent(from, await handleAgentMessage(m));
      } else {
        await handleCustomerMessage(m);
      }
    } catch (error: any) {
      console.error('WhatsApp webhook processing failed:', error);
      if (admins.has(from)) await replyToAgent(from, `❌ Something went wrong: ${error?.message || error}`).catch(() => {});
    }
  }

  return NextResponse.json({ received: true });
}
