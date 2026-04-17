// ============================================================
// VikDash Scheduling — Calendar API
// Fetch calendar events for calendar view
// Also triggers cron check on every load for Hobby plan compatibility
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { getCalendarEvents, getSchedulingStats } from '@/lib/scheduling-db';

import { getUserEmailFromRequest } from '@/lib/session-utils';

export async function GET(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Auto-trigger cron check every time calendar loads (replaces paid Vercel cron)
  // Fire-and-forget — don't block the calendar response
  fetch(`${req.nextUrl.origin}/api/scheduling/cron`, { method: 'GET' }).catch(() => {});

  const { searchParams } = new URL(req.url);
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  const statsOnly = searchParams.get('stats');

  if (statsOnly === 'true') {
    const stats = await getSchedulingStats(email);
    return NextResponse.json({ stats });
  }

  if (!from || !to) {
    return NextResponse.json({ error: 'from and to dates are required' }, { status: 400 });
  }

  const events = await getCalendarEvents(email, from, to);
  const stats = await getSchedulingStats(email);

  return NextResponse.json({ events, stats });
}
