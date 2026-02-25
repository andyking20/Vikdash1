// ═══════════════════════════════════════════════════════════════
// Facebook Adapter — Enhanced with multiple fallback strategies
// Strategy: Googlebot UA → Browser UA → Microlink → mBasic (mobile)
// ═══════════════════════════════════════════════════════════════

import {
    PlatformAdapter, ProfileData, RecentPost, ProfileMetrics,
    calculateGrade, estimateRank, parseKMB
} from '../platform-adapter';
import axios from 'axios';

export class FacebookAdapter implements PlatformAdapter {
    readonly platform = 'facebook';

    validateInput(input: string): string {
        let handle = input.trim();
        const patterns = [
            /(?:https?:\/\/)?(?:www\.)?facebook\.com\/profile\.php\?id=([^&#\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?facebook\.com\/([^\/\?\s&#]+)/i,
            /(?:https?:\/\/)?(?:www\.)?fb\.com\/([^\/\?\s]+)/i,
        ];
        for (const regex of patterns) {
            const match = handle.match(regex);
            if (match) { handle = match[1]; break; }
        }
        return handle.replace(/^@/, '').replace(/\?.*/, '').replace(/\s+/g, '').trim();
    }

    async fetchProfile(username: string): Promise<ProfileData> {
        const isNumericId = /^\d+$/.test(username);
        const profileUrl = isNumericId
            ? `https://www.facebook.com/profile.php?id=${username}`
            : `https://www.facebook.com/${username}`;

        let display_name = '';
        let avatar_url = '';
        let bio = '';
        let followers = 0;
        let likes = 0;
        let following = 0;
        let talkingAbout = 0;
        let totalPosts = 0;

        // ── Strategy 1: Googlebot UA (gets real OG meta data from FB) ──
        try {
            const res = await axios.get(profileUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
                    'Accept': 'text/html,application/xhtml+xml',
                    'Accept-Language': 'en-US,en;q=0.9',
                },
                timeout: 15000,
                maxRedirects: 5,
            });
            const html = String(res.data);

            const isLoginPage = html.includes('Log Into Facebook') || html.includes('login_form');
            if (!isLoginPage) {
                // Parse OG title
                const titleMatch = html.match(/property="og:title"\s+content="([^"]+)"/i)
                    || html.match(/content="([^"]+)"\s+property="og:title"/i)
                    || html.match(/<title[^>]*>([^<]+)<\/title>/i);
                if (titleMatch) {
                    const cleaned = titleMatch[1]
                        .replace(/\s*[-|]?\s*Facebook\s*$/i, '')
                        .replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"')
                        .trim();
                    if (cleaned && cleaned !== 'Facebook' && !cleaned.includes('Log Into')) {
                        display_name = cleaned;
                    }
                }

                // OG image (profile picture / cover photo)
                const imgMatch = html.match(/property="og:image"\s+content="([^"]+)"/i)
                    || html.match(/content="([^"]+)"\s+property="og:image"/i);
                if (imgMatch && !imgMatch[1].includes('rsrc.php') && !imgMatch[1].includes('static.xx')) {
                    avatar_url = imgMatch[1].replace(/&amp;/g, '&');
                }

                // Meta description: "37,717,373 likes · 1,337,018 talking about this"
                const descMatch = html.match(/name="description"\s+content="([^"]+)"/i)
                    || html.match(/content="([^"]+)"\s+name="description"/i)
                    || html.match(/property="og:description"\s+content="([^"]+)"/i)
                    || html.match(/content="([^"]+)"\s+property="og:description"/i);
                if (descMatch) {
                    const desc = descMatch[1]
                        .replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
                    bio = desc;

                    const likesMatch = desc.match(/([\d,]+)\s+likes?/i);
                    if (likesMatch) likes = parseInt(likesMatch[1].replace(/,/g, ''));

                    const talkMatch = desc.match(/([\d,]+)\s+(?:people )?talking about this/i);
                    if (talkMatch) talkingAbout = parseInt(talkMatch[1].replace(/,/g, ''));

                    const folMatch = desc.match(/([\d.,KMBkmb]+)\s+followers?/i);
                    if (folMatch) followers = parseKMB(folMatch[1]);

                    // Look for "X were here" pattern too
                    const postsMatch = desc.match(/([\d,]+)\s+(?:posts?|photos?|videos?)/i);
                    if (postsMatch) totalPosts = parseInt(postsMatch[1].replace(/,/g, ''));
                }
            }
        } catch (e: any) {
            console.error('Facebook Googlebot fetch error:', e.message);
        }

        // ── Strategy 2: mbasic.facebook.com (lightweight, often works) ──
        if (followers === 0 && likes === 0 && !isNumericId) {
            try {
                const mUrl = `https://mbasic.facebook.com/${username}`;
                const res = await axios.get(mUrl, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
                        'Accept-Language': 'en-US,en;q=0.9',
                    },
                    timeout: 12000,
                    maxRedirects: 3,
                });
                const html = String(res.data);

                // Title
                if (!display_name) {
                    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
                    if (titleMatch) {
                        const cleaned = titleMatch[1].replace(/\s*[-|]?\s*Facebook\s*$/i, '').trim();
                        if (cleaned && cleaned !== 'Facebook') display_name = cleaned;
                    }
                }

                // Likes/followers from mbasic page
                const folText = html.match(/([\d,]+)\s+(?:people like this|followers|likes)/i);
                if (folText) {
                    const num = parseInt(folText[1].replace(/,/g, ''));
                    if (num > 0) { if (followers === 0) followers = num; if (likes === 0) likes = num; }
                }
            } catch (e) { }
        }

        // ── Strategy 3: Direct fetch with browser UA ──
        if (followers === 0 && likes === 0) {
            try {
                const res = await axios.get(profileUrl, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                        'Accept-Language': 'en-US,en;q=0.9',
                    },
                    timeout: 12000,
                    maxRedirects: 3,
                });
                const html = String(res.data);
                const isLoginPage = html.includes('Log Into Facebook') || html.includes('login_form');

                if (!isLoginPage) {
                    if (!display_name) {
                        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
                        if (titleMatch) {
                            const cleaned = titleMatch[1].replace(/\s*[-|]?\s*Facebook\s*$/i, '').trim();
                            if (cleaned && cleaned !== 'Facebook') display_name = cleaned;
                        }
                    }
                    const descMatch = html.match(/name="description"\s+content="([^"]+)"/i);
                    if (descMatch) {
                        const desc = descMatch[1];
                        if (!bio) bio = desc;
                        const likesMatch = desc.match(/([\d,]+)\s+likes?/i);
                        if (likesMatch && likes === 0) likes = parseInt(likesMatch[1].replace(/,/g, ''));
                        const folMatch = desc.match(/([\d.,KMBkmb]+)\s+followers?/i);
                        if (folMatch && followers === 0) followers = parseKMB(folMatch[1]);
                    }
                    if (!avatar_url) {
                        const imgMatch = html.match(/property="og:image"\s+content="([^"]+)"/i)
                            || html.match(/content="([^"]+)"\s+property="og:image"/i);
                        if (imgMatch && !imgMatch[1].includes('rsrc.php') && !imgMatch[1].includes('static.xx')) {
                            avatar_url = imgMatch[1].replace(/&amp;/g, '&');
                        }
                    }
                }
            } catch (e) { }
        }

        // ── Strategy 4: Microlink ──
        if (followers === 0 && likes === 0) {
            try {
                const mRes = await axios.get(`https://api.microlink.io/?url=${encodeURIComponent(profileUrl)}`, { timeout: 12000 });
                const d = mRes.data?.data;
                if (d) {
                    if (!display_name && d.title && d.title !== 'Facebook' && !d.title.includes('Log Into')) {
                        display_name = d.title.replace(/\s*[-|]?\s*Facebook\s*$/i, '').trim();
                    }
                    if (!avatar_url && d.image?.url && !d.image.url.includes('rsrc.php') && !d.image.url.includes('static.xx')) {
                        avatar_url = d.image.url;
                    }
                    if (d.description) {
                        if (!bio) bio = d.description;
                        const likesMatch = d.description.match(/([\d,]+)\s+likes?/i);
                        if (likesMatch && likes === 0) likes = parseInt(likesMatch[1].replace(/,/g, ''));
                        const folMatch = d.description.match(/([\d.,KMBkmb]+)\s+followers?/i);
                        if (folMatch && followers === 0) followers = parseKMB(folMatch[1]);
                    }
                }
            } catch (e) { }
        }

        // Use likes as followers if no explicit follower count
        if (followers === 0 && likes > 0) followers = likes;

        // Default display name
        if (!display_name) display_name = this.formatDisplayName(username);

        const engagementRate = this.calculateEngagement(followers, talkingAbout);

        return {
            platform: 'facebook',
            username,
            display_name,
            avatar_url,
            bio: bio.substring(0, 300),
            verified: false,
            profile_url: profileUrl,
            followers,
            following,
            total_views: talkingAbout || likes,
            total_posts: totalPosts,
            engagement_rate: engagementRate,
            upload_frequency: 0,
            recent_posts: [],
            scraped_at: new Date().toISOString(),
            data_source: followers > 0 ? 'live' : undefined,
        };
    }

    private formatDisplayName(username: string): string {
        return username.replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }

    private calculateEngagement(followers: number, talkingAbout: number): number {
        if (followers > 0 && talkingAbout > 0) {
            return Math.min(15, Math.round((talkingAbout / followers) * 100 * 100) / 100);
        }
        return 0;
    }

    async fetchRecentPosts(): Promise<RecentPost[]> { return []; }

    calculateMetrics(profile: ProfileData): ProfileMetrics {
        const avgLikes = profile.followers > 0
            ? Math.round(profile.followers * (Math.max(profile.engagement_rate, 0.5) / 100))
            : 0;
        return {
            engagement_rate: profile.engagement_rate,
            upload_frequency: profile.upload_frequency,
            avg_views: avgLikes * 5,
            avg_likes: avgLikes,
            avg_comments: Math.round(avgLikes * 0.08),
            estimated_grade: calculateGrade(profile.followers, profile.engagement_rate),
            estimated_rank: estimateRank(profile.followers),
        };
    }
}
