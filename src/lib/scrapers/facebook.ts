import { stealthFetch, parseKMB, ScrapeResult } from './engine';
import axios from 'axios';

export async function scrapeFacebook(handle: string): Promise<ScrapeResult> {
    let result: ScrapeResult = { platform: 'Facebook', handle, followers: 0, profile_url: `https://facebook.com/${handle}`, scraped_at: new Date().toISOString() };

    // ── Method 1: Direct HTML scraping ──
    try {
        console.log(`[FB] Method 1: Trying direct HTML scrape for @${handle}...`);
        const html = await stealthFetch(`https://www.facebook.com/${handle}/`);

        // Extract from meta description (Facebook often includes follower count)
        const descMatch = html.match(/<meta\s+(?:name|property)="(?:description|og:description)"\s+content="([^"]+)"/i);
        if (descMatch) {
            const desc = descMatch[1];
            const folMatch = desc.match(/([\d.,KMB]+)\s+(?:followers|likes)/i);
            if (folMatch) result.followers = parseKMB(folMatch[1]);
            result.bio = desc.substring(0, 300);
        }

        // Extract title
        const titleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i);
        if (titleMatch) {
            const titleName = titleMatch[1].split('|')[0].split('-')[0].trim();
            if (titleName && titleName !== 'Facebook') result.display_name = titleName;
        }

        // Extract avatar
        const imgMatch = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
        if (imgMatch) result.avatar_url = imgMatch[1];

        if (result.followers > 0) {
            console.log(`[FB] ✅ Method 1 SUCCESS: @${handle} → ${result.followers} followers`);
            return result;
        }
    } catch (e: any) {
        console.log(`[FB] ❌ Method 1 failed: ${e.message}`);
    }

    // ── Method 2: Microlink proxy ──
    try {
        console.log(`[FB] Method 2: Trying Microlink proxy for @${handle}...`);
        const proxyUrl = 'https://api.microlink.io/?url=' + encodeURIComponent(result.profile_url);
        const res = await axios.get(proxyUrl, { timeout: 10000 });
        const { title, description, image } = res.data?.data || {};

        if (title && !title.toLowerCase().includes('log in') && title !== 'Facebook') {
            result.display_name = title.split('|')[0].trim() || handle;
        }
        if (image?.url && !image.url.startsWith('data:')) result.avatar_url = image.url;
        if (description && !description.toLowerCase().includes('log into facebook')) {
            const folMatch = description.match(/([\d.,KMB]+)\s+(?:followers|likes)/i);
            if (folMatch) result.followers = parseKMB(folMatch[1]);
            if (!result.bio) result.bio = description.substring(0, 150);
        }

        if (result.followers > 0) {
            if (!result.display_name) result.display_name = handle;
            console.log(`[FB] ✅ Method 2 SUCCESS: @${handle} → ${result.followers} followers`);
            return result;
        }
    } catch (e: any) {
        console.log(`[FB] ❌ Method 2 failed: ${e.message}`);
    }

    // ── Method 3: Facebook oEmbed API ──
    try {
        console.log(`[FB] Method 3: Trying Facebook Graph oEmbed for @${handle}...`);
        const oembedUrl = `https://www.facebook.com/plugins/page.php?href=https%3A%2F%2Fwww.facebook.com%2F${handle}&tabs=timeline&width=340&height=500`;
        const html = await stealthFetch(oembedUrl);

        const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
        if (titleMatch) {
            const name = titleMatch[1].trim();
            if (name && name !== 'Facebook') result.display_name = name;
        }

        // Also try extracting page name from body content
        const pageNameMatch = html.match(/data-page-title="([^"]+)"/i) || html.match(/aria-label="([^"]+)"/i);
        if (pageNameMatch && !result.display_name) {
            result.display_name = pageNameMatch[1].trim();
        }

        // Look for follower counts in the embedded page
        const folMatch = html.match(/([\d.,KMB]+)\s+(?:people like this|followers)/i);
        if (folMatch) result.followers = parseKMB(folMatch[1]);

        // Ensure we have a display name even if HTML parsing didn't find one
        if (!result.display_name) result.display_name = handle;

        if (result.followers > 0) {
            console.log(`[FB] ✅ Method 3 SUCCESS: @${handle} → ${result.followers} followers`);
            return result;
        }
    } catch (e: any) {
        console.log(`[FB] ❌ Method 3 failed: ${e.message}`);
    }

    // All methods failed
    console.error(`[FB] ⛔ All methods failed for @${handle}. Facebook is blocking data access.`);
    throw new Error(`Could not fetch Facebook data for @${handle}. Facebook is blocking server-side access. This is a platform limitation — try YouTube or TikTok for reliable reports.`);
}
