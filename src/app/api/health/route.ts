// ═══════════════════════════════════════════════════════════════
// Health Check API — For Docker, load balancers, and monitoring
// GET /api/health
// ═══════════════════════════════════════════════════════════════

import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
    const checks: Record<string, string> = {
        server: 'ok',
        database: 'unknown',
    };

    // Check Supabase connectivity
    try {
        const { error } = await supabase.from('analyzer_profiles').select('id').limit(1);
        checks.database = error ? 'error: ' + error.message : 'ok';
    } catch (e) {
        checks.database = 'unreachable';
    }

    const allOk = Object.values(checks).every(v => v === 'ok');

    return NextResponse.json({
        status: allOk ? 'healthy' : 'degraded',
        checks,
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        version: '2.0.0',
    }, { status: allOk ? 200 : 503 });
}
