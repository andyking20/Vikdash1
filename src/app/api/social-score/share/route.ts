import { NextRequest, NextResponse } from 'next/server';

// ── In-memory store (persists within serverless function lifecycle) ──
const scoreStore = new Map<string, { scoreData: any; userName: string; userId: string; createdAt: string }>();

// ── Compact encoding: pipe-delimited, much shorter than JSON ──
function compactEncode(scoreData: any, userName: string): string {
  try {
    // Format: score|tier|rank|worldRank|percentile|totalFollowers|userName|P1~P2~P3
    // Platform: name:handle:score:followers:engagement:fScore:eScore
    const platforms = (scoreData.platforms || []).map((p: any) =>
      `${(p.platform || '').slice(0, 2).toUpperCase()}:${p.handle || ''}:${p.score || 0}:${p.followers || 0}:${p.engagement || 0}:${p.metrics?.followerScore || 0}:${p.metrics?.engagementScore || 0}:${p.rank || ''}:${p.badge || ''}:${p.tier || ''}`
    ).join('~');

    const compact = [
      scoreData.overallScore || 0,
      scoreData.overallTier || '',
      scoreData.overallRank || '',
      scoreData.worldRank || 0,
      scoreData.percentile || 0,
      scoreData.totalFollowers || 0,
      userName || 'User',
      scoreData.overallBadge || '',
      scoreData.avgEngagement || 0,
      platforms,
      (scoreData.strengths || []).slice(0, 2).join(';;'),
      (scoreData.improvements || []).slice(0, 2).join(';;'),
    ].join('|');

    return Buffer.from(compact).toString('base64url');
  } catch {
    return '';
  }
}

function compactDecode(encoded: string): { scoreData: any; userName: string } | null {
  try {
    const compact = Buffer.from(encoded, 'base64url').toString('utf-8');
    const parts = compact.split('|');
    if (parts.length < 10) return null;

    const [scoreStr, tier, rank, worldRankStr, percentileStr, totalFollowersStr, userName, badge, avgEngStr, platformsStr, strengthsStr, improvementsStr] = parts;

    const platforms = platformsStr ? platformsStr.split('~').map(p => {
      const [name, handle, score, followers, engagement, fScore, eScore, pRank, pBadge, pTier] = p.split(':');
      const fullName: Record<string, string> = { YO: 'YouTube', IN: 'Instagram', FA: 'Facebook', TW: 'Twitter', TI: 'TikTok' };
      return {
        platform: fullName[name] || name,
        handle,
        score: Number(score),
        rank: pRank || '',
        badge: pBadge || '',
        tier: pTier || '',
        followers: Number(followers),
        engagement: Number(engagement),
        posts: 0,
        metrics: { followerScore: Number(fScore), engagementScore: Number(eScore), contentScore: 0, consistencyScore: 0 },
      };
    }) : [];

    return {
      userName,
      scoreData: {
        overallScore: Number(scoreStr),
        overallTier: tier,
        overallRank: rank,
        overallBadge: badge,
        totalFollowers: Number(totalFollowersStr),
        avgEngagement: Number(avgEngStr),
        worldRank: Number(worldRankStr),
        percentile: Number(percentileStr),
        platforms,
        strengths: strengthsStr ? strengthsStr.split(';;') : [],
        improvements: improvementsStr ? improvementsStr.split(';;') : [],
      },
    };
  } catch {
    return null;
  }
}

// ── Generate short 8-char alphanumeric ID ──
function generateShortId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let id = '';
  for (let i = 0; i < 8; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { scoreData, userName, userEmail, userId } = body;

    if (!scoreData) {
      return NextResponse.json({ error: 'No score data' }, { status: 400 });
    }

    const shortId = generateShortId();
    const compactData = compactEncode(scoreData, userName || 'User');

    // Store in memory for fast lookup
    scoreStore.set(shortId, {
      scoreData,
      userName: userName || 'VikDash User',
      userId: userId || userEmail || '',
      createdAt: new Date().toISOString(),
    });

    const origin = req.headers.get('origin') || req.headers.get('referer')?.replace(/\/[^/]*$/, '') || 'https://vikdash.com';
    const baseUrl = origin.replace(/\/$/, '');

    // Short URL with compact data backup param
    const shareUrl = `${baseUrl}/social-score/share/${shortId}?s=${compactData}`;

    return NextResponse.json({ success: true, shareId: shortId, shareUrl });
  } catch (err: any) {
    console.error('[Social Score Share] Error:', err);
    return NextResponse.json({ error: 'Failed to generate share link' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const compactParam = searchParams.get('s');

    // Also support the old 'd' param format for backward compatibility
    const oldDataParam = searchParams.get('d');
    const oldUserParam = searchParams.get('u');

    if (!id) {
      return NextResponse.json({ error: 'No share ID' }, { status: 400 });
    }

    // 1. Try in-memory store
    const memData = scoreStore.get(id);
    if (memData) {
      return NextResponse.json({
        success: true,
        shareId: id,
        userName: memData.userName,
        scoreData: memData.scoreData,
        createdAt: memData.createdAt,
      });
    }

    // 2. Try compact encoded data from 's' param
    if (compactParam) {
      const decoded = compactDecode(compactParam);
      if (decoded) {
        // Also store in memory for future lookups
        scoreStore.set(id, {
          scoreData: decoded.scoreData,
          userName: decoded.userName,
          userId: '',
          createdAt: new Date().toISOString(),
        });
        return NextResponse.json({
          success: true,
          shareId: id,
          userName: decoded.userName,
          scoreData: decoded.scoreData,
          createdAt: new Date().toISOString(),
        });
      }
    }

    // 3. Try old base64 JSON format ('d' param) for backward compatibility
    if (oldDataParam) {
      try {
        const json = Buffer.from(oldDataParam, 'base64url').toString('utf-8');
        const minified = JSON.parse(json);
        const scoreData = {
          overallScore: minified.s, overallRank: minified.r, overallBadge: minified.b,
          overallTier: minified.t, totalFollowers: minified.f, avgEngagement: minified.e,
          worldRank: minified.w, percentile: minified.p,
          platforms: minified.pl?.map((p: any) => ({
            platform: p.n, handle: p.h, score: p.s, rank: p.r, badge: p.b, tier: p.t,
            followers: p.fl, engagement: p.en, posts: p.po,
            metrics: { followerScore: p.m?.f, engagementScore: p.m?.e, contentScore: p.m?.c, consistencyScore: p.m?.co },
          })),
          strengths: minified.st || [], improvements: minified.im || [],
        };
        return NextResponse.json({
          success: true, shareId: id,
          userName: oldUserParam ? decodeURIComponent(oldUserParam) : 'VikDash User',
          scoreData, createdAt: new Date().toISOString(),
        });
      } catch {}
    }

    return NextResponse.json({ error: 'Score not found' }, { status: 404 });
  } catch (err: any) {
    console.error('[Social Score Share GET] Error:', err);
    return NextResponse.json({ error: 'Failed to retrieve score' }, { status: 500 });
  }
}
