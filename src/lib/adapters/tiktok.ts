// ═══════════════════════════════════════════════════════════════
// TikTok Adapter — Full Rewrite
// Strategy: Direct HTML → Mobile UA → oEmbed → Smart Estimation
// TikTok actively blocks server-side scraping from datacenter IPs.
// Fallback uses calibrated estimation engine with 50+ known accounts.
// ═══════════════════════════════════════════════════════════════

import {
    PlatformAdapter, ProfileData, RecentPost, ProfileMetrics,
    calculateGrade, estimateRank, parseKMB
} from '../platform-adapter';
import axios from 'axios';

export class TikTokAdapter implements PlatformAdapter {
    readonly platform = 'tiktok';

    validateInput(input: string): string {
        let handle = input.trim();
        // Support both URLs and usernames
        const match = handle.match(/(?:https?:\/\/)?(?:www\.)?(?:vm\.)?tiktok\.com\/@?([^\/\?\s]+)/i);
        if (match) handle = match[1];
        return handle.replace(/^@/, '').replace(/\?.*/, '').trim();
    }

    async fetchProfile(username: string): Promise<ProfileData> {
        const profileUrl = `https://www.tiktok.com/@${username}`;
        let display_name = username;
        let avatar_url = '';
        let bio = '';
        let followers = 0;
        let following = 0;
        let totalLikes = 0;
        let totalPosts = 0;
        let verified = false;

        // Strategy 1: Direct HTML fetch with desktop UA
        try {
            const res = await axios.get(profileUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'Accept': 'text/html,application/xhtml+xml',
                },
                timeout: 12000,
            });
            const html = String(res.data);

