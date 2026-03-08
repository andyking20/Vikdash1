import { NextRequest, NextResponse } from 'next/server';
import { getAdapter } from '@/lib/adapters';
import { ProfileData, formatNumber, calculateGrade, estimateRank } from '@/lib/platform-adapter';
import { computeAnalytics } from '@/lib/computed-analytics';
import { fetchProfileSnapshot } from '@/lib/snapshot-service';
import { auth } from "@/app/api/auth/[...nextauth]/route";
import { getUserPlan } from "@/lib/planUtils";
import fs from 'fs/promises';
import path from 'path';

// ═══════════════════════════════════════════════════════════════
// REPORT GENERATOR API v4 — Uses Platform Adapters (same as Public Analyzer)
// This ensures reports ALWAYS contain real data — no more blank sheets.
// Flow: Adapter validates input → Adapter fetches live data → Build CSV/XLS → Serve
// ═══════════════════════════════════════════════════════════════

const PLATFORM_METRICS: Record<string, { followersLabel: string; followingLabel: string; postsLabel: string; viewsLabel: string }> = {
    youtube: { followersLabel: 'Subscribers', followingLabel: 'Subscriptions', postsLabel: 'Videos', viewsLabel: 'Total Views' },
    instagram: { followersLabel: 'Followers', followingLabel: 'Following', postsLabel: 'Posts', viewsLabel: 'Impressions' },
    tiktok: { followersLabel: 'Followers', followingLabel: 'Following', postsLabel: 'Videos', viewsLabel: 'Total Likes' },
    twitter: { followersLabel: 'Followers', followingLabel: 'Following', postsLabel: 'Tweets', viewsLabel: 'Impressions' },
    x: { followersLabel: 'Followers', followingLabel: 'Following', postsLabel: 'Posts', viewsLabel: 'Impressions' },
    facebook: { followersLabel: 'Followers', followingLabel: 'Friends', postsLabel: 'Posts', viewsLabel: 'Page Likes' },
};

function numFmt(n: number): string { return n ? n.toLocaleString('en-US') : '0'; }

function escCsv(s: string): string {
    if (!s) return '';
    if (s.includes(',') || s.includes('"') || s.includes('\n')) return `"${s.replace(/"/g, '""')}"`;
    return s;
}

// Build a proper CSV with table format
function buildCSV(report: any): string {
    const m = report.meta;
    const p = report.profile;
    const mt = report.metrics;
    const lines: string[] = [];

    lines.push('VikDash Marketing - Analytics Report');
    lines.push('');
    lines.push('Report Information');
    lines.push(`Field,Value`);
    lines.push(`Title,${escCsv(m.title)}`);
    lines.push(`Platform,${escCsv(m.platform)}`);
    lines.push(`Handle,@${escCsv(m.handle)}`);
    lines.push(`Date Range,${m.dateFrom} to ${m.dateTo}`);
    lines.push(`Generated At,${escCsv(m.generatedAt)}`);
    lines.push(`Source,${escCsv(m.source)}`);
    lines.push('');

    lines.push('Profile Information');
    lines.push(`Field,Value`);
    lines.push(`Display Name,${escCsv(p.displayName)}`);
    lines.push(`Bio,${escCsv(p.bio)}`);
    lines.push(`Verified,${p.verified ? 'Yes' : 'No'}`);
    lines.push(`Profile URL,${escCsv(p.profileUrl)}`);
    lines.push('');

    lines.push('Key Metrics');
    lines.push('Metric,Value');
    lines.push(`${mt.followersLabel},${numFmt(mt.followers)}`);
    lines.push(`${mt.followingLabel},${numFmt(mt.following)}`);
    lines.push(`${mt.postsLabel},${numFmt(mt.totalPosts)}`);
    lines.push(`${mt.viewsLabel},${numFmt(mt.totalViews)}`);
    lines.push(`Avg Likes per Post,${numFmt(mt.avgLikes)}`);
    lines.push(`Avg Comments per Post,${numFmt(mt.avgComments)}`);
    lines.push(`Engagement Rate,${mt.engagementRate}%`);
    lines.push(`Upload Frequency,${mt.uploadFrequency}`);
    lines.push(`Grade,${mt.grade}`);
    lines.push(`Rank,${mt.rank}`);
    lines.push('');

    // Recent posts table
    if (report.recentPosts && report.recentPosts.length > 0) {
        lines.push('Recent Posts');
        lines.push('Title,Views,Likes,Comments,Published');
        for (const post of report.recentPosts) {
            lines.push(`${escCsv(post.title)},${numFmt(post.views)},${numFmt(post.likes)},${numFmt(post.comments)},${post.published_at || ''}`);
        }
    }

    return '\uFEFF' + lines.join('\r\n'); // BOM for Excel Unicode support
}

