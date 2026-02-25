// ═══════════════════════════════════════════════════════════════
// CloudOPS 4.6 — POST /api/profiles/fetch
// Accepts platform + handle, fetches live data, stores snapshot
// ═══════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server';
import { fetchProfileSnapshot } from '@/lib/snapshot-service';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { platform, handle, userId } = body;

        if (!platform || !handle) {
            return NextResponse.json({ error: 'Platform and handle are required' }, { status: 400 });
        }

        const validPlatforms = ['youtube', 'instagram', 'facebook', 'x', 'twitter', 'tiktok'];
        if (!validPlatforms.includes(platform.toLowerCase())) {
            return NextResponse.json({ error: `Unsupported platform: ${platform}. Supported: ${validPlatforms.join(', ')}` }, { status: 400 });
        }

        const normalizedPlatform = platform.toLowerCase() === 'twitter' ? 'x' : platform.toLowerCase();

        const result = await fetchProfileSnapshot(normalizedPlatform, handle, userId);

        return NextResponse.json({
            success: true,
            source: result.source,
            profile: {
                id: result.profile.id,
                platform: result.profile.platform,
                handle: result.profile.handle,
                displayName: result.profile.display_name,
                avatarUrl: result.profile.avatar_url,
                bio: result.profile.bio,
                profileUrl: result.profile.profile_url,
                verified: result.profile.verified,
                lastSnapshotAt: result.profile.last_snapshot_at,
                snapshotCount: result.profile.snapshot_count,
                status: result.profile.status,
            },
            snapshot: result.snapshot,
        });

    } catch (error: any) {
        console.error('[PROFILES/FETCH ERROR]', error.message);

        // If blocked, recommend OAuth
        const isBlocked = error.message?.includes('blocked') || error.message?.includes('requires_oauth');
        const status = isBlocked ? 403 : 400;

        return NextResponse.json({
            success: false,
            error: error.message,
            recommendation: isBlocked
                ? 'Public fetch was blocked. Ask the profile owner to connect via OAuth for official analytics.'
                : undefined,
        }, { status });
    }
}
