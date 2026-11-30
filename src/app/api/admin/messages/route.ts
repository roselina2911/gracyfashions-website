import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import MessageLog from '@/models/MessageLog';
import Customer from '@/models/Customer';
import { runFollowups } from '@/lib/followups';
import { TEMPLATES, templateEnabled, whatsappConfigured } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

// Admin: recent WhatsApp messages + which templates are set up
export async function GET() {
  await dbConnect();
  const [logs, customers, optedIn] = await Promise.all([
    MessageLog.find().sort({ createdAt: -1 }).limit(200).lean(),
    Customer.countDocuments(),
    Customer.countDocuments({ whatsappOptIn: true }),
  ]);
  const templates = Object.entries(TEMPLATES).map(([kind, env]) => ({
    kind,
    env,
    enabled: templateEnabled(kind as keyof typeof TEMPLATES),
  }));
  return NextResponse.json({
    success: true,
    data: { configured: whatsappConfigured(), templates, logs, customers, optedIn },
  });
}

// Admin: run follow-ups now (ignores quiet hours)
export async function POST() {
  const report = await runFollowups({ ignoreQuietHours: true });
  return NextResponse.json({ success: true, data: report });
}
