import { NextRequest, NextResponse } from 'next/server';

// In-memory store for local development (works without Supabase)
// In production, this would be replaced by Supabase persistence
const scoreStore = new Map<string, { scoreData: any; userName: string; userEmail: string; createdAt: string; views: number; shareClicks: Record<string, number> }>();

let supabase: any = null;
try {
  const { createClient } = require('@supabase/supabase-js');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    supabase = createClient(url, key);
  }
} catch {}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { scoreData, userName, userEmail } = body;

    if (!scoreData) {
      return NextResponse.json({ error: 'No score data' }, { status: 400 });
    }

    // Generate unique share ID
    const shareId = `SS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // Save to in-memory store (always works locally)
    scoreStore.set(shareId, {
      scoreData,
      userName: userName || 'VikDash User',
      userEmail: userEmail || '',
      createdAt: new Date().toISOString(),
      views: 0,
      shareClicks: {},
    });

    // Also try Supabase (for production persistence)
    if (supabase) {
      try {
        await supabase.from('social_scores').upsert([{
          share_id: shareId,
          user_name: userName || 'VikDash User',
          user_email: userEmail || '',
          score_data: scoreData,
          overall_score: scoreData.overallScore || 0,
          total_followers: scoreData.totalFollowers || 0,
          platforms_count: scoreData.platforms?.length || 0,
          created_at: new Date().toISOString(),
          views: 0,
          share_clicks: {},
        }], { onConflict: 'share_id' });
      } catch (err) {
        console.warn('[Social Score Share] Supabase save failed (using in-memory):', err);
      }
    }

    // Use current origin for the share URL
    const origin = req.headers.get('origin') || req.headers.get('referer')?.replace(/\/[^/]*$/, '') || 'https://vikdash.com';
    const baseUrl = origin.replace(/\/$/, '');
    const shareUrl = `${baseUrl}/view/score/${shareId}`;

    return NextResponse.json({
      success: true,
      shareId,
      shareUrl,
    });
  } catch (err: any) {
    console.error('[Social Score Share] Error:', err);
    return NextResponse.json({ error: 'Failed to generate share link' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'No share ID' }, { status: 400 });
    }

    // Check in-memory store first (fastest, always works locally)
    const memData = scoreStore.get(id);
    if (memData) {
      // Increment view count
      memData.views++;
      return NextResponse.json({
        success: true,
        shareId: id,
        userName: memData.userName,
        scoreData: memData.scoreData,
        createdAt: memData.createdAt,
        views: memData.views,
      });
    }

    // Try Supabase
    if (supabase) {
      try {
        const { data } = await supabase.from('social_scores')
          .select('*')
          .eq('share_id', id)
          .single();

        if (data) {
          // Increment view count in Supabase
          await supabase.from('social_scores')
            .update({ views: (data.views || 0) + 1 })
            .eq('share_id', id);

          return NextResponse.json({
            success: true,
            shareId: data.share_id,
            userName: data.user_name,
            scoreData: data.score_data,
            createdAt: data.created_at,
            views: (data.views || 0) + 1,
          });
        }
      } catch {}
    }

    return NextResponse.json({ error: 'Score not found' }, { status: 404 });
  } catch (err: any) {
    console.error('[Social Score Share GET] Error:', err);
    return NextResponse.json({ error: 'Failed to retrieve score' }, { status: 500 });
  }
}
