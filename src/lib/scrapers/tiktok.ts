import { stealthFetch, parseKMB, ScrapeResult } from './engine';
import * as cheerio from 'cheerio';
import axios from 'axios';

export async function scrapeTikTok(handle: string): Promise<ScrapeResult> {
    let result: ScrapeResult = { platform: 'TikTok', handle, followers: 0, profile_url: `https://tiktok.com/@${handle}`, scraped_at: new Date().toISOString() };

    try {
        let html = '';
        try {
            // First attempt: local datacenter IP (Often works with fresh user-agents)
            html = await stealthFetch(result.profile_url);
        } catch (e) {
            // Fallback attempt: proxy if local is blocked
            const proxyUrl = 'https://api.allorigins.win/get?url=' + encodeURIComponent(result.profile_url);
            const res = await axios.get(proxyUrl);
            html = res.data?.contents || '';
        }

        if (!html) return result;

        const $ = cheerio.load(html);

        const title = $('title').text() || '';
        if (title) result.display_name = title.split('(')[0].trim() || handle;

        const desc = $('meta[name="description"]').attr('content') || '';

        const folMatch = desc.match(/([\d.,KMB]+)\s+Followers/i);
        if (folMatch) result.followers = parseKMB(folMatch[1]);

        const likesMatch = desc.match(/([\d.,KMB]+)\s+Likes/i);
        if (likesMatch) result.stats = { likes: parseKMB(likesMatch[1]) };

        const scripts = $('script').toArray().map(el => $(el).html() || '');
        const dataScript = scripts.find(s => s.includes('__UNIVERSAL_DATA_FOR_REHYDRATION__'));
        if (dataScript) {
            const dataMatch = dataScript.match(/window\['__UNIVERSAL_DATA_FOR_REHYDRATION__'\]\s*=\s*([\s\S]*?);/);
            if (dataMatch) {
                try {
                    const data = JSON.parse(dataMatch[1]);
                    const userInfo = data.__DEFAULT_SCOPE__?.['webapp.user-detail']?.userInfo;

                    if (userInfo) {
                        const user = userInfo.user;
                        const stats = userInfo.stats;

                        result.display_name = user.nickname || result.display_name;
                        result.avatar_url = user.avatarLarger || user.avatarMedium || result.avatar_url;
                        result.bio = user.signature;
                        result.verified = user.verified;

                        result.followers = stats.followerCount || result.followers;
                        result.following = stats.followingCount || 0;
                        result.stats = { likes: stats.heartCount, videos: stats.videoCount };
                    }
                } catch (e) { }
            }
        }

    } catch (e) {
        console.error('TikTok scrape error:', e);
    }

    return result;
}
