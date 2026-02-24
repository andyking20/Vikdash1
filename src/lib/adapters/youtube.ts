// ═══════════════════════════════════════════════════════════════
// YouTube Adapter — Phase 1 Primary Platform
// Uses YouTube Data API v3 (official, free tier: 10,000 units/day)
// Fallback: HTML scraping via ytInitialData JSON payload
// ═══════════════════════════════════════════════════════════════

import {
    PlatformAdapter, ProfileData, RecentPost, ProfileMetrics,
    calculateGrade, estimateRank, parseKMB
} from '../platform-adapter';
import axios from 'axios';

export class YouTubeAdapter implements PlatformAdapter {
    readonly platform = 'youtube';
    private apiKey: string;

    constructor() {
        this.apiKey = process.env.YOUTUBE_API_KEY || '';
    }

    validateInput(input: string): string {
        let handle = input.trim();

        // Extract from URL patterns
        const patterns = [
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/@([^\/\?\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/channel\/([^\/\?\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/c\/([^\/\?\s]+)/i,
            /(?:https?:\/\/)?youtu\.be\/([^\/\?\s]+)/i,
        ];

        for (const regex of patterns) {
            const match = handle.match(regex);
            if (match) { handle = match[1]; break; }
        }

        return handle.replace(/^@/, '').replace(/\?.*/, '').trim();
    }

    async fetchProfile(username: string): Promise<ProfileData> {
        // Strategy 1: YouTube Data API v3 (preferred, accurate)
        if (this.apiKey) {
            try {
                return await this.fetchViaAPI(username);
            } catch (e) {
                console.warn('YouTube API failed, falling back to HTML scrape:', e);
            }
        }

        // Strategy 2: HTML scrape via ytInitialData
        return await this.fetchViaHTML(username);
    }

    private async fetchViaAPI(username: string): Promise<ProfileData> {
        const baseUrl = 'https://www.googleapis.com/youtube/v3';

        // Try @handle first, then channel ID
        let channelId = '';
        let snippet: any = {};
        let statistics: any = {};

        if (username.startsWith('UC')) {
            // Direct channel ID
            const res = await axios.get(`${baseUrl}/channels`, {
                params: { part: 'snippet,statistics,brandingSettings', id: username, key: this.apiKey }
            });
            if (res.data.items?.[0]) {
                const item = res.data.items[0];
                channelId = item.id;
                snippet = item.snippet;
                statistics = item.statistics;
            }
        } else {
            // Try forHandle
            const res = await axios.get(`${baseUrl}/channels`, {
                params: { part: 'snippet,statistics,brandingSettings', forHandle: username, key: this.apiKey }
            });
            if (res.data.items?.[0]) {
                const item = res.data.items[0];
                channelId = item.id;
                snippet = item.snippet;
                statistics = item.statistics;
            }
        }

        if (!channelId) throw new Error('Channel not found via API');

        const followers = parseInt(statistics.subscriberCount) || 0;
        const totalViews = parseInt(statistics.viewCount) || 0;
        const totalPosts = parseInt(statistics.videoCount) || 0;

        // Fetch recent videos for engagement calculation
        const recentPosts = await this.fetchRecentPosts(channelId);
        const metrics = this.calculateMetricsFromPosts(followers, totalViews, recentPosts);

        return {
            platform: 'youtube',
            username,
            external_id: channelId,
            display_name: snippet.title || username,
            avatar_url: snippet.thumbnails?.high?.url || snippet.thumbnails?.default?.url || '',
            bio: snippet.description || '',
            verified: false,
            profile_url: `https://youtube.com/@${username}`,
            followers,
            following: 0,
            total_views: totalViews,
            total_posts: totalPosts,
            engagement_rate: metrics.engagement_rate,
            upload_frequency: metrics.upload_frequency,
            recent_posts: recentPosts,
            scraped_at: new Date().toISOString(),
        };
    }

    private async fetchViaHTML(username: string): Promise<ProfileData> {
        const url = `https://www.youtube.com/@${username}`;
        const headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Accept-Language': 'en-US,en;q=0.9',
        };

        const res = await axios.get(url, { headers, timeout: 15000 });
        const html = res.data;

        let display_name = username;
        let avatar_url = '';
        let followers = 0;
        let totalPosts = 0;
        let bio = '';
        let totalViews = 0;

        // Parse ytInitialData JSON payload
        const dataMatch = html.match(/var ytInitialData = ([\s\S]*?);<\/script>/);
        if (dataMatch) {
            try {
                const data = JSON.parse(dataMatch[1]);
                const header = data.header?.c4TabbedHeaderRenderer || data.header?.pageHeaderRenderer;

                display_name = header?.title || header?.pageTitle || username;
                avatar_url = header?.avatar?.thumbnails?.[0]?.url ||
                    header?.content?.pageHeaderViewModel?.image?.decoratedAvatarViewModel?.avatar?.avatarViewModel?.image?.sources?.[0]?.url || '';

                // Subscriber count
                const subStr = header?.subscriberCountText?.simpleText ||
                    header?.content?.pageHeaderViewModel?.metadata?.contentMetadataViewModel?.metadataRows?.[1]?.metadataParts?.[0]?.text?.content || '';
                const matchSub = subStr.match(/([\d.,KMB]+)/);
                if (matchSub) followers = parseKMB(matchSub[1]);

                // Video count
                const vidStr = header?.videoCountText?.simpleText ||
                    header?.content?.pageHeaderViewModel?.metadata?.contentMetadataViewModel?.metadataRows?.[1]?.metadataParts?.[1]?.text?.content || '';
                const matchVid = vidStr.match(/([\d.,KMB]+)/);
                if (matchVid) totalPosts = parseKMB(matchVid[1]);

                // Bio + views
                bio = data.metadata?.channelMetadataRenderer?.description || '';

                // Total views from about tab
                const aboutTab = data.header?.c4TabbedHeaderRenderer?.headerLinks;
                // Views are sometimes in tabs
            } catch (e) { }
        }

        return {
            platform: 'youtube',
            username,
            display_name,
            avatar_url,
            bio,
            verified: false,
            profile_url: `https://youtube.com/@${username}`,
            followers,
            following: 0,
            total_views: totalViews,
            total_posts: totalPosts,
            engagement_rate: followers > 0 ? (followers > 100000 ? 1.5 : 3.5) : 0,
            upload_frequency: 0,
            recent_posts: [],
            scraped_at: new Date().toISOString(),
        };
    }

    async fetchRecentPosts(channelIdOrUsername: string, count: number = 20): Promise<RecentPost[]> {
        if (!this.apiKey) return [];

        try {
            const baseUrl = 'https://www.googleapis.com/youtube/v3';

            // Get uploads playlist
            let channelId = channelIdOrUsername;
            if (!channelId.startsWith('UC')) {
                const chRes = await axios.get(`${baseUrl}/channels`, {
                    params: { part: 'contentDetails', forHandle: channelIdOrUsername, key: this.apiKey }
                });
                channelId = chRes.data.items?.[0]?.id;
                if (!channelId) return [];
            }

            const uploadsPlaylist = 'UU' + channelId.substring(2);
            const plRes = await axios.get(`${baseUrl}/playlistItems`, {
                params: { part: 'snippet', playlistId: uploadsPlaylist, maxResults: count, key: this.apiKey }
            });

            const videoIds = plRes.data.items?.map((i: any) => i.snippet.resourceId.videoId).join(',');
            if (!videoIds) return [];

            const vidRes = await axios.get(`${baseUrl}/videos`, {
                params: { part: 'statistics,snippet', id: videoIds, key: this.apiKey }
            });

            return vidRes.data.items?.map((v: any) => ({
                id: v.id,
                title: v.snippet.title,
                url: `https://youtube.com/watch?v=${v.id}`,
                views: parseInt(v.statistics.viewCount) || 0,
                likes: parseInt(v.statistics.likeCount) || 0,
                comments: parseInt(v.statistics.commentCount) || 0,
                published_at: v.snippet.publishedAt,
                thumbnail: v.snippet.thumbnails?.medium?.url || '',
            })) || [];
        } catch (e) {
            console.error('Failed to fetch recent YouTube posts:', e);
            return [];
        }
    }

    calculateMetrics(profile: ProfileData): ProfileMetrics {
        return this.calculateMetricsFromPosts(profile.followers, profile.total_views, profile.recent_posts);
    }

    private calculateMetricsFromPosts(followers: number, totalViews: number, posts: RecentPost[]): ProfileMetrics {
        let avgViews = 0, avgLikes = 0, avgComments = 0;
        let engagement_rate = 0;
        let upload_frequency = 0;

        if (posts.length > 0) {
            avgViews = posts.reduce((s, p) => s + p.views, 0) / posts.length;
            avgLikes = posts.reduce((s, p) => s + p.likes, 0) / posts.length;
            avgComments = posts.reduce((s, p) => s + p.comments, 0) / posts.length;

            // Engagement = (likes + comments) / views × 100
            if (avgViews > 0) {
                engagement_rate = ((avgLikes + avgComments) / avgViews) * 100;
            }

            // Upload frequency = avg days between last 10 uploads
            const sorted = [...posts].sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());
            const recent10 = sorted.slice(0, 10);
            if (recent10.length >= 2) {
                let totalDays = 0;
                for (let i = 1; i < recent10.length; i++) {
                    const diff = new Date(recent10[i - 1].published_at).getTime() - new Date(recent10[i].published_at).getTime();
                    totalDays += diff / (1000 * 60 * 60 * 24);
                }
                upload_frequency = totalDays / (recent10.length - 1);
            }
        } else if (followers > 0) {
            // Estimate engagement if we don't have posts
            engagement_rate = followers > 100000 ? 1.5 : (followers > 10000 ? 3.2 : 5.0);
        }

        return {
            engagement_rate: Math.round(engagement_rate * 100) / 100,
            upload_frequency: Math.round(upload_frequency * 10) / 10,
            avg_views: Math.round(avgViews),
            avg_likes: Math.round(avgLikes),
            avg_comments: Math.round(avgComments),
            estimated_grade: calculateGrade(followers, engagement_rate),
            estimated_rank: estimateRank(followers),
        };
    }
}
