// ============================================================
// VikDash Scheduling — Calendar API
// Fetch calendar events for calendar view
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
