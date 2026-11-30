import { NextResponse } from 'next/server';
import { clearCustomerSession } from '@/lib/customerAuth';

export async function POST() {
  const res = NextResponse.json({ success: true });
  clearCustomerSession(res);
  return res;
}
