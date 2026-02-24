import { stealthFetch, parseKMB, ScrapeResult } from './engine';
import axios from 'axios';

export async function scrapeFacebook(handle: string): Promise<ScrapeResult> {
    let result: ScrapeResult = { platform: 'Facebook', handle, followers: 0, profile_url: `https://facebook.com/${handle}`, scraped_at: new Date().toISOString() };

    try {
        const proxyUrl = 'https://api.microlink.io/?url=' + encodeURIComponent(result.profile_url);
        const res = await axios.get(proxyUrl);
        const { title, description, image } = res.data?.data || {};

        if (title) result.display_name = title.split('|')[0].trim() || handle;
        if (image?.url) result.avatar_url = image.url;
        if (description) {
            const folMatch = description.match(/([\d.,KMB]+)\s+followers/i);
            if (folMatch) result.followers = parseKMB(folMatch[1]);
            else result.bio = description.substring(0, 150);
        }

    } catch (e) {
        console.error('Facebook scrape error:', e);
    }

    return result;
}
