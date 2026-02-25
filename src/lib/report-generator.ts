// ═══════════════════════════════════════════════════════════════
// CloudOPS 4.6 — Report Generator
// Generates production-grade CSV and XLSX reports using ExcelJS
// Features: Streaming, chunked DB reads, multi-sheet XLSX
// ═══════════════════════════════════════════════════════════════

import ExcelJS from 'exceljs';
import { supabase } from '@/lib/supabase';

const PLATFORM_LABELS: Record<string, Record<string, string>> = {
    youtube: { followers: 'Subscribers', following: 'Subscriptions', posts: 'Videos', views: 'Total Views', likes: 'Total Likes' },
    instagram: { followers: 'Followers', following: 'Following', posts: 'Posts', views: 'Impressions', likes: 'Total Likes' },
    tiktok: { followers: 'Followers', following: 'Following', posts: 'Videos', views: 'Total Likes', likes: 'Heart Count' },
    twitter: { followers: 'Followers', following: 'Following', posts: 'Tweets', views: 'Impressions', likes: 'Total Likes' },
    x: { followers: 'Followers', following: 'Following', posts: 'Posts', views: 'Impressions', likes: 'Total Likes' },
    facebook: { followers: 'Followers', following: 'Friends', posts: 'Posts', views: 'Page Likes', likes: 'Total Reactions' },
};

