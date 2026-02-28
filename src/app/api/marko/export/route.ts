import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';

// ═══════════════════════════════════════════════════════════════
// MARKO AI — File Export API v5 — Professional Report Generator
// Structured PPT (weekly analytics format) & Excel/CSV workbooks
// ═══════════════════════════════════════════════════════════════

// In-memory file store (auto-expires after 5 minutes)
const fileStore = new Map<string, { data: Uint8Array; fileName: string; mimeType: string; createdAt: number }>();

setInterval(() => {
    const now = Date.now();
    for (const [id, file] of fileStore.entries()) {
        if (now - file.createdAt > 5 * 60 * 1000) fileStore.delete(id);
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

        // Parse structured data from AI response
        const parsedData = parseMarkdownContent(content);

        let fileData: Uint8Array;
        let fileName: string;
        let mimeType: string;
        const safeTitle = title.replace(/[^a-zA-Z0-9\s\-_]/g, '').replace(/\s+/g, '_').slice(0, 50);
        const dateStr = new Date().toISOString().slice(0, 10);

        if (format === 'csv') {
            const csvContent = generateProfessionalCSV(parsedData, title);
            const encoder = new TextEncoder();
            const BOM = new Uint8Array([0xEF, 0xBB, 0xBF]);
            const csvBytes = encoder.encode(csvContent);
            fileData = new Uint8Array(BOM.length + csvBytes.length);
            fileData.set(BOM, 0);
            fileData.set(csvBytes, BOM.length);
            fileName = `${safeTitle}_${dateStr}.csv`;
            mimeType = 'text/csv; charset=utf-8';
        } else if (format === 'pptx' || format === 'ppt') {
            fileData = await generateProfessionalPPTX(parsedData, title);
            fileName = `${safeTitle}_${dateStr}.pptx`;
            mimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
        } else {
            return NextResponse.json({ error: 'Unsupported format. Use csv or pptx.' }, { status: 400 });
        }

        const downloadId = generateId();
        fileStore.set(downloadId, { data: fileData, fileName, mimeType, createdAt: Date.now() });

        const origin = new URL(request.url).origin;
        return NextResponse.json({
            success: true,
            downloadUrl: `${origin}/api/marko/export?id=${downloadId}`,
            downloadId, fileName,
            fileSize: fileData.length,
        });

    } catch (err: any) {
        console.error('[Marko Export Error]', err);
        return NextResponse.json({ error: 'Export failed', message: err.message }, { status: 500 });
    }
}

// ═══════════════════════════════════════════════════════════════
// GET: Serve the generated file
// ═══════════════════════════════════════════════════════════════
export async function GET(request: Request) {
    const url = new URL(request.url);
    const downloadId = url.searchParams.get('id');
    if (!downloadId) return NextResponse.json({ error: 'Missing download ID' }, { status: 400 });

    const file = fileStore.get(downloadId);
    if (!file) return NextResponse.json({ error: 'File expired or not found. Please regenerate.' }, { status: 404 });

    return new NextResponse(file.data as any, {
        headers: {
            'Content-Type': file.mimeType,
            'Content-Disposition': `attachment; filename="${file.fileName}"`,
            'Content-Length': file.data.length.toString(),
            'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
    });
}

// ═══════════════════════════════════════════════════════════════
// DATA PARSER — Extract structured data from AI markdown
// ═══════════════════════════════════════════════════════════════
interface ParsedSection {
    title: string;
    type: 'summary' | 'platform' | 'highlights' | 'recommendations' | 'general';
    platform?: string;
    tables: string[][];
    bullets: string[];
    keyMetrics: { label: string; value: string }[];
}

interface ParsedData {
    sections: ParsedSection[];
    allTables: string[][];
    allBullets: string[];
    rawContent: string;
    platforms: string[];
    dateRange: string;
}

function parseMarkdownContent(content: string): ParsedData {
    const lines = content.split('\n');
    const sections: ParsedSection[] = [];
    let currentSection: ParsedSection = { title: 'Overview', type: 'general', tables: [], bullets: [], keyMetrics: [] };
    const allTables: string[][] = [];
    const allBullets: string[] = [];
    const platforms: string[] = [];

    // Detect platforms mentioned
    const platformMap: Record<string, string> = {
        youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook',
        twitter: 'Twitter / X', tiktok: 'TikTok', 'google ads': 'Google Ads',
    };
    const lowerContent = content.toLowerCase();
    for (const [key, name] of Object.entries(platformMap)) {
        if (lowerContent.includes(key)) platforms.push(name);
    }

    // Detect date range
    let dateRange = 'Last 30 Days';
    const dateMatch = content.match(/(?:last|past)\s+(\d+)\s+(?:days?|weeks?|months?)/i);
    if (dateMatch) dateRange = `Last ${dateMatch[1]} ${dateMatch[2] || 'Days'}`;

    for (const line of lines) {
        const trimmed = line.trim();

        // Section headers
        if (trimmed.startsWith('### ') || trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
            if (currentSection.title || currentSection.bullets.length > 0 || currentSection.tables.length > 0) {
                sections.push(currentSection);
            }
            const sectionTitle = trimmed.replace(/^#+\s*/, '').replace(/\*\*/g, '').replace(/[🎯📊💰📈⚡🔥🏆💡🎬📱]/g, '').trim();

            // Detect section type
            let type: ParsedSection['type'] = 'general';
            let platform: string | undefined;
            const lower = sectionTitle.toLowerCase();
            if (lower.includes('summary') || lower.includes('overview') || lower.includes('executive')) type = 'summary';
            else if (lower.includes('highlight') || lower.includes('top perform') || lower.includes('best')) type = 'highlights';
            else if (lower.includes('recommend') || lower.includes('takeaway') || lower.includes('conclusion') || lower.includes('next step') || lower.includes('strategic')) type = 'recommendations';
            else {
                for (const [key, name] of Object.entries(platformMap)) {
                    if (lower.includes(key)) { type = 'platform'; platform = name; break; }
                }
            }

            currentSection = { title: sectionTitle, type, platform, tables: [], bullets: [], keyMetrics: [] };
        }
        // Table rows
        else if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            const cells = trimmed.split('|').filter(c => c.trim());
            if (!cells.every(c => /^[\s\-:]+$/.test(c))) {
                const cleanCells = cells.map(c => c.trim().replace(/\*\*/g, ''));
                currentSection.tables.push(cleanCells);
                allTables.push(cleanCells);
            }
        }
        // Bullet points
        else if (trimmed.match(/^[\d]+\.\s+/) || trimmed.match(/^[\-*•]\s+/)) {
            const text = trimmed.replace(/^[\d]+\.\s+/, '').replace(/^[\-*•]\s+/, '').replace(/\*\*/g, '').trim();
            if (text && text.length > 2) {
                currentSection.bullets.push(text);
                allBullets.push(text);

                // Extract key metrics from bullets like "Followers: 2.2M"
                const kvMatch = text.match(/^(.+?):\s*(.+)$/);
                if (kvMatch) {
                    currentSection.keyMetrics.push({ label: kvMatch[1].trim(), value: kvMatch[2].trim() });
                }
            }
        }
        // Inline key-value (bold key: value)
        else if (trimmed.match(/^\*\*.+?\*\*:\s*.+/)) {
            const kvMatch = trimmed.match(/^\*\*(.+?)\*\*:\s*(.+)/);
            if (kvMatch) {
                currentSection.keyMetrics.push({ label: kvMatch[1], value: kvMatch[2] });
            }
        }
    }

    if (currentSection.title || currentSection.bullets.length > 0 || currentSection.tables.length > 0) {
        sections.push(currentSection);
    }

    return { sections, allTables, allBullets, rawContent: content, platforms, dateRange };
}

// ═══════════════════════════════════════════════════════════════
// PROFESSIONAL CSV GENERATOR
// Multi-sheet structure: Dashboard → Platform sheets → Highlights
// ═══════════════════════════════════════════════════════════════
function generateProfessionalCSV(data: ParsedData, title: string): string {
    const rows: string[] = [];
    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    // ── DASHBOARD SECTION ──
    rows.push('═══════════════════════════════════════════════════════');
    rows.push(`"REPORT: ${title}"`);
    rows.push(`"Generated: ${dateStr}"`);
    rows.push(`"Period: ${data.dateRange}"`);
    rows.push(`"Platforms: ${data.platforms.join(', ') || 'All'}"`);
    rows.push('═══════════════════════════════════════════════════════');
    rows.push('');

    // ── SUMMARY TABLE ──
    const summarySection = data.sections.find(s => s.type === 'summary');
    if (summarySection) {
        rows.push('"EXECUTIVE SUMMARY"');
        rows.push('');
        if (summarySection.tables.length > 0) {
            for (const row of summarySection.tables) {
                rows.push(row.map(c => `"${c.replace(/"/g, '""')}"`).join(','));
            }
        }
        if (summarySection.keyMetrics.length > 0) {
            rows.push('"Metric","Value"');
            for (const m of summarySection.keyMetrics) {
                rows.push(`"${m.label.replace(/"/g, '""')}","${m.value.replace(/"/g, '""')}"`);
            }
        }
        if (summarySection.bullets.length > 0 && summarySection.keyMetrics.length === 0) {
            rows.push('"Key Insight"');
            for (const b of summarySection.bullets) {
                rows.push(`"${b.replace(/"/g, '""')}"`);
            }
        }
        rows.push('');
    }

    // ── PLATFORM SECTIONS ──
    const platformSections = data.sections.filter(s => s.type === 'platform');
    for (const section of platformSections) {
        rows.push('───────────────────────────────────────────────────');
        rows.push(`"${(section.platform || section.title).toUpperCase()} ANALYTICS"`);
        rows.push('───────────────────────────────────────────────────');

        if (section.tables.length > 0) {
            for (const row of section.tables) {
                rows.push(row.map(c => `"${c.replace(/"/g, '""')}"`).join(','));
            }
        }
        if (section.keyMetrics.length > 0) {
            rows.push('"Metric","Value"');
            for (const m of section.keyMetrics) {
                rows.push(`"${m.label.replace(/"/g, '""')}","${m.value.replace(/"/g, '""')}"`);
            }
        }
        if (section.bullets.length > 0) {
            rows.push('');
            rows.push(`"${section.platform || section.title} Insights"`);
            for (const b of section.bullets) {
                rows.push(`"• ${b.replace(/"/g, '""')}"`);
            }
        }
        rows.push('');
    }

    // ── ALL REMAINING TABLES ──
    const generalSections = data.sections.filter(s => s.type === 'general' && s.tables.length > 0);
    for (const section of generalSections) {
        if (section.tables.length > 0) {
            rows.push('───────────────────────────────────────────────────');
            rows.push(`"${section.title}"`);
            for (const row of section.tables) {
                rows.push(row.map(c => `"${c.replace(/"/g, '""')}"`).join(','));
            }
            rows.push('');
        }
    }

    // ── HIGHLIGHTS SECTION ──
    const highlightSection = data.sections.find(s => s.type === 'highlights');
    if (highlightSection) {
        rows.push('───────────────────────────────────────────────────');
        rows.push('"HIGHLIGHTS & TOP PERFORMERS"');
        if (highlightSection.tables.length > 0) {
            for (const row of highlightSection.tables) {
                rows.push(row.map(c => `"${c.replace(/"/g, '""')}"`).join(','));
            }
        }
        for (const b of highlightSection.bullets) {
            rows.push(`"⭐ ${b.replace(/"/g, '""')}"`);
        }
        rows.push('');
    }

    // ── RECOMMENDATIONS ──
    const recSection = data.sections.find(s => s.type === 'recommendations');
    if (recSection) {
        rows.push('───────────────────────────────────────────────────');
        rows.push('"STRATEGIC RECOMMENDATIONS"');
        for (let i = 0; i < recSection.bullets.length; i++) {
            rows.push(`"${i + 1}. ${recSection.bullets[i].replace(/"/g, '""')}"`);
        }
        rows.push('');
    }

    // ── NOTES ──
    rows.push('═══════════════════════════════════════════════════════');
    rows.push('"NOTES & DEFINITIONS"');
    rows.push('"All data is fetched in real-time from connected platforms via VikDash"');
    rows.push('"Engagement Rate = (Likes + Comments) / Followers × 100"');
    rows.push('"Grade = VikDash proprietary rating based on engagement, growth, and consistency"');
    rows.push(`"Report generated by Marko AI on ${dateStr}"`);
    rows.push('"© WeDash Marketing — Confidential"');

    // If somehow empty, fall back to raw extraction
    if (rows.length < 10) {
        return fallbackCSVExtraction(data.rawContent);
    }

    return rows.join('\r\n');
}

function fallbackCSVExtraction(content: string): string {
    const rows: string[] = ['Metric,Value'];
    const lines = content.split('\n');
    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            const cells = trimmed.split('|').filter(c => c.trim());
            if (!cells.every(c => /^[\s\-:]+$/.test(c))) {
                rows.push(cells.map(c => `"${c.trim().replace(/\*\*/g, '').replace(/"/g, '""')}"`).join(','));
            }
        } else {
            const bulletMatch = trimmed.match(/^[\s*\-•]+\s*\**(.+?)\**:\s*\**(.+?)\**\s*$/);
            if (bulletMatch) {
                rows.push(`"${bulletMatch[1].replace(/"/g, '""').trim()}","${bulletMatch[2].replace(/"/g, '""').trim()}"`);
            }
        }
    }
    return rows.join('\r\n');
}

