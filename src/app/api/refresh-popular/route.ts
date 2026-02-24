// ═══════════════════════════════════════════════════════════════
// Background Refresh API — Cron-triggered profile refresh
// Call via: GET /api/refresh-popular
// Designed for: Vercel Cron, Railway, or Docker cron container
// ═══════════════════════════════════════════════════════════════

import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getAdapter } from '@/lib/adapters';

export async function GET(req: Request) {
    try {
        // Fetch the 5 oldest profiles for refresh
        const { data: profiles, error } = await supabase
            .from('analyzer_profiles')
            .select('*')
            .order('created_at', { ascending: true })
            .limit(5);

        if (error || !profiles || profiles.length === 0) {
            return NextResponse.json({ refreshed: 0, message: 'No profiles to refresh' });
        }

        let refreshed = 0;

        for (const profile of profiles) {
            const adapter = getAdapter(profile.platform);
            if (!adapter) continue;

            try {
                const profileData = await adapter.fetchProfile(profile.username);
                const metrics = adapter.calculateMetrics(profileData);

                // Insert new snapshot
                await supabase.from('analyzer_snapshots').insert({
                    profile_id: profile.id,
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
                    data_source: 'background_refresh',
                    recent_posts: profileData.recent_posts.length > 0 ? profileData.recent_posts : null,
                });

                // Update profile metadata
                await supabase.from('analyzer_profiles').update({
                    display_name: profileData.display_name,
                    avatar_url: profileData.avatar_url,
                    bio: profileData.bio,
                }).eq('id', profile.id);

                refreshed++;
            } catch (e) {
                console.error(`Failed to refresh ${profile.platform}/${profile.username}:`, e);
            }
        }

        return NextResponse.json({
            status: 'ok',
            refreshed,
            total: profiles.length,
            timestamp: new Date().toISOString(),
        });

    } catch (error) {
        console.error('Background refresh error:', error);
        return NextResponse.json({ error: 'Refresh failed' }, { status: 500 });
    }
}