// Build a proper XLS (HTML table that Excel opens natively with .xls extension)
function buildXLS(report: any): string {
    const m = report.meta;
    const p = report.profile;
    const mt = report.metrics;

    function esc(s: string) { return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

    let recentPostsHtml = '';
    if (report.recentPosts && report.recentPosts.length > 0) {
        recentPostsHtml = `
<tr><td colspan="2">&nbsp;</td></tr>
<tr><td class="section" colspan="2">📝 Recent Posts</td></tr>
<tr><th>Title</th><th>Views</th></tr>
${report.recentPosts.map((post: any) => `<tr><td class="label">${esc(post.title)}</td><td class="value">${numFmt(post.views)}</td></tr>`).join('\n')}`;
    }

    return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Report</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
<style>
body{font-family:Calibri,Arial,sans-serif}
table{border-collapse:collapse;width:100%}
td,th{border:1px solid #ccc;padding:8px 12px;font-size:11pt}
th{background:#2d2d2d;color:white;font-weight:bold;text-align:left}
.section{background:#1a1a2e;color:#ff4444;font-weight:bold;font-size:13pt;padding:10px 12px}
.header{background:#0a0a1a;color:#00e676;font-size:16pt;font-weight:bold;text-align:center;padding:14px}
.label{background:#f5f5f5;font-weight:600;color:#333;width:220px}
.value{font-weight:bold;color:#1a1a1a}
.grade{color:#ff8800;font-weight:bold;font-size:16pt}
.highlight{color:#00aa00;font-weight:bold}
</style>
</head>
<body>
<table>
<tr><td class="header" colspan="2">VikDash Marketing — ${esc(m.title)}</td></tr>
<tr><td colspan="2">&nbsp;</td></tr>

<tr><td class="section" colspan="2">📋 Report Information</td></tr>
<tr><th>Field</th><th>Value</th></tr>
<tr><td class="label">Platform</td><td class="value">${esc(m.platform)}</td></tr>
<tr><td class="label">Handle</td><td>@${esc(m.handle)}</td></tr>
<tr><td class="label">Date Range</td><td>${m.dateFrom} to ${m.dateTo}</td></tr>
<tr><td class="label">Generated</td><td>${m.generatedAt}</td></tr>
<tr><td class="label">Source</td><td>${m.source}</td></tr>
<tr><td colspan="2">&nbsp;</td></tr>

<tr><td class="section" colspan="2">👤 Profile</td></tr>
<tr><th>Field</th><th>Value</th></tr>
<tr><td class="label">Display Name</td><td class="value">${esc(p.displayName)}</td></tr>
<tr><td class="label">Bio</td><td>${esc(p.bio)}</td></tr>
<tr><td class="label">Verified</td><td>${p.verified ? '✅ Yes' : 'No'}</td></tr>
<tr><td class="label">Profile URL</td><td>${esc(p.profileUrl)}</td></tr>
<tr><td colspan="2">&nbsp;</td></tr>

<tr><td class="section" colspan="2">📊 Key Metrics</td></tr>
<tr><th>Metric</th><th>Value</th></tr>
<tr><td class="label">${mt.followersLabel}</td><td class="highlight">${numFmt(mt.followers)}</td></tr>
<tr><td class="label">${mt.followingLabel}</td><td class="value">${numFmt(mt.following)}</td></tr>
<tr><td class="label">${mt.postsLabel}</td><td class="value">${numFmt(mt.totalPosts)}</td></tr>
<tr><td class="label">${mt.viewsLabel}</td><td class="value">${numFmt(mt.totalViews)}</td></tr>
<tr><td class="label">Avg Likes per Post</td><td class="value">${numFmt(mt.avgLikes)}</td></tr>
<tr><td class="label">Avg Comments per Post</td><td class="value">${numFmt(mt.avgComments)}</td></tr>
<tr><td class="label">Engagement Rate</td><td class="highlight">${mt.engagementRate}%</td></tr>
<tr><td class="label">Upload Frequency</td><td class="value">${mt.uploadFrequency}</td></tr>
<tr><td class="label">Grade</td><td class="grade">${mt.grade}</td></tr>
<tr><td class="label">Rank</td><td class="highlight">${mt.rank}</td></tr>
${recentPostsHtml}
</table>
</body></html>`;
}

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const userPlan = getUserPlan(session?.user?.email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
        if (userPlan === 'free') {
            return NextResponse.json({ error: "Upgrade to Basic, Pro, or Enterprise to access Reports" }, { status: 403 });
        }

        const body = await req.json();
        const { platform, handle, dateFrom, dateTo, reportTitle, format, userId } = body;

        if (!platform || !handle) {
            return NextResponse.json({ error: 'Platform and handle are required' }, { status: 400 });
        }

        const fmt = (format || 'csv').toLowerCase();
        if (fmt !== 'csv' && fmt !== 'xls') {
            return NextResponse.json({ error: 'Format must be csv or xls' }, { status: 400 });
        }

        // ══════════════════════════════════════════════════════════
        // STEP 1: Get the Platform Adapter (SAME as Public Analyzer)
        // This is the proven, working data-fetching system.
        // ══════════════════════════════════════════════════════════
        const adapter = getAdapter(platform);
        if (!adapter) {
            return NextResponse.json({ error: `Unsupported platform: ${platform}` }, { status: 400 });
        }

        // ══════════════════════════════════════════════════════════
        // STEP 2: Validate & normalize input (handles URLs, @, spaces)
        // The adapter's validateInput() cleans everything automatically.
        // ══════════════════════════════════════════════════════════
        const cleanHandle = adapter.validateInput(handle);
        if (!cleanHandle) {
            return NextResponse.json({ error: `Invalid username or URL format: "${handle}"` }, { status: 400 });
        }

        console.log(`[REPORT v4] Platform: ${platform} | Input: "${handle}" → Cleaned: "${cleanHandle}"`);

        // ══════════════════════════════════════════════════════════
        // STEP 3: Fetch LIVE data using the Adapter (SAME as Public Analyzer)
        // This uses the exact same code path that shows data on the web UI.
        // ══════════════════════════════════════════════════════════
        let profileData: ProfileData;
        try {
            profileData = await adapter.fetchProfile(cleanHandle);
        } catch (err: any) {
            console.error(`[REPORT v4] ❌ Adapter fetch failed for ${platform}/@${cleanHandle}:`, err.message);
            return NextResponse.json({
                success: false,
                error: `Could not fetch data for @${cleanHandle} on ${platform}. ${err.message}`
            }, { status: 400 });
        }

        // ══════════════════════════════════════════════════════════
        // STEP 4: SAFETY NET — Never generate blank reports
        // If the adapter returned 0 followers, refuse to create the file.
        // ══════════════════════════════════════════════════════════
        if (!profileData || profileData.followers === 0) {
            console.error(`[REPORT v4] ⛔ BLOCKED: Refusing blank report for ${platform}/@${cleanHandle}`);
            return NextResponse.json({
                success: false,
                error: `No data found for @${cleanHandle} on ${platform}. The account may not exist, be private, or the platform is blocking access.`,
            }, { status: 400 });
        }

        // ══════════════════════════════════════════════════════════
        // STEP 5: Calculate metrics using the Adapter
        // ══════════════════════════════════════════════════════════
        const metrics = adapter.calculateMetrics(profileData);
        const labels = PLATFORM_METRICS[platform.toLowerCase()] || PLATFORM_METRICS.youtube;
        const now = new Date();

        const report = {
            meta: {
                title: reportTitle || `${platform} Report — @${cleanHandle}`,
                platform, handle: cleanHandle,
                dateFrom: dateFrom || now.toISOString().split('T')[0],
                dateTo: dateTo || now.toISOString().split('T')[0],
                generatedAt: now.toISOString(),
                source: 'VikDash Public Analyzer',
            },
            profile: {
                displayName: profileData.display_name || cleanHandle,
                handle: profileData.username || cleanHandle,
                avatarUrl: profileData.avatar_url || '',
                bio: profileData.bio || '',
                verified: profileData.verified || false,
                profileUrl: profileData.profile_url || `https://${platform}.com/${cleanHandle}`,
            },
            metrics: {
                followers: profileData.followers,
                followersLabel: labels.followersLabel,
                following: profileData.following || 0,
                followingLabel: labels.followingLabel,
                totalPosts: profileData.total_posts || 0,
                postsLabel: labels.postsLabel,
                totalViews: profileData.total_views || 0,
                viewsLabel: labels.viewsLabel,
                avgLikes: metrics.avg_likes || 0,
                avgComments: metrics.avg_comments || 0,
                engagementRate: metrics.engagement_rate ? metrics.engagement_rate.toFixed(2) : '0',
                uploadFrequency: profileData.upload_frequency > 0 ? `Every ${profileData.upload_frequency.toFixed(1)} days` : 'N/A',
                grade: metrics.estimated_grade || calculateGrade(profileData.followers, metrics.engagement_rate),
                rank: metrics.estimated_rank ? `#${metrics.estimated_rank.toLocaleString()}` : estimateRank(profileData.followers).toString(),
            },
            recentPosts: profileData.recent_posts || [],
            rawStats: profileData.raw_json || {},
        };

        // ══════════════════════════════════════════════════════════
        // STEP 6: Build the file on server
        // ══════════════════════════════════════════════════════════
        const fileId = `rpt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
        const baseDir = isProd ? require('os').tmpdir() : process.cwd();
        const reportsDir = path.join(baseDir, isProd ? 'generated-reports' : 'data/generated-reports');
        await fs.mkdir(reportsDir, { recursive: true });

        const safeName = (reportTitle || `${platform}_${cleanHandle}_report`)
            .replace(/[^a-z0-9_\-]/gi, '_')
            .replace(/_+/g, '_')
            .replace(/^_|_$/g, '')
            .toLowerCase();

        let fileContent: string;
        let ext: string;
        let mimeType: string;

        if (fmt === 'xls') {
            fileContent = buildXLS(report);
            ext = '.xls';
            mimeType = 'application/vnd.ms-excel';
        } else {
            fileContent = buildCSV(report);
            ext = '.csv';
            mimeType = 'text/csv; charset=utf-8';
        }

        const filename = `${safeName}${ext}`;
        const filePath = path.join(reportsDir, `${fileId}${ext}`);
        await fs.writeFile(filePath, fileContent, 'utf-8');

        // Save metadata for download route
        const metaPath = path.join(reportsDir, `${fileId}.meta.json`);
        await fs.writeFile(metaPath, JSON.stringify({
            fileId, filename, ext, mimeType,
            platform, handle: cleanHandle, userId: userId || 'guest',
            generatedAt: now.toISOString(),
            report,
        }));

        // Save user activity log
        const activityDir = path.join(baseDir, isProd ? 'user-activity' : 'data/user-activity');
        await fs.mkdir(activityDir, { recursive: true });
        const userActivityFile = path.join(activityDir, `${(userId || 'guest').replace(/[^a-z0-9@._-]/gi, '_')}.json`);

        let activities: any[] = [];
        try {
            const existing = await fs.readFile(userActivityFile, 'utf-8');
            activities = JSON.parse(existing);
        } catch { }

        activities.push({
            action: 'report_generated',
            fileId, platform, handle: cleanHandle,
            format: fmt,
            dateFrom: report.meta.dateFrom, dateTo: report.meta.dateTo,
            metrics: { followers: profileData.followers, grade: report.metrics.grade },
            timestamp: now.toISOString(),
        });
        await fs.writeFile(userActivityFile, JSON.stringify(activities, null, 2));

        console.log(`[REPORT v4] ✅ Generated ${filename} for ${platform}/@${cleanHandle} → ${profileData.followers.toLocaleString()} followers, grade: ${report.metrics.grade}`);

        return NextResponse.json({
            success: true,
            fileId,
            filename,
            downloadUrl: `/api/reports/download-report/${fileId}`,
            report,
        });

    } catch (error: any) {
        console.error('[REPORT v4 ERROR]', error);
        return NextResponse.json({ error: error.message || 'Failed to generate report' }, { status: 500 });
    }
}
