import { NextResponse } from 'next/server';
import axios from 'axios';

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const platform = searchParams.get('platform');
    const query = searchParams.get('q');

    if (!platform || !query || query.trim().length < 2) {
        return NextResponse.json({ error: 'Missing platform or valid query' }, { status: 400 });
    }

    try {
        let results: { handle: string; name: string; avatar: string; sub?: string }[] = [];

        if (platform === 'youtube') {
            const apiKey = process.env.YOUTUBE_API_KEY;

            // Try YouTube API First if available
            if (apiKey) {
                try {
                    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(query)}&maxResults=5&key=${apiKey}`;
                    const res = await axios.get(url, { timeout: 4000 });
                    results = res.data.items.map((item: any) => ({
                        handle: item.snippet.channelTitle,
                        name: item.snippet.title,
                        avatar: item.snippet.thumbnails?.default?.url || '▶️',
                        sub: 'YouTube Creator'
                    }));
                } catch (e) { }
            }

            // Fallback to Google Autocomplete for YouTube if API fails or missing
            if (results.length === 0) {
                const url = `http://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(query)}`;
                const res = await axios.get(url, { timeout: 3000 });
                if (res.data && res.data[1]) {
                    results = res.data[1].slice(0, 5).map((q: string) => ({
                        handle: q,
                        name: q,
                        avatar: '▶️',
                        sub: 'Suggestion'
                    }));
                }
            }
        }
        else {
            // For Instagram, TikTok, Facebook, Twitter -> we use Google Autocomplete 
            // since public scraping is heavily blocked.
            const url = `http://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(platform + ' ' + query)}`;
            const res = await axios.get(url, { timeout: 3000 });

            if (res.data && res.data[1]) {
                const rawSuggestions: string[] = res.data[1];
                results = rawSuggestions
                    .slice(0, 6)
                    .map(q => {
                        // Clean "instagram mrbeast" -> "mrbeast"
                        let cleanName = q.replace(new RegExp(platform, 'i'), '').trim();
                        // Capitalize parts
                        cleanName = cleanName.replace(/\b\w/g, c => c.toUpperCase());
                        let avatar = '👤';
                        if (platform === 'instagram') avatar = '📸';
                        if (platform === 'twitter') avatar = '🐦';
                        if (platform === 'tiktok') avatar = '🎵';
                        if (platform === 'facebook') avatar = '🌐';

                        return {
                            handle: cleanName.toLowerCase().replace(/\s+/g, ''),
                            name: cleanName || query,
                            avatar,
                            sub: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Search`
                        };
                    })
                    .filter(r => r.name.length > 1);
            }
        }

        // Deduplicate
        const unique = Array.from(new Map(results.map(item => [item.handle, item])).values());

        return NextResponse.json({ success: true, count: unique.length, results: unique });

    } catch (error) {
        console.error('Search Autocomplete Error:', error);
        return NextResponse.json({ success: false, results: [] });
    }
}
