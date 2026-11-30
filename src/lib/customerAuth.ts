import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';

export const CUSTOMER_COOKIE = 'gf_customer';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET environment variable is not set');
  return new TextEncoder().encode(secret);
}

export interface CustomerSession {
  customerId: string;
  phone: string;
}

export async function setCustomerSession(res: NextResponse, s: CustomerSession) {
  // `typ` keeps customer tokens from ever being accepted as admin tokens (those need `username`)
  const token = await new SignJWT({ typ: 'customer', cid: s.customerId, phone: s.phone })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
  res.cookies.set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export function clearCustomerSession(res: NextResponse) {
  res.cookies.set(CUSTOMER_COOKIE, '', { path: '/', maxAge: 0 });
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (payload.typ !== 'customer' || typeof payload.cid !== 'string' || typeof payload.phone !== 'string') return null;
    return { customerId: payload.cid, phone: payload.phone };
  } catch {
    return null;
  }
}
