// ═══════════════════════════════════════════════════════════════
// CloudOPS 4.6 — GET /api/profiles/[id]/snapshots
// Returns historical snapshots with date range filtering
// ═══════════════════════════════════════════════════════════════

import { NextRequest, NextResponse } from 'next/server';
import { getSnapshots } from '@/lib/snapshot-service';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const url = new URL(req.url);
        const from = url.searchParams.get('from') || undefined;
        const to = url.searchParams.get('to') || undefined;
        const limit = parseInt(url.searchParams.get('limit') || '100');

        const snapshots = await getSnapshots(id, from, to, limit);

        return NextResponse.json({
            success: true,
            profileId: id,
            count: snapshots.length,
            dateRange: { from: from || 'earliest', to: to || 'latest' },
            snapshots: snapshots.map(s => ({
                id: s.id,
                snapshotAt: s.snapshot_at,
                metrics: s.metrics_json,
                delta: s.delta_json,
                summary: s.summary_text,
                source: s.data_source,
                sizeBytes: s.size_bytes,
            })),
        });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
