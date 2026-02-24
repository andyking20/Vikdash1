// ═══════════════════════════════════════════════════════════════
// PUBLIC PROFILE ANALYZER v2 — Production API Route
// Architecture: PlatformAdapter → Cache Layer → DB Snapshot → Response
// ═══════════════════════════════════════════════════════════════

import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getAdapter, detectPlatform, getAllPlatforms } from '@/lib/adapters';
import { ProfileData, formatNumber, calculateGrade, estimateRank } from '@/lib/platform-adapter';
import { computeAnalytics } from '@/lib/computed-analytics';


export async function POST(req: Request) {
    try {
        const body = await req.json();
        let { platform, handle: rawHandle } = body;

        if (!rawHandle) {
            return NextResponse.json({ error: 'Missing handle/URL' }, { status: 400 });
        }

        // ── Auto-detect platform from URL if not specified ──
        if (!platform) {
            const detected = detectPlatform(rawHandle);
            if (detected) {
                platform = detected;
            } else {
                return NextResponse.json({ error: 'Cannot detect platform. Please select one or provide a full URL.' }, { status: 400 });
            }
        }

        // ── Get the right adapter ──
        const adapter = getAdapter(platform);
        if (!adapter) {
            return NextResponse.json({ error: `Unsupported platform: ${platform}` }, { status: 400 });
        }

        // ── Validate & normalize input ──
        const username = adapter.validateInput(rawHandle);
        if (!username) {
            return NextResponse.json({ error: 'Invalid username or URL format' }, { status: 400 });
        }

        // ── ALWAYS LIVE FETCH: No cache — ensures real-time data ──

        // ── LIVE FETCH: Invoke platform adapter ──
        const profileData = await adapter.fetchProfile(username);
        const metrics = adapter.calculateMetrics(profileData);

        // ── DB UPSERT: Profile ──
        const { data: upsertedProfile, error: profileError } = await supabase
            .from('analyzer_profiles')
            .upsert({
                platform,
                username,
                external_id: profileData.external_id || null,
                display_name: profileData.display_name,
                avatar_url: profileData.avatar_url,
                profile_url: profileData.profile_url,
                bio: profileData.bio,
                verified: profileData.verified,
            }, { onConflict: 'platform, username' })
            .select()
            .single();

        if (profileError || !upsertedProfile) {
            console.error('Profile upsert error:', profileError);
            // Still return data even if DB write fails
            return buildDirectResponse(profileData, metrics, 'live');
        }

        // ── DB INSERT: Snapshot (daily historical record) ──
        await supabase.from('analyzer_snapshots').insert({
            profile_id: upsertedProfile.id,
            followers: profileData.followers,
            following: profileData.following,
            total_views: profileData.total_views,
            total_posts: profileData.total_posts,
            engagement_rate: metrics.engagement_rate,
            upload_frequency: metrics.upload_frequency,
            avg_views: metrics.avg_views,
            avg_likes: metrics.avg_likes,
            avg_comments: metrics.avg_comments,
            estimated_grade: metrics.estimated_grade,
            estimated_rank: metrics.estimated_rank,
            data_source: 'live',
            raw_json: profileData.raw_json || null,
            recent_posts: profileData.recent_posts.length > 0 ? profileData.recent_posts : null,
        });

        // ── LOG: Search log (non-blocking) ──
        try {
            await supabase.from('analyzer_search_logs').insert({
                platform,
                username,
            });
        } catch (_) { /* non-blocking */ }

        return buildResponse(upsertedProfile, {
            followers: profileData.followers,
            following: profileData.following,
            total_views: profileData.total_views,
            total_posts: profileData.total_posts,
            engagement_rate: metrics.engagement_rate,
            upload_frequency: metrics.upload_frequency,
            avg_views: metrics.avg_views,
            avg_likes: metrics.avg_likes,
            avg_comments: metrics.avg_comments,
            estimated_grade: metrics.estimated_grade,
            estimated_rank: metrics.estimated_rank,
            recent_posts: profileData.recent_posts,
            data_source: 'live',
            created_at: new Date().toISOString(),
        }, 'live');

    } catch (error: any) {
        console.error('Analyzer v2 Error:', error);
        return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 });
    }
}

// ── Health check (for Docker/monitoring) ──
export async function GET() {
    return NextResponse.json({ status: 'ok', service: 'analyzer-v2', timestamp: new Date().toISOString() });
}

// ═══════════════════════════════════════════════════════════════
// Response Builders
// ═══════════════════════════════════════════════════════════════

