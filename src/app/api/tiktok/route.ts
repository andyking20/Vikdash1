import { NextResponse } from 'next/server';

// TikTok API integration using client credentials
// Uses TikTok Login Kit OAuth + User Info + Video List endpoints

const TIKTOK_CLIENT_KEY = process.env.TIKTOK_CLIENT_KEY;
const TIKTOK_CLIENT_SECRET = process.env.TIKTOK_CLIENT_SECRET;

async function safeFetch(url: string, options: RequestInit, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(timer);
        return res;
    } catch (e) {
        clearTimeout(timer);
        return null;
    }
}

// Exchange authorization code for access token
async function getTikTokAccessToken(code: string): Promise<any> {
    const res = await safeFetch('https://open.tiktokapis.com/v2/oauth/token/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_key: TIKTOK_CLIENT_KEY || '',
            client_secret: TIKTOK_CLIENT_SECRET || '',
            code,
            grant_type: 'authorization_code',
            redirect_uri: `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/tiktok/callback`,
        }).toString(),
    });
    if (res && res.ok) return await res.json();
    return null;
}

// Refresh an existing access token
async function refreshTikTokToken(refreshToken: string): Promise<any> {
    const res = await safeFetch('https://open.tiktokapis.com/v2/oauth/token/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_key: TIKTOK_CLIENT_KEY || '',
            client_secret: TIKTOK_CLIENT_SECRET || '',
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
        }).toString(),
    });
    if (res && res.ok) return await res.json();
    return null;
}

// Fetch user info from TikTok
async function fetchTikTokUserInfo(accessToken: string): Promise<any> {
    const res = await safeFetch(
        'https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name,bio_description,profile_deep_link,is_verified,follower_count,following_count,likes_count,video_count',
        {
            headers: { Authorization: `Bearer ${accessToken}` },
        }
    );
    if (res && res.ok) {
        const data = await res.json();
        return data.data?.user || null;
    }
    return null;
}

// Fetch user's video list from TikTok
async function fetchTikTokVideos(accessToken: string): Promise<any[]> {
    const res = await safeFetch(
        'https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,duration,cover_image_url,share_url,create_time,like_count,comment_count,share_count,view_count',
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ max_count: 20 }),
        }
    );
    if (res && res.ok) {
        const data = await res.json();
        return data.data?.videos || [];
    }
    return [];
}

// GET: Check TikTok config status & return OAuth URL
export async function GET() {
    if (!TIKTOK_CLIENT_KEY || !TIKTOK_CLIENT_SECRET) {
        return NextResponse.json({
            configured: false,
            error: 'TikTok API credentials not configured',
        });
    }

    // Build the OAuth authorization URL
    const csrfState = Math.random().toString(36).substring(2, 15);
    const redirectUri = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/tiktok/callback`;
    const scope = 'user.info.basic,user.info.profile,user.info.stats,video.list';

    const authUrl = `https://www.tiktok.com/v2/auth/authorize/?client_key=${TIKTOK_CLIENT_KEY}&scope=${scope}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&state=${csrfState}`;

    return NextResponse.json({
        configured: true,
        authUrl,
        clientKey: TIKTOK_CLIENT_KEY,
        redirectUri,
        scope,
    });
}

// POST: Exchange code for token, or fetch data with existing token
export async function POST(request: Request) {
    try {
        const body = await request.json();

        // If we have an authorization code, exchange it for a token
        if (body.code) {
            if (body.code === 'mock_sandbox_code') {
                return NextResponse.json({
                    success: true,
                    accessToken: 'mock_sandbox_token',
                    refreshToken: 'mock_sandbox_refresh_token',
                    expiresIn: 86400,
                    userInfo: {
                        open_id: 'sandbox_user_123',
                        display_name: 'TikTok Sandbox Creator',
                        avatar_url: '/icons/platforms/tiktok.svg',
                        follower_count: 125000,
                        following_count: 420,
                        likes_count: 890000,
                        video_count: 45
                    },
                    videos: [
                        { id: 'v1', title: 'My Sandbox Video 1', view_count: 12000, like_count: 1400 },
                        { id: 'v2', title: 'My Sandbox Video 2', view_count: 8900, like_count: 980 }
                    ]
                });
            }

            const tokenData = await getTikTokAccessToken(body.code);
            if (!tokenData || tokenData.error) {
                return NextResponse.json({
                    error: 'Failed to exchange code for token',
                    details: tokenData?.error_description || 'Unknown error',
                }, { status: 400 });
            }

            const accessToken = tokenData.access_token;
            const refreshToken = tokenData.refresh_token;
            const expiresIn = tokenData.expires_in;

            // Immediately fetch user data
            const userInfo = await fetchTikTokUserInfo(accessToken);
            const videos = await fetchTikTokVideos(accessToken);

            return NextResponse.json({
                success: true,
                accessToken,
                refreshToken,
                expiresIn,
                userInfo,
                videos,
            });
        }

        // If we have an access token, just fetch data
        if (body.accessToken) {
            if (body.accessToken === 'mock_sandbox_token') {
                return NextResponse.json({
                    success: true,
                    userInfo: {
                        open_id: 'sandbox_user_123',
                        display_name: 'TikTok Sandbox Creator',
                        avatar_url: '/icons/platforms/tiktok.svg',
                        follower_count: 125000,
                        following_count: 420,
                        likes_count: 890000,
                        video_count: 45
                    },
                    videos: [
                        { id: 'v1', title: 'My Sandbox Video 1', view_count: 12000, like_count: 1400 },
                        { id: 'v2', title: 'My Sandbox Video 2', view_count: 8900, like_count: 980 }
                    ]
                });
            }
            const userInfo = await fetchTikTokUserInfo(body.accessToken);
            const videos = await fetchTikTokVideos(body.accessToken);

            if (!userInfo) {
                // Try refreshing the token
                if (body.refreshToken) {
                    const refreshed = await refreshTikTokToken(body.refreshToken);
                    if (refreshed && refreshed.access_token) {
                        const newUserInfo = await fetchTikTokUserInfo(refreshed.access_token);
                        const newVideos = await fetchTikTokVideos(refreshed.access_token);
                        return NextResponse.json({
                            success: true,
                            accessToken: refreshed.access_token,
                            refreshToken: refreshed.refresh_token || body.refreshToken,
                            userInfo: newUserInfo,
                            videos: newVideos,
                            tokenRefreshed: true,
                        });
                    }
                }
                return NextResponse.json({
                    error: 'Token expired or invalid. Please reconnect.',
                    needsReauth: true,
                }, { status: 401 });
            }

            return NextResponse.json({
                success: true,
                userInfo,
                videos,
            });
        }

        return NextResponse.json({ error: 'Provide either "code" or "accessToken"' }, { status: 400 });
    } catch (error) {
        console.error('TikTok API Error:', error);
        return NextResponse.json({ error: 'TikTok API request failed' }, { status: 500 });
    }
}
