import { stealthFetch, parseKMB, ScrapeResult } from './engine';
import axios from 'axios';

export async function scrapeTwitter(handle: string): Promise<ScrapeResult> {
    let result: ScrapeResult = { platform: 'Twitter', handle, followers: 0, profile_url: `https://x.com/${handle}`, scraped_at: new Date().toISOString() };

    // ── Method 1: Microlink proxy ──
    try {
        console.log(`[TW] Method 1: Trying Microlink proxy for @${handle}...`);
        const proxyUrl = 'https://api.microlink.io/?url=' + encodeURIComponent(result.profile_url);
        const res = await axios.get(proxyUrl, { timeout: 10000 });
        const { title, description, image } = res.data?.data || {};

        if (title) {
            const cleanTitle = title.replace(` (@${handle})`, '').replace(' / X', '').replace(' on X', '').trim();
            if (cleanTitle && cleanTitle !== 'X') result.display_name = cleanTitle;
        }
        if (image?.url) result.avatar_url = image.url;
        if (description) {
            result.bio = description;
            // Try to extract follower count from description
            const folMatch = description.match(/([\d.,KMB]+)\s+Followers/i);
            if (folMatch) result.followers = parseKMB(folMatch[1]);
            const followingMatch = description.match(/([\d.,KMB]+)\s+Following/i);
            if (followingMatch) result.following = parseKMB(followingMatch[1]);
        }

        if (result.followers > 0) {
            console.log(`[TW] ✅ Method 1 SUCCESS: @${handle} → ${result.followers} followers`);
            return result;
        }
    } catch (e: any) {
        console.log(`[TW] ❌ Method 1 failed: ${e.message}`);
    }

    // ── Method 2: Direct HTML scraping ──
    try {
        console.log(`[TW] Method 2: Trying direct HTML scrape for @${handle}...`);
        const html = await stealthFetch(`https://x.com/${handle}`);

        const descMatch = html.match(/<meta\s+(?:name|property)="(?:description|og:description)"\s+content="([^"]+)"/i);
        if (descMatch) {
            const desc = descMatch[1];
            const folMatch = desc.match(/([\d.,KMB]+)\s+Followers/i);
            if (folMatch) result.followers = parseKMB(folMatch[1]);
            result.bio = desc.substring(0, 300);
        }

        const titleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i);
        if (titleMatch) {
            const name = titleMatch[1].replace(` (@${handle})`, '').replace(' / X', '').trim();
            if (name && name !== 'X') result.display_name = name;
        }

        if (result.followers > 0) {
            console.log(`[TW] ✅ Method 2 SUCCESS: @${handle} → ${result.followers} followers`);
            return result;
        }
    } catch (e: any) {
        console.log(`[TW] ❌ Method 2 failed: ${e.message}`);
    }

    // All methods failed
    console.error(`[TW] ⛔ All methods failed for @${handle}. X/Twitter is blocking data access.`);
    throw new Error(`Could not fetch Twitter/X data for @${handle}. The platform is blocking server-side access. Try YouTube or TikTok for reliable reports.`);
}
