import { ScrapeResult } from './engine';
import axios from 'axios';

export async function scrapeTikTok(handle: string): Promise<ScrapeResult> {
    let result: ScrapeResult = { platform: 'TikTok', handle, followers: 0, profile_url: `https://tiktok.com/@${handle}`, scraped_at: new Date().toISOString() };

    try {
        const res = await axios.get(`https://www.tikwm.com/api/user/info?unique_id=${handle}`, { timeout: 10000 });
        const data = res.data?.data;

        if (!data || !data.user) {
            throw new Error(`Profile data for @${handle} not found. Ensure the TikTok handle is correct.`);
        }

        const user = data.user;
        const stats = data.stats;

        if (user) {
            result.display_name = user.nickname || handle;
            result.avatar_url = user.avatarLarger || user.avatarMedium || '';
            result.bio = user.signature || '';
            result.verified = user.verified || false;

            if (stats) {
                result.followers = stats.followerCount || 0;
                result.following = stats.followingCount || 0;
                result.stats = {
                    likes: stats.heartCount || 0,
                    videos: stats.videoCount || 0
                };
            }
        }
    } catch (e: any) {
        console.error('TikTok scrape error:', e.message);
        throw e;
    }

    return result;
}
