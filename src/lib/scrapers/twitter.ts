import { stealthFetch, parseKMB, ScrapeResult } from './engine';
import axios from 'axios';

export async function scrapeTwitter(handle: string): Promise<ScrapeResult> {
    let result: ScrapeResult = { platform: 'Twitter', handle, followers: 0, profile_url: `https://x.com/${handle}`, scraped_at: new Date().toISOString() };

    try {
        const proxyUrl = 'https://api.microlink.io/?url=' + encodeURIComponent(result.profile_url);
        const res = await axios.get(proxyUrl);
        const { title, description, image } = res.data?.data || {};

        if (title) result.display_name = title.replace(' (@' + handle + ')', '').replace(' / X', '').trim() || handle;
        if (image?.url) result.avatar_url = image.url;
        if (description) result.bio = description;

    } catch (e) {
        console.error('Twitter scrape error:', e);
    }

    return result;
}
