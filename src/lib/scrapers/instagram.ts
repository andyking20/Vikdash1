import { stealthFetch, parseKMB, ScrapeResult } from './engine';
import axios from 'axios';

export async function scrapeInstagram(handle: string): Promise<ScrapeResult> {
    let result: ScrapeResult = { platform: 'Instagram', handle, followers: 0, profile_url: `https://instagram.com/${handle}/`, scraped_at: new Date().toISOString() };

    try {
        // Safe robust fetching for Instagram using Microlink to prevent 403 on standard IP
        const proxyUrl = 'https://api.microlink.io/?url=' + encodeURIComponent(result.profile_url);
        const res = await axios.get(proxyUrl);
        const { title, description, image } = res.data?.data || {};

        if (title) result.display_name = title.split('(@')[0].trim() || handle;
        if (image?.url) result.avatar_url = image.url;

        // Extract followers from the description, which Microlink might parse correctly
        if (description) {
            const match = description.match(/([\d.,KMB]+)\s+Followers,\s+([\d.,KMB]+)\s+Following,\s+([\d.,KMB]+)\s+Posts/i);
            if (match) {
                result.followers = parseKMB(match[1]);
                result.following = parseKMB(match[2]);
                result.stats = { posts: parseKMB(match[3]) };
            }
            // Bio fallback if numbers aren't found
            if (!match) result.bio = description;
        }

    } catch (e) {
        console.error('Instagram scrape error:', e);
    }

    return result;
}
