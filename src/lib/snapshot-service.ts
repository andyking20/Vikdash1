// ═══════════════════════════════════════════════════════════════
// CloudOPS 4.6 — Snapshot Service
// Handles: fetch → normalize → store → delta computation
// Uses Platform Adapters (same as Public Analyzer) for data
// ═══════════════════════════════════════════════════════════════

import { supabase } from '@/lib/supabase';
import { getAdapter } from '@/lib/adapters';
import { ProfileData } from '@/lib/platform-adapter';

// ── Configuration ──
export const SNAPSHOT_CONFIG = {
    cacheWindowMinutes: 10,        // Return cached if snapshot within this window
    retentionDays: 90,             // Auto-purge snapshots older than this
    maxSummaryLength: 1024,        // Cap for summary_text
    rateLimitPerDomainMs: 5000,    // 1 request per 5 seconds per domain
};

// ── Normalized Metrics Schema ──
export interface SnapshotMetrics {
    followers: number;
    following: number;
    posts: number;
    total_likes: number;
    total_views: number;
    engagement_rate: number;
    avg_likes: number;
    avg_comments: number;
    upload_frequency: number;
    grade: string;
    rank: number;
    top_post?: {
        id: string;
        url: string;
        likes: number;
        comments: number;
        posted_at: string;
    };
}

export interface ProfileRecord {
    id: string;
    platform: string;
    handle: string;
    display_name: string;
    avatar_url: string;
    bio: string;
    profile_url: string;
    verified: boolean;
    last_snapshot_at: string | null;
    snapshot_count: number;
    status: string;
}

