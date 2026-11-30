import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import Otp from '@/models/Otp';
import { normalizePhone } from '@/lib/site';
import { sendTemplate, templateEnabled } from '@/lib/whatsapp';

export async function POST(request: NextRequest) {
  try {
    const { phone: raw } = await request.json();
    const phone = normalizePhone(raw);
    if (!phone) {
      return NextResponse.json({ success: false, error: 'Please enter a valid 10-digit mobile number' }, { status: 400 });
    }

    await dbConnect();

    // Rate limits: one code per 60 seconds, max 5 per hour per number
    const recent = await Otp.find({ phone, createdAt: { $gt: new Date(Date.now() - 3600_000) } }).sort({ createdAt: -1 });
    if (recent[0] && Date.now() - new Date(recent[0].createdAt).getTime() < 60_000) {
      return NextResponse.json({ success: false, error: 'Please wait a minute before requesting another code' }, { status: 429 });
    }
    if (recent.length >= 5) {
      return NextResponse.json({ success: false, error: 'Too many attempts. Please try again in an hour.' }, { status: 429 });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    await Otp.deleteMany({ phone });
    await Otp.create({ phone, codeHash: await bcrypt.hash(code, 8), expiresAt: new Date(Date.now() + 10 * 60_000) });

    if (templateEnabled('otp')) {
      // Authentication templates take the code in the body and in the copy-code button
      const sent = await sendTemplate('otp', phone, [code], { buttonParam: code, ref: 'login' });
      if (!sent) {
        return NextResponse.json({ success: false, error: 'Could not send WhatsApp code. Please try again.' }, { status: 502 });
      }
    } else if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV] Login code for ${phone}: ${code}`);
    } else {
      return NextResponse.json({ success: false, error: 'WhatsApp login is not set up yet.' }, { status: 503 });
    }

    return NextResponse.json({ success: true, data: { phone: `+${phone}` } });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
