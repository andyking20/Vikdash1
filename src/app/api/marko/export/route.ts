import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';

// ═══════════════════════════════════════════════════════════════
// MARKO AI — File Export API v4
// Now fetches REAL data from connected accounts + Public Analyzer
// Two-step download: POST creates file → GET serves file
// This ensures files are NEVER blank.
// ═══════════════════════════════════════════════════════════════

// In-memory file store (auto-expires after 5 minutes)
const fileStore = new Map<string, { data: Uint8Array; fileName: string; mimeType: string; createdAt: number }>();

// Cleanup expired files every 60 seconds
setInterval(() => {
    const now = Date.now();
    for (const [id, file] of fileStore.entries()) {
        if (now - file.createdAt > 5 * 60 * 1000) {
            fileStore.delete(id);
        }
    }
}, 60000);

function generateId(): string {
    return 'dl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
}

// ═══════════════════════════════════════════════════════════════
// POST: Generate file and return download URL
// ═══════════════════════════════════════════════════════════════
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { content, format = 'csv', title = 'Marko Report' } = body;

        if (!content) {
            return NextResponse.json({ error: 'No content provided' }, { status: 400 });
        }

        // ── Step 1: Try to extract structured data from the AI response ──
        let csvContent = generateCSVContent(content);
        const csvLines = csvContent.split('\n').filter(l => l.trim());

        // ── Step 2: If CSV is basically empty, fetch live data from APIs ──
        if (csvLines.length <= 2) {
            try {
                const origin = new URL(request.url).origin;
                const cookieHeader = request.headers.get('cookie') || '';
                const liveData = await fetchLiveReportData(origin, cookieHeader);
                if (liveData) {
                    csvContent = liveData.csv;
                }
            } catch (e) {
                console.error('[Marko Export] Failed to fetch live data fallback:', e);
            }
        }

        let fileData: Uint8Array;
        let fileName: string;
        let mimeType: string;
        const safeTitle = title.replace(/[^a-zA-Z0-9\s\-_]/g, '').replace(/\s+/g, '_').slice(0, 50);
        const dateStr = new Date().toISOString().slice(0, 10);

        if (format === 'csv') {
            const encoder = new TextEncoder();
            const BOM = new Uint8Array([0xEF, 0xBB, 0xBF]); // UTF-8 BOM
            const csvBytes = encoder.encode(csvContent);
            fileData = new Uint8Array(BOM.length + csvBytes.length);
            fileData.set(BOM, 0);
            fileData.set(csvBytes, BOM.length);
            fileName = `${safeTitle}_${dateStr}.csv`;
            mimeType = 'text/csv; charset=utf-8';
        } else if (format === 'pptx' || format === 'ppt') {
            // For PPTX, also try enriching with live data if content is sparse
            let enrichedContent = content;
            const contentLines = content.split('\n').filter((l: string) => l.trim());
            if (contentLines.length < 10) {
                try {
                    const origin = new URL(request.url).origin;
                    const cookieHeader = request.headers.get('cookie') || '';
                    const liveData = await fetchLiveReportData(origin, cookieHeader);
                    if (liveData) {
                        enrichedContent = liveData.markdown;
                    }
                } catch (e) {
                    console.error('[Marko Export] Failed to fetch live data for PPTX:', e);
                }
            }
            fileData = await generatePPTXContent(enrichedContent, title);
            fileName = `${safeTitle}_${dateStr}.pptx`;
            mimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
        } else {
            return NextResponse.json({ error: 'Unsupported format. Use csv or pptx.' }, { status: 400 });
        }

        // Store the file
        const downloadId = generateId();
        fileStore.set(downloadId, {
            data: fileData,
            fileName,
            mimeType,
            createdAt: Date.now(),
        });

        // Return download URL
        const origin = new URL(request.url).origin;
        return NextResponse.json({
            success: true,
            downloadUrl: `${origin}/api/marko/export?id=${downloadId}`,
            downloadId,
            fileName,
            fileSize: fileData.length,
        });

    } catch (err: any) {
        console.error('[Marko Export Error]', err);
        return NextResponse.json({ error: 'Export failed', message: err.message }, { status: 500 });
    }
}