// ═══════════════════════════════════════════════════════════════
// CORE: Fetch or return cached profile + snapshot
// ═══════════════════════════════════════════════════════════════
export async function fetchProfileSnapshot(platform: string, handle: string, userId?: string): Promise<{
    profile: ProfileRecord;
    snapshot: SnapshotMetrics;
    source: 'cached' | 'live';
    profileData: ProfileData;
}> {
    const startTime = Date.now();
    const adapter = getAdapter(platform);
    if (!adapter) throw new Error(`Unsupported platform: ${platform}`);

    // ── Validate & normalize handle ──
    const cleanHandle = adapter.validateInput(handle);
    if (!cleanHandle) throw new Error(`Invalid handle: "${handle}"`);

    // ── Check for existing profile ──
    let { data: existingProfile } = await supabase
        .from('sm_profiles')
        .select('*')
        .eq('platform', platform.toLowerCase())
        .eq('handle', cleanHandle)
        .single();

    // ── Check cache window ──
    if (existingProfile?.last_snapshot_at) {
        const lastSnapshot = new Date(existingProfile.last_snapshot_at);
        const ageMinutes = (Date.now() - lastSnapshot.getTime()) / 60000;

        if (ageMinutes < SNAPSHOT_CONFIG.cacheWindowMinutes) {
            // Return cached snapshot
            const { data: latestSnapshot } = await supabase
                .from('sm_snapshots')
                .select('metrics_json')
                .eq('profile_id', existingProfile.id)
                .order('snapshot_at', { ascending: false })
                .limit(1)
                .single();

            if (latestSnapshot?.metrics_json) {
                // Log cached request
                await logRequest(existingProfile.id, platform, cleanHandle, userId, 'cached', null, Date.now() - startTime);

                return {
                    profile: existingProfile,
                    snapshot: latestSnapshot.metrics_json as SnapshotMetrics,
                    source: 'cached',
                    profileData: {} as ProfileData,
                };
            }
        }
    }

    // ── LIVE FETCH using Platform Adapter ──
    let profileData: ProfileData;
    try {
        profileData = await adapter.fetchProfile(cleanHandle);
    } catch (err: any) {
        // Mark profile as requires_oauth if blocked
        if (existingProfile) {
            await supabase.from('sm_profiles').update({
                status: 'requires_oauth',
                error_message: err.message,
            }).eq('id', existingProfile.id);
        }

        await logRequest(existingProfile?.id, platform, cleanHandle, userId, 'blocked', err.message, Date.now() - startTime);
        throw new Error(`Public fetch blocked for @${cleanHandle} on ${platform}. ${err.message}. Ask the profile owner to connect via OAuth for official metrics.`);
    }

    // ── Normalize metrics ──
    const metrics = adapter.calculateMetrics(profileData);
    const snapshot = normalizeMetrics(profileData, metrics);

    // ── Safety check: refuse blank data ──
    if (snapshot.followers === 0) {
        await logRequest(existingProfile?.id, platform, cleanHandle, userId, 'error', 'Zero followers - blank data', Date.now() - startTime);
        throw new Error(`No data found for @${cleanHandle} on ${platform}. Account may not exist or platform is blocking access.`);
    }

    // ── Upsert profile ──
    const profilePayload = {
        platform: platform.toLowerCase(),
        handle: cleanHandle,
        display_name: profileData.display_name || cleanHandle,
        avatar_url: profileData.avatar_url || '',
        bio: (profileData.bio || '').substring(0, 500),
        profile_url: profileData.profile_url || '',
        verified: profileData.verified || false,
        last_snapshot_at: new Date().toISOString(),
        status: 'active' as const,
        error_message: null,
    };

    const { data: upsertedProfile, error: profileError } = await supabase
        .from('sm_profiles')
        .upsert(profilePayload, { onConflict: 'platform, handle' })
        .select()
        .single();

    if (profileError || !upsertedProfile) {
        console.error('[SNAPSHOT] Profile upsert error:', profileError);
        // Still return data even if DB write fails
        return { profile: profilePayload as any, snapshot, source: 'live', profileData };
    }

    // ── Compute delta ──
    const delta = await computeDelta(upsertedProfile.id, snapshot);

    // ── Store snapshot ──
    const summaryText = buildSummary(platform, cleanHandle, snapshot);
    const snapshotSize = JSON.stringify(snapshot).length;

    await supabase.from('sm_snapshots').insert({
        profile_id: upsertedProfile.id,
        metrics_json: snapshot,
        delta_json: delta,
        summary_text: summaryText.substring(0, SNAPSHOT_CONFIG.maxSummaryLength),
        data_source: 'public',
        size_bytes: snapshotSize,
    });

    // ── Index flattened metrics for fast range queries ──
    const today = new Date().toISOString().split('T')[0];
    await indexMetrics(upsertedProfile.id, snapshot, today);

    // ── Update snapshot count ──
    await supabase.from('sm_profiles').update({
        snapshot_count: (upsertedProfile.snapshot_count || 0) + 1,
    }).eq('id', upsertedProfile.id);

    // ── Log success ──
    await logRequest(upsertedProfile.id, platform, cleanHandle, userId, 'success', null, Date.now() - startTime);

    return { profile: upsertedProfile, snapshot, source: 'live', profileData };
}

// ═══════════════════════════════════════════════════════════════
// Normalize raw adapter data into standard SnapshotMetrics
// ═══════════════════════════════════════════════════════════════
export function normalizeMetrics(profileData: ProfileData, calculated: any): SnapshotMetrics {
    const metrics: SnapshotMetrics = {
        followers: profileData.followers || 0,
        following: profileData.following || 0,
        posts: profileData.total_posts || 0,
        total_likes: 0,
        total_views: profileData.total_views || 0,
        engagement_rate: calculated.engagement_rate || 0,
        avg_likes: calculated.avg_likes || 0,
        avg_comments: calculated.avg_comments || 0,
        upload_frequency: profileData.upload_frequency || 0,
        grade: calculated.estimated_grade || 'N/A',
        rank: calculated.estimated_rank || 0,
    };

    // Extract top post if available
    if (profileData.recent_posts?.length > 0) {
        const top = profileData.recent_posts.sort((a, b) => b.views - a.views)[0];
        metrics.top_post = {
            id: top.id,
            url: top.url,
            likes: top.likes,
            comments: top.comments,
            posted_at: top.published_at,
        };
    }

    return metrics;
}