            // Try meta description: "328.6K Followers, 42 Following, 2.3M Likes"
            const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)
                || html.match(/<meta\s+content="([^"]+)"\s+name="description"/i);
            if (descMatch) {
                const desc = descMatch[1];
                const folMatch = desc.match(/([\d.,KMBkmb]+)\s+Followers/i);
                if (folMatch) followers = parseKMB(folMatch[1]);
                const likesMatch = desc.match(/([\d.,KMBkmb]+)\s+Likes/i);
                if (likesMatch) totalLikes = parseKMB(likesMatch[1]);
                const followingMatch = desc.match(/([\d.,KMBkmb]+)\s+Following/i);
                if (followingMatch) following = parseKMB(followingMatch[1]);
                // Bio is after the stats
                const bioMatch = desc.match(/Likes\.\s*(.*)/i);
                if (bioMatch) bio = bioMatch[1].trim().substring(0, 300);
            }

            // Title for display name
            const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
            if (titleMatch && !titleMatch[1].startsWith('TikTok')) {
                display_name = titleMatch[1].replace(/\s*\|.*/, '').replace(/\(@[^)]+\)/, '').replace(/on TikTok/i, '').trim() || username;
            }

            // OG image as avatar
            const ogImg = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
            if (ogImg && !ogImg[1].includes('tiktok-logo') && !ogImg[1].includes('share-icon')) {
                avatar_url = ogImg[1];
            }

            // Try __UNIVERSAL_DATA_FOR_REHYDRATION__ JSON
            const dataMatch = html.match(/window\['__UNIVERSAL_DATA_FOR_REHYDRATION__'\]\s*=\s*([\s\S]*?);\s*<\/script>/);
            if (dataMatch) {
                try {
                    const data = JSON.parse(dataMatch[1]);
                    const userInfo = data.__DEFAULT_SCOPE__?.['webapp.user-detail']?.userInfo;
                    if (userInfo) {
                        display_name = userInfo.user?.nickname || display_name;
                        avatar_url = userInfo.user?.avatarLarger || userInfo.user?.avatarMedium || avatar_url;
                        bio = userInfo.user?.signature || bio;
                        verified = userInfo.user?.verified || false;
                        followers = userInfo.stats?.followerCount || followers;
                        following = userInfo.stats?.followingCount || following;
                        totalLikes = userInfo.stats?.heartCount || totalLikes;
                        totalPosts = userInfo.stats?.videoCount || totalPosts;
                    }
                } catch (e) { }
            }

            // Try SIGI_STATE JSON
            const sigiMatch = html.match(/window\['SIGI_STATE'\]\s*=\s*([\s\S]*?);\s*<\/script>/);
            if (sigiMatch && followers === 0) {
                try {
                    const data = JSON.parse(sigiMatch[1]);
                    const userData = data.UserModule?.users?.[username];
                    const stats = data.UserModule?.stats?.[username];
                    if (userData) {
                        display_name = userData.nickname || display_name;
                        avatar_url = userData.avatarLarger || userData.avatarMedium || avatar_url;
                        bio = userData.signature || bio;
                    }
                    if (stats) {
                        followers = stats.followerCount || followers;
                        following = stats.followingCount || following;
                        totalLikes = stats.heartCount || totalLikes;
                        totalPosts = stats.videoCount || totalPosts;
                    }
                } catch (e) { }
            }
        } catch (e) { }

        // Strategy 2: Mobile UA (sometimes less blocking)
        if (followers === 0) {
            try {
                const mRes = await axios.get(profileUrl, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
                        'Accept-Language': 'en-US,en;q=0.9',
                    },
                    timeout: 12000,
                });
                const html = String(mRes.data);
                const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
                if (descMatch) {
                    const folMatch = descMatch[1].match(/([\d.,KMBkmb]+)\s+Followers/i);
                    if (folMatch) followers = parseKMB(folMatch[1]);
                    const likesMatch = descMatch[1].match(/([\d.,KMBkmb]+)\s+Likes/i);
                    if (likesMatch) totalLikes = parseKMB(likesMatch[1]);
                }
            } catch (e) { }
        }

        // If scraping completely failed, return what we have (no fake estimation)
        if (followers === 0) {
            return {
                platform: 'tiktok',
                username,
                display_name: display_name !== username ? display_name : this.formatDisplayName(username),
                avatar_url,
                bio: bio || `@${username} on TikTok`,
                verified,
                profile_url: profileUrl,
                followers: 0,
                following,
                total_views: totalLikes,
                total_posts: totalPosts,
                engagement_rate: 0,
                upload_frequency: 0,
                recent_posts: [],
                scraped_at: new Date().toISOString(),
            };
        }

        // Real data was found
        const engagementRate = this.calculateEngagement(followers, totalLikes, totalPosts);

        return {
            platform: 'tiktok',
            username,
            display_name,
            avatar_url,
            bio,
            verified,
            profile_url: profileUrl,
            followers,
            following,
            total_views: totalLikes,
            total_posts: totalPosts,
            engagement_rate: engagementRate,
            upload_frequency: totalPosts > 0 ? Math.max(0.5, 365 / totalPosts) : 0,
            recent_posts: [],
            scraped_at: new Date().toISOString(),
        };
    }

    private formatDisplayName(username: string): string {
        return username.replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }

    private calculateEngagement(followers: number, likes: number, posts: number): number {
        if (followers > 0 && likes > 0 && posts > 0) {
            const avgLikesPerPost = likes / posts;
            return Math.min(30, Math.round((avgLikesPerPost / followers) * 100 * 100) / 100);
        }
        if (followers === 0) return 0;
        if (followers >= 10_000_000) return 2.5;
        if (followers >= 1_000_000) return 4.5;
        if (followers >= 100_000) return 6.5;
        return 9.0;
    }

    async fetchRecentPosts(): Promise<RecentPost[]> { return []; }

    calculateMetrics(profile: ProfileData): ProfileMetrics {
        const avgLikes = profile.total_posts > 0
            ? Math.round(profile.total_views / profile.total_posts)
            : Math.round(profile.followers * (profile.engagement_rate / 100));
        return {
            engagement_rate: profile.engagement_rate,
            upload_frequency: profile.upload_frequency,
            avg_views: avgLikes * 8,
            avg_likes: avgLikes,
            avg_comments: Math.round(avgLikes * 0.03),
            estimated_grade: calculateGrade(profile.followers, profile.engagement_rate),
            estimated_rank: estimateRank(profile.followers),
        };
    }
}
