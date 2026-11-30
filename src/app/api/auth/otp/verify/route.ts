import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import Otp from '@/models/Otp';
import Customer from '@/models/Customer';
import Order from '@/models/Order';
import { normalizePhone } from '@/lib/site';
import { setCustomerSession } from '@/lib/customerAuth';

export async function POST(request: NextRequest) {
  try {
    const { phone: raw, code, name, whatsappOptIn } = await request.json();
    const phone = normalizePhone(raw);
    if (!phone || !/^\d{6}$/.test(String(code || ''))) {
      return NextResponse.json({ success: false, error: 'Enter the 6-digit code' }, { status: 400 });
    }

    await dbConnect();
    const otp = await Otp.findOne({ phone, expiresAt: { $gt: new Date() } });
    if (!otp) {
      return NextResponse.json({ success: false, error: 'Code expired. Please request a new one.' }, { status: 400 });
    }
    if (otp.attempts >= 5) {
      await Otp.deleteOne({ _id: otp._id });
      return NextResponse.json({ success: false, error: 'Too many wrong attempts. Request a new code.' }, { status: 429 });
    }
    if (!(await bcrypt.compare(String(code), otp.codeHash))) {
      await Otp.updateOne({ _id: otp._id }, { $inc: { attempts: 1 } });
      return NextResponse.json({ success: false, error: 'Incorrect code' }, { status: 400 });
    }
    await Otp.deleteOne({ _id: otp._id });

    let customer = await Customer.findOne({ phone });
    if (!customer) {
      // Pick up name/address from their most recent guest order, if any
      const last10 = phone.slice(2);
      const lastOrder = await Order.findOne({ customerPhone: { $regex: `${last10}$` } }).sort({ createdAt: -1 });
      customer = await Customer.create({
        phone,
        name: name || lastOrder?.customerName,
        email: lastOrder?.customerEmail,
        address: lastOrder?.shippingAddress,
        whatsappOptIn: whatsappOptIn !== false,
        optInAt: whatsappOptIn !== false ? new Date() : undefined,
      });
    } else if (name && !customer.name) {
      customer.name = name;
      await customer.save();
    }

    const res = NextResponse.json({
      success: true,
      data: { name: customer.name, phone: customer.phone, isNew: !customer.name },
    });
    await setCustomerSession(res, { customerId: String(customer._id), phone });
    return res;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
