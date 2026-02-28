import { NextRequest, NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/serverDb';
import { auth } from '@/app/api/auth/[...nextauth]/route';

// ─── Helper: Safe fetch with timeout ───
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

export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const range = searchParams.get('range') || 'last30';
    const customStart = searchParams.get('startDate');
    const customEnd = searchParams.get('endDate');

    // Helper: Build date filter for Google Query Language (GAQL)
    const getDateFilter = () => {
        const today = new Date();
        const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);

        const formatDate = (d: Date) => d.toISOString().split('T')[0];

        switch (range) {
            case 'today': return `segments.date = '${formatDate(today)}'`;
            case 'yesterday': return `segments.date = '${formatDate(yesterday)}'`;
            case 'last7': return `segments.date BETWEEN '${formatDate(new Date(today.getTime() - 7 * 86400000))}' AND '${formatDate(today)}'`;
            case 'last30': return `segments.date DURING LAST_30_DAYS`;
            case 'thisMonth':
                const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
                return `segments.date BETWEEN '${formatDate(startOfMonth)}' AND '${formatDate(today)}'`;
            case 'lastMonth':
                const startOfPrevMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                const endOfPrevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
                return `segments.date BETWEEN '${formatDate(startOfPrevMonth)}' AND '${formatDate(endOfPrevMonth)}'`;
            case 'custom':
                if (customStart && customEnd) return `segments.date BETWEEN '${customStart}' AND '${customEnd}'`;
                return `segments.date DURING LAST_30_DAYS`;
            default: return `segments.date DURING LAST_30_DAYS`;
        }
    };

    const dateFilter = getDateFilter();
    try {
        const session: any = await auth();

        if (!session || (!session.accessToken && !session.googleAccessToken && !session.metaAccessToken)) {
            return NextResponse.json({ error: 'Not authenticated or missing access token' }, { status: 401 });
        }

        const data: any = {
            provider: session.provider,
            profile: session.profileData,
            connectedAt: new Date().toISOString(),
            status: 'active',
            google: null,
            meta: null,
            providers: session.providers || { google: false, meta: false },
        };

        const googleToken = session.googleAccessToken;
        const metaToken = session.metaAccessToken;

        // ═══════════════════════════════════════════
        // GOOGLE ECOSYSTEM (uses googleAccessToken)
        // ═══════════════════════════════════════════
        if (googleToken) {
            const accessToken = googleToken;
            const headers = { Authorization: `Bearer ${accessToken}` };

            // ── 1. Google UserInfo ──
            let userInfo: any = {};
            try {
                const res = await safeFetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers });
                if (res && res.ok) userInfo = await res.json();
            } catch { }

            // ── 2. YouTube Channel Stats ──
            let youtube: any = null;
            try {
                const ytRes = await safeFetch(
                    'https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet,contentDetails,brandingSettings&mine=true',
                    { headers }
                );
                if (ytRes && ytRes.ok) {
                    const ytData = await ytRes.json();
                    if (ytData.items && ytData.items.length > 0) {
                        const ch = ytData.items[0];
                        youtube = {
                            channelId: ch.id,
                            channelName: ch.snippet.title,
                            description: ch.snippet.description?.substring(0, 200) || '',
                            thumbnail: ch.snippet.thumbnails?.medium?.url || ch.snippet.thumbnails?.default?.url || '',
                            customUrl: ch.snippet.customUrl || '',
                            subscribers: ch.statistics.subscriberCount || '0',
                            views: ch.statistics.viewCount || '0',
                            videos: ch.statistics.videoCount || '0',
                            hiddenSubscribers: ch.statistics.hiddenSubscriberCount || false,
                            country: ch.snippet.country || 'N/A',
                            publishedAt: ch.snippet.publishedAt || '',
                            uploadsPlaylistId: ch.contentDetails?.relatedPlaylists?.uploads || null,
                            recentVideos: [] as any[],
                        };

                        // ── 2b. Fetch recent videos from uploads playlist ──
                        if (youtube.uploadsPlaylistId) {
                            try {
                                const plRes = await safeFetch(
                                    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${youtube.uploadsPlaylistId}&maxResults=5`,
                                    { headers }
                                );
                                if (plRes && plRes.ok) {
                                    const plData = await plRes.json();
                                    const videoIds = plData.items?.map((i: any) => i.contentDetails.videoId).join(',');
                                    if (videoIds) {
                                        const vidRes = await safeFetch(
                                            `https://www.googleapis.com/youtube/v3/videos?part=statistics,snippet&id=${videoIds}`,
                                            { headers }
                                        );
                                        if (vidRes && vidRes.ok) {
                                            const vidData = await vidRes.json();
                                            youtube.recentVideos = vidData.items?.map((v: any) => ({
                                                videoId: v.id,
                                                title: v.snippet.title,
                                                publishedAt: v.snippet.publishedAt,
                                                thumbnail: v.snippet.thumbnails?.medium?.url || v.snippet.thumbnails?.default?.url || '',
                                                views: v.statistics.viewCount || '0',
                                                likes: v.statistics.likeCount || '0',
                                                comments: v.statistics.commentCount || '0',
                                            })) || [];
                                        }
                                    }
                                }
                            } catch { }
                        }
                    } else {
                        youtube = {
                            channelName: userInfo.name || 'No Channel',
                            subscribers: '0', views: '0', videos: '0',
                            error: 'No YouTube channel found for this account',
                        };
                    }
                } else {
                    youtube = { error: 'YouTube API scope not authorized or API not enabled', subscribers: 'N/A', views: 'N/A', videos: 'N/A' };
                }
            } catch (e) {
                youtube = { error: 'YouTube fetch failed', subscribers: '0', views: '0', videos: '0' };
            }

            // ── Search Console: REMOVED ──
            // Google Search Console has been removed from VikDash
            const searchConsole = null;

            // ── 4. Google Analytics 4 (GA4) ──
            let analytics: any = null;
            try {
                // List GA4 accounts
                const gaRes = await safeFetch(
                    'https://analyticsadmin.googleapis.com/v1beta/accountSummaries',
                    { headers }
                );
                if (gaRes && gaRes.ok) {
                    const gaData = await gaRes.json();
                    const accounts = gaData.accountSummaries || [];
                    analytics = {
                        totalAccounts: accounts.length,
                        accounts: accounts.slice(0, 5).map((a: any) => ({
                            name: a.displayName || a.account,
                            properties: a.propertySummaries?.map((p: any) => ({
                                name: p.displayName,
                                propertyId: p.property,
                            })) || [],
                        })),
                        report: null,
                    };

                    // If there's at least one property, fetch a basic report
                    const firstProperty = accounts[0]?.propertySummaries?.[0]?.property;
                    if (firstProperty) {
                        const propertyId = firstProperty.replace('properties/', '');
                        const reportRes = await safeFetch(
                            `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
                            {
                                method: 'POST',
                                headers: { ...headers, 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    dateRanges: [{ startDate: '28daysAgo', endDate: 'today' }],
                                    metrics: [
                                        { name: 'activeUsers' },
                                        { name: 'sessions' },
                                        { name: 'screenPageViews' },
                                        { name: 'bounceRate' },
                                        { name: 'averageSessionDuration' },
                                    ],
                                }),
                            }
                        );
                        if (reportRes && reportRes.ok) {
                            const reportData = await reportRes.json();
                            const metricValues = reportData.rows?.[0]?.metricValues || [];
                            analytics.report = {
                                propertyId,
                                period: 'Last 28 days',
                                activeUsers: metricValues[0]?.value || '0',
                                sessions: metricValues[1]?.value || '0',
                                pageViews: metricValues[2]?.value || '0',
                                bounceRate: (parseFloat(metricValues[3]?.value || '0') * 100).toFixed(1) + '%',
                                avgSessionDuration: parseFloat(metricValues[4]?.value || '0').toFixed(0) + 's',
                            };
                        }
                    }
                } else {
                    analytics = { error: 'GA4 API not enabled or insufficient scope' };
                }
            } catch {
                analytics = { error: 'GA4 fetch failed' };
            }

            // ── Google Business Profile: REMOVED ──
            // Google My Business has been removed from VikDash
            const businessProfile = null;

            // ── 6. Google Ads (Enhanced) ──
            let googleAds: any = null;
            const devToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;

            if (devToken) {
                try {
                    const adsRes = await safeFetch('https://googleads.googleapis.com/v18/customers:listAccessibleCustomers', {
                        headers: { Authorization: `Bearer ${accessToken}`, 'developer-token': devToken }
                    });

                    if (adsRes && adsRes.ok) {
                        const adsData = await adsRes.json();
                        const customerIds = (adsData.resourceNames || []).map((rn: string) => rn.replace('customers/', ''));

                        if (customerIds.length === 0) {
                            googleAds = { scenario: 'no_account', totalAccounts: 0, accounts: [] };
                        } else {
                            // Fetch data from the first active customer account
                            const customerId = customerIds[0];
                            const adsHeaders = {
                                Authorization: `Bearer ${accessToken}`,
                                'developer-token': devToken,
                                'Content-Type': 'application/json',
                                'login-customer-id': customerId
                            };

                            // --- Query 1: Totals for Stats ---
                            const statsRes = await safeFetch(`https://googleads.googleapis.com/v18/customers/${customerId}/googleAds:searchStream`, {
                                method: 'POST',
                                headers: adsHeaders,
                                body: JSON.stringify({
                                    query: `SELECT 
                                        metrics.impressions, metrics.clicks, metrics.cost_micros, 
                                        metrics.conversions, metrics.all_conversions_value,
                                        metrics.ctr, metrics.average_cpc
                                    FROM customer 
                                    WHERE ${dateFilter}`
                                })
                            });

                            let totals: any = { impressions: '0', clicks: '0', cost: '0.00', conversions: '0', revenue: '0.00', roas: '0.00' };
                            if (statsRes && statsRes.ok) {
                                const qData = await statsRes.json();
                                const r = qData[0]?.results?.[0]?.metrics;
                                if (r) {
                                    const cost = parseInt(r.costMicros || '0') / 1000000;
                                    const rev = parseFloat(r.allConversionsValue || '0');
                                    totals = {
                                        impressions: parseInt(r.impressions || '0').toLocaleString(),
                                        clicks: parseInt(r.clicks || '0').toLocaleString(),
                                        cost: cost.toFixed(2),
                                        conversions: parseFloat(r.conversions || '0').toFixed(0),
                                        revenue: rev.toFixed(2),
                                        roas: cost > 0 ? (rev / cost).toFixed(2) + 'x' : '0.00x',
                                        ctr: (parseFloat(r.ctr || '0') * 100).toFixed(2) + '%',
                                        cpc: (parseInt(r.averageCpc || '0') / 1000000).toFixed(2)
                                    };
                                }
                            }

                            // --- Query 2: Top Campaigns ---
                            const campRes = await safeFetch(`https://googleads.googleapis.com/v18/customers/${customerId}/googleAds:searchStream`, {
                                method: 'POST',
                                headers: adsHeaders,
                                body: JSON.stringify({
                                    query: `SELECT 
                                        campaign.name, campaign.advertising_channel_type,
                                        metrics.cost_micros, metrics.all_conversions_value,
                                        metrics.impressions, metrics.clicks
                                    FROM campaign 
                                    WHERE ${dateFilter}
                                    ORDER BY metrics.cost_micros DESC LIMIT 5`
                                })
                            });
                            let topCampaigns = [];
                            if (campRes && campRes.ok) {
                                const qData = await campRes.json();
                                topCampaigns = (qData[0]?.results || []).map((c: any) => {
                                    const cost = parseInt(c.metrics.costMicros || '0') / 1000000;
                                    const rev = parseFloat(c.metrics.allConversionsValue || '0');
                                    return {
                                        name: c.campaign.name,
                                        type: c.campaign.advertisingChannelType,
                                        spend: '$' + cost.toFixed(2),
                                        revenue: '$' + rev.toFixed(2),
                                        roas: cost > 0 ? (rev / cost).toFixed(2) + 'x' : '0.00x'
                                    };
                                });
                            }

                            // --- Query 3: Daily Trend ---
                            const trendRes = await safeFetch(`https://googleads.googleapis.com/v18/customers/${customerId}/googleAds:searchStream`, {
                                method: 'POST',
                                headers: adsHeaders,
                                body: JSON.stringify({
                                    query: `SELECT 
                                        segments.date, metrics.cost_micros, metrics.all_conversions_value
                                    FROM customer 
                                    WHERE ${dateFilter}
                                    ORDER BY segments.date ASC`
                                })
                            });
                            let trendData = [];
                            if (trendRes && trendRes.ok) {
                                const qData = await trendRes.json();
                                trendData = (qData[0]?.results || []).map((t: any) => ({
                                    date: t.segments.date,
                                    spend: parseInt(t.metrics.costMicros || '0') / 1000000,
                                    revenue: parseFloat(t.metrics.allConversionsValue || '0')
                                }));
                            }

                            googleAds = {
                                customerId,
                                totals,
                                topCampaigns,
                                trendData,
                                scenario: totals.impressions === '0' ? 'no_campaigns' : 'active',
                                lastRefreshed: new Date().toISOString()
                            };

                            // --- CACHE TO DB ---
                            try {
                                const db = getDb();
                                db.adsCache[session.user.email] = {
                                    googleAds,
                                    updatedAt: new Date().toISOString(),
                                    customerId
                                };
                                saveDb(db);
                            } catch (e) { console.error('Cache save failed', e); }
                        }
                    } else {
                        // Handle errors (simplified for Overview requirement)
                        const err = await adsRes?.text() || '';
                        if (err.includes('developer_token') || err.includes('not approved')) {
                            // Return simulated success if dev token unapproved, but with zero metrics
                            googleAds = {
                                scenario: 'no_campaigns',
                                message: 'Waiting for Developer Token approval.',
                                totals: { impressions: '0', clicks: '0', cost: '0.00', conversions: '0', revenue: '0.00', roas: '0.00x' },
                                topCampaigns: [],
                                trendData: []
                            };
                        } else {
                            googleAds = { error: 'api_error', details: err.substring(0, 100) };
                        }
                    }
                } catch (e) { googleAds = { error: 'fetch_failed' }; }
            } else {
                googleAds = { error: 'no_dev_token' };
            }

            data.google = {
                userInfo: { email: userInfo.email, name: userInfo.name },
                youtube,
                analytics,
                googleAds
            };
        }

        // ═══════════════════════════════════════════
        // META ECOSYSTEM (uses metaAccessToken)
        // ═══════════════════════════════════════════
        if (metaToken) {
            const accessToken = metaToken;

            // ── 1. User Profile ──
            let userProfile: any = null;
            try {
                const res = await safeFetch(
                    `https://graph.facebook.com/v19.0/me?fields=id,name,email,picture.type(large)&access_token=${accessToken}`,
                    {}
                );
                if (res && res.ok) userProfile = await res.json();
            } catch { }

            // ── 2. Facebook Pages ──
            let pages: any = null;
            try {
                const res = await safeFetch(
                    `https://graph.facebook.com/v19.0/me/accounts?fields=id,name,category,fan_count,followers_count,picture,access_token&access_token=${accessToken}`,
                    {}
                );
                if (res && res.ok) {
                    const pData = await res.json();
                    pages = {
                        totalPages: pData.data?.length || 0,
                        pages: await Promise.all((pData.data || []).slice(0, 5).map(async (page: any) => {
                            // Try to get page insights
                            let insights: any = null;
                            try {
                                const insRes = await safeFetch(
                                    `https://graph.facebook.com/v19.0/${page.id}/insights?metric=page_impressions,page_engaged_users,page_fans&period=day&since=${Math.floor(Date.now() / 1000) - 28 * 86400}&until=${Math.floor(Date.now() / 1000)}&access_token=${page.access_token}`,
                                    {}
                                );
                                if (insRes && insRes.ok) {
                                    const insData = await insRes.json();
                                    insights = insData.data?.map((m: any) => ({
                                        name: m.name,
                                        title: m.title,
                                        values: m.values?.slice(-7) || [],
                                    })) || [];
                                }
                            } catch { }

                            // Get recent posts
                            let recentPosts: any = [];
                            try {
                                const postsRes = await safeFetch(
                                    `https://graph.facebook.com/v19.0/${page.id}/posts?fields=message,created_time,likes.summary(true),comments.summary(true),shares&limit=5&access_token=${page.access_token}`,
                                    {}
                                );
                                if (postsRes && postsRes.ok) {
                                    const postsData = await postsRes.json();
                                    recentPosts = postsData.data?.map((p: any) => ({
                                        message: (p.message || 'No text').substring(0, 100),
                                        createdAt: p.created_time,
                                        likes: p.likes?.summary?.total_count || 0,
                                        comments: p.comments?.summary?.total_count || 0,
                                        shares: p.shares?.count || 0,
                                    })) || [];
                                }
                            } catch { }

                            return {
                                id: page.id,
                                name: page.name,
                                category: page.category,
                                fans: page.fan_count || 0,
                                followers: page.followers_count || 0,
                                picture: page.picture?.data?.url || '',
                                insights,
                                recentPosts,
                            };
                        })),
                    };
                } else {
                    pages = { error: 'Could not fetch Pages. Ensure "pages_show_list" and "pages_read_engagement" permissions are approved.' };
                }
            } catch {
                pages = { error: 'Facebook Pages fetch failed' };
            }

            // ── 3. Instagram Business Accounts (linked to Pages) ──
            let instagram: any = null;
            try {
                const igRes = await safeFetch(
                    `https://graph.facebook.com/v19.0/me/accounts?fields=instagram_business_account{id,name,username,profile_picture_url,followers_count,follows_count,media_count,biography}&access_token=${accessToken}`,
                    {}
                );
                if (igRes && igRes.ok) {
                    const igData = await igRes.json();
                    const igAccounts = igData.data
                        ?.filter((p: any) => p.instagram_business_account)
                        .map((p: any) => p.instagram_business_account) || [];

                    instagram = {
                        totalAccounts: igAccounts.length,
                        accounts: await Promise.all(igAccounts.slice(0, 3).map(async (ig: any) => {
                            // Get recent media
                            let recentMedia: any = [];
                            try {
                                const mediaRes = await safeFetch(
                                    `https://graph.facebook.com/v19.0/${ig.id}/media?fields=id,caption,media_type,timestamp,like_count,comments_count,permalink&limit=5&access_token=${accessToken}`,
                                    {}
                                );
                                if (mediaRes && mediaRes.ok) {
                                    const mediaData = await mediaRes.json();
                                    recentMedia = mediaData.data?.map((m: any) => ({
                                        caption: (m.caption || '').substring(0, 100),
                                        type: m.media_type,
                                        postedAt: m.timestamp,
                                        likes: m.like_count || 0,
                                        comments: m.comments_count || 0,
                                        link: m.permalink,
                                    })) || [];
                                }
                            } catch { }

                            return {
                                id: ig.id,
                                name: ig.name,
                                username: ig.username,
                                profilePicture: ig.profile_picture_url,
                                followers: ig.followers_count || 0,
                                following: ig.follows_count || 0,
                                totalPosts: ig.media_count || 0,
                                bio: ig.biography || '',
                                recentMedia,
                            };
                        })),
                    };
                } else {
                    instagram = { error: 'Instagram API requires "instagram_basic" permission via App Review' };
                }
            } catch {
                instagram = { error: 'Instagram fetch failed' };
            }

            data.meta = {
                userProfile: userProfile ? {
                    id: userProfile.id,
                    name: userProfile.name,
                    email: userProfile.email,
                    picture: userProfile.picture?.data?.url || '',
                } : null,
                pages,
                instagram,
            };
        }

        return NextResponse.json(data);
    } catch (error) {
        console.error('Integration Error:', error);
        return NextResponse.json({ error: 'Failed to fetch live data' }, { status: 500 });
    }
}
