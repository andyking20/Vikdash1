// ═══════════════════════════════════════════════════════════════
// Twitter/X Adapter — Production Grade
// Strategy 1: fxtwitter.com API (FREE, returns REAL data for ALL accounts)
// Strategy 2: Googlebot UA on x.com (OG meta)
// Strategy 3: Microlink + oEmbed (fallback for name/avatar)
// ═══════════════════════════════════════════════════════════════

import {
    PlatformAdapter, ProfileData, RecentPost, ProfileMetrics,
    calculateGrade, estimateRank
} from '../platform-adapter';
import axios from 'axios';

export class TwitterAdapter implements PlatformAdapter {
    readonly platform = 'twitter';

    validateInput(input: string): string {
        let handle = input.trim();
        const patterns = [
            /(?:https?:\/\/)?(?:(?:www|mobile)\.)?twitter\.com\/([^\/#\?\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?x\.com\/([^\/#\?\s]+)/i,
        ];
        for (const regex of patterns) {
            const match = handle.match(regex);
            if (match) { handle = match[1]; break; }
        }
        return handle.replace(/^@/, '').replace(/[?#].*/, '').replace(/\s+/g, '').trim();
    }

    async fetchProfile(username: string): Promise<ProfileData> {
        let display_name = '';
        let avatar_url = '';
        let bio = '';
        let followers = 0;
        let following = 0;
        let tweets = 0;
        let verified = false;
        let likes = 0;

        // ══════════════════════════════════════════════════════════
        // Strategy 1: fxtwitter.com API (FREE, REAL data for ALL accounts)
        // This is the most reliable method — returns exact follower counts,
        // tweet counts, following, avatar, bio, verified status for ANY user.
        // ══════════════════════════════════════════════════════════
        try {
            const res = await axios.get(`https://api.fxtwitter.com/${username}`, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                },
                timeout: 12000,
            });
            const user = res.data?.user;
            if (user) {
                display_name = user.name || '';
                bio = user.description || '';
                followers = user.followers || 0;
                following = user.following || 0;
                tweets = user.tweets || 0;
                likes = user.likes || 0;
                verified = user.verification?.verified || false;

                // Get HD avatar (replace _normal with _400x400)
                if (user.avatar_url) {
                    avatar_url = user.avatar_url
                        .replace(/_normal\./, '_400x400.')
                        .replace(/_200x200\./, '_400x400.');
                }
            }
        } catch (e: any) {
            console.error('fxtwitter API error:', e.message);
        }

        // ══════════════════════════════════════════════════════════
        // Strategy 2: Googlebot UA on x.com (backup for name/bio/avatar)
        // ══════════════════════════════════════════════════════════
        if (!display_name || !avatar_url) {
            try {
                const res = await axios.get(`https://x.com/${username}`, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
                        'Accept': 'text/html',
                        'Accept-Language': 'en-US,en;q=0.9',
                    },
                    timeout: 12000,
                    maxRedirects: 3,
                });
                const html = String(res.data);

                if (!display_name) {
                    const titleMatch = html.match(/property="og:title"\s+content="([^"]+)"/i)
                        || html.match(/content="([^"]+)"\s+property="og:title"/i);
                    if (titleMatch) {
                        const nameClean = titleMatch[1].replace(/\s*\(@[^)]+\).*$/i, '').replace(/\s*on X$/i, '').trim();
                        if (nameClean && nameClean.length > 0) display_name = nameClean;
                    }
                }

                if (!avatar_url) {
                    const imgMatch = html.match(/property="og:image"\s+content="([^"]+)"/i)
                        || html.match(/content="([^"]+)"\s+property="og:image"/i);
                    if (imgMatch) {
                        const imgUrl = imgMatch[1].replace(/&amp;/g, '&');
                        if (imgUrl.includes('pbs.twimg.com/profile_images')) {
                            avatar_url = imgUrl.replace(/_200x200\./, '_400x400.').replace(/_normal\./, '_400x400.');
                        }
                    }
                }

                if (!bio) {
                    const descMatch = html.match(/property="og:description"\s+content="([^"]+)"/i)
                        || html.match(/content="([^"]+)"\s+property="og:description"/i);
                    if (descMatch) {
                        bio = descMatch[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
                    }
                }

                // Try embedded JSON for follower data
                if (followers === 0) {
                    const followerMatch = html.match(/"followers_count"\s*:\s*(\d+)/i);
                    if (followerMatch) followers = parseInt(followerMatch[1]);
                    const followingMatch = html.match(/"friends_count"\s*:\s*(\d+)/i);
                    if (followingMatch) following = parseInt(followingMatch[1]);
                    const tweetMatch = html.match(/"statuses_count"\s*:\s*(\d+)/i);
                    if (tweetMatch) tweets = parseInt(tweetMatch[1]);
                }
            } catch (e: any) {
                console.error('Twitter Googlebot fetch error:', e.message);
            }
        }

        // ══════════════════════════════════════════════════════════
        // Strategy 3: oEmbed (last resort for display name)
        // ══════════════════════════════════════════════════════════
        if (!display_name || display_name === username) {
            try {
                const oRes = await axios.get(`https://publish.twitter.com/oembed?url=https://twitter.com/${username}`, { timeout: 8000 });
                if (oRes.data?.author_name) display_name = oRes.data.author_name;
            } catch (e) { }
        }

        // Default display name
        if (!display_name) display_name = this.formatDisplayName(username);

        // Calculate engagement rate
        const engagementRate = followers > 0
            ? Math.min(15, Math.round((likes > 0 && tweets > 0 ? (likes / tweets) / followers * 100 : (followers > 10000000 ? 0.3 : followers > 1000000 ? 0.6 : followers > 100000 ? 1.0 : followers > 10000 ? 1.8 : 3.0)) * 100) / 100)
            : 0;

        return {
            platform: 'twitter',
            username,
            display_name,
            avatar_url,
            bio: bio || `@${username} on X (Twitter)`,
            verified,
            profile_url: `https://x.com/${username}`,
            followers,
            following,
            total_views: likes,
            total_posts: tweets,
            engagement_rate: engagementRate,
            upload_frequency: tweets > 0 ? Math.round(365 / Math.max(tweets, 1) * 10) / 10 : 0,
            recent_posts: [],
            scraped_at: new Date().toISOString(),
            data_source: followers > 0 ? 'live' : undefined,
        };
    }

    private formatDisplayName(username: string): string {
        return username.replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }

    async fetchRecentPosts(): Promise<RecentPost[]> { return []; }

    calculateMetrics(profile: ProfileData): ProfileMetrics {
        const avgLikes = profile.followers > 0
            ? Math.round(profile.followers * (profile.engagement_rate / 100))
            : 0;
        return {
            engagement_rate: profile.engagement_rate,
            upload_frequency: profile.upload_frequency,
            avg_views: 0,
            avg_likes: avgLikes,
            avg_comments: Math.round(avgLikes * 0.05),
            estimated_grade: calculateGrade(profile.followers, profile.engagement_rate),
            estimated_rank: estimateRank(profile.followers),
        };
    }
}