function buildResponse(profile: any, snapshot: any, source: string) {
    const followers = Number(snapshot.followers) || 0;
    const totalViews = Number(snapshot.total_views) || 0;
    const totalPosts = Number(snapshot.total_posts) || 0;
    const engagementRate = Number(snapshot.engagement_rate) || 0;
    const uploadFreq = Number(snapshot.upload_frequency) || 0;

    return NextResponse.json({
        success: true,
        source, // 'cache' or 'live'
        data: {
            // ── Profile Info ──
            platform: profile.platform?.charAt(0).toUpperCase() + profile.platform?.slice(1),
            handle: `@${profile.username}`,
            displayName: profile.display_name || profile.username,
            avatar: profile.avatar_url || getDefaultEmoji(profile.platform),
            bio: profile.bio || '',
            verified: profile.verified || false,
            profileURL: profile.profile_url || '',

            // ── Core Metrics ──
            followers,
            following: Number(snapshot.following) || 0,
            totalViews,
            totalPosts,

            // ── Calculated Analytics ──
            engagementRate: engagementRate.toFixed(2),
            uploadFrequency: uploadFreq > 0 ? `Every ${uploadFreq.toFixed(1)} days` : 'N/A',
            avgViews: Number(snapshot.avg_views) || 0,
            avgLikes: Number(snapshot.avg_likes) || 0,
            avgComments: Number(snapshot.avg_comments) || 0,

            // ── Grades & Rankings ──
            grade: snapshot.estimated_grade || calculateGrade(followers, engagementRate),
            rank: snapshot.estimated_rank || estimateRank(followers),

            // ── Formatted for UI ──
            metrics: {
                followers: formatNumber(followers),
                views: formatNumber(totalViews),
                posts: formatNumber(totalPosts),
                engagement: engagementRate.toFixed(2) + '%',
                uploadFreq: uploadFreq > 0 ? uploadFreq.toFixed(1) + ' days' : 'N/A',
            },

            // ── Recent Posts (YouTube Phase 1) ──
            recentPosts: snapshot.recent_posts || [],

            // ── Meta ──
            dataSource: 'Live Fetch',
            scrapedAt: snapshot.created_at,

            // ── Computed Analytics (dynamic per profile) ──
            analytics: computeAnalytics(
                profile.platform, profile.username,
                followers, engagementRate, totalPosts, totalViews
            ),

            // backward-compat legacy keys
            name: profile.display_name || profile.username,
        },
    });
}

function buildDirectResponse(profile: ProfileData, metrics: any, source: string) {
    return NextResponse.json({
        success: true,
        source,
        data: {
            platform: profile.platform.charAt(0).toUpperCase() + profile.platform.slice(1),
            handle: `@${profile.username}`,
            displayName: profile.display_name,
            avatar: profile.avatar_url || getDefaultEmoji(profile.platform),
            bio: profile.bio,
            verified: profile.verified,
            profileURL: profile.profile_url,
            followers: profile.followers,
            following: profile.following,
            totalViews: profile.total_views,
            totalPosts: profile.total_posts,
            engagementRate: metrics.engagement_rate.toFixed(2),
            uploadFrequency: metrics.upload_frequency > 0 ? `Every ${metrics.upload_frequency.toFixed(1)} days` : 'N/A',
            avgViews: metrics.avg_views,
            avgLikes: metrics.avg_likes,
            avgComments: metrics.avg_comments,
            grade: metrics.estimated_grade,
            rank: metrics.estimated_rank,
            metrics: {
                followers: formatNumber(profile.followers),
                views: formatNumber(profile.total_views),
                posts: formatNumber(profile.total_posts),
                engagement: metrics.engagement_rate.toFixed(2) + '%',
                uploadFreq: metrics.upload_frequency > 0 ? metrics.upload_frequency.toFixed(1) + ' days' : 'N/A',
            },
            recentPosts: profile.recent_posts,
            dataSource: profile.data_source === 'estimated' ? 'Estimated' : 'Live Fetch',
            scrapedAt: profile.scraped_at,

            // ── Computed Analytics (dynamic per profile) ──
            analytics: computeAnalytics(
                profile.platform, profile.username,
                profile.followers, metrics.engagement_rate,
                profile.total_posts, profile.total_views
            ),

            name: profile.display_name,
        },
    });
}

function getDefaultEmoji(platform: string): string {
    const map: Record<string, string> = {
        youtube: '▶️', instagram: '📸', tiktok: '🎵', twitter: '🐦', facebook: '👤',
    };
    return map[platform] || '👤';
}
