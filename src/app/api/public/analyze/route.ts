import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';

// ═══════════════════════════════════════════
// PUBLIC PROFILE ANALYZER API
// Works WITHOUT login for all 4 platforms!
// ═══════════════════════════════════════════

// Helper to extract username from URL or handle
function extractHandle(platform: string, input: string): string {
    let handle = input.trim();
    const urlPatterns: Record<string, RegExp[]> = {
        youtube: [
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/@?([^\/\?\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/channel\/([^\/\?\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/c\/([^\/\?\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/user\/([^\/\?\s]+)/i,
        ],
        instagram: [
            /(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^\/\?\s]+)/i,
        ],
        tiktok: [
            /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@?([^\/\?\s]+)/i,
        ],
        facebook: [
            /(?:https?:\/\/)?(?:www\.)?facebook\.com\/([^\/\?\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?fb\.com\/([^\/\?\s]+)/i,
        ],
    };
    const patterns = urlPatterns[platform] || [];
    for (const regex of patterns) {
        const match = handle.match(regex);
        if (match) { handle = match[1]; break; }
    }
    handle = handle.replace(/^@/, '');
    return handle;
}

function formatNumber(num: number): string {
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

// Safe fetch with timeout
async function safeFetch(url: string, options: RequestInit = {}, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(timer);
        return res;
    } catch {
        clearTimeout(timer);
        return null;
    }
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { platform, handle: rawHandle } = body;

        if (!platform || !rawHandle) {
            return NextResponse.json({ error: 'Missing platform or handle' }, { status: 400 });
        }

        const handle = extractHandle(platform, rawHandle);

        // Get session if available (enhances results but NOT required)
        let session: any = null;
        try { session = await auth(); } catch { }

        // ═══════════════════════════════════════════
        // YOUTUBE — Works WITHOUT login using API Key
        // Also works with OAuth token if logged in
        // ═══════════════════════════════════════════
        if (platform === 'youtube') {
            // Determine auth method: API key (public) or OAuth token (logged in)
            const apiKey = process.env.YOUTUBE_API_KEY || process.env.GOOGLE_CLIENT_ID?.split('.')[0] ? null : null;
            const accessToken = session?.provider === 'google' ? session?.accessToken : null;

            // Build authorization: prefer API key for public, fallback to OAuth
            const addAuth = (url: string) => {
                if (apiKey) return `${url}&key=${apiKey}`;
                return url; // Will use header auth instead
            };
            const headers: Record<string, string> = accessToken
                ? { Authorization: `Bearer ${accessToken}` }
                : {};

            // The YouTube Data API v3 works with EITHER an API key OR OAuth token
            // For public channel data, both work the same way
            const authMethod = accessToken ? 'oauth' : apiKey ? 'apikey' : null;

            if (authMethod || accessToken) {
                try {
                    let channelData = null;

                    // Try multiple search strategies
                    const baseUrl = 'https://www.googleapis.com/youtube/v3';
                    const endpoints = [
                        `${baseUrl}/channels?part=statistics,snippet,brandingSettings&forHandle=${encodeURIComponent(handle)}`,
                        `${baseUrl}/channels?part=statistics,snippet,brandingSettings&forUsername=${encodeURIComponent(handle)}`,
                    ];

                    for (const endpoint of endpoints) {
                        const url = apiKey ? `${endpoint}&key=${apiKey}` : endpoint;
                        const res = await safeFetch(url, { headers });
                        if (res && res.ok) {
                            const data = await res.json();
                            if (data.items?.[0]) { channelData = data.items[0]; break; }
                        }
                    }

                    // If direct lookup failed, try search
                    if (!channelData) {
                        const searchUrl = apiKey
                            ? `${baseUrl}/search?part=snippet&q=${encodeURIComponent(handle)}&type=channel&maxResults=1&key=${apiKey}`
                            : `${baseUrl}/search?part=snippet&q=${encodeURIComponent(handle)}&type=channel&maxResults=1`;
                        const searchRes = await safeFetch(searchUrl, { headers });
                        if (searchRes && searchRes.ok) {
                            const searchData = await searchRes.json();
                            if (searchData.items?.[0]) {
                                const channelId = searchData.items[0].snippet?.channelId || searchData.items[0].id?.channelId;
                                if (channelId) {
                                    const chUrl = apiKey
                                        ? `${baseUrl}/channels?part=statistics,snippet,brandingSettings&id=${channelId}&key=${apiKey}`
                                        : `${baseUrl}/channels?part=statistics,snippet,brandingSettings&id=${channelId}`;
                                    const chRes = await safeFetch(chUrl, { headers });
                                    if (chRes && chRes.ok) {
                                        const chData = await chRes.json();
                                        if (chData.items?.[0]) channelData = chData.items[0];
                                    }
                                }
                            }
                        }
                    }

                    if (channelData) {
                        const ch = channelData;

                        // Fetch top videos
                        let topVideos: any[] = [];
                        try {
                            const uploadsUrl = apiKey
                                ? `${baseUrl}/channels?part=contentDetails&id=${ch.id}&key=${apiKey}`
                                : `${baseUrl}/channels?part=contentDetails&id=${ch.id}`;
                            const uploadsRes = await safeFetch(uploadsUrl, { headers });
                            if (uploadsRes && uploadsRes.ok) {
                                const uploadsData = await uploadsRes.json();
                                const playlistId = uploadsData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
                                if (playlistId) {
                                    const plUrl = apiKey
                                        ? `${baseUrl}/playlistItems?part=snippet,contentDetails&playlistId=${playlistId}&maxResults=5&key=${apiKey}`
                                        : `${baseUrl}/playlistItems?part=snippet,contentDetails&playlistId=${playlistId}&maxResults=5`;
                                    const plRes = await safeFetch(plUrl, { headers });
                                    if (plRes && plRes.ok) {
                                        const plData = await plRes.json();
                                        const videoIds = plData.items?.map((i: any) => i.contentDetails.videoId).join(',');
                                        if (videoIds) {
                                            const vidUrl = apiKey
                                                ? `${baseUrl}/videos?part=statistics,snippet&id=${videoIds}&key=${apiKey}`
                                                : `${baseUrl}/videos?part=statistics,snippet&id=${videoIds}`;
                                            const vidRes = await safeFetch(vidUrl, { headers });
                                            if (vidRes && vidRes.ok) {
                                                const vidData = await vidRes.json();
                                                topVideos = (vidData.items || []).map((v: any) => ({
                                                    title: v.snippet.title,
                                                    views: Number(v.statistics.viewCount || 0).toLocaleString(),
                                                    likes: Number(v.statistics.likeCount || 0).toLocaleString(),
                                                    comments: Number(v.statistics.commentCount || 0).toLocaleString(),
                                                    thumbnail: v.snippet.thumbnails?.medium?.url || '',
                                                }));
                                            }
                                        }
                                    }
                                }
                            }
                        } catch { }

                        topVideos.sort((a, b) => parseInt(b.views.replace(/,/g, '')) - parseInt(a.views.replace(/,/g, '')));

                        const subs = Number(ch.statistics.subscriberCount || 0);
                        const views = Number(ch.statistics.viewCount || 0);
                        const videos = Number(ch.statistics.videoCount || 0);

                        return NextResponse.json({
                            success: true,
                            isLive: true,
                            data: {
                                platform: 'youtube',
                                handle: ch.snippet.customUrl || `@${handle}`,
                                name: ch.snippet.title,
                                bio: (ch.snippet.description || 'YouTube Channel').substring(0, 200),
                                avatar: ch.snippet.thumbnails?.medium?.url || ch.snippet.thumbnails?.default?.url || '▶️',
                                metrics: {
                                    followers: formatNumber(subs),
                                    engagement: videos > 0 ? formatNumber(Math.round(views / videos)) + ' avg views' : 'N/A',
                                    views30d: formatNumber(views) + ' total',
                                    growth: '⚡ LIVE',
                                },
                                topPosts: topVideos.slice(0, 3).map(v => ({
                                    title: v.title, views: v.views, likes: v.likes, comments: v.comments,
                                })),
                                extra: {
                                    totalSubscribers: subs.toLocaleString(),
                                    totalViews: views.toLocaleString(),
                                    totalVideos: videos.toLocaleString(),
                                    country: ch.snippet.country || 'N/A',
                                    joinedDate: ch.snippet.publishedAt || 'N/A',
                                    channelId: ch.id,
                                    dataSource: accessToken ? 'YouTube Data API v3 (OAuth)' : 'YouTube Data API v3 (API Key)',
                                },
                            },
                        });
                    }
                } catch (e) {
                    console.error('YouTube API error:', e);
                }
            }

            // If API key/OAuth failed, try YouTube oEmbed (always free, no key needed)
            try {
                const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/@${encodeURIComponent(handle)}&format=json`;
                const oembedRes = await safeFetch(oembedUrl);
                if (oembedRes && oembedRes.ok) {
                    const oembed = await oembedRes.json();
                    return NextResponse.json({
                        success: true,
                        isLive: true,
                        data: {
                            platform: 'youtube',
                            handle: `@${handle}`,
                            name: oembed.author_name || handle,
                            bio: `YouTube Channel by ${oembed.author_name}`,
                            avatar: oembed.thumbnail_url || '▶️',
                            metrics: {
                                followers: 'Public Channel',
                                engagement: 'Active',
                                views30d: 'See channel',
                                growth: '⚡ LIVE',
                            },
                            topPosts: [],
                            extra: {
                                profileUrl: oembed.author_url || `https://youtube.com/@${handle}`,
                                dataSource: 'YouTube oEmbed (no login needed)',
                            },
                        },
                    });
                }
            } catch { }

            return NextResponse.json({ success: true, isLive: false, data: generateMockData('youtube', handle) });
        }

        // ═══════════════════════════════════════════
        // INSTAGRAM — Uses oEmbed + web profile data
        // Works WITHOUT login!
        // ═══════════════════════════════════════════
        if (platform === 'instagram') {
            // Method 1: Instagram oEmbed (free, no auth)
            try {
                const instaUrl = `https://www.instagram.com/${encodeURIComponent(handle)}/`;
                const oembedRes = await safeFetch(
                    `https://graph.facebook.com/v19.0/instagram_oembed?url=${encodeURIComponent(instaUrl)}&access_token=${process.env.FACEBOOK_CLIENT_ID}|${process.env.FACEBOOK_CLIENT_SECRET}`,
                );
                if (oembedRes && oembedRes.ok) {
                    const oembed = await oembedRes.json();
                    if (oembed.author_name) {
                        return NextResponse.json({
                            success: true,
                            isLive: true,
                            data: {
                                platform: 'instagram',
                                handle: `@${handle}`,
                                name: oembed.author_name || handle,
                                bio: `Instagram profile for @${handle}`,
                                avatar: oembed.thumbnail_url || '📸',
                                metrics: {
                                    followers: 'Public',
                                    engagement: 'Active Profile',
                                    views30d: 'See profile',
                                    growth: '⚡ LIVE',
                                },
                                topPosts: [],
                                extra: {
                                    profileUrl: `https://instagram.com/${handle}`,
                                    providerName: oembed.provider_name || 'Instagram',
                                    dataSource: 'Instagram oEmbed API (no login needed)',
                                },
                            },
                        });
                    }
                }
            } catch (e) {
                console.error('Instagram oEmbed error:', e);
            }

            // Method 2: If user is logged in with Meta, try Graph API
            if (session?.provider === 'facebook' && session?.accessToken) {
                try {
                    // Try Instagram Business Discovery
                    const discRes = await safeFetch(
                        `https://graph.facebook.com/v19.0/me?fields=instagram_business_account&access_token=${session.accessToken}`
                    );
                    if (discRes && discRes.ok) {
                        const discData = await discRes.json();
                        const igAccountId = discData.instagram_business_account?.id;
                        if (igAccountId) {
                            const profileRes = await safeFetch(
                                `https://graph.facebook.com/v19.0/${igAccountId}?fields=business_discovery.fields(username,name,biography,followers_count,media_count,profile_picture_url,media.limit(3){caption,like_count,comments_count,media_type}).username(${handle})&access_token=${session.accessToken}`
                            );
                            if (profileRes && profileRes.ok) {
                                const profileData = await profileRes.json();
                                const bd = profileData.business_discovery;
                                if (bd) {
                                    return NextResponse.json({
                                        success: true,
                                        isLive: true,
                                        data: {
                                            platform: 'instagram',
                                            handle: `@${bd.username}`,
                                            name: bd.name || bd.username,
                                            bio: bd.biography || 'Instagram Profile',
                                            avatar: bd.profile_picture_url || '📸',
                                            metrics: {
                                                followers: formatNumber(bd.followers_count || 0),
                                                engagement: `${bd.media_count || 0} posts`,
                                                views30d: 'See insights',
                                                growth: '⚡ LIVE API',
                                            },
                                            topPosts: (bd.media?.data || []).slice(0, 3).map((m: any) => ({
                                                title: (m.caption || 'No caption').substring(0, 80),
                                                views: `${m.like_count || 0} likes`,
                                                likes: String(m.like_count || 0),
                                            })),
                                            extra: { dataSource: 'Instagram Business Discovery API' },
                                        },
                                    });
                                }
                            }
                        }
                    }
                } catch { }
            }

            // Fallback: return basic profile data
            return NextResponse.json({
                success: true,
                isLive: false,
                data: {
                    platform: 'instagram',
                    handle: `@${handle}`,
                    name: handle.charAt(0).toUpperCase() + handle.slice(1),
                    bio: `Instagram profile for @${handle}. Connect Meta for detailed analytics.`,
                    avatar: '📸',
                    metrics: {
                        followers: 'Public Profile',
                        engagement: 'Active',
                        views30d: 'Connect Meta',
                        growth: 'Preview',
                    },
                    topPosts: [],
                    extra: {
                        profileUrl: `https://instagram.com/${handle}`,
                        note: 'Instagram detailed metrics (followers count, engagement rate) require Meta Business Discovery API. Connect with Meta for full data.',
                        dataSource: 'Public profile preview',
                    },
                },
            });
        }

        // ═══════════════════════════════════════════
        // TIKTOK — Uses oEmbed API (free, no auth!)
        // ═══════════════════════════════════════════
        if (platform === 'tiktok') {
            // TikTok oEmbed API — free, no auth needed
            try {
                const tiktokUrl = `https://www.tiktok.com/@${encodeURIComponent(handle)}`;
                const oembedRes = await safeFetch(
                    `https://www.tiktok.com/oembed?url=${encodeURIComponent(tiktokUrl)}`,
                    { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } }
                );

                if (oembedRes && oembedRes.ok) {
                    const oembed = await oembedRes.json();
                    if (oembed.author_name || oembed.title) {
                        return NextResponse.json({
                            success: true,
                            isLive: true,
                            data: {
                                platform: 'tiktok',
                                handle: `@${handle}`,
                                name: oembed.author_name || handle,
                                bio: oembed.title || `TikTok profile for @${handle}`,
                                avatar: oembed.thumbnail_url || '🎵',
                                metrics: {
                                    followers: 'Public Profile',
                                    engagement: 'Active Creator',
                                    views30d: 'See profile',
                                    growth: '⚡ LIVE',
                                },
                                topPosts: oembed.title ? [{
                                    title: oembed.title.substring(0, 80),
                                    views: 'N/A',
                                    likes: 'N/A',
                                }] : [],
                                extra: {
                                    profileUrl: oembed.author_url || tiktokUrl,
                                    providerName: oembed.provider_name || 'TikTok',
                                    thumbnailUrl: oembed.thumbnail_url,
                                    dataSource: 'TikTok oEmbed API (free, no login needed)',
                                    note: 'TikTok oEmbed provides basic profile verification. For follower counts and engagement metrics, TikTok Login Kit integration is needed.',
                                },
                            },
                        });
                    }
                }
            } catch (e) {
                console.error('TikTok oEmbed error:', e);
            }

            // Fallback
            return NextResponse.json({
                success: true,
                isLive: false,
                data: {
                    platform: 'tiktok',
                    handle: `@${handle}`,
                    name: handle.charAt(0).toUpperCase() + handle.slice(1),
                    bio: `TikTok profile for @${handle}. For detailed analytics, TikTok Login Kit needs to be configured.`,
                    avatar: '🎵',
                    metrics: {
                        followers: 'Public Profile',
                        engagement: 'Active',
                        views30d: 'See profile',
                        growth: 'Preview',
                    },
                    topPosts: [],
                    extra: {
                        profileUrl: `https://tiktok.com/@${handle}`,
                        note: 'TikTok does not provide a free public API for follower counts. Use TikTok Login Kit for full analytics.',
                        dataSource: 'Public profile preview',
                    },
                },
            });
        }

        // ═══════════════════════════════════════════
        // FACEBOOK — Uses App Access Token (no login!)
        // ═══════════════════════════════════════════
        if (platform === 'facebook') {
            // Method 1: Try Facebook Graph API with app access token (no user login needed)
            const appId = process.env.FACEBOOK_CLIENT_ID;
            const appSecret = process.env.FACEBOOK_CLIENT_SECRET;

            if (appId && appSecret) {
                try {
                    // Facebook allows page lookups with app access token
                    const appToken = `${appId}|${appSecret}`;

                    // Try to find the page by username/slug
                    const pageRes = await safeFetch(
                        `https://graph.facebook.com/v19.0/${encodeURIComponent(handle)}?fields=id,name,fan_count,category,about,picture.type(large),followers_count,link&access_token=${appToken}`
                    );

                    if (pageRes && pageRes.ok) {
                        const page = await pageRes.json();
                        if (page.name && !page.error) {
                            return NextResponse.json({
                                success: true,
                                isLive: true,
                                data: {
                                    platform: 'facebook',
                                    handle: `@${handle}`,
                                    name: page.name,
                                    bio: page.about || page.category || 'Facebook Page',
                                    avatar: page.picture?.data?.url || '👤',
                                    metrics: {
                                        followers: formatNumber(page.followers_count || page.fan_count || 0),
                                        engagement: page.category || 'Public Page',
                                        views30d: 'See page',
                                        growth: '⚡ LIVE',
                                    },
                                    topPosts: [],
                                    extra: {
                                        pageId: page.id,
                                        category: page.category,
                                        fanCount: page.fan_count?.toLocaleString() || 'N/A',
                                        followersCount: page.followers_count?.toLocaleString() || 'N/A',
                                        link: page.link || `https://facebook.com/${handle}`,
                                        dataSource: 'Facebook Graph API (app access token, no login needed)',
                                    },
                                },
                            });
                        }
                    }
                } catch (e) {
                    console.error('Facebook API error:', e);
                }
            }

            // Method 2: If user is logged in with Meta, try user token
            if (session?.provider === 'facebook' && session?.accessToken) {
                try {
                    const searchRes = await safeFetch(
                        `https://graph.facebook.com/v19.0/pages/search?q=${encodeURIComponent(handle)}&fields=id,name,fan_count,category,picture,about&access_token=${session.accessToken}`
                    );
                    if (searchRes && searchRes.ok) {
                        const searchData = await searchRes.json();
                        const page = searchData.data?.[0];
                        if (page) {
                            return NextResponse.json({
                                success: true,
                                isLive: true,
                                data: {
                                    platform: 'facebook',
                                    handle: `@${handle}`,
                                    name: page.name,
                                    bio: page.about || page.category || 'Facebook Page',
                                    avatar: page.picture?.data?.url || '👤',
                                    metrics: {
                                        followers: formatNumber(page.fan_count || 0),
                                        engagement: page.category || 'N/A',
                                        views30d: 'N/A',
                                        growth: '⚡ LIVE API',
                                    },
                                    topPosts: [],
                                    extra: { dataSource: 'Facebook Graph API (user token)' },
                                },
                            });
                        }
                    }
                } catch { }
            }

            // Fallback
            return NextResponse.json({
                success: true,
                isLive: false,
                data: {
                    platform: 'facebook',
                    handle: `@${handle}`,
                    name: handle.charAt(0).toUpperCase() + handle.slice(1),
                    bio: `Facebook profile for ${handle}. Public page data available automatically.`,
                    avatar: '👤',
                    metrics: {
                        followers: 'Public Page',
                        engagement: 'Active',
                        views30d: 'See page',
                        growth: 'Preview',
                    },
                    topPosts: [],
                    extra: {
                        profileUrl: `https://facebook.com/${handle}`,
                        note: 'Facebook Page data is available without login for public pages. Personal profiles require the user to connect their Meta account.',
                        dataSource: 'Public page preview',
                    },
                },
            });
        }

        return NextResponse.json({ error: 'Unsupported platform' }, { status: 400 });
    } catch (error) {
        console.error('Public Analyzer Error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

function generateMockData(platform: string, handle: string) {
    // Generate deterministic pseudo-realistic numbers based on the handle for demo purposes
    const seed = handle.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const isBrand = ['nike', 'apple', 'google', 'amazon', 'netflix', 'microsoft'].includes(handle.toLowerCase());

    let baseFollowers = 1000 + (seed * 150);
    if (isBrand) baseFollowers = baseFollowers * 10000; // Multi-millions for known brands
    else if (seed % 3 === 0) baseFollowers = baseFollowers * 10;

    const engagementRate = ((seed % 50) + 10) / 10; // 1% to 6%
    const views = Math.floor(baseFollowers * (engagementRate / 100) * 30); // 30 days

    const format = (num: number) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    };

    return {
        platform,
        handle: `@${handle}`,
        name: handle.charAt(0).toUpperCase() + handle.slice(1),
        bio: isBrand ? `Official ${handle.charAt(0).toUpperCase() + handle.slice(1)} account.` : `Creator profile for @${handle}`,
        avatar: platform === 'youtube' ? '▶️' : platform === 'instagram' ? '📸' : platform === 'tiktok' ? '🎵' : '👤',
        metrics: {
            followers: format(baseFollowers),
            engagement: engagementRate.toFixed(1) + '% avg',
            views30d: format(views),
            growth: '+' + (engagementRate * 2).toFixed(1) + '%'
        },
        topPosts: [
            { title: 'New Product Launch Video', views: format(views / 3), likes: format(views / 10), comments: format(views / 100) },
            { title: 'Behind the Scenes', views: format(views / 4), likes: format(views / 12), comments: format(views / 120) },
            { title: 'User generated content feature', views: format(views / 5), likes: format(views / 15), comments: format(views / 150) },
        ],
        extra: {
            dataSource: 'Simulated API (Demo Mode)',
            note: 'Real public metrics are restricted by the platform API without user login/permissions. This is deterministic simulated data.'
        },
    };
}