// ═══════════════════════════════════════════════════════════════
// GET: Serve the generated file with proper headers
// Browser will download with correct filename and extension
// ═══════════════════════════════════════════════════════════════
export async function GET(request: Request) {
    try {
        const url = new URL(request.url);
        const downloadId = url.searchParams.get('id');

        if (!downloadId) {
            return NextResponse.json({ error: 'Missing download ID' }, { status: 400 });
        }

        const file = fileStore.get(downloadId);
        if (!file) {
            return NextResponse.json({ error: 'File not found or expired. Please regenerate.' }, { status: 404 });
        }

        // Delete the file after serving (one-time download)
        fileStore.delete(downloadId);

        // Return the file with proper headers for browser download
        return new NextResponse(Buffer.from(file.data), {
            status: 200,
            headers: {
                'Content-Type': file.mimeType,
                'Content-Disposition': `attachment; filename="${file.fileName}"`,
                'Content-Length': String(file.data.length),
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0',
            },
        });
    } catch (err: any) {
        console.error('[Marko Download Error]', err);
        return NextResponse.json({ error: 'Download failed' }, { status: 500 });
    }
}

// ═══════════════════════════════════════════════════════════════
// Fetch live data from connected accounts (same system as reports page)
// This ensures exports are NEVER blank
// ═══════════════════════════════════════════════════════════════
async function fetchLiveReportData(origin: string, cookieHeader: string): Promise<{ csv: string; markdown: string } | null> {
    try {
        const res = await fetch(`${origin}/api/integrations/live`, {
            headers: { 'Cookie': cookieHeader },
            signal: AbortSignal.timeout(12000),
        });

        if (!res.ok) return null;
        const data = await res.json();

        const csvRows: string[] = [];
        const mdLines: string[] = [];
        const now = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

        csvRows.push('VikDash Marketing - Analytics Report');
        csvRows.push(`Generated,${now}`);
        csvRows.push('');

        mdLines.push(`## VikDash Analytics Report`);
        mdLines.push(`**Generated:** ${now}`);
        mdLines.push('');

        // ── YouTube ──
        if (data.google?.youtube && !data.google.youtube.error) {
            const yt = data.google.youtube;
            csvRows.push('YouTube Analytics');
            csvRows.push('Metric,Value');
            csvRows.push(`Channel Name,${yt.channelName || 'N/A'}`);
            csvRows.push(`Subscribers,${numFmt(yt.subscribers)}`);
            csvRows.push(`Total Views,${numFmt(yt.views)}`);
            csvRows.push(`Total Videos,${yt.videos || 0}`);
            csvRows.push(`Country,${yt.country || 'N/A'}`);
            csvRows.push(`Channel Created,${yt.publishedAt ? new Date(yt.publishedAt).toLocaleDateString() : 'N/A'}`);

            mdLines.push('### 📺 YouTube Analytics');
            mdLines.push('| Metric | Value |');
            mdLines.push('|---|---|');
            mdLines.push(`| Channel Name | **${yt.channelName}** |`);
            mdLines.push(`| Subscribers | **${numFmt(yt.subscribers)}** |`);
            mdLines.push(`| Total Views | **${numFmt(yt.views)}** |`);
            mdLines.push(`| Total Videos | **${yt.videos}** |`);
            mdLines.push(`| Country | ${yt.country || 'N/A'} |`);
            mdLines.push('');

            if (yt.recentVideos?.length > 0) {
                csvRows.push('');
                csvRows.push('Recent Videos');
                csvRows.push('Title,Views,Likes,Comments');
                mdLines.push('### Recent Videos');
                mdLines.push('| Title | Views | Likes | Comments |');
                mdLines.push('|---|---|---|---|');
                for (const v of yt.recentVideos.slice(0, 10)) {
                    const safeTitle = (v.title || '').replace(/,/g, ' ').replace(/"/g, "'");
                    csvRows.push(`"${safeTitle}",${numFmt(v.views)},${numFmt(v.likes)},${numFmt(v.comments)}`);
                    mdLines.push(`| ${v.title} | ${numFmt(v.views)} | ${numFmt(v.likes)} | ${numFmt(v.comments)} |`);
                }
                mdLines.push('');
            }
            csvRows.push('');
        }

        // ── Google Ads ──
        if (data.google?.googleAds && !data.google.googleAds.error && data.google.googleAds.accounts?.length > 0) {
            csvRows.push('Google Ads');
            csvRows.push('Account,Impressions,Clicks,Spend,CTR,Conversions');
            mdLines.push('### 📢 Google Ads');
            mdLines.push('| Account | Impressions | Clicks | Spend | CTR | Conversions |');
            mdLines.push('|---|---|---|---|---|---|');

            for (const acc of data.google.googleAds.accounts) {
                const m = acc.metrics || {};
                csvRows.push(`"${acc.name || acc.customerId}",${numFmt(m.impressions)},${numFmt(m.clicks)},$${m.cost || 0},${m.ctr || 'N/A'},${m.conversions || 0}`);
                mdLines.push(`| ${acc.name || acc.customerId} | ${numFmt(m.impressions)} | ${numFmt(m.clicks)} | $${m.cost || 0} | ${m.ctr || 'N/A'} | ${m.conversions || 0} |`);
            }
            csvRows.push('');
            mdLines.push('');
        }

        // ── Google Analytics ──
        if (data.google?.analytics && !data.google.analytics.error && data.google.analytics.report) {
            const ga = data.google.analytics.report;
            csvRows.push('Google Analytics (GA4)');
            csvRows.push('Metric,Value');
            csvRows.push(`Active Users (28d),${numFmt(ga.activeUsers)}`);
            csvRows.push(`Sessions,${numFmt(ga.sessions)}`);
            csvRows.push(`Page Views,${numFmt(ga.pageViews)}`);
            csvRows.push(`Bounce Rate,${ga.bounceRate || 'N/A'}`);
            csvRows.push(`Avg Session Duration,${ga.avgSessionDuration || 'N/A'}`);
            csvRows.push('');

            mdLines.push('### 📈 Google Analytics (GA4)');
            mdLines.push('| Metric | Value |');
            mdLines.push('|---|---|');
            mdLines.push(`| Active Users (28d) | **${numFmt(ga.activeUsers)}** |`);
            mdLines.push(`| Sessions | **${numFmt(ga.sessions)}** |`);
            mdLines.push(`| Page Views | **${numFmt(ga.pageViews)}** |`);
            mdLines.push(`| Bounce Rate | ${ga.bounceRate || 'N/A'} |`);
            mdLines.push(`| Avg Session Duration | ${ga.avgSessionDuration || 'N/A'} |`);
            mdLines.push('');
        }

        // ── Facebook ──
        if (data.meta?.pages?.pages?.length > 0) {
            csvRows.push('Facebook Pages');
            csvRows.push('Page Name,Category,Fans/Likes,Followers');
            mdLines.push('### 👥 Facebook Pages');
            mdLines.push('| Page Name | Category | Fans/Likes | Followers |');
            mdLines.push('|---|---|---|---|');

            for (const page of data.meta.pages.pages) {
                csvRows.push(`"${page.name}","${page.category || 'N/A'}",${numFmt(page.fans)},${numFmt(page.followers)}`);
                mdLines.push(`| ${page.name} | ${page.category || 'N/A'} | ${numFmt(page.fans)} | ${numFmt(page.followers)} |`);
            }
            csvRows.push('');
            mdLines.push('');
        }

        // ── Instagram ──
        if (data.meta?.instagram?.accounts?.length > 0) {
            csvRows.push('Instagram Accounts');
            csvRows.push('Username,Name,Followers,Following,Total Posts');
            mdLines.push('### 📸 Instagram');
            mdLines.push('| Username | Name | Followers | Following | Posts |');
            mdLines.push('|---|---|---|---|---|');

            for (const ig of data.meta.instagram.accounts) {
                csvRows.push(`@${ig.username},"${ig.name || ''}",${numFmt(ig.followers)},${numFmt(ig.following)},${ig.totalPosts || 0}`);
                mdLines.push(`| @${ig.username} | ${ig.name || ''} | ${numFmt(ig.followers)} | ${numFmt(ig.following)} | ${ig.totalPosts || 0} |`);
            }
            csvRows.push('');
            mdLines.push('');
        }

        // ── Copyright footer ──
        csvRows.push('');
        csvRows.push(`"© ${new Date().getFullYear()} WeDash Marketing. Data powered by VikDash Intelligence Engine."`);
        csvRows.push(`"Generated by Marko AI. All data is fetched in real-time from connected platforms."`);
        csvRows.push(`"Report ID: RPT-${Date.now().toString(36).toUpperCase()}"`);

        mdLines.push('---');
        mdLines.push(`*© ${new Date().getFullYear()} WeDash Marketing — Powered by VikDash Intelligence Engine*`);
        mdLines.push(`*Report ID: RPT-${Date.now().toString(36).toUpperCase()}*`);

        if (csvRows.length <= 5) return null; // No actual data found

        return {
            csv: csvRows.join('\r\n'),
            markdown: mdLines.join('\n'),
        };
    } catch (e) {
        console.error('[Marko Export] Live data fetch error:', e);
        return null;
    }
}

function numFmt(n: string | number): string {
    const num = typeof n === 'string' ? parseInt(n) : n;
    if (isNaN(num)) return String(n || '0');
    return num.toLocaleString('en-US');
}

// ═══════════════════════════════════════════════════════════════
// Generate CSV content from markdown text
// ═══════════════════════════════════════════════════════════════
function generateCSVContent(content: string): string {
    const lines = content.split('\n');
    const csvRows: string[] = [];

    // Extract ALL table data from markdown
    let inTable = false;
    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            const cells = trimmed.split('|').filter(c => c.trim());
            // Skip separator rows (|---|---|)
            if (cells.every(c => /^[\s\-:]+$/.test(c))) continue;
            const cleanCells = cells.map(c => {
                let val = c.trim().replace(/\*\*/g, '').replace(/\*/g, '').replace(/`/g, '');
                if (val.includes(',') || val.includes('"') || val.includes('\n')) {
                    val = '"' + val.replace(/"/g, '""') + '"';
                }
                return val;
            });
            csvRows.push(cleanCells.join(','));
            inTable = true;
        } else if (inTable && trimmed === '') {
            inTable = false;
        }
    }

    // If no tables found, extract key-value pairs from bullets
    if (csvRows.length === 0) {
        csvRows.push('Metric,Value');
        for (const line of lines) {
            const bulletMatch = line.match(/^[\s*\-•]+\s*\**(.+?)\**:\s*\**(.+?)\**\s*$/);
            if (bulletMatch) {
                const key = bulletMatch[1].replace(/"/g, '""').trim();
                const val = bulletMatch[2].replace(/"/g, '""').trim();
                csvRows.push(`"${key}","${val}"`);
            }
        }
    }

    // If still empty, extract sections
    if (csvRows.length <= 1) {
        csvRows.length = 0;
        csvRows.push('Section,Content');
        const sections = content.split('\n\n').filter(s => s.trim());
        for (const section of sections.slice(0, 30)) {
            const firstLine = section.split('\n')[0].replace(/[#*]/g, '').trim();
            const restContent = section.split('\n').slice(1).join(' ').replace(/[*#]/g, '').trim();
            if (firstLine) {
                csvRows.push(`"${firstLine.replace(/"/g, '""')}","${restContent.slice(0, 500).replace(/"/g, '""')}"`);
            }
        }
    }

    return csvRows.join('\r\n');
}

// ═══════════════════════════════════════════════════════════════
// Generate REAL PPTX binary using pptxgenjs
// Professional quality with branding, data tables, insights
// ═══════════════════════════════════════════════════════════════
async function generatePPTXContent(content: string, title: string): Promise<Uint8Array> {
    const PptxGenJS = (await import('pptxgenjs')).default;
    const pptx = new PptxGenJS();

    // Get current user session for branding
    let userName = 'User';
    try {
        const session = await auth();
        if (session?.user?.name) userName = session.user.name;
    } catch { }

    pptx.author = `${userName} via Marko AI`;
    pptx.company = 'WeDash Marketing';
    pptx.subject = title;
    pptx.title = title;
    pptx.layout = 'LAYOUT_WIDE'; // 13.33x7.5 widescreen

    const DARK_BG = '0C0C1D';
    const DARK_CARD = '141428';
    const RED = 'FF0000';
    const ORANGE = 'FF6B35';
    const WHITE = 'FFFFFF';
    const GRAY = '888888';
    const LIGHT_GRAY = 'CCCCCC';
    const GREEN = '00E676';
    const BLUE = '448AFF';
    const YELLOW = 'FFD600';

    // ── TITLE SLIDE ──
    const titleSlide = pptx.addSlide();
    titleSlide.background = { color: DARK_BG };

    // Top accent bar
    titleSlide.addShape(pptx.ShapeType.rect, {
        x: 0, y: 0, w: 13.33, h: 0.06,
        fill: { type: 'solid', color: RED },
    });

    // Logo circle
    titleSlide.addShape(pptx.ShapeType.ellipse, {
        x: 5.65, y: 1.0, w: 1.4, h: 1.4,
        fill: { type: 'solid', color: RED },
        shadow: { type: 'outer', blur: 20, offset: 6, color: RED, opacity: 0.3 },
    });
    titleSlide.addText('M', {
        x: 5.65, y: 1.0, w: 1.4, h: 1.4,
        fontSize: 48, bold: true, color: WHITE, align: 'center', valign: 'middle',
    });

    // Title
    titleSlide.addText(title, {
        x: 1.0, y: 2.7, w: 11.33, h: 1.0,
        fontSize: 32, bold: true, color: WHITE, align: 'center',
    });

    // Subtitle
    titleSlide.addText(`Prepared by Marko AI for ${userName}`, {
        x: 1.0, y: 3.6, w: 11.33, h: 0.5,
        fontSize: 14, color: GRAY, align: 'center',
    });

    // Date + branding
    titleSlide.addText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), {
        x: 1.0, y: 4.1, w: 11.33, h: 0.4,
        fontSize: 12, color: GRAY, align: 'center',
    });

    // Bottom bar with copyright
    titleSlide.addShape(pptx.ShapeType.rect, {
        x: 0, y: 6.9, w: 13.33, h: 0.6,
        fill: { type: 'solid', color: '0A0A16' },
    });
    titleSlide.addText('© WeDash Marketing  •  Powered by VikDash Intelligence Engine  •  Confidential', {
        x: 1.0, y: 6.9, w: 11.33, h: 0.6,
        fontSize: 9, color: '555555', align: 'center', valign: 'middle',
    });

    // ── PARSE INTO SLIDES ──
    const lines = content.split('\n');
    const slideData: { title: string; bullets: string[]; table?: string[][] }[] = [];
    let currentSlide: { title: string; bullets: string[]; table?: string[][] } = { title: '', bullets: [] };

    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
            if (currentSlide.title || currentSlide.bullets.length > 0 || currentSlide.table) {
                slideData.push(currentSlide);
            }
            currentSlide = { title: trimmed.replace(/^#+\s*/, '').replace(/\*\*/g, ''), bullets: [] };
        } else if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            const cells = trimmed.split('|').filter(c => c.trim());
            if (!cells.every(c => /^[\s\-:]+$/.test(c))) {
                if (!currentSlide.table) currentSlide.table = [];
                currentSlide.table.push(cells.map(c => c.trim().replace(/\*\*/g, '')));
            }
        } else if (trimmed.match(/^[\d]+\.\s+/) || trimmed.match(/^[\-*•]\s+/)) {
            const text = trimmed.replace(/^[\d]+\.\s+/, '').replace(/^[\-*•]\s+/, '').replace(/\*\*/g, '').trim();
            if (text && text.length > 2) currentSlide.bullets.push(text);
        }
    }
    if (currentSlide.title || currentSlide.bullets.length > 0 || currentSlide.table) {
        slideData.push(currentSlide);
    }

    if (slideData.length === 0) {
        slideData.push({
            title: 'Analysis Report',
            bullets: content.split('\n')
                .filter(l => l.trim() && !l.startsWith('#'))
                .slice(0, 12)
                .map(l => l.replace(/[*#\-•]/g, '').trim()),
        });
    }

    // ── CONTENT SLIDES ──
    const totalSlides = slideData.length + 2; // +1 title, +1 closing
    for (let i = 0; i < slideData.length; i++) {
        const sd = slideData[i];
        const slide = pptx.addSlide();
        slide.background = { color: DARK_BG };

        // Top accent bar
        slide.addShape(pptx.ShapeType.rect, {
            x: 0, y: 0, w: 13.33, h: 0.05, fill: { type: 'solid', color: RED },
        });

        // Slide number
        slide.addText(`${i + 2} / ${totalSlides}`, {
            x: 11.0, y: 0.15, w: 2.0, h: 0.25,
            fontSize: 9, color: GRAY, align: 'right',
        });

        // Footer branding
        slide.addShape(pptx.ShapeType.rect, {
            x: 0, y: 7.0, w: 13.33, h: 0.5,
            fill: { type: 'solid', color: '0A0A16' },
        });
        slide.addText('WeDash Marketing  •  Marko AI Intelligence Engine  •  Confidential', {
            x: 0.5, y: 7.0, w: 8.0, h: 0.5, fontSize: 8, color: '444444', valign: 'middle',
        });
        slide.addText(`${new Date().toLocaleDateString()}`, {
            x: 9.0, y: 7.0, w: 4.0, h: 0.5, fontSize: 8, color: '444444', align: 'right', valign: 'middle',
        });

        // Slide title
        if (sd.title) {
            // Left accent line
            slide.addShape(pptx.ShapeType.rect, {
                x: 0.5, y: 0.45, w: 0.08, h: 0.5, fill: { type: 'solid', color: RED },
            });
            slide.addText(sd.title, {
                x: 0.8, y: 0.35, w: 10.0, h: 0.7,
                fontSize: 24, bold: true, color: ORANGE,
            });
        }

        // Table with professional styling
        if (sd.table && sd.table.length > 0) {
            const tableRows: any[][] = sd.table.map((row, ri) =>
                row.map(cell => ({
                    text: cell,
                    options: {
                        fontSize: ri === 0 ? 11 : 10,
                        bold: ri === 0,
                        color: ri === 0 ? WHITE : LIGHT_GRAY,
                        fill: { color: ri === 0 ? RED : (ri % 2 === 0 ? '1A1A2E' : DARK_CARD) },
                        border: { pt: 0.5, color: '2A2A3E' },
                        margin: [5, 8, 5, 8],
                        valign: 'middle' as const,
                    },
                }))
            );
            slide.addTable(tableRows, {
                x: 0.5, y: sd.title ? 1.3 : 0.5, w: 12.33,
                colW: new Array(sd.table[0].length).fill(12.33 / sd.table[0].length),
                border: { pt: 0.5, color: '2A2A3E' },
                autoPage: false,
                rowH: 0.35,
            });
        }

        // Bullets with icons
        if (sd.bullets.length > 0) {
            const bulletY = sd.table
                ? (sd.title ? 1.3 + sd.table.length * 0.38 + 0.3 : 0.5 + sd.table.length * 0.38 + 0.3)
                : (sd.title ? 1.3 : 0.5);
            const bulletTexts = sd.bullets.slice(0, 10).map(b => ({
                text: b,
                options: {
                    fontSize: 12, color: LIGHT_GRAY,
                    bullet: { type: 'bullet' as const, code: '25B8', color: ORANGE },
                    paraSpaceAfter: 8,
                    lineSpacing: 20,
                },
            }));
            slide.addText(bulletTexts, {
                x: 0.5, y: bulletY, w: 12.33, h: 6.5 - bulletY, valign: 'top',
            });
        }
    }

    // ── CLOSING SLIDE ──
    const closingSlide = pptx.addSlide();
    closingSlide.background = { color: DARK_BG };

    closingSlide.addShape(pptx.ShapeType.rect, {
        x: 0, y: 0, w: 13.33, h: 0.06, fill: { type: 'solid', color: RED },
    });

    closingSlide.addShape(pptx.ShapeType.ellipse, {
        x: 5.65, y: 1.5, w: 1.4, h: 1.4,
        fill: { type: 'solid', color: RED },
        shadow: { type: 'outer', blur: 16, offset: 4, color: RED, opacity: 0.25 },
    });
    closingSlide.addText('M', {
        x: 5.65, y: 1.5, w: 1.4, h: 1.4,
        fontSize: 48, bold: true, color: WHITE, align: 'center', valign: 'middle',
    });

    closingSlide.addText('Thank You', {
        x: 1.0, y: 3.2, w: 11.33, h: 0.8,
        fontSize: 36, bold: true, color: WHITE, align: 'center',
    });

    closingSlide.addText(`Report prepared by Marko AI for ${userName}`, {
        x: 1.0, y: 4.0, w: 11.33, h: 0.5,
        fontSize: 14, color: GRAY, align: 'center',
    });

    closingSlide.addText(`${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, {
        x: 1.0, y: 4.5, w: 11.33, h: 0.4,
        fontSize: 12, color: GRAY, align: 'center',
    });

    // Copyright & security notice
    closingSlide.addShape(pptx.ShapeType.rect, {
        x: 3.0, y: 5.3, w: 7.33, h: 1.0,
        fill: { type: 'solid', color: DARK_CARD },
        rectRadius: 0.15,
    });
    closingSlide.addText([
        { text: '🔒 Data Security Notice\n', options: { fontSize: 10, bold: true, color: YELLOW } },
        { text: 'This report contains confidential analytics data. Unauthorized distribution is prohibited.\n', options: { fontSize: 9, color: LIGHT_GRAY } },
        { text: `Report ID: RPT-${Date.now().toString(36).toUpperCase()}`, options: { fontSize: 8, color: GRAY } },
    ], {
        x: 3.2, y: 5.4, w: 6.93, h: 0.85, valign: 'middle',
    });

    closingSlide.addShape(pptx.ShapeType.rect, {
        x: 0, y: 6.9, w: 13.33, h: 0.6,
        fill: { type: 'solid', color: '0A0A16' },
    });
    closingSlide.addText('© WeDash Marketing  •  Powered by VikDash Intelligence Engine  •  All Rights Reserved', {
        x: 1.0, y: 6.9, w: 11.33, h: 0.6,
        fontSize: 9, color: '555555', align: 'center', valign: 'middle',
    });

    // Generate binary
    const pptxBuffer = await pptx.write({ outputType: 'nodebuffer' }) as Buffer;
    return new Uint8Array(pptxBuffer);
}
