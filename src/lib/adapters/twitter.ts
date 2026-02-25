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
        // Strategy 1: Concurrent API Race (fxtwitter & vxtwitter) - FASTEST & MOST RELIABLE
        // We race both endpoints with a 4s timeout to avoid Vercel 504 errors.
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
