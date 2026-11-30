import { NextRequest, NextResponse } from 'next/server';
import { runFollowups } from '@/lib/followups';

export const dynamic = 'force-dynamic';

// Called every hour by the Netlify scheduled function (netlify/functions/followups.mts),
// or by any scheduler using "Authorization: Bearer <CRON_SECRET>" or "?secret=<CRON_SECRET>".
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get('authorization');
  const qs = request.nextUrl.searchParams.get('secret');
  if (!secret || (auth !== `Bearer ${secret}` && qs !== secret)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const report = await runFollowups();
  return NextResponse.json({ success: true, data: report });
}
