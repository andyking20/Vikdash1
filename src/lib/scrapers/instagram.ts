import { stealthFetch, parseKMB, ScrapeResult } from './engine';
import axios from 'axios';

export async function scrapeInstagram(handle: string): Promise<ScrapeResult> {
    let result: ScrapeResult = { platform: 'Instagram', handle, followers: 0, profile_url: `https://instagram.com/${handle}/`, scraped_at: new Date().toISOString() };

    // ── Method 1: Instagram Mobile API (i.instagram.com) ──
    try {
        console.log(`[IG] Method 1: Trying Instagram mobile API for @${handle}...`);
        const mobileRes = await axios.get(
            `https://i.instagram.com/api/v1/users/web_profile_info/?username=${handle}`,
            {
                headers: {
                    'User-Agent': 'Instagram 219.0.0.12.117 Android (30/11; 420dpi; 1080x2340; samsung; SM-A515F; a51; exynos9611; en_US; 346138389)',
                    'X-IG-App-ID': '936619743392459',
                    'Accept': '*/*',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                timeout: 10000,
            }
        );

        const userData = mobileRes.data?.data?.user;
        if (userData) {
            result.display_name = userData.full_name || handle;
            result.avatar_url = userData.profile_pic_url_hd || userData.profile_pic_url || '';
            result.bio = userData.biography || '';
            result.verified = userData.is_verified || false;
            result.followers = userData.edge_followed_by?.count || 0;
            result.following = userData.edge_follow?.count || 0;
            result.stats = {
                posts: userData.edge_owner_to_timeline_media?.count || 0,
            };
            console.log(`[IG] ✅ Method 1 SUCCESS: @${handle} → ${result.followers} followers`);
            return result;
        }
    } catch (e: any) {
        console.log(`[IG] ❌ Method 1 failed: ${e.message}`);
    }

    // ── Method 2: Instagram JSON endpoint ──
    try {
        console.log(`[IG] Method 2: Trying Instagram JSON endpoint for @${handle}...`);
        const jsonRes = await axios.get(
            `https://www.instagram.com/${handle}/?__a=1&__d=dis`,
            {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
                    'Accept': 'application/json',
                    'X-IG-App-ID': '936619743392459',
                },
                timeout: 10000,
            }
        );

        const user2 = jsonRes.data?.graphql?.user || jsonRes.data?.user;
        if (user2) {
            result.display_name = user2.full_name || handle;
            result.avatar_url = user2.profile_pic_url_hd || user2.profile_pic_url || '';
            result.bio = user2.biography || '';
            result.verified = user2.is_verified || false;
            result.followers = user2.edge_followed_by?.count || user2.follower_count || 0;
            result.following = user2.edge_follow?.count || user2.following_count || 0;
            result.stats = {
                posts: user2.edge_owner_to_timeline_media?.count || user2.media_count || 0,
            };
            console.log(`[IG] ✅ Method 2 SUCCESS: @${handle} → ${result.followers} followers`);
            return result;
        }
    } catch (e: any) {
        console.log(`[IG] ❌ Method 2 failed: ${e.message}`);
    }

    // ── Method 3: Direct HTML scraping with meta tags ──
    try {
        console.log(`[IG] Method 3: Trying direct HTML scrape for @${handle}...`);
        const html = await stealthFetch(`https://www.instagram.com/${handle}/`);

        // Try to extract from meta description
        const descMatch = html.match(/<meta\s+(?:name|property)="description"\s+content="([^"]+)"/i);
        if (descMatch) {
            const desc = descMatch[1];
            const statsMatch = desc.match(/([\d.,KMB]+)\s+Followers,\s+([\d.,KMB]+)\s+Following,\s+([\d.,KMB]+)\s+Posts/i);
            if (statsMatch) {
                result.followers = parseKMB(statsMatch[1]);
                result.following = parseKMB(statsMatch[2]);
                result.stats = { posts: parseKMB(statsMatch[3]) };
            }
            // Extract bio from description (after the stats part)
            const bioPart = desc.split(' - ').slice(1).join(' - ');
            if (bioPart) result.bio = bioPart.trim().substring(0, 300);
        }

        // Try to extract display name from title
        const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
        if (titleMatch) {
            const titleName = titleMatch[1].split('(@')[0].trim();
            if (titleName && titleName !== 'Instagram') result.display_name = titleName;
        }

        // Try to extract from JSON-LD or shared_data
        const sharedDataMatch = html.match(/window\._sharedData\s*=\s*({[\s\S]*?});\s*<\/script>/);
        if (sharedDataMatch) {
            try {
                const sharedData = JSON.parse(sharedDataMatch[1]);
                const profilePage = sharedData.entry_data?.ProfilePage?.[0]?.graphql?.user;
                if (profilePage) {
                    result.display_name = profilePage.full_name || handle;
                    result.avatar_url = profilePage.profile_pic_url_hd || '';
                    result.bio = profilePage.biography || '';
                    result.verified = profilePage.is_verified || false;
                    result.followers = profilePage.edge_followed_by?.count || result.followers;
                    result.following = profilePage.edge_follow?.count || result.following;
                    result.stats = { posts: profilePage.edge_owner_to_timeline_media?.count || 0 };
                }
            } catch (e) { }
        }

        if (result.followers > 0) {
            console.log(`[IG] ✅ Method 3 SUCCESS: @${handle} → ${result.followers} followers`);
            return result;
        }
    } catch (e: any) {
        console.log(`[IG] ❌ Method 3 failed: ${e.message}`);
    }

    // ── Method 4: Microlink fallback ──
    try {
        console.log(`[IG] Method 4: Trying Microlink proxy for @${handle}...`);
        const proxyUrl = 'https://api.microlink.io/?url=' + encodeURIComponent(result.profile_url);
        const res = await axios.get(proxyUrl, { timeout: 10000 });
        const { title, description, image } = res.data?.data || {};

        if (title && title !== 'Instagram') result.display_name = title.split('(@')[0].trim() || handle;
        if (image?.url && !image.url.includes('R0fBIMurK8v.png')) result.avatar_url = image.url;

        if (description) {
            const match = description.match(/([\d.,KMB]+)\s+Followers,\s+([\d.,KMB]+)\s+Following,\s+([\d.,KMB]+)\s+Posts/i);
            if (match) {
                result.followers = parseKMB(match[1]);
                result.following = parseKMB(match[2]);
                result.stats = { posts: parseKMB(match[3]) };
            }
        }

        if (result.followers > 0) {
            console.log(`[IG] ✅ Method 4 SUCCESS: @${handle} → ${result.followers} followers`);
            return result;
        }
    } catch (e: any) {
        console.log(`[IG] ❌ Method 4 failed: ${e.message}`);
    }

    // All methods failed
    console.error(`[IG] ⛔ All methods failed for @${handle}. Instagram is blocking data access.`);
    throw new Error(`Could not fetch Instagram data for @${handle}. Instagram is blocking server-side access. This is a platform limitation — try YouTube or TikTok for reliable reports.`);
}
