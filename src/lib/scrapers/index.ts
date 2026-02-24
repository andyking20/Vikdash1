export * from './engine';
export * from './youtube';
export * from './tiktok';
export * from './instagram';
export * from './twitter';
export * from './facebook';

import { scrapeYouTube } from './youtube';
import { scrapeTikTok } from './tiktok';
import { scrapeInstagram } from './instagram';
import { scrapeTwitter } from './twitter';
import { scrapeFacebook } from './facebook';
import { ScrapeResult } from './engine';

export async function scrapePlatform(platform: string, handle: string): Promise<ScrapeResult | null> {
    const p = platform.toLowerCase();
    switch (p) {
        case 'youtube': return scrapeYouTube(handle);
        case 'tiktok': return scrapeTikTok(handle);
        case 'instagram': return scrapeInstagram(handle);
        case 'twitter':
        case 'x': return scrapeTwitter(handle);
        case 'facebook': return scrapeFacebook(handle);
        default: return null;
    }
}
