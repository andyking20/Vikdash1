// ═══════════════════════════════════════════════════════════════
// CloudOPS 4.6 — GET /api/profiles/[id]/report
// Downloads CSV or XLSX report with date range and field filters
// ═══════════════════════════════════════════════════════════════

import { NextRequest } from 'next/server';
import { supabase } from '@/lib/supabase';
import { generateXLSXReport, generateCSVReport } from '@/lib/report-generator';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const url = new URL(req.url);
        const format = (url.searchParams.get('format') || 'xlsx').toLowerCase();
        const from = url.searchParams.get('from') || undefined;
        const to = url.searchParams.get('to') || undefined;
        const fields = url.searchParams.get('fields')?.split(',') || undefined;

        // Validate profile exists
        const { data: profile } = await supabase
            .from('sm_profiles')
            .select('handle, platform')
            .eq('id', id)
            .single();

        if (!profile) {
            return new Response(JSON.stringify({ error: 'Profile not found' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const safeName = `${profile.platform}_${profile.handle}_report`.replace(/[^a-z0-9_-]/gi, '_').toLowerCase();

        if (format === 'csv') {
            const csvContent = await generateCSVReport(id, from, to, fields);
            const filename = `${safeName}.csv`;

            return new Response(csvContent, {
                headers: {
                    'Content-Type': 'text/csv; charset=utf-8',
                    'Content-Disposition': `attachment; filename="${filename}"`,
                    'Cache-Control': 'no-store, no-cache, must-revalidate',
                },
            });
        } else {
            const xlsxBuffer = await generateXLSXReport(id, from, to, fields);
            const filename = `${safeName}.xlsx`;

            return new Response(new Uint8Array(xlsxBuffer), {
                headers: {
                    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    'Content-Disposition': `attachment; filename="${filename}"`,
                    'Content-Length': xlsxBuffer.length.toString(),
                    'Cache-Control': 'no-store, no-cache, must-revalidate',
                },
            });
        }

    } catch (error: any) {
        console.error('[REPORT DOWNLOAD ERROR]', error.message);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}
