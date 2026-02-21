import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';

export async function GET() {
    try {
        const session: any = await auth();

        if (!session || !session.accessToken) {
            return NextResponse.json({ error: 'Not authenticated or missing access token from Provider' }, { status: 401 });
        }

        const data: any = {
            provider: session.provider,
            profile: session.profileData,
            connectedAt: new Date().toISOString(),
            status: 'active',
            analytics: null, // We'll fetch real live data here
        };

        // If Google is connected, fetch real user data to prove integration works:
        if (session.provider === 'google') {
            // Using a simple fetch to Google UserInfo API (which only needs openid/profile scope)
            const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${session.accessToken}` },
            });
            const googleData = await googleRes.json();

            let youtubeStats = null;
            try {
                const ytRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&mine=true', {
                    headers: { Authorization: `Bearer ${session.accessToken}` },
                });

                if (ytRes.ok) {
                    const ytData = await ytRes.json();
                    if (ytData.items && ytData.items.length > 0) {
                        youtubeStats = ytData.items[0];
                    } else {
                        // User has a Google account but hasn't created a YouTube channel
                        youtubeStats = {
                            snippet: { title: googleData.name || "No Channel Name" },
                            statistics: { subscriberCount: 0, viewCount: 0, videoCount: 0 }
                        };
                    }
                } else {
                    youtubeStats = {
                        snippet: { title: "API Scope Error / Unverified" },
                        statistics: { subscriberCount: "N/A", viewCount: "N/A", videoCount: "N/A" }
                    };
                }
            } catch (e) {
                console.error("YouTube Fetch Error:", e);
                youtubeStats = {
                    snippet: { title: "Error retrieving channel" },
                    statistics: { subscriberCount: "0", viewCount: "0", videoCount: "0" }
                };
            }

            data.analytics = {
                message: "Successfully authenticated with Live Google API",
                accountId: googleData.sub,
                primaryEmail: googleData.email,
                verified: googleData.email_verified,
                liveEndpoint: 'https://www.googleapis.com/oauth2/v3/userinfo',
                futureSync: ['YouTube Analytics', 'Google Ads'],
                youtube: youtubeStats ? {
                    channelName: youtubeStats.snippet.title,
                    subscribers: youtubeStats.statistics.subscriberCount,
                    views: youtubeStats.statistics.viewCount,
                    videos: youtubeStats.statistics.videoCount,
                } : null
            };
        }

        // If Meta is connected, fetch real Graph API data
        if (session.provider === 'facebook') {
            const metaRes = await fetch(`https://graph.facebook.com/v19.0/me?fields=id,name,email&access_token=${session.accessToken}`);
            const metaData = await metaRes.json();

            data.analytics = {
                message: "Successfully authenticated with Live Meta Graph API",
                accountId: metaData.id,
                metaName: metaData.name,
                liveEndpoint: 'https://graph.facebook.com/v19.0/me',
                futureSync: ['Facebook Pages', 'Instagram Accounts', 'Meta Ads']
            };
        }

        return NextResponse.json(data);
    } catch (error) {
        console.error('Integration Error:', error);
        return NextResponse.json({ error: 'Failed to fetch live data' }, { status: 500 });
    }
}
