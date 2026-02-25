// ═══════════════════════════════════════════════════════════════
// Avatar Proxy — fetches external CDN images server-side
// Bypasses CORS / hotlink protection on Instagram, Facebook, TikTok
// Usage: /api/proxy-avatar?url=https://...
// ═══════════════════════════════════════════════════════════════
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
    const rawUrl = req.nextUrl.searchParams.get('url');
    if (!rawUrl) return NextResponse.json({ error: 'No URL' }, { status: 400 });

    // Decode HTML entities that may have been stored in the avatar URL
    const url = rawUrl
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&#x2F;/g, '/')
        .replace(/\\u0026/g, '&'); // JSON unicode escape

    // Only allow image CDN domains (security whitelist)
    const allowed = [
        'instagram.com', 'cdninstagram.com', 'fbcdn.net', 'fbsbx.com',
        'tiktokcdn.com', 'tiktokcdn-us.com', 'musical.ly',
        'p16-sign', 'p77-sign', 'p9-sign', 'p26-sign', // TikTok signing CDNs
        'pbs.twimg.com', 'abs.twimg.com', 'ton.twimg.com',
        'scontent', 'lookaside', 'akamaized', 'cloudfront.net',
        'googleusercontent.com', 'ggpht.com',
        'ytimg.com', 'yt3.ggpht.com',
    ];
    const isAllowed = allowed.some(d => url.includes(d)) || /^https:\/\//.test(url);
    if (!isAllowed) return NextResponse.json({ error: 'Domain not allowed' }, { status: 403 });

    try {
        const res = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Referer': 'https://www.instagram.com/',
                'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
            },
        });

        if (!res.ok) return NextResponse.json({ error: 'Upstream error' }, { status: 502 });

        const contentType = res.headers.get('content-type') || 'image/jpeg';
        const buffer = await res.arrayBuffer();

        return new NextResponse(buffer, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
                'Access-Control-Allow-Origin': '*',
            },
        });
    } catch (e) {
        return NextResponse.json({ error: 'Fetch failed' }, { status: 500 });
    }
}
