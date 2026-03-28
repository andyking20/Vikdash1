// ═══════════════════════════════════════════════════════════════
// PlatformAdapter Interface — Future-proof extensible design
// Every platform scraper MUST implement this contract.
// ═══════════════════════════════════════════════════════════════

export interface ProfileData {
    platform: string;
    username: string;
    external_id?: string;
    display_name: string;
    avatar_url: string;
    bio: string;
    verified: boolean;
    profile_url: string;
    followers: number;
    following: number;
    total_views: number;
    total_posts: number;
    engagement_rate: number;
    upload_frequency: number; // avg days between uploads
    recent_posts: RecentPost[];
    raw_json?: any;
    scraped_at: string;
    data_source?: 'live' | 'cached' | 'estimated';
}

export interface RecentPost {
    id: string;
    title: string;
    url: string;
    views: number;
    likes: number;
    comments: number;
    published_at: string;
    thumbnail?: string;
}

export interface PlatformAdapter {
    readonly platform: string;
    validateInput(input: string): string; // returns normalized username
    fetchProfile(username: string): Promise<ProfileData>;
    fetchRecentPosts(username: string, count?: number): Promise<RecentPost[]>;
    calculateMetrics(profile: ProfileData): ProfileMetrics;
}

export interface ProfileMetrics {
    engagement_rate: number;
    upload_frequency: number;
    avg_views: number;
    avg_likes: number;
    avg_comments: number;
    estimated_grade: string; // A+ to F
    estimated_rank: number;
}

// Grade calculator based on follower count + engagement
export function calculateGrade(followers: number, engagementRate: number): string {
    if (followers === 0 && engagementRate === 0) return 'F';
    const score = Math.log10(Math.max(followers, 1)) * 10 + engagementRate * 5;
    if (score >= 80) return 'A+';
    if (score >= 70) return 'A';
    if (score >= 60) return 'A-';
    if (score >= 50) return 'B+';
    if (score >= 40) return 'B';
    if (score >= 30) return 'B-';
    if (score >= 20) return 'C';
    if (score >= 10) return 'D';
    return followers > 0 ? 'D' : 'F';
}

// Estimate rank from follower count (approximate, deterministic)
export function estimateRank(followers: number): number {
    if (followers === 0) return 999999;
    // Use follower count to seed a consistent rank
    const baseRank = Math.max(1, Math.round(1000000 / Math.max(followers, 1)));
    if (followers >= 100_000_000) return Math.min(50, baseRank);
    if (followers >= 10_000_000) return Math.min(500, baseRank + 50);
    if (followers >= 1_000_000) return Math.min(5000, baseRank + 500);
    if (followers >= 100_000) return Math.min(50000, baseRank + 5000);
    if (followers >= 10_000) return Math.min(200000, baseRank + 50000);
    return Math.min(500000, baseRank + 100000);
}


export function formatNumber(num: number): string {
    if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + 'B';
    if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
    if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
    return num.toString();
}

export function parseKMB(str: string | undefined | null): number {
    if (!str) return 0;
    const clean = str.replace(/,/g, '').toUpperCase().trim();
    if (clean.endsWith('K')) return Math.round(parseFloat(clean) * 1000);
    if (clean.endsWith('M')) return Math.round(parseFloat(clean) * 1000000);
    if (clean.endsWith('B')) return Math.round(parseFloat(clean) * 1000000000);
    return parseInt(clean) || 0;
}
