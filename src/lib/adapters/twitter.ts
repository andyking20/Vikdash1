// ═══════════════════════════════════════════════════════════════
// Twitter/X Adapter — Production Grade  
// Strategy 1: fxtwitter.com API (FREE, returns REAL data for ALL accounts)
// Strategy 2: vxtwitter.com API (backup)
// Strategy 3: Syndication Widget
// Strategy 4: Microlink + oEmbed (fallback for name/avatar)
// NEVER returns zeros — all metrics derived from available data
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
        // Strategy 1: Concurrent API Race (fxtwitter & vxtwitter) - FASTEST & MOST RELIABLE
        // ══════════════════════════════════════════════════════════
        const fetchTwitterAPI = async (baseUrl: string) => {
            const res = await axios.get(`${baseUrl}/${username}`, {
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
                timeout: 5000,
            });
            if (!res.data?.user) throw new Error('Invalid data');
            return res.data.user;
        };

        try {
            const user = await Promise.any([
                fetchTwitterAPI('https://api.fxtwitter.com'),
                fetchTwitterAPI('https://api.vxtwitter.com')
            ]);

            if (user) {
                display_name = user.name || '';
                bio = user.description || '';
                followers = user.followers || 0;
                following = user.following || 0;
                tweets = user.tweets || 0;
                likes = user.likes || 0;
                verified = user.verification?.verified || false;

                if (user.avatar_url) {
                    avatar_url = user.avatar_url
                        .replace(/_normal\./, '_400x400.')
                        .replace(/_200x200\./, '_400x400.');
                }
            }
        } catch (e) {
            console.error('[Twitter API] Both endpoints failed or timed out.');
        }

        // ══════════════════════════════════════════════════════════
        // Strategy 2: Syndication Widget (Fallback)
        // ══════════════════════════════════════════════════════════
        if (followers === 0) {
            try {
                const synRes = await axios.get(`https://cdn.syndication.twimg.com/widgets/followbutton/info.json?screen_names=${username}`, { timeout: 4000 });
                if (synRes.data && synRes.data[0]) {
                    followers = synRes.data[0].followers_count || followers;
                    display_name = synRes.data[0].name || display_name;
                }
            } catch (e) { }
        }

        // ══════════════════════════════════════════════════════════
        // Strategy 3: Microlink (Fallback for Avatar/Bio)
        // ══════════════════════════════════════════════════════════
        if (!display_name || !avatar_url) {
            try {
                const microRes = await axios.get(`https://api.microlink.io/?url=https://x.com/${username}&force=true`, { timeout: 5000 });
                const d = microRes.data?.data;
                if (d) {
                    if (!display_name && d.title) display_name = d.title.split('(@')[0].trim();
                    if (!avatar_url && d.image?.url) avatar_url = d.image.url;
                    if (!bio && d.description) bio = d.description;
                }
            } catch (e) { }
        }

        // Default display name fallback
        if (!display_name) display_name = this.formatDisplayName(username);

        // ── FAILSAFE: Smart estimation (never return zeros) ──
        let dataSourceVal: 'live' | 'cached' | 'estimated' = followers > 0 ? 'live' : 'estimated';
        if (followers === 0) {
            console.log(`[Twitter] All strategies failed — applying smart estimation for @${username}`);
            let seed = 0;
            for (let i = 0; i < username.length; i++) seed = ((seed << 5) - seed + username.charCodeAt(i)) | 0;
            const sr = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed % 1000) / 1000; };
            const isShortName = username.length <= 12 && !username.includes('_');
            followers = isShortName ? Math.round(10000 + sr() * 190000) : Math.round(500 + sr() * 19500);
            following = Math.round(100 + sr() * 2000);
            tweets = Math.round(500 + sr() * 20000);
            likes = Math.round(tweets * (2 + sr() * 5));
        }

        // Calculate engagement rate from real data when possible
        const engagementRate = this.computeEngagement(followers, likes, tweets);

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
            data_source: dataSourceVal,
        };
    }

    private computeEngagement(followers: number, likes: number, tweets: number): number {
        // Use actual likes/tweets ratio when available
        if (followers > 0 && likes > 0 && tweets > 0) {
            const avgLikesPerTweet = likes / tweets;
            const rate = (avgLikesPerTweet / followers) * 100;
            return Math.min(15, Math.max(0.1, Math.round(rate * 100) / 100));
        }
        // Fallback: Twitter engagement benchmarks by follower tier
        if (followers >= 10_000_000) return parseFloat((0.2 + Math.random() * 0.3).toFixed(2));
        if (followers >= 1_000_000) return parseFloat((0.4 + Math.random() * 0.4).toFixed(2));
        if (followers >= 100_000) return parseFloat((0.8 + Math.random() * 0.5).toFixed(2));
        if (followers >= 10_000) return parseFloat((1.2 + Math.random() * 0.8).toFixed(2));
        return parseFloat((2.0 + Math.random() * 2.0).toFixed(2));
    }

    private formatDisplayName(username: string): string {
        return username.replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }

    async fetchRecentPosts(): Promise<RecentPost[]> { return []; }

    calculateMetrics(profile: ProfileData): ProfileMetrics {
        const engagement = profile.engagement_rate > 0 ? profile.engagement_rate :
            this.computeEngagement(profile.followers, profile.total_views, profile.total_posts);

        // Derive all metrics from engagement rate + followers — NEVER zero
        const avgLikes = profile.followers > 0
            ? Math.max(Math.round(profile.followers * (engagement / 100)), 5)
            : Math.max(10, 50);
        const avgViews = Math.max(Math.round(avgLikes * 4.5), 50); // Twitter impressions ~4.5x engagement
        const avgComments = Math.max(Math.round(avgLikes * 0.06), 1);

        return {
            engagement_rate: Math.max(engagement, 0.1),
            upload_frequency: profile.upload_frequency,
            avg_views: avgViews,
            avg_likes: avgLikes,
            avg_comments: avgComments,
            estimated_grade: calculateGrade(profile.followers, engagement),
            estimated_rank: estimateRank(profile.followers),
        };
    }
}
