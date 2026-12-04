import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken, SESSION_COOKIE } from '@/lib/auth';

const PUBLIC_ADMIN_PAGES = ['/admin/login'];

// API routes/methods that require a valid admin session.
// Anything not matched here is left public (customer-facing reads/writes).
function requiresAdminSession(pathname: string, method: string): boolean {
  if (pathname === '/api/products' && method === 'POST') return true;
  if (pathname.match(/^\/api\/products\/[^/]+$/) && ['PUT', 'DELETE'].includes(method)) return true;

  if (pathname === '/api/admin/orders' && method === 'GET') return true;
  if (pathname.match(/^\/api\/admin\/orders\/[^/]+$/) && ['GET', 'PATCH', 'DELETE'].includes(method)) return true;

  if (pathname === '/api/admin/import') return true;
  if (pathname === '/api/admin/approve-all') return true;
  if (pathname === '/api/admin/reset') return true;
  if (pathname === '/api/admin/upload-images') return true;
  if (pathname === '/api/admin/coupons' || pathname.match(/^\/api\/admin\/coupons\/[^/]+$/)) return true;
  if (pathname === '/api/admin/offers' || pathname.match(/^\/api\/admin\/offers\/[^/]+$/)) return true;
  if (pathname === '/api/admin/reviews' || pathname.match(/^\/api\/admin\/reviews\/[^/]+$/)) return true;
  if (pathname === '/api/admin/messages') return true;
  if (pathname === '/api/admin/analytics') return true;

  return false;
}

async function hasValidSession(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const session = await verifySessionToken(token);
  return session !== null;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/admin') && !PUBLIC_ADMIN_PAGES.includes(pathname)) {
    if (!(await hasValidSession(request))) {
      const loginUrl = new URL('/admin/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/') && requiresAdminSession(pathname, request.method)) {
    if (!(await hasValidSession(request))) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/:path*'],
};