// ═══════════════════════════════════════════════════════════════
// PROFESSIONAL PPTX GENERATOR
// Structure: Title → Executive Summary → Platform Sections →
//            Highlights → Recommendations → Thank You
// ═══════════════════════════════════════════════════════════════
async function generateProfessionalPPTX(data: ParsedData, title: string): Promise<Uint8Array> {
    const PptxGenJS = (await import('pptxgenjs')).default;
    const pptx = new PptxGenJS();

    let userName = 'User';
    try {
        const session = await auth();
        if (session?.user?.name) userName = session.user.name;
    } catch { }

    pptx.author = `${userName} via Marko AI`;
    pptx.company = 'WeDash Marketing';
    pptx.subject = title;
    pptx.title = title;
    pptx.layout = 'LAYOUT_WIDE';

    // ── DESIGN TOKENS ──
    const DARK_BG = '0C0C1D';
    const DARK_CARD = '141428';
    const DARK_CARD_ALT = '1A1A2E';
    const RED = 'FF0000';
    const ORANGE = 'FF6B35';
    const WHITE = 'FFFFFF';
    const GRAY = '888888';
    const LIGHT_GRAY = 'CCCCCC';
    const GREEN = '00E676';
    const BLUE = '448AFF';
    const YELLOW = 'FFD600';
    const CYAN = '00BCD4';

    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    // Helper: Add standard footer to any slide
    function addFooter(slide: any, slideNum: number, totalSlides: number) {
        slide.addShape(pptx.ShapeType.rect, {
            x: 0, y: 7.0, w: 13.33, h: 0.5,
            fill: { type: 'solid', color: '0A0A16' },
        });
        slide.addText('WeDash Marketing  •  Marko AI Intelligence  •  Confidential', {
            x: 0.5, y: 7.0, w: 8.0, h: 0.5, fontSize: 8, color: '444444', valign: 'middle',
        });
        slide.addText(`${slideNum} / ${totalSlides}  •  ${dateStr}`, {
            x: 9.0, y: 7.0, w: 4.0, h: 0.5, fontSize: 8, color: '444444', align: 'right', valign: 'middle',
        });
    }

    // Helper: Add accent bar & header
    function addHeader(slide: any, slideTitle: string, subtitle?: string) {
        slide.addShape(pptx.ShapeType.rect, {
            x: 0, y: 0, w: 13.33, h: 0.05, fill: { type: 'solid', color: RED },
        });
        slide.addShape(pptx.ShapeType.rect, {
            x: 0.5, y: 0.45, w: 0.08, h: 0.5, fill: { type: 'solid', color: RED },
        });
        slide.addText(slideTitle, {
            x: 0.8, y: 0.35, w: 11.0, h: 0.7, fontSize: 24, bold: true, color: ORANGE,
        });
        if (subtitle) {
            slide.addText(subtitle, {
                x: 0.8, y: 1.0, w: 11.0, h: 0.35, fontSize: 11, color: GRAY, italic: true,
            });
        }
    }

    // Helper: Add a professional table
    function addTable(slide: any, tableData: string[][], startY: number, maxRows?: number) {
        const rows = maxRows ? tableData.slice(0, maxRows) : tableData;
        if (rows.length === 0) return startY;

        const tableRows: any[][] = rows.map((row, ri) =>
            row.map(cell => ({
                text: cell,
                options: {
                    fontSize: ri === 0 ? 11 : 10,
                    bold: ri === 0,
                    color: ri === 0 ? WHITE : LIGHT_GRAY,
                    fill: { color: ri === 0 ? RED : (ri % 2 === 0 ? DARK_CARD_ALT : DARK_CARD) },
                    border: { pt: 0.5, color: '2A2A3E' },
                    margin: [5, 8, 5, 8],
                    valign: 'middle' as const,
                },
            }))
        );

        const colCount = rows[0].length;
        slide.addTable(tableRows, {
            x: 0.5, y: startY, w: 12.33,
            colW: new Array(colCount).fill(12.33 / colCount),
            border: { pt: 0.5, color: '2A2A3E' },
            autoPage: false,
            rowH: 0.38,
        });

        return startY + rows.length * 0.38 + 0.2;
    }

    // Helper: Add bullets
    function addBullets(slide: any, bullets: string[], startY: number, maxBullets?: number) {
        const items = maxBullets ? bullets.slice(0, maxBullets) : bullets;
        if (items.length === 0) return startY;

        const bulletTexts = items.map(b => ({
            text: b,
            options: {
                fontSize: 12, color: LIGHT_GRAY,
                bullet: { type: 'bullet' as const, code: '25B8', color: ORANGE },
                paraSpaceAfter: 8, lineSpacing: 20,
            },
        }));
        slide.addText(bulletTexts, {
            x: 0.5, y: startY, w: 12.33, h: Math.min(5.5, items.length * 0.45), valign: 'top',
        });

        return startY + items.length * 0.4;
    }

    // Helper: Add KPI cards row
    function addKPICards(slide: any, metrics: { label: string; value: string }[], startY: number) {
        const cardWidth = Math.min(2.8, (12.33 - 0.3 * (metrics.length - 1)) / metrics.length);
        const colors = [RED, BLUE, GREEN, ORANGE, CYAN, YELLOW];

        for (let i = 0; i < Math.min(metrics.length, 5); i++) {
            const x = 0.5 + i * (cardWidth + 0.3);
            const accentColor = colors[i % colors.length];

            // Card background
            slide.addShape(pptx.ShapeType.rect, {
                x, y: startY, w: cardWidth, h: 1.3,
                fill: { type: 'solid', color: DARK_CARD },
                rectRadius: 0.1,
                shadow: { type: 'outer', blur: 6, offset: 2, color: '000000', opacity: 0.3 },
            });
            // Accent top line
            slide.addShape(pptx.ShapeType.rect, {
                x: x + 0.05, y: startY, w: cardWidth - 0.1, h: 0.04,
                fill: { type: 'solid', color: accentColor },
            });
            // Value
            slide.addText(metrics[i].value, {
                x, y: startY + 0.15, w: cardWidth, h: 0.65,
                fontSize: 22, bold: true, color: WHITE, align: 'center', valign: 'middle',
            });
            // Label
            slide.addText(metrics[i].label, {
                x, y: startY + 0.8, w: cardWidth, h: 0.4,
                fontSize: 9, color: GRAY, align: 'center', valign: 'top',
            });
        }

        return startY + 1.6;
    }

    // ════════════════════════════════════════════
    // BUILD SLIDES
    // ════════════════════════════════════════════

    // Count total slides first
    const slideBlueprints: string[] = ['title'];
    const summarySection = data.sections.find(s => s.type === 'summary');
    if (summarySection) slideBlueprints.push('summary');

    const platformSections = data.sections.filter(s => s.type === 'platform');
    for (const ps of platformSections) {
        slideBlueprints.push('platform-' + (ps.platform || ps.title));
    }

    // General sections with tables
    const generalWithData = data.sections.filter(s => s.type === 'general' && (s.tables.length > 0 || s.keyMetrics.length > 0));
    for (const gs of generalWithData) {
        slideBlueprints.push('data-' + gs.title);
    }

    const highlightSection = data.sections.find(s => s.type === 'highlights');
    if (highlightSection) slideBlueprints.push('highlights');

    const recSection = data.sections.find(s => s.type === 'recommendations');
    if (recSection) slideBlueprints.push('recommendations');

    slideBlueprints.push('closing');
    const totalSlides = slideBlueprints.length;

    // ── SLIDE 1: TITLE ──
    const titleSlide = pptx.addSlide();
    titleSlide.background = { color: DARK_BG };
    titleSlide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.06, fill: { type: 'solid', color: RED } });

    // Logo
    titleSlide.addShape(pptx.ShapeType.ellipse, {
        x: 5.65, y: 1.0, w: 1.4, h: 1.4,
        fill: { type: 'solid', color: RED },
        shadow: { type: 'outer', blur: 20, offset: 6, color: RED, opacity: 0.3 },
    });
    titleSlide.addText('M', {
        x: 5.65, y: 1.0, w: 1.4, h: 1.4,
        fontSize: 48, bold: true, color: WHITE, align: 'center', valign: 'middle',
    });

    titleSlide.addText(title, {
        x: 1.0, y: 2.7, w: 11.33, h: 1.0,
        fontSize: 32, bold: true, color: WHITE, align: 'center',
    });
    titleSlide.addText(`Reporting Period: ${data.dateRange}`, {
        x: 1.0, y: 3.6, w: 11.33, h: 0.4,
        fontSize: 14, color: ORANGE, align: 'center',
    });
    titleSlide.addText(`Prepared by Marko AI for ${userName}  •  ${dateStr}`, {
        x: 1.0, y: 4.1, w: 11.33, h: 0.4,
        fontSize: 12, color: GRAY, align: 'center',
    });
    if (data.platforms.length > 0) {
        titleSlide.addText(`Platforms Analyzed: ${data.platforms.join('  •  ')}`, {
            x: 1.0, y: 4.6, w: 11.33, h: 0.4,
            fontSize: 11, color: GRAY, align: 'center',
        });
    }
    addFooter(titleSlide, 1, totalSlides);

    let slideNum = 2;

    // ── SLIDE 2: EXECUTIVE SUMMARY ──
    if (summarySection) {
        const sumSlide = pptx.addSlide();
        sumSlide.background = { color: DARK_BG };
        addHeader(sumSlide, '📊 Executive Summary', `Key metrics and performance overview — ${data.dateRange}`);

        let y = 1.5;
        if (summarySection.keyMetrics.length > 0) {
            y = addKPICards(sumSlide, summarySection.keyMetrics.slice(0, 5), y);
        }
        if (summarySection.tables.length > 0) {
            y = addTable(sumSlide, summarySection.tables, y, 8);
        }
        if (summarySection.bullets.length > 0) {
            addBullets(sumSlide, summarySection.bullets, y, 6);
        }
        addFooter(sumSlide, slideNum++, totalSlides);
    }

    // ── PLATFORM SLIDES ──
    for (const section of platformSections) {
        const platSlide = pptx.addSlide();
        platSlide.background = { color: DARK_BG };
        const platformTitle = section.platform || section.title;
        addHeader(platSlide, `${platformTitle} Performance`, `Detailed analytics and metrics`);

        let y = 1.5;

        // KPI cards if available
        if (section.keyMetrics.length >= 3) {
            y = addKPICards(platSlide, section.keyMetrics.slice(0, 5), y);
        }

        // Table
        if (section.tables.length > 0) {
            y = addTable(platSlide, section.tables, y, 12);
        }

        // Insights bullets
        if (section.bullets.length > 0) {
            addBullets(platSlide, section.bullets, y, 5);
        }

        addFooter(platSlide, slideNum++, totalSlides);
    }

    // ── GENERAL DATA SLIDES ──
    for (const section of generalWithData) {
        const dataSlide = pptx.addSlide();
        dataSlide.background = { color: DARK_BG };
        addHeader(dataSlide, section.title);

        let y = 1.5;
        if (section.keyMetrics.length >= 3) {
            y = addKPICards(dataSlide, section.keyMetrics.slice(0, 5), y);
        }
        if (section.tables.length > 0) {
            y = addTable(dataSlide, section.tables, y, 12);
        }
        if (section.bullets.length > 0) {
            addBullets(dataSlide, section.bullets, y, 6);
        }
        addFooter(dataSlide, slideNum++, totalSlides);
    }

    // ── HIGHLIGHTS SLIDE ──
    if (highlightSection) {
        const hiSlide = pptx.addSlide();
        hiSlide.background = { color: DARK_BG };
        addHeader(hiSlide, '🏆 Highlights & Top Performers', 'Best performing content and metrics');

        let y = 1.5;
        if (highlightSection.tables.length > 0) {
            y = addTable(hiSlide, highlightSection.tables, y, 8);
        }
        if (highlightSection.bullets.length > 0) {
            addBullets(hiSlide, highlightSection.bullets, y, 8);
        }
        addFooter(hiSlide, slideNum++, totalSlides);
    }

    // ── RECOMMENDATIONS SLIDE ──
    if (recSection) {
        const recSlide = pptx.addSlide();
        recSlide.background = { color: DARK_BG };
        addHeader(recSlide, '💡 Strategic Recommendations', 'Actionable insights based on data analysis');

        // Numbered recommendations with cards
        const recs = recSection.bullets.slice(0, 6);
        const recColors = [RED, BLUE, GREEN, ORANGE, CYAN, YELLOW];
        for (let i = 0; i < recs.length; i++) {
            const y = 1.5 + i * 0.85;
            // Number badge
            recSlide.addShape(pptx.ShapeType.ellipse, {
                x: 0.5, y: y + 0.05, w: 0.45, h: 0.45,
                fill: { type: 'solid', color: recColors[i % recColors.length] },
            });
            recSlide.addText(`${i + 1}`, {
                x: 0.5, y: y + 0.05, w: 0.45, h: 0.45,
                fontSize: 14, bold: true, color: WHITE, align: 'center', valign: 'middle',
            });
            // Recommendation text
            recSlide.addText(recs[i], {
                x: 1.15, y: y, w: 11.68, h: 0.65,
                fontSize: 12, color: LIGHT_GRAY, valign: 'middle',
            });
            // Divider line
            if (i < recs.length - 1) {
                recSlide.addShape(pptx.ShapeType.rect, {
                    x: 1.15, y: y + 0.7, w: 11.68, h: 0.01,
                    fill: { type: 'solid', color: '2A2A3E' },
                });
            }
        }
        addFooter(recSlide, slideNum++, totalSlides);
    }

    // ── If no structured slides were created, make content slides from raw data ──
    if (slideNum <= 2) {
        // Fallback: create slides from raw content
        const rawLines = data.rawContent.split('\n').filter(l => l.trim());
        const chunkSize = 10;
        for (let i = 0; i < rawLines.length; i += chunkSize) {
            const chunk = rawLines.slice(i, i + chunkSize);
            const slide = pptx.addSlide();
            slide.background = { color: DARK_BG };
            addHeader(slide, i === 0 ? 'Analysis Report' : `Analysis (continued)`);

            const bullets = chunk.map(l => l.replace(/[#*\-•]/g, '').trim()).filter(l => l.length > 2);
            addBullets(slide, bullets, 1.5, 8);
            addFooter(slide, slideNum++, totalSlides);
        }
    }

    // ── CLOSING SLIDE ──
    const closingSlide = pptx.addSlide();
    closingSlide.background = { color: DARK_BG };
    closingSlide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.06, fill: { type: 'solid', color: RED } });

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
    closingSlide.addText(dateStr, {
        x: 1.0, y: 4.5, w: 11.33, h: 0.4,
        fontSize: 12, color: GRAY, align: 'center',
    });

    // Security notice
    closingSlide.addShape(pptx.ShapeType.rect, {
        x: 3.0, y: 5.3, w: 7.33, h: 1.0,
        fill: { type: 'solid', color: DARK_CARD }, rectRadius: 0.15,
    });
    closingSlide.addText([
        { text: '🔒 Data Security Notice\n', options: { fontSize: 10, bold: true, color: YELLOW } },
        { text: 'This report contains confidential analytics data. Unauthorized distribution is prohibited.\n', options: { fontSize: 9, color: LIGHT_GRAY } },
        { text: `Report ID: RPT-${Date.now().toString(36).toUpperCase()}`, options: { fontSize: 8, color: GRAY } },
    ], { x: 3.2, y: 5.4, w: 6.93, h: 0.85, valign: 'middle' });

    addFooter(closingSlide, totalSlides, totalSlides);

    const pptxBuffer = await pptx.write({ outputType: 'nodebuffer' }) as Buffer;
    return new Uint8Array(pptxBuffer);
}
