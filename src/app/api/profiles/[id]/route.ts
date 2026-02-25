// ═══════════════════════════════════════════════════════════════
// CloudOPS 4.6 — GET /api/profiles/[id]
// Returns profile details and latest snapshot
// ═══════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;

        const { data: profile, error } = await supabase
            .from('sm_profiles')
            .select('*')
            .eq('id', id)
            .single();

        if (error || !profile) {
            return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
        }

        // Get latest snapshot
        const { data: latestSnapshot } = await supabase
            .from('sm_snapshots')
            .select('snapshot_at, metrics_json, summary_text, data_source')
            .eq('profile_id', id)
            .order('snapshot_at', { ascending: false })
            .limit(1)
            .single();

        return NextResponse.json({
            success: true,
            profile: {
                id: profile.id,
                platform: profile.platform,
                handle: profile.handle,
                displayName: profile.display_name,
                avatarUrl: profile.avatar_url,
                bio: profile.bio,
                profileUrl: profile.profile_url,
                verified: profile.verified,
                lastSnapshotAt: profile.last_snapshot_at,
                snapshotCount: profile.snapshot_count,
                status: profile.status,
            },
            latestSnapshot: latestSnapshot ? {
                snapshotAt: latestSnapshot.snapshot_at,
                metrics: latestSnapshot.metrics_json,
                summary: latestSnapshot.summary_text,
                source: latestSnapshot.data_source,
            } : null,
        });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
