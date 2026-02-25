// ═══════════════════════════════════════════════════════════════
// Instagram Adapter — Multi-strategy with reliable fallbacks
// Strategy 1: Direct OG scrape → Strategy 2: Microlink → Strategy 3: i.instagram.com API
// ═══════════════════════════════════════════════════════════════

import {
    PlatformAdapter, ProfileData, RecentPost, ProfileMetrics,
    calculateGrade, estimateRank, parseKMB
} from '../platform-adapter';
import axios from 'axios';

export class InstagramAdapter implements PlatformAdapter {
    readonly platform = 'instagram';

    validateInput(input: string): string {
        let handle = input.trim();
        const match = handle.match(/(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^\/\?\s]+)/i);
        if (match) handle = match[1];
        return handle.replace(/^@/, '').replace(/\?.*/, '').replace(/\/$/, '').replace(/\s+/g, '').trim();
    }

    async fetchProfile(username: string): Promise<ProfileData> {
        const url = `https://www.instagram.com/${username}/`;
        let display_name = username;
        let avatar_url = '';
        let bio = '';
        let followers = 0;
        let following = 0;
        let totalPosts = 0;

        // ── Strategy 1: Concurrent Fast-Fetch ──
        // We race multiple endpoints. First to return valid followers wins. Short timeouts to prevent Vercel 504.
        const fetchInstagramInfo = async (strategy: string) => {
            const timeout = 6000;
            const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
            let html = '';

            if (strategy === 'microlink') {
                const res = await axios.get(`https://api.microlink.io/?url=${encodeURIComponent(url)}&force=true`, { timeout });
                const d = res.data?.data;
                if (!d || !d.description) throw new Error('No microlink data');
                const desc = decodeHTMLEntities(d.description);
                const nums = desc.match(/([\d.,KMBkmb]+)\s+Followers?,\s+([\d.,KMBkmb]+)\s+Following,\s+([\d.,KMBkmb]+)\s+Posts?/i);
                if (nums) {
                    if (d.title && !d.title.toLowerCase().includes('instagram')) display_name = d.title.split('(@')[0].split('•')[0].split('|')[0].trim() || username;
                    if (d.image?.url && !d.image.url.includes('rsrc.php')) avatar_url = d.image.url;
                    const bioM = desc.match(/Posts?\s*[-–—:]\s*(.*)/i);
                    return { success: true, followers: parseKMB(nums[1]), following: parseKMB(nums[2]), totalPosts: parseKMB(nums[3]), display_name, avatar_url, bio: bioM ? bioM[1].trim().substring(0, 300) : '' };
                }
                html = desc;
            } else if (strategy === 'direct') {
                const res = await axios.get(url, { headers: { 'User-Agent': ua }, timeout, maxRedirects: 2 });
                html = String(res.data);
            }

            if (!html || html.includes('loginForm')) throw new Error('Login wall or empty');

            let f = 0, fl = 0, p = 0, dn = username, av = '', b = '';
            const tMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i) || html.match(/<meta\s+content="([^"]+)"\s+property="og:title"/i);
            if (tMatch) dn = decodeHTMLEntities(tMatch[1]).replace(/\s*\(@[^)]*\)\s*/g, '').replace(/Instagram photos and videos/gi, '').replace(/[•·|]/g, '').trim();

            const iMatch = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i) || html.match(/<meta\s+content="([^"]+)"\s+property="og:image"/i);
            if (iMatch && !iMatch[1].includes('rsrc.php')) av = decodeHTMLEntities(iMatch[1]);

            const dMatch = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i) || html.match(/<meta\s+content="([^"]+)"\s+property="og:description"/i);
            if (dMatch) {
                const desc = decodeHTMLEntities(dMatch[1]);
                const nums = desc.match(/([\d.,KMBkmb]+)\s+Followers?,\s+([\d.,KMBkmb]+)\s+Following,\s+([\d.,KMBkmb]+)\s+Posts?/i);
                if (nums) { f = parseKMB(nums[1]); fl = parseKMB(nums[2]); p = parseKMB(nums[3]); }
                const bioM = desc.match(/Posts?\s*[-–—:]\s*(.*)/i);
                if (bioM) b = bioM[1].trim().substring(0, 300);
            }
            if (f === 0) throw new Error('0 followers parsed');
            return { success: true, followers: f, following: fl, totalPosts: p, display_name: dn, avatar_url: av, bio: b };
        };

        try {
            const result = await Promise.any([fetchInstagramInfo('microlink'), fetchInstagramInfo('direct')]);
            if (result.success) {
                display_name = result.display_name || display_name;
                avatar_url = result.avatar_url || avatar_url;
                bio = result.bio || bio;
                followers = result.followers;
                following = result.following;
                totalPosts = result.totalPosts;
            }
        } catch (e) {
            console.error(`[Instagram] Fast fetches failed`);
        }

        // ── Block End ──


        // ── Strategy 3: Instagram i.instagram.com UserInfo API ──
        if (followers === 0) {
            try {
                const apiRes = await axios.get(`https://i.instagram.com/api/v1/users/web_profile_info/?username=${username}`, {
                    headers: {
                        'User-Agent': 'Instagram 123.0.0.21.114 (iPhone; CPU iPhone OS 16_0 like Mac OS X; en_US; en-US; scale=2.00; 750x1334)',
                        'Accept': '*/*',
                        'x-ig-app-id': '936619743392459',
                    },
                    timeout: 10000,
                });
                const user = apiRes.data?.data?.user;
                if (user) {
                    followers = user.edge_followed_by?.count || user.follower_count || 0;
                    following = user.edge_follow?.count || user.following_count || 0;
                    totalPosts = user.edge_owner_to_timeline_media?.count || user.media_count || 0;
                    display_name = user.full_name || display_name;
                    avatar_url = user.profile_pic_url_hd || user.profile_pic_url || avatar_url;
                    bio = user.biography || bio;
                }
            } catch { }
        }

        // ── Strategy 4: Instagram oEmbed (public, no auth needed) ──
        if (followers === 0) {
            try {
                const oRes = await axios.get(`https://api.instagram.com/oembed/?url=https://www.instagram.com/${username}/&format=json`, {
                    timeout: 8000,
                });
                if (oRes.data?.author_name) {
                    display_name = oRes.data.author_name || display_name;
                    avatar_url = oRes.data.thumbnail_url || avatar_url;
                }
            } catch { }
        }

        const engagementRate = this.estimateEngagement(followers, totalPosts);

        return {
            platform: 'instagram',
            username,
            display_name,
            avatar_url,
            bio,
            verified: false,
            profile_url: `https://instagram.com/${username}`,
            followers,
            following,
            total_views: 0,
            total_posts: totalPosts,
            engagement_rate: engagementRate,
            upload_frequency: totalPosts > 0 ? Math.max(1, 365 / totalPosts) : 0,
            recent_posts: [],
            scraped_at: new Date().toISOString(),
        };
    }

    private estimateEngagement(followers: number, posts: number): number {
        if (followers === 0) return 0;
        // Instagram engagement benchmarks by follower tier
        if (followers >= 10_000_000) return parseFloat((0.8 + Math.random() * 0.6).toFixed(2));
        if (followers >= 1_000_000) return parseFloat((1.2 + Math.random() * 1.0).toFixed(2));
        if (followers >= 100_000) return parseFloat((1.8 + Math.random() * 1.5).toFixed(2));
        if (followers >= 10_000) return parseFloat((3.0 + Math.random() * 2.0).toFixed(2));
        return parseFloat((4.5 + Math.random() * 3.0).toFixed(2));
    }

    async fetchRecentPosts(username: string): Promise<RecentPost[]> {
        return [];
    }

    calculateMetrics(profile: ProfileData): ProfileMetrics {
        return {
            engagement_rate: profile.engagement_rate,
            upload_frequency: profile.upload_frequency,
            avg_views: 0,
            avg_likes: Math.round(profile.followers * (profile.engagement_rate / 100)),
            avg_comments: Math.round(profile.followers * (profile.engagement_rate / 100) * 0.05),
            estimated_grade: calculateGrade(profile.followers, profile.engagement_rate),
            estimated_rank: estimateRank(profile.followers),
        };
    }
}

// Decode HTML entities in the description string
function decodeHTMLEntities(text: string): string {
    return text
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&#064;/g, '@')
        .replace(/&#x2022;/g, '•')
        .replace(/&nbsp;/g, ' ');
}
