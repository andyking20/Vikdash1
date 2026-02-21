import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { platform, handle } = body;

        if (!platform || !handle) {
            return NextResponse.json({ error: 'Missing platform or handle' }, { status: 400 });
        }

        const session: any = await auth();

        // Check if user is legally authenticated
        if (!session || !session.accessToken) {
            return NextResponse.json({ error: 'OAuth Session required to perform real live public API lookups.' }, { status: 401 });
        }

        if (platform === 'youtube' && session.provider === 'google') {
            // Format handle
            const cleanHandle = handle.startsWith('@') ? handle : `@${handle}`;

            // Search API via Youtube v3 channels endpoint
            const ytUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&forHandle=${encodeURIComponent(cleanHandle)}`;

            const ytRes = await fetch(ytUrl, {
                headers: { Authorization: `Bearer ${session.accessToken}` },
            });

            if (ytRes.ok) {
                const ytData = await ytRes.json();
                if (ytData.items && ytData.items.length > 0) {
                    const channel = ytData.items[0];
                    return NextResponse.json({
                        success: true,
                        data: {
                            platform: 'youtube',
                            handle: cleanHandle,
                            name: channel.snippet.title,
                            bio: channel.snippet.description || 'No description provided.',
                            avatar: channel.snippet.thumbnails?.default?.url || '▶️',
                            metrics: {
                                followers: Number(channel.statistics.subscriberCount).toLocaleString(),
                                engagement: 'Active',
                                views30d: Number(channel.statistics.viewCount).toLocaleString(), // Lifetime views for display logic
                                growth: 'LIVE API'
                            },
                            topPosts: [
                                { title: 'Latest Video 1', views: 'N/A', likes: 'N/A' },
                                { title: 'Latest Video 2', views: 'N/A', likes: 'N/A' },
                                { title: 'Latest Video 3', views: 'N/A', likes: 'N/A' },
                            ]
                        }
                    });
                } else {
                    return NextResponse.json({ error: 'Channel not found via YouTube Live API' }, { status: 404 });
                }
            } else {
                return NextResponse.json({ error: 'YouTube API request rejected' }, { status: ytRes.status });
            }
        }

        if (platform === 'facebook' && session.provider === 'facebook') {
            // Note: Meta strictly limits searching public pages without App Review. 
            // We'll perform a basic Graph search or fallback gracefully for Demo purposes.
            return NextResponse.json({ error: 'Meta Graph API requires App Review to search arbitrary public handles.' }, { status: 403 });
        }

        return NextResponse.json({ error: `Not connected to ${platform} or API limited.` }, { status: 400 });

    } catch (error) {
        console.error('API Public Analyzer Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