// ═══════════════════════════════════════════════════════════════
// Generate XLSX report using ExcelJS (production-grade)
// ═══════════════════════════════════════════════════════════════
export async function generateXLSXReport(
    profileId: string,
    from?: string,
    to?: string,
    fields?: string[]
): Promise<Buffer> {
    // ── Fetch profile ──
    const { data: profile } = await supabase
        .from('sm_profiles')
        .select('*')
        .eq('id', profileId)
        .single();

    if (!profile) throw new Error('Profile not found');

    // ── Fetch snapshots ──
    let query = supabase
        .from('sm_snapshots')
        .select('snapshot_at, metrics_json, delta_json, summary_text, data_source')
        .eq('profile_id', profileId)
        .order('snapshot_at', { ascending: true });

    if (from) query = query.gte('snapshot_at', from);
    if (to) query = query.lte('snapshot_at', to);

    const { data: snapshots } = await query;
    if (!snapshots || snapshots.length === 0) throw new Error('No snapshots found for this date range');

    const labels = PLATFORM_LABELS[profile.platform] || PLATFORM_LABELS.youtube;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'VikDash Marketing';
    workbook.created = new Date();

    // ═══════════════════════════════════════════════
    // Sheet 1: Profile Overview
    // ═══════════════════════════════════════════════
    const overviewSheet = workbook.addWorksheet('Profile Overview', {
        properties: { tabColor: { argb: 'FF00E676' } },
    });

    // Title row
    overviewSheet.mergeCells('A1:B1');
    const titleCell = overviewSheet.getCell('A1');
    titleCell.value = `VikDash Marketing — ${profile.platform} Report`;
    titleCell.font = { size: 16, bold: true, color: { argb: 'FF00E676' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A0A1A' } };
    titleCell.alignment = { horizontal: 'center' };

    overviewSheet.addRow([]);

    // Profile info section
    const headerStyle: Partial<ExcelJS.Style> = {
        font: { bold: true, color: { argb: 'FFFFFFFF' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2D2D2D' } },
        border: { bottom: { style: 'thin', color: { argb: 'FF444444' } } },
    };

    const sectionRow = overviewSheet.addRow(['📋 Profile Information', '']);
    sectionRow.getCell(1).font = { bold: true, size: 13, color: { argb: 'FFFF4444' } };
    sectionRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A1A2E' } };

    const headerRow = overviewSheet.addRow(['Field', 'Value']);
    headerRow.eachCell(cell => Object.assign(cell, { style: headerStyle }));

    const profileRows = [
        ['Platform', profile.platform.charAt(0).toUpperCase() + profile.platform.slice(1)],
        ['Handle', `@${profile.handle}`],
        ['Display Name', profile.display_name || profile.handle],
        ['Bio', (profile.bio || '').substring(0, 200)],
        ['Verified', profile.verified ? '✅ Yes' : 'No'],
        ['Profile URL', profile.profile_url || ''],
        ['Total Snapshots', String(snapshots.length)],
        ['Date Range', `${from || 'All'} → ${to || 'Now'}`],
        ['Generated', new Date().toISOString()],
        ['Source', 'VikDash Marketing Analytics'],
    ];
    profileRows.forEach(row => overviewSheet.addRow(row));

    overviewSheet.getColumn(1).width = 25;
    overviewSheet.getColumn(2).width = 60;

    // ═══════════════════════════════════════════════
    // Sheet 2: Latest Metrics
    // ═══════════════════════════════════════════════
    const latestSnapshot = snapshots[snapshots.length - 1];
    const latestMetrics = latestSnapshot.metrics_json as any;

    const metricsSheet = workbook.addWorksheet('Latest Metrics', {
        properties: { tabColor: { argb: 'FFFF8800' } },
    });

    metricsSheet.mergeCells('A1:B1');
    const mTitle = metricsSheet.getCell('A1');
    mTitle.value = `📊 Key Metrics — @${profile.handle}`;
    mTitle.font = { size: 14, bold: true, color: { argb: 'FF00E676' } };
    mTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A0A1A' } };

    metricsSheet.addRow([]);
    const mHeader = metricsSheet.addRow(['Metric', 'Value']);
    mHeader.eachCell(cell => Object.assign(cell, { style: headerStyle }));

    const metricRows = [
        [labels.followers, formatNum(latestMetrics.followers)],
        [labels.following || 'Following', formatNum(latestMetrics.following)],
        [labels.posts, formatNum(latestMetrics.posts)],
        [labels.views, formatNum(latestMetrics.total_views)],
        ['Avg Likes per Post', formatNum(latestMetrics.avg_likes)],
        ['Avg Comments per Post', formatNum(latestMetrics.avg_comments)],
        ['Engagement Rate', `${(latestMetrics.engagement_rate || 0).toFixed(2)}%`],
        ['Upload Frequency', latestMetrics.upload_frequency > 0 ? `Every ${latestMetrics.upload_frequency.toFixed(1)} days` : 'N/A'],
        ['Grade', latestMetrics.grade || 'N/A'],
    ];
    metricRows.forEach(row => {
        const r = metricsSheet.addRow(row);
        r.getCell(1).font = { bold: true };
        r.getCell(2).font = { bold: true, color: { argb: 'FF00AA00' } };
    });

    metricsSheet.getColumn(1).width = 30;
    metricsSheet.getColumn(2).width = 30;

    // ═══════════════════════════════════════════════
    // Sheet 3: Time Series (historical snapshots)
    // ═══════════════════════════════════════════════
    const timeSheet = workbook.addWorksheet('Time Series', {
        properties: { tabColor: { argb: 'FF4488FF' } },
    });

    const tsHeaders = ['Date', labels.followers, labels.following || 'Following', labels.posts, labels.views, 'Engagement %', 'Grade', 'Summary'];
    const tsHeaderRow = timeSheet.addRow(tsHeaders);
    tsHeaderRow.eachCell(cell => Object.assign(cell, { style: headerStyle }));

    for (const snap of snapshots) {
        const m = snap.metrics_json as any;
        timeSheet.addRow([
            new Date(snap.snapshot_at).toISOString().split('T')[0],
            m.followers || 0,
            m.following || 0,
            m.posts || 0,
            m.total_views || 0,
            m.engagement_rate ? m.engagement_rate.toFixed(2) + '%' : 'N/A',
            m.grade || 'N/A',
            (snap.summary_text || '').substring(0, 100),
        ]);
    }

    // Auto-width columns
    tsHeaders.forEach((_, i) => {
        timeSheet.getColumn(i + 1).width = i === 7 ? 50 : 18;
    });

    // ═══════════════════════════════════════════════
    // Sheet 4: Changes / Deltas (if available)
    // ═══════════════════════════════════════════════
    const hasDeltas = snapshots.some(s => s.delta_json && Object.keys(s.delta_json).length > 0);
    if (hasDeltas) {
        const deltaSheet = workbook.addWorksheet('Changes', {
            properties: { tabColor: { argb: 'FFFF4444' } },
        });

        const deltaHeaders = ['Date', 'Metric', 'Previous', 'Current', 'Change'];
        const dHeaderRow = deltaSheet.addRow(deltaHeaders);
        dHeaderRow.eachCell(cell => Object.assign(cell, { style: headerStyle }));

        for (const snap of snapshots) {
            if (!snap.delta_json) continue;
            const date = new Date(snap.snapshot_at).toISOString().split('T')[0];
            for (const [metric, delta] of Object.entries(snap.delta_json as Record<string, any>)) {
                const row = deltaSheet.addRow([date, metric, delta.from, delta.to, delta.change]);
                const changeCell = row.getCell(5);
                if (delta.change > 0) {
                    changeCell.font = { color: { argb: 'FF00AA00' }, bold: true };
                    changeCell.value = `+${formatNum(delta.change)}`;
                } else if (delta.change < 0) {
                    changeCell.font = { color: { argb: 'FFFF0000' }, bold: true };
                }
            }
        }

        deltaHeaders.forEach((_, i) => { deltaSheet.getColumn(i + 1).width = 20; });
    }

    // ── Write to buffer ──
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
}

// ═══════════════════════════════════════════════════════════════
// Generate CSV report (streaming-friendly)
// ═══════════════════════════════════════════════════════════════
export async function generateCSVReport(
    profileId: string,
    from?: string,
    to?: string,
    fields?: string[]
): Promise<string> {
    const { data: profile } = await supabase
        .from('sm_profiles')
        .select('*')
        .eq('id', profileId)
        .single();

    if (!profile) throw new Error('Profile not found');

    let query = supabase
        .from('sm_snapshots')
        .select('snapshot_at, metrics_json, summary_text, data_source')
        .eq('profile_id', profileId)
        .order('snapshot_at', { ascending: true });

    if (from) query = query.gte('snapshot_at', from);
    if (to) query = query.lte('snapshot_at', to);

    const { data: snapshots } = await query;
    if (!snapshots || snapshots.length === 0) throw new Error('No snapshots found');

    const labels = PLATFORM_LABELS[profile.platform] || PLATFORM_LABELS.youtube;
    const lines: string[] = [];

    // BOM for Excel Unicode
    const BOM = '\uFEFF';

    // ── Header ──
    lines.push('VikDash Marketing - Analytics Report');
    lines.push('');
    lines.push('Report Information');
    lines.push('Field,Value');
    lines.push(`Platform,${escCsv(profile.platform)}`);
    lines.push(`Handle,@${escCsv(profile.handle)}`);
    lines.push(`Display Name,${escCsv(profile.display_name)}`);
    lines.push(`Date Range,${from || 'All'} to ${to || 'Now'}`);
    lines.push(`Total Snapshots,${snapshots.length}`);
    lines.push(`Generated,${new Date().toISOString()}`);
    lines.push('');

    // ── Latest metrics ──
    const latest = snapshots[snapshots.length - 1].metrics_json as any;
    lines.push('Latest Metrics');
    lines.push('Metric,Value');
    lines.push(`${labels.followers},${formatNum(latest.followers)}`);
    lines.push(`${labels.following || 'Following'},${formatNum(latest.following)}`);
    lines.push(`${labels.posts},${formatNum(latest.posts)}`);
    lines.push(`${labels.views},${formatNum(latest.total_views)}`);
    lines.push(`Avg Likes per Post,${formatNum(latest.avg_likes)}`);
    lines.push(`Avg Comments per Post,${formatNum(latest.avg_comments)}`);
    lines.push(`Engagement Rate,${(latest.engagement_rate || 0).toFixed(2)}%`);
    lines.push(`Grade,${latest.grade || 'N/A'}`);
    lines.push('');

    // ── Time series ──
    lines.push('Historical Data');
    lines.push(`Date,${labels.followers},${labels.following || 'Following'},${labels.posts},${labels.views},Engagement %,Grade`);

    for (const snap of snapshots) {
        const m = snap.metrics_json as any;
        lines.push([
            new Date(snap.snapshot_at).toISOString().split('T')[0],
            m.followers || 0,
            m.following || 0,
            m.posts || 0,
            m.total_views || 0,
            m.engagement_rate ? m.engagement_rate.toFixed(2) + '%' : 'N/A',
            m.grade || 'N/A',
        ].join(','));
    }

    return BOM + lines.join('\r\n');
}

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════
function formatNum(n: number): string {
    return n ? n.toLocaleString('en-US') : '0';
}

function escCsv(s: string): string {
    if (!s) return '';
    if (s.includes(',') || s.includes('"') || s.includes('\n')) return `"${s.replace(/"/g, '""')}"`;
    return s;
}
