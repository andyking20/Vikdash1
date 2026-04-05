import { NextRequest, NextResponse } from 'next/server';

// In-memory tracking store
// Format: { shareId: { platform: string, clickedAt: string, referrer: string }[] }
const trackingStore = new Map<string, { platform: string; clickedAt: string; referrer: string; ip: string }[]>();

let supabase: any = null;
try {
  const { createClient } = require('@supabase/supabase-js');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    supabase = createClient(url, key);
  }
} catch {}

// POST: Track a share click (when user shares to a platform)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { shareId, platform, action } = body;
    // action: 'share' (user clicked share) or 'view' (someone viewed the link)

    if (!shareId || !platform) {
      return NextResponse.json({ error: 'Missing shareId or platform' }, { status: 400 });
    }

    const trackEntry = {
      platform,
      clickedAt: new Date().toISOString(),
      referrer: req.headers.get('referer') || '',
      ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
    };

    // Save to in-memory
    const existing = trackingStore.get(shareId) || [];
    existing.push(trackEntry);
    trackingStore.set(shareId, existing);

    // Also save to Supabase if available
    if (supabase) {
      try {
        await supabase.from('social_score_tracking').insert([{
          share_id: shareId,
          platform,
          action: action || 'share',
          referrer: trackEntry.referrer,
          ip_address: trackEntry.ip,
          created_at: trackEntry.clickedAt,
        }]);
      } catch (err) {
        console.warn('[Track] Supabase insert failed:', err);
      }
    }

    console.log(`[Track] ${action || 'share'}: ${shareId} → ${platform}`);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[Track] Error:', err);
    return NextResponse.json({ error: 'Tracking failed' }, { status: 500 });
  }
}

// GET: Get tracking stats for a share ID
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const shareId = searchParams.get('id');

    if (!shareId) {
      return NextResponse.json({ error: 'No share ID' }, { status: 400 });
    }

    const entries = trackingStore.get(shareId) || [];

    // Aggregate by platform
    const platformStats: Record<string, number> = {};
    entries.forEach(e => {
      platformStats[e.platform] = (platformStats[e.platform] || 0) + 1;
    });

    return NextResponse.json({
      success: true,
      shareId,
      totalClicks: entries.length,
      platformBreakdown: platformStats,
      recentClicks: entries.slice(-10),
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to fetch tracking' }, { status: 500 });
  }
}
