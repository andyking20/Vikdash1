import { NextRequest, NextResponse } from 'next/server';

// Helper: Compress score data into a URL-safe base64 string
function encodeScoreData(data: any): string {
  try {
    // Minify the score data — keep only essential fields
    const minified = {
      s: data.overallScore,
      r: data.overallRank,
      b: data.overallBadge,
      t: data.overallTier,
      f: data.totalFollowers,
      e: data.avgEngagement,
      w: data.worldRank,
      p: data.percentile,
      pl: data.platforms?.map((p: any) => ({
        n: p.platform,
        h: p.handle,
        s: p.score,
        r: p.rank,
        b: p.badge,
        t: p.tier,
        fl: p.followers,
        en: p.engagement,
        po: p.posts,
        m: { f: p.metrics?.followerScore, e: p.metrics?.engagementScore, c: p.metrics?.contentScore, co: p.metrics?.consistencyScore },
      })),
      st: data.strengths?.slice(0, 3),
      im: data.improvements?.slice(0, 3),
    };
    const json = JSON.stringify(minified);
    // Use btoa for base64 encoding, make URL-safe
    const b64 = Buffer.from(json).toString('base64url');
    return b64;
  } catch (e) {
    console.error('Encode error:', e);
    return '';
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { scoreData, userName } = body;

    if (!scoreData) {
      return NextResponse.json({ error: 'No score data' }, { status: 400 });
    }

    // Encode score data into URL-safe string
    const encoded = encodeScoreData(scoreData);
    if (!encoded) {
      return NextResponse.json({ error: 'Failed to encode score data' }, { status: 500 });
    }

    // Generate share ID for display purposes
    const shareId = `SS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // Build self-contained share URL with data encoded in query param
    const origin = req.headers.get('origin') || req.headers.get('referer')?.replace(/\/[^/]*$/, '') || 'https://vikdash.com';
    const baseUrl = origin.replace(/\/$/, '');
    
    // URL format: /view/score/SHARE_ID?d=ENCODED_DATA&u=USER_NAME
    const encodedName = encodeURIComponent(userName || 'VikDash User');
    const shareUrl = `${baseUrl}/view/score/${shareId}?d=${encoded}&u=${encodedName}`;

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
    const encodedData = searchParams.get('d');
    const userName = searchParams.get('u');

    if (!id) {
      return NextResponse.json({ error: 'No share ID' }, { status: 400 });
    }

    // If encoded data is provided, decode it directly (self-contained link)
    if (encodedData) {
      try {
        const json = Buffer.from(encodedData, 'base64url').toString('utf-8');
        const minified = JSON.parse(json);
        
        // Reconstruct full score data from minified format
        const scoreData = {
          overallScore: minified.s,
          overallRank: minified.r,
          overallBadge: minified.b,
          overallTier: minified.t,
          totalFollowers: minified.f,
          avgEngagement: minified.e,
          worldRank: minified.w,
          percentile: minified.p,
          platforms: minified.pl?.map((p: any) => ({
            platform: p.n,
            handle: p.h,
            score: p.s,
            rank: p.r,
            badge: p.b,
            tier: p.t,
            followers: p.fl,
            engagement: p.en,
            posts: p.po,
            metrics: { followerScore: p.m?.f, engagementScore: p.m?.e, contentScore: p.m?.c, consistencyScore: p.m?.co },
          })),
          strengths: minified.st || [],
          improvements: minified.im || [],
        };

        return NextResponse.json({
          success: true,
          shareId: id,
          userName: userName ? decodeURIComponent(userName) : 'VikDash User',
          scoreData,
          createdAt: new Date().toISOString(),
          views: 0,
        });
      } catch (decodeErr) {
        console.error('Decode error:', decodeErr);
      }
    }

    return NextResponse.json({ error: 'Score not found' }, { status: 404 });
  } catch (err: any) {
    console.error('[Social Score Share GET] Error:', err);
    return NextResponse.json({ error: 'Failed to retrieve score' }, { status: 500 });
  }
}