// ═══════════════════════════════════════════════════════════════
// Delta computation — only store changed fields
// ═══════════════════════════════════════════════════════════════
async function computeDelta(profileId: string, currentMetrics: SnapshotMetrics): Promise<Record<string, any> | null> {
    const { data: prevSnapshot } = await supabase
        .from('sm_snapshots')
        .select('metrics_json')
        .eq('profile_id', profileId)
        .order('snapshot_at', { ascending: false })
        .limit(1)
        .single();

    if (!prevSnapshot?.metrics_json) return null; // First snapshot, no delta

    const prev = prevSnapshot.metrics_json as SnapshotMetrics;
    const delta: Record<string, { from: number; to: number; change: number }> = {};

    const numericKeys: (keyof SnapshotMetrics)[] = ['followers', 'following', 'posts', 'total_likes', 'total_views', 'avg_likes', 'avg_comments'];

    for (const key of numericKeys) {
        const prevVal = Number(prev[key]) || 0;
        const currVal = Number(currentMetrics[key]) || 0;
        if (prevVal !== currVal) {
            delta[key] = { from: prevVal, to: currVal, change: currVal - prevVal };
        }
    }

    return Object.keys(delta).length > 0 ? delta : null;
}

// ═══════════════════════════════════════════════════════════════
// Build human-readable summary
// ═══════════════════════════════════════════════════════════════
function buildSummary(platform: string, handle: string, metrics: SnapshotMetrics): string {
    const fmt = (n: number) => n >= 1_000_000 ? (n / 1_000_000).toFixed(1) + 'M' : n >= 1_000 ? (n / 1_000).toFixed(1) + 'K' : n.toString();
    return `@${handle} on ${platform}: ${fmt(metrics.followers)} followers, ${fmt(metrics.posts)} posts, ${metrics.engagement_rate.toFixed(2)}% engagement, Grade: ${metrics.grade}`;
}

// ═══════════════════════════════════════════════════════════════
// Index flattened metrics for time-series queries
// ═══════════════════════════════════════════════════════════════
async function indexMetrics(profileId: string, metrics: SnapshotMetrics, date: string) {
    const entries = [
        { metric_name: 'followers', metric_value: metrics.followers },
        { metric_name: 'following', metric_value: metrics.following },
        { metric_name: 'posts', metric_value: metrics.posts },
        { metric_name: 'total_views', metric_value: metrics.total_views },
        { metric_name: 'engagement_rate', metric_value: metrics.engagement_rate },
        { metric_name: 'avg_likes', metric_value: metrics.avg_likes },
    ].filter(e => e.metric_value > 0);

    if (entries.length === 0) return;

    // Upsert to avoid duplicate date entries
    for (const entry of entries) {
        await supabase.from('sm_metrics_index').upsert({
            profile_id: profileId,
            metric_name: entry.metric_name,
            metric_value: entry.metric_value,
            metric_date: date,
        }, { onConflict: 'profile_id, metric_name, metric_date', ignoreDuplicates: true });
    }
}

// ═══════════════════════════════════════════════════════════════
// Logging helper
// ═══════════════════════════════════════════════════════════════
async function logRequest(profileId: string | undefined | null, platform: string, handle: string, userId: string | undefined, status: string, error: string | null, responseTimeMs: number) {
    try {
        await supabase.from('sm_request_log').insert({
            profile_id: profileId || null,
            platform,
            handle,
            requestor_user_id: userId || 'anonymous',
            status,
            error_message: error,
            response_time_ms: responseTimeMs,
        });
    } catch (e) {
        console.error('[SNAPSHOT] Log insert failed:', e);
    }
}

// ═══════════════════════════════════════════════════════════════
// Get historical snapshots for a profile
// ═══════════════════════════════════════════════════════════════
export async function getSnapshots(profileId: string, from?: string, to?: string, limit = 100) {
    let query = supabase
        .from('sm_snapshots')
        .select('id, snapshot_at, metrics_json, delta_json, summary_text, data_source, size_bytes')
        .eq('profile_id', profileId)
        .order('snapshot_at', { ascending: false })
        .limit(limit);

    if (from) query = query.gte('snapshot_at', from);
    if (to) query = query.lte('snapshot_at', to);

    const { data, error } = await query;
    if (error) throw new Error(`Failed to fetch snapshots: ${error.message}`);
    return data || [];
}
