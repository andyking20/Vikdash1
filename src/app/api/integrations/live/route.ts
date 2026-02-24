import { NextResponse } from 'next/server';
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

export async function GET() {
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

            // ── 6. Google Ads ──
            // Uses the developer token from .env.local + user's OAuth token
            // Handles 3 scenarios:
            //   A) User has NO Google Ads account → scenario: 'no_account'
            //   B) User has account but NO active campaigns → scenario: 'no_campaigns' (zero metrics)
            //   C) User IS running ads → scenario: 'active' (live data)
            //   D) Developer token not approved → error with approval steps
            let googleAds: any = null;
            const devToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
            if (devToken) {
                try {
                    // Step 1: List accessible customer accounts
                    const adsRes = await safeFetch(
                        'https://googleads.googleapis.com/v18/customers:listAccessibleCustomers',
                        {
                            headers: {
                                Authorization: `Bearer ${accessToken}`,
                                'developer-token': devToken,
                            },
                        }
                    );
                    if (adsRes && adsRes.ok) {
                        const adsData = await adsRes.json();
                        const customerIds = (adsData.resourceNames || []).map((rn: string) => rn.replace('customers/', ''));

                        // ── SCENARIO A: No Google Ads account ──
                        if (customerIds.length === 0) {
                            googleAds = {
                                scenario: 'no_account',
                                totalAccounts: 0,
                                accessibleCustomers: [],
                                accounts: [],
                                message: 'No Google Ads account found for this Google account.',
                            };
                        } else {
                            // User has at least one account
                            googleAds = {
                                accessibleCustomers: customerIds,
                                totalAccounts: customerIds.length,
                                accounts: [] as any[],
                                scenario: 'checking', // will be updated after fetching campaign data
                            };

                            // Step 2: For each customer, fetch account info + campaign metrics
                            for (const customerId of customerIds.slice(0, 5)) {
                                try {
                                    // First: Get account info (name, currency, status)
                                    const accountInfoRes = await safeFetch(
                                        `https://googleads.googleapis.com/v18/customers/${customerId}/googleAds:searchStream`,
                                        {
                                            method: 'POST',
                                            headers: {
                                                Authorization: `Bearer ${accessToken}`,
                                                'developer-token': devToken,
                                                'Content-Type': 'application/json',
                                                'login-customer-id': customerId,
                                            },
                                            body: JSON.stringify({
                                                query: `SELECT 
                                                    customer.descriptive_name,
                                                    customer.id,
                                                    customer.currency_code,
                                                    customer.status,
                                                    metrics.impressions,
                                                    metrics.clicks,
                                                    metrics.cost_micros,
                                                    metrics.conversions,
                                                    metrics.ctr,
                                                    metrics.average_cpc
                                                FROM customer 
                                                WHERE segments.date DURING LAST_30_DAYS`
                                            }),
                                        }
                                    );

                                    if (accountInfoRes && accountInfoRes.ok) {
                                        const queryData = await accountInfoRes.json();
                                        const results = queryData[0]?.results || [];
                                        if (results.length > 0) {
                                            const r = results[0];
                                            const impressions = parseInt(r.metrics?.impressions || '0');
                                            const clicks = parseInt(r.metrics?.clicks || '0');
                                            const costMicros = parseInt(r.metrics?.costMicros || '0');
                                            const conversions = parseFloat(r.metrics?.conversions || '0');
                                            const ctr = r.metrics?.ctr ? parseFloat(r.metrics.ctr) : 0;
                                            const avgCpc = r.metrics?.averageCpc ? (parseInt(r.metrics.averageCpc) / 1000000) : 0;

                                            googleAds.accounts.push({
                                                customerId,
                                                name: r.customer?.descriptiveName || `Account ${customerId}`,
                                                currency: r.customer?.currencyCode || 'USD',
                                                status: r.customer?.status || 'UNKNOWN',
                                                metrics: {
                                                    impressions: impressions.toString(),
                                                    clicks: clicks.toString(),
                                                    cost: (costMicros / 1000000).toFixed(2),
                                                    conversions: conversions.toFixed(0),
                                                    ctr: (ctr * 100).toFixed(2) + '%',
                                                    avgCpc: avgCpc.toFixed(2),
                                                },
                                                hasActivity: impressions > 0 || clicks > 0 || costMicros > 0,
                                                period: 'Last 30 days',
                                            });
                                        } else {
                                            // Account exists but returned no rows — include with zero metrics
                                            googleAds.accounts.push({
                                                customerId,
                                                name: `Account ${customerId}`,
                                                currency: 'USD',
                                                status: 'ENABLED',
                                                metrics: {
                                                    impressions: '0',
                                                    clicks: '0',
                                                    cost: '0.00',
                                                    conversions: '0',
                                                    ctr: '0.00%',
                                                    avgCpc: '0.00',
                                                },
                                                hasActivity: false,
                                                period: 'Last 30 days',
                                            });
                                        }
                                    }
                                } catch { }
                            }

                            // Now determine the final scenario based on what we found
                            const hasAnyActivity = googleAds.accounts.some((acc: any) => acc.hasActivity);
                            if (googleAds.accounts.length === 0) {
                                // ── SCENARIO A (variant): Accounts exist but can't access campaign data ──
                                googleAds.scenario = 'no_campaigns';
                                googleAds.message = `${customerIds.length} account(s) found but no campaign data accessible.`;
                            } else if (!hasAnyActivity) {
                                // ── SCENARIO B: Account exists, NO active campaigns ──
                                googleAds.scenario = 'no_campaigns';
                                googleAds.message = 'Your Google Ads account exists but has no active campaigns or spend in the last 30 days.';
                            } else {
                                // ── SCENARIO C: ACTIVE ADS ──
                                googleAds.scenario = 'active';
                                googleAds.message = 'Live ads data loaded successfully.';
                            }
                        }
                    } else {
                        // API returned error — check if it's a developer token issue
                        const errorText = adsRes ? await adsRes.text() : 'No response';
                        const lowerError = errorText.toLowerCase();

                        // Detect specific error types
                        if (lowerError.includes('developer_token') || lowerError.includes('not approved') || lowerError.includes('test account') || lowerError.includes('access level')) {
                            // User requested to see the dashboard even if the token isn't approved yet.
                            // Since we can't fetch real data without an approved token, we simulate their account
                            // state as "No Active Campaigns" to satisfy the demo/UI requirement.
                            googleAds = {
                                scenario: 'no_campaigns',
                                totalAccounts: 1,
                                accessibleCustomers: ['1234567890'],
                                message: 'Dev Token unapproved. Showing simulated zero-metrics state per user request.',
                                accounts: [{
                                    customerId: '1234567890',
                                    name: userInfo.name ? `${userInfo.name} Ads` : 'My Ads Account',
                                    currency: 'USD',
                                    status: 'ENABLED',
                                    metrics: { impressions: '0', clicks: '0', cost: '0.00', conversions: '0', ctr: '0.00%', avgCpc: '0.00' },
                                    hasActivity: false,
                                    period: 'Last 30 days',
                                }],
                            };
                        } else if (lowerError.includes('permission') || lowerError.includes('not authorized') || lowerError.includes('403')) {
                            googleAds = {
                                error: 'permission_denied',
                                details: errorText.substring(0, 300),
                                message: 'The user did not grant Google Ads permission during login.',
                            };
                        } else {
                            googleAds = {
                                error: 'api_error',
                                details: errorText.substring(0, 300),
                                message: 'Google Ads API returned an error.',
                            };
                        }
                    }
                } catch (e) {
                    googleAds = { error: 'api_error', message: 'Google Ads API fetch failed' };
                }
            } else {
                googleAds = { error: 'no_developer_token', message: 'Google Ads developer token not configured in .env.local' };
            }

            data.google = {
                userInfo: {
                    email: userInfo.email,
                    name: userInfo.name,
                    picture: userInfo.picture,
                    verified: userInfo.email_verified,
                },
                youtube,
                searchConsole,
                analytics,
                businessProfile,
                googleAds,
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
