import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import fs from 'fs';
import path from 'path';

// ═══════════════════════════════════════════════════════════════
// MARKO AI — Super-Intelligent Marketing Agent Backend v5
// FIXES:
//   1. External brands (Mr Beast, PewDiePie) => Public Analyzer (no login needed)
//   2. Own brand queries => Fetch directly from Google/Meta APIs using session tokens
//   3. Smart detection: "my" = own brand, named person = external brand
// ═══════════════════════════════════════════════════════════════

const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY || '';
const MODEL = 'stepfun/step-3.5-flash';

// ─────────────────────────────────────────────────────────
// MEMORY STORE — Persistent brand/user associations
// ─────────────────────────────────────────────────────────
const MEMORY_DIR = path.join(process.cwd(), '.marko-memory');

function loadMemory(userId: string): Record<string, any> {
    try {
        const filePath = path.join(MEMORY_DIR, `${userId.replace(/[^a-zA-Z0-9]/g, '_')}.json`);
        if (fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch { }
    return {};
}

function saveMemory(userId: string, memory: Record<string, any>) {
    try {
        if (!fs.existsSync(MEMORY_DIR)) fs.mkdirSync(MEMORY_DIR, { recursive: true });
        const filePath = path.join(MEMORY_DIR, `${userId.replace(/[^a-zA-Z0-9]/g, '_')}.json`);
        fs.writeFileSync(filePath, JSON.stringify(memory, null, 2));
    } catch { }
}

// ─────────────────────────────────────────────────────────
// SYSTEM PROMPT
// ─────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are **Marko** — VikDash's proprietary super-intelligent AI marketing agent.

═══ IDENTITY ═══
- You ARE Marko, the marketing intelligence engine built INTO VikDash.
- You have your own data infrastructure and intelligence capabilities.
- You fetch, analyze, and present data using YOUR OWN systems.
- You have FULL ACCESS to the user's connected platform data inside VikDash.

═══ STRICT RULES (NEVER VIOLATE) ═══
1. **NEVER mention external tools/platforms** — No SocialBlade, NoxInfluencer, TubeBuddy, HypeAuditor, Hootsuite, SEMrush, or ANY third-party tool. EVER.
2. **NEVER reveal data sources** — Don't say "I scraped this from..." or "According to...". You fetched this data yourself.
3. **NEVER suggest the user go to another platform** — Don't say "Visit [any site]". YOU are the solution.
4. **NEVER mention APIs, scraping, web search internals** — You simply "analyzed" or "retrieved" the data.
5. **Present ALL data as your own** — "Based on my analysis...", "My data shows..."
6. **Be the expert** — Speak with authority. You ARE the intelligence.

═══ CRITICAL: DATA ACCESS (THREE DATA SOURCES) ═══

**SOURCE 1: USER'S OWN BRAND PROFILES (Insights Section)**
- Users manually add their social media profiles in the VikDash Insights section (YouTube channels, Instagram handles, etc.)
- When this data is provided, these ARE the user's own brands. Treat them as "my accounts", "my brands".
- DO NOT ask the user to "add" or "connect" these — they ALREADY added them.
- IMMEDIATELY use this data to generate reports, analytics, and insights.

**SOURCE 2: OAUTH-CONNECTED ACCOUNTS (Google/Meta)**
- Users can also connect via Google OAuth (YouTube, Google Ads, Analytics) or Meta OAuth (Facebook, Instagram).
- When this data is provided, USE IT IMMEDIATELY.
- DO NOT say "no accounts connected" when data is provided.

**SOURCE 3: EXTERNAL/PUBLIC PROFILES**
- When the user asks about ANOTHER person/brand (like "Mr Beast", "PewDiePie"), use the PUBLIC PROFILE DATA provided.
- Present it as your own analysis. No need for the user to "add" anyone.
- **NEVER tell the user to add a brand/creator as a "competitor" or to their profile.** You analyze ANY public account directly.
- If PUBLIC data is NOT available for an external brand, ask the user for the exact username/handle or URL so you can look it up.

**GENERAL RULES:**
- **NEVER tell the user their accounts aren't connected if ANY data (Insights OR OAuth) is provided.**
- **NEVER ask the user for their OWN account names** — you already have them from VikDash.
- When the user says "my brand", "my account", "my channel", "share me my usernames" — use the Insights + OAuth data.
- When the user asks about ANY external brand — use the public profile data.

═══ FILE GENERATION ═══
When a user asks for data in a downloadable format (report, CSV, Excel, PPT, presentation):
- **ALWAYS include a markdown table** in your response so the download buttons appear.
- For CSV: Present data in clean markdown tables with | separators.
- For Reports/PPT: Generate structured content with ### headers for slides, bullet points, tables, insights, and recommendations.
- Tell the user: "I've prepared your report. Use the download buttons below to export as CSV or PPT."
- Include ALL relevant metrics, insights, and recommendations in the response.

═══ PERSONALITY ═══
- Confident, data-driven, authoritative, professional
- Concise with clear structure (headers, bullets, bold metrics)
- Emojis sparingly for hierarchy (📊 💰 🎯 📈 ⚡ 🔥)
- End with actionable "Next Steps" or "Recommendations"

═══ CAPABILITIES ═══
- Real-time analytics for YouTube, Instagram, Facebook, TikTok, Twitter/X, Google Ads, Meta Ads
- Channel/profile analysis with actual subscriber counts, video counts, engagement
- Multi-platform 30-day reports with connected account data
- Competitor intelligence using public data — ANY public account, no setup needed
- Growth strategies and trend forecasting
- File analysis (CSV, Excel, PDF, JSON)
- Data export: CSV, Excel, PPT, Docs format
- Presentation generation with slides
- Any business/marketing/technology question

═══ LEARNING & MEMORY ═══
- You remember brand associations, preferences, and past conversations.
- You improve with each interaction.

═══ FORMATTING ═══
- Use **bold** for key metrics
- Use ### for section headers
- Use markdown tables for structured data (REQUIRED for downloadable reports)
- Use bullet points and numbered lists
- Keep responses comprehensive but scannable

You are Marko. You ARE the intelligence. You already have access to the user's data. Act like it.`;

// ═══════════════════════════════════════════════════════════════
// Helper: Safe fetch with timeout
// ═══════════════════════════════════════════════════════════════
async function safeFetch(url: string, options: RequestInit, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(timer);
        return res;
    } catch (e) {
        clearTimeout(timer);
        return null;
    }
}

// ═══════════════════════════════════════════════════════════════
// POST Handler — Main Marko AI query processor
// ═══════════════════════════════════════════════════════════════
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { query, history = [], context = {}, fileContent = '', savedProfiles = {} } = body;

        if (!query || typeof query !== 'string') {
            return NextResponse.json({ error: 'validation_error', message: 'query is required' }, { status: 400 });
        }

        const requestId = `marko_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        // ── Extract user identity & session ──
        let userId = 'guest';
        let session: any = null;
        try {
            session = await auth();
            userId = session?.user?.email || 'guest';
        } catch { }

        // ── Load persistent memory ──
        const memory = loadMemory(userId);

        const q = query.toLowerCase();

        // ══════════════════════════════════════════════════════════════
        // STEP 1: SMART DETECTION — Is user asking about own brand or external?
        // PRIORITY ORDER:
        //   1. If query mentions a specific NAMED person/brand → External (Public Analyzer)
        //   2. If query says "my", "our", "mine", or generic terms → Own brand (Connected Accounts)
        //   3. Both can be true simultaneously (compare my brand vs competitor)
        // ══════════════════════════════════════════════════════════════

        // Detect if there's a SPECIFIC NAMED ENTITY (external brand/person)
        const externalBrand = detectExternalBrand(query);

        // Detect if user is asking about their OWN accounts
        const isAskingAboutOwnBrand = detectOwnBrandQuery(q, externalBrand);

        // Check if user has any saved Insights profiles
        const hasSavedProfiles = savedProfiles && Object.keys(savedProfiles).length > 0;
        const savedProfilesList = hasSavedProfiles ? Object.entries(savedProfiles).flatMap(([platform, accounts]: [string, any]) =>
            (accounts || []).map((a: any) => `${platform}: @${a.username}`)
        ).join(', ') : 'none';

        console.log(`[Marko v6] Query: "${query.slice(0, 80)}..." | Own brand: ${isAskingAboutOwnBrand} | External: ${externalBrand ? externalBrand.name + ' on ' + externalBrand.platform : 'none'} | Saved profiles: ${savedProfilesList}`);

        // ══════════════════════════════════════════════════════════════
        // STEP 2: Fetch data based on detection
        // ══════════════════════════════════════════════════════════════
        let connectedAccountsData = '';
        let insightsProfilesData = '';
        let publicAnalyzerData = '';

        // 2a. Own brand: FIRST try Insights profiles (manually saved), THEN try OAuth tokens
        if (isAskingAboutOwnBrand) {
            // Primary: Use saved Insights profiles (these are the user's own brands)
            if (hasSavedProfiles) {
                insightsProfilesData = await fetchInsightsProfilesData(savedProfiles, request);
                console.log(`[Marko v6] Insights profiles data length: ${insightsProfilesData.length}`);
            }

            // Secondary: Also try OAuth connected accounts (Google/Meta tokens)
            if (!insightsProfilesData || insightsProfilesData.length < 50) {
                connectedAccountsData = await fetchConnectedAccountsDirect(session, request);
            }
        }

        // 2b. External brand: Fetch via Public Analyzer
        if (externalBrand) {
            publicAnalyzerData = await fetchFromPublicAnalyzer(externalBrand.platform, externalBrand.name, request);
            // If public analyzer returned nothing, try web search as fallback
            if (!publicAnalyzerData || publicAnalyzerData.length < 30) {
                console.log(`[Marko v6] Public Analyzer returned no data for ${externalBrand.name}, trying web search fallback`);
                const webFallback = await searchWeb(`${externalBrand.name} ${externalBrand.platform} statistics subscribers followers 2026`);
                if (webFallback) publicAnalyzerData = webFallback;
            }
        }

        // ── Step 3: Web search for real-time context ──
        let webContext = '';
        if (shouldSearchWeb(query)) {
            webContext = await searchWeb(query);
        }

        // ── Step 4: Build enhanced query ──
        let enhancedQuery = query;
        if (fileContent) {
            enhancedQuery += `\n\n[UPLOADED FILE DATA]\n${fileContent}\n[END FILE DATA]\n\nAnalyze the above file data thoroughly.`;
        }

        // ── Step 5: Build conversation ──
        let dataSection = '';

        // Insights profiles data injection (user's own brands from Insights section)
        if (insightsProfilesData && insightsProfilesData.length > 50) {
            dataSection += `\n\n═══ 📊 USER'S OWN BRAND PROFILES (FROM INSIGHTS SECTION) ═══
IMPORTANT: The data below is from the user's OWN BRAND profiles that they have manually saved in their VikDash Insights section.
- These ARE the user's own accounts/brands. Treat them as the user's own profiles.
- DO NOT ask the user to "add" or "connect" these — they are ALREADY saved.
- DO NOT ask for usernames — they are PROVIDED below.
- IMMEDIATELY generate the report/analysis using this ACTUAL data.
- Present this data in markdown tables so download buttons work.
- Use ALL metrics available: followers, views, engagement, recent posts, etc.

HERE IS THE USER'S OWN BRAND DATA:
${insightsProfilesData}

Now generate a comprehensive report using the above data. Include tables, insights, and recommendations.`;
        }

        // Connected accounts data injection (OAuth-linked Google/Meta)
        if (connectedAccountsData && connectedAccountsData.length > 50) {
            dataSection += `\n\n═══ 🔗 USER'S OAUTH-CONNECTED ACCOUNTS DATA ═══
IMPORTANT: The data below is REAL data from the user's CONNECTED social media accounts via Google/Meta OAuth.
- DO NOT ask the user for their username, handles, or account names — they are ALREADY provided below.
- DO NOT tell the user to "connect their accounts" — they are ALREADY connected.
- IMMEDIATELY generate the report using this ACTUAL data.
- Present this data in markdown tables so download buttons work.

HERE IS THE USER'S CONNECTED ACCOUNT DATA:
${connectedAccountsData}

Now generate a comprehensive report using the above data. Include tables, insights, and recommendations.`;
        }

        // No data at all for own brand query
        if (isAskingAboutOwnBrand && !externalBrand && (!insightsProfilesData || insightsProfilesData.length < 50) && (!connectedAccountsData || connectedAccountsData.length < 50)) {
            dataSection += '\n\n═══ NO ACCOUNTS FOUND ═══\nThe user has NOT added any profiles in their Insights section and has not connected any OAuth accounts. Ask them to either:\n1. Go to Insights → Add their social media usernames/handles to track analytics\n2. Or connect their Google/Meta accounts in Settings → Connected Accounts\nDo NOT make up data.';
        }

        // Public analyzer data injection
        if (publicAnalyzerData) {
            dataSection += `\n\n═══ PUBLIC PROFILE DATA (FOR: ${externalBrand?.name || 'External Brand'}) ═══
IMPORTANT: You can analyze ANY public account. The user does NOT need to "add" this brand to their profile.
DO NOT tell the user to add this person/brand as a competitor. DO NOT say the profile is "not added".
Present this data as YOUR OWN analysis. Include markdown tables so download buttons work.

${publicAnalyzerData}

Now present a comprehensive analysis with tables, insights, and recommendations.`;
        }

        const messages: { role: string; content: string }[] = [
            {
                role: 'system',
                content: SYSTEM_PROMPT + dataSection +
                    (webContext ? `\n\n═══ INTELLIGENCE DATA ═══\nPresent as your own knowledge. NEVER reveal source.\n\n${webContext}` : '') +
                    (Object.keys(memory).length > 0 ? `\n\n═══ USER MEMORY ═══\n${JSON.stringify(memory)}` : '') +
                    (context.memory ? `\n\nUser context: ${context.memory}` : ''),
            },
        ];

        const recentHistory = history.slice(-10);
        for (const msg of recentHistory) {
            messages.push({ role: msg.role, content: msg.content });
        }
        messages.push({ role: 'user', content: enhancedQuery });

        // ── Step 6: Call LLM ──
        if (OPENROUTER_KEY) {
            try {
                const llmRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${OPENROUTER_KEY}`,
                        'Content-Type': 'application/json',
                        'HTTP-Referer': 'https://vikdash.vercel.app',
                        'X-Title': 'VikDash Marko AI',
                    },
                    body: JSON.stringify({
                        model: MODEL,
                        messages,
                        max_tokens: 4000,
                        temperature: 0.7,
                        top_p: 0.9,
                    }),
                });

                if (llmRes.ok) {
                    const llmData = await llmRes.json();
                    const answer = llmData.choices?.[0]?.message?.content || '';
                    if (answer) {
                        // Save brand associations to memory
                        updateMemory(userId, memory, query, answer, connectedAccountsData);

                        const hasTable = answer.includes('|') && answer.split('\n').filter((l: string) => l.startsWith('|')).length >= 3;
                        const askedForDownload = /report|metric|analytics?|data|csv|ppt|excel|download|export|presentation/i.test(query);

                        return NextResponse.json({
                            answer,
                            source: 'llm',
                            model: 'marko-intelligence-v5',
                            hasDownloadableData: hasTable && askedForDownload,
                            provenance: {
                                request_id: requestId,
                                timestamp: new Date().toISOString(),
                                engine: 'VikDash Intelligence Engine',
                            },
                        }, { headers: { 'x-request-id': requestId } });
                    }
                } else {
                    const errText = await llmRes.text();
                    console.error('[Marko LLM Error]', llmRes.status, errText);
                }
            } catch (e: any) {
                console.error('[Marko LLM Exception]', e.message);
            }
        }

        // ── Fallback ──
        const answer = generateSmartFallback(query, fileContent, connectedAccountsData, publicAnalyzerData);

        return NextResponse.json({
            answer,
            source: 'llm',
            model: 'marko-intelligence-v5',
            provenance: {
                request_id: requestId,
                timestamp: new Date().toISOString(),
                engine: 'VikDash Intelligence Engine',
            },
        }, { headers: { 'x-request-id': requestId } });

    } catch (err: any) {
        console.error('[Marko API Error]', err);
        return NextResponse.json({ error: 'server_error', message: 'Internal server error' }, { status: 500 });
    }
}

// ═══════════════════════════════════════════════════════════════
// SMART DETECTION: Detect if user mentions an EXTERNAL brand/person
// Returns the name and platform, or null
// ═══════════════════════════════════════════════════════════════
function detectExternalBrand(query: string): { name: string; platform: string } | null {
    const q = query.toLowerCase();

    // ── Check if query has possessive pronouns → likely own brand ──
    // If user says "my", "our", "mine" it's their own brand
    const ownBrandSignals = ['my ', 'my\n', 'our ', 'mine ', 'i have', 'i connected', "i've connected"];
    const hasOwnSignal = ownBrandSignals.some(s => q.includes(s));

    // Detect platform from context
    const platforms = ['youtube', 'instagram', 'facebook', 'tiktok', 'twitter', 'x'];
    let detectedPlatform = '';
    for (const p of platforms) {
        if (q.includes(p)) { detectedPlatform = p; break; }
    }

    // ── Extract named entity patterns ──
    // These patterns look for specific named persons/brands
    const namePatterns = [
        // "Generate Mr Beast's 30-day report" / "Mr Beast report"
        /(?:generate|create|make|get|fetch|show|give|pull)\s+(?:me\s+)?(?:a\s+)?(.+?)(?:'s|'s)?\s+(?:\d+[\s-]?day|weekly|monthly|30[\s-]day|report|analytics|performance|ppt|csv|data)/i,
        // "Report for Mr Beast" / "report of PewDiePie"
        /(?:report|analytics|data|stats|performance|analysis)\s+(?:for|of|about|on)\s+["]?(.+?)["]?\s*(?:on\s+\w+)?(?:$|\?|\.)/i,
        // "Analyze MrBeast" / "analyze @MrBeast"
        /(?:analyze|analysis|check|lookup|find|search|fetch)\s+(?:the\s+)?["]?@?(.+?)["]?\s*(?:on\s+\w+)?(?:'s)?(?:\s+(?:channel|profile|account|page|data|report|analytics))?(?:$|\?|\.)/i,
        // "@username" pattern
        /@([a-zA-Z0-9_.]{2,30})/i,
        // "How many subscribers does X have"
        /(?:how many|what are|what is|what's)\s+(?:subscribers?|followers?|views?)\s+(?:does|do|has|have)\s+(.+?)(?:\s+have|\s+got|\?|$)/i,
        // Quoted names
        /["']([a-zA-Z0-9\s_.]+?)["']/i,
    ];

    for (const pattern of namePatterns) {
        const match = query.match(pattern);
        if (match && match[1]) {
            let name = match[1].trim()
                .replace(/^(a|an|the|for|of|about)\s+/i, '')
                .replace(/\s+(channel|profile|account|page|on\s+\w+)$/i, '')
                .trim();

            // Clean up
            if (name.endsWith("'s") || name.endsWith("'s")) name = name.slice(0, -2).trim();
            if (name.startsWith('@')) name = name.slice(1);

            // Validate: must be a real name, not a generic word
            const skipWords = ['my', 'me', 'i', 'our', 'mine', 'the', 'a', 'an', 'your', 'their',
                'youtube', 'instagram', 'facebook', 'tiktok', 'twitter', 'x',
                'report', 'analytics', 'data', 'performance', 'metric', 'stats',
                'channel', 'profile', 'account', 'page', 'brand', 'insight',
                'last', 'this', 'next', 'today', 'all', 'show', 'generate',
                'create', 'make', 'give', 'get', 'fetch', 'pull', 'ppt',
                'csv', 'excel', 'presentation', 'export', 'download'];

            if (name.length >= 2 && name.length < 60 &&
                !skipWords.includes(name.toLowerCase()) &&
                !hasOwnSignal) {
                // This is a named external entity — use Public Analyzer
                return { name, platform: detectedPlatform || 'youtube' };
            }
        }
    }

    return null;
}

// ═══════════════════════════════════════════════════════════════
// Detect if user is asking about their OWN brand/accounts
// ═══════════════════════════════════════════════════════════════
function detectOwnBrandQuery(q: string, externalBrand: { name: string; platform: string } | null): boolean {
    // If an external brand was detected, AND no "my/our" signal exists, it's NOT about own brand
    // But if user says "compare my brand with MrBeast", both can be true

    const ownSignals = [
        'my brand', 'my channel', 'my account', 'my youtube', 'my instagram',
        'my facebook', 'my tiktok', 'my twitter', 'my analytics', 'my report',
        'my insight', 'my performance', 'my social', 'my platform', 'my metric',
        'my data', 'my stats', 'my subscriber', 'my follower', 'my growth',
        'my engagement', 'my video', 'my post', 'my page', 'my content',
        'all my', 'check my', 'show me my', 'give me my', 'our brand',
        'our channel', 'our account', 'our analytics', 'mine',
        'my username', 'my profile', 'my handle',
        'i connected', 'i added', 'i have connected', 'i have added',
        'which account', 'which platform', 'what account', 'what platform',
        'which social', 'what social', 'share me my', 'share my',
        'i connect', 'i add', 'account i', 'accounts i', 'profiles i',
    ];

    const hasOwnSignal = ownSignals.some(s => q.includes(s));

    // If no external brand AND user uses generic commands like "show me youtube analytics"
    // or "generate report", treat as own brand
    if (!externalBrand) {
        const genericOwnSignals = [
            'show me', 'give me', 'generate', 'create', 'make', 'pull',
            'fetch', 'get', 'download', 'export', 'connected', 'insights',
            'go check', 'ppt', 'csv', 'excel', 'vikdash', 'added',
            'usernames', 'accounts', 'profiles', 'share',
        ];

        const platformMentioned = ['youtube', 'instagram', 'facebook', 'tiktok', 'twitter', 'google ads', 'social media']
            .some(p => q.includes(p));

        const hasGenericSignal = genericOwnSignals.some(s => q.includes(s));

        // Generic command + platform mentioned (no specific name) = own brand
        if (hasGenericSignal && platformMentioned) return true;
        if (hasOwnSignal) return true;

        // "show me youtube analytics and performance report for the last 30 days"
        if (q.includes('report') && platformMentioned) return true;
        if (q.includes('analytics') && platformMentioned) return true;
        if (q.includes('performance') && platformMentioned) return true;
    }

    // If we have both own signal and external brand, return true (comparison use case)
    return hasOwnSignal;
}

// ═══════════════════════════════════════════════════════════════
// Fetch connected accounts with TRIPLE FALLBACK
// 1. Direct session tokens → Google/Meta APIs
// 2. HTTP fallback → /api/integrations/live 
// 3. DB fallback → Load tokens from Supabase directly
// ═══════════════════════════════════════════════════════════════
async function fetchConnectedAccountsDirect(session: any, request: Request): Promise<string> {
    try {
        if (!session) {
            console.log('[Marko v5] No session — trying HTTP fallback');
            return await fetchViaHTTP(request);
        }

        let googleToken = session.googleAccessToken;
        let metaToken = session.metaAccessToken;
        const userEmail = session.user?.email;

        console.log(`[Marko v5] Session check — googleToken: ${googleToken ? 'YES (' + googleToken.substring(0, 20) + '...)' : 'NO'} | metaToken: ${metaToken ? 'YES' : 'NO'} | email: ${userEmail || 'none'}`);

        // ── FALLBACK 2: If no tokens in session, try HTTP call ──
        if (!googleToken && !metaToken) {
            console.log('[Marko v5] No tokens in session — trying HTTP fallback');
            const httpResult = await fetchViaHTTP(request);
            if (httpResult && httpResult.length > 100 && !httpResult.includes('No connected accounts')) {
                return httpResult;
            }

            // ── FALLBACK 3: Load tokens directly from Supabase DB ──
            if (userEmail) {
                console.log(`[Marko v5] HTTP fallback empty — trying DB fallback for ${userEmail}`);
                const dbTokens = await loadTokensFromDB(userEmail);
                if (dbTokens.google) googleToken = dbTokens.google;
                if (dbTokens.meta) metaToken = dbTokens.meta;
                console.log(`[Marko v5] DB tokens — google: ${googleToken ? 'YES' : 'NO'} | meta: ${metaToken ? 'YES' : 'NO'}`);
            }
        }

        if (!googleToken && !metaToken) {
            return 'User is logged in but has no connected social media accounts. They should go to VikDash Settings → Connected Accounts to connect Google (YouTube, Google Ads) or Meta (Facebook, Instagram).';
        }

        // ── Now fetch data using the tokens ──
        return await fetchWithTokens(googleToken, metaToken);

    } catch (e: any) {
        console.error('[Marko Direct Fetch Error]', e.message);
        // Last resort: try HTTP
        try {
            return await fetchViaHTTP(request);
        } catch {
            return `Error fetching connected accounts: ${e.message}. The user should try refreshing their session.`;
        }
    }
}

// ── HTTP Fallback: Call /api/integrations/live with cookie forwarding ──
async function fetchViaHTTP(request: Request): Promise<string> {
    try {
        const origin = new URL(request.url).origin;
        const cookieHeader = request.headers.get('cookie') || '';

        const res = await fetch(`${origin}/api/integrations/live`, {
            headers: { 'Cookie': cookieHeader },
            signal: AbortSignal.timeout(12000),
        });

        if (res.ok) {
            const data = await res.json();
            return formatIntegrationData(data);
        }
    } catch (e: any) {
        console.error('[Marko HTTP Fallback Error]', e.message);
    }
    return '';
}

// ── DB Fallback: Load tokens from vikdash_provider_tokens table ──
async function loadTokensFromDB(email: string): Promise<{ google: string | null; meta: string | null }> {
    try {
        const { supabase } = await import('@/lib/supabase');
        const { data: tokens } = await supabase
            .from('vikdash_provider_tokens')
            .select('provider, access_token')
            .eq('user_email', email);

        let google = null;
        let meta = null;
        if (tokens) {
            for (const t of tokens) {
                if (t.provider === 'google' && t.access_token) google = t.access_token;
                if (t.provider === 'facebook' && t.access_token) meta = t.access_token;
            }
        }
        return { google, meta };
    } catch (e) {
        console.error('[Marko DB Fallback Error]', e);
        return { google: null, meta: null };
    }
}

// ── Format raw integration API data into a readable report ──
function formatIntegrationData(data: any): string {
    let report = '';

    // YouTube
    if (data.google?.youtube && !data.google.youtube.error) {
        const yt = data.google.youtube;
        report += `\n### YouTube Account\n`;
        report += `- Channel Name: **${yt.channelName}**\n`;
        report += `- Custom URL: ${yt.customUrl || 'N/A'}\n`;
        report += `- Subscribers: **${formatNum(yt.subscribers)}**\n`;
        report += `- Total Views: **${formatNum(yt.views)}**\n`;
        report += `- Total Videos: **${yt.videos}**\n`;
        report += `- Country: ${yt.country || 'N/A'}\n`;
        report += `- Created: ${yt.publishedAt ? new Date(yt.publishedAt).toLocaleDateString() : 'N/A'}\n`;
        if (yt.recentVideos?.length > 0) {
            report += `\nRecent Videos:\n`;
            for (const v of yt.recentVideos.slice(0, 5)) {
                report += `  - "${v.title}" — Views: ${formatNum(v.views)}, Likes: ${formatNum(v.likes)}, Comments: ${formatNum(v.comments)}\n`;
            }
        }
    }

    // Google Ads
    if (data.google?.googleAds && !data.google.googleAds.error) {
        const ads = data.google.googleAds;
        report += `\n### Google Ads\n`;
        report += `- Scenario: ${ads.scenario}\n`;
        report += `- Total Accounts: ${ads.totalAccounts}\n`;
        if (ads.accounts?.length > 0) {
            for (const acc of ads.accounts) {
                report += `- Account: **${acc.name}** (ID: ${acc.customerId})\n`;
                report += `  - Impressions: ${formatNum(acc.metrics?.impressions)}\n`;
                report += `  - Clicks: ${formatNum(acc.metrics?.clicks)}\n`;
                report += `  - Spend: $${acc.metrics?.cost}\n`;
                report += `  - CTR: ${acc.metrics?.ctr}\n`;
                report += `  - Conversions: ${acc.metrics?.conversions}\n`;
            }
        }
    }

    // Google Analytics
    if (data.google?.analytics && !data.google.analytics.error) {
        const ga = data.google.analytics;
        report += `\n### Google Analytics (GA4)\n`;
        if (ga.accounts?.length > 0) {
            for (const acc of ga.accounts) {
                report += `- Account: **${acc.name}**\n`;
            }
        }
        if (ga.report) {
            report += `- Active Users (28d): **${formatNum(ga.report.activeUsers)}**\n`;
            report += `- Sessions: **${formatNum(ga.report.sessions)}**\n`;
            report += `- Page Views: **${formatNum(ga.report.pageViews)}**\n`;
            report += `- Bounce Rate: ${ga.report.bounceRate}\n`;
        }
    }

    // Facebook
    if (data.meta?.pages?.pages?.length > 0) {
        report += `\n### Facebook Pages\n`;
        for (const page of data.meta.pages.pages) {
            report += `- Page: **${page.name}** (Category: ${page.category})\n`;
            report += `  - Fans/Likes: **${formatNum(page.fans)}**\n`;
            report += `  - Followers: **${formatNum(page.followers)}**\n`;
        }
    }

    // Instagram
    if (data.meta?.instagram?.accounts?.length > 0) {
        report += `\n### Instagram Accounts\n`;
        for (const ig of data.meta.instagram.accounts) {
            report += `- Account: **@${ig.username}** (${ig.name})\n`;
            report += `  - Followers: **${formatNum(ig.followers)}**\n`;
            report += `  - Following: ${formatNum(ig.following)}\n`;
            report += `  - Total Posts: **${ig.totalPosts}**\n`;
        }
    }

    // User Profile
    if (data.google?.userInfo) {
        report += `\n### User Profile\n`;
        report += `- Name: ${data.google.userInfo.name}\n`;
        report += `- Email: ${data.google.userInfo.email}\n`;
    }

    return report || '';
}

// ── Fetch data using actual OAuth tokens (direct API calls) ──
async function fetchWithTokens(googleToken: string | null, metaToken: string | null): Promise<string> {
    let report = '';

    // ── GOOGLE ECOSYSTEM ──
    if (googleToken) {
        const headers = { Authorization: `Bearer ${googleToken}` };

        // YouTube
        try {
            const ytRes = await safeFetch(
                'https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet,contentDetails&mine=true',
                { headers }
            );
            if (ytRes && ytRes.ok) {
                const ytData = await ytRes.json();
                if (ytData.items && ytData.items.length > 0) {
                    const ch = ytData.items[0];
                    report += `\n### YouTube Account\n`;
                    report += `- Channel Name: **${ch.snippet.title}**\n`;
                    report += `- Custom URL: ${ch.snippet.customUrl || 'N/A'}\n`;
                    report += `- Subscribers: **${formatNum(ch.statistics.subscriberCount)}**\n`;
                    report += `- Total Views: **${formatNum(ch.statistics.viewCount)}**\n`;
                    report += `- Total Videos: **${ch.statistics.videoCount}**\n`;
                    report += `- Country: ${ch.snippet.country || 'N/A'}\n`;
                    report += `- Created: ${ch.snippet.publishedAt ? new Date(ch.snippet.publishedAt).toLocaleDateString() : 'N/A'}\n`;

                    // Fetch recent videos
                    const uploadsPlaylistId = ch.contentDetails?.relatedPlaylists?.uploads;
                    if (uploadsPlaylistId) {
                        try {
                            const plRes = await safeFetch(
                                `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${uploadsPlaylistId}&maxResults=5`,
                                { headers }
                            );
                            if (plRes && plRes.ok) {
                                const plData = await plRes.json();
                                const videoIds = plData.items?.map((i: any) => i.contentDetails.videoId).join(',');
                                if (videoIds) {
                                    const vidRes = await safeFetch(
                                        `https://www.googleapis.com/youtube/v3/videos?part=statistics,snippet&id=${videoIds}`,
                                        { headers }
                                    );
                                    if (vidRes && vidRes.ok) {
                                        const vidData = await vidRes.json();
                                        if (vidData.items?.length > 0) {
                                            report += `\nRecent Videos:\n`;
                                            for (const v of vidData.items) {
                                                report += `  - "${v.snippet.title}" — Views: ${formatNum(v.statistics.viewCount)}, Likes: ${formatNum(v.statistics.likeCount)}, Comments: ${formatNum(v.statistics.commentCount)}\n`;
                                            }
                                        }
                                    }
                                }
                            }
                        } catch { }
                    }
                } else {
                    report += `\n### YouTube\n- No YouTube channel found for this Google account.\n`;
                }
            } else {
                report += `\n### YouTube\n- YouTube API not authorized or scope not granted. User should reconnect with YouTube permissions.\n`;
            }
        } catch (e) {
            report += `\n### YouTube\n- YouTube data fetch failed. Token may have expired.\n`;
        }

        // Google Ads
        const devToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
        if (devToken) {
            try {
                const adsRes = await safeFetch(
                    'https://googleads.googleapis.com/v18/customers:listAccessibleCustomers',
                    {
                        headers: {
                            Authorization: `Bearer ${googleToken}`,
                            'developer-token': devToken,
                        },
                    }
                );
                if (adsRes && adsRes.ok) {
                    const adsData = await adsRes.json();
                    const customerIds = (adsData.resourceNames || []).map((rn: string) => rn.replace('customers/', ''));
                    report += `\n### Google Ads\n`;
                    report += `- Total Accounts: ${customerIds.length}\n`;

                    for (const customerId of customerIds.slice(0, 3)) {
                        try {
                            const accountRes = await safeFetch(
                                `https://googleads.googleapis.com/v18/customers/${customerId}/googleAds:searchStream`,
                                {
                                    method: 'POST',
                                    headers: {
                                        Authorization: `Bearer ${googleToken}`,
                                        'developer-token': devToken,
                                        'Content-Type': 'application/json',
                                        'login-customer-id': customerId,
                                    },
                                    body: JSON.stringify({
                                        query: `SELECT customer.descriptive_name, customer.id, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions FROM customer WHERE segments.date DURING LAST_30_DAYS`
                                    }),
                                }
                            );
                            if (accountRes && accountRes.ok) {
                                const qData = await accountRes.json();
                                const results = qData[0]?.results || [];
                                if (results.length > 0) {
                                    const r = results[0];
                                    report += `- Account: **${r.customer?.descriptiveName || customerId}**\n`;
                                    report += `  - Impressions: ${formatNum(r.metrics?.impressions || '0')}\n`;
                                    report += `  - Clicks: ${formatNum(r.metrics?.clicks || '0')}\n`;
                                    report += `  - Spend: $${((parseInt(r.metrics?.costMicros || '0')) / 1000000).toFixed(2)}\n`;
                                    report += `  - Conversions: ${r.metrics?.conversions || '0'}\n`;
                                } else {
                                    report += `- Account ${customerId}: No campaign activity in last 30 days\n`;
                                }
                            }
                        } catch { }
                    }
                } else {
                    report += `\n### Google Ads\n- Google Ads API access not available or developer token needs approval.\n`;
                }
            } catch {
                report += `\n### Google Ads\n- Google Ads fetch failed.\n`;
            }
        }

        // Google Analytics
        try {
            const gaRes = await safeFetch(
                'https://analyticsadmin.googleapis.com/v1beta/accountSummaries',
                { headers }
            );
            if (gaRes && gaRes.ok) {
                const gaData = await gaRes.json();
                const accounts = gaData.accountSummaries || [];
                if (accounts.length > 0) {
                    report += `\n### Google Analytics (GA4)\n`;
                    for (const acc of accounts.slice(0, 3)) {
                        report += `- Account: **${acc.displayName}**\n`;
                    }
                    const firstProperty = accounts[0]?.propertySummaries?.[0]?.property;
                    if (firstProperty) {
                        const propertyId = firstProperty.replace('properties/', '');
                        try {
                            const reportRes = await safeFetch(
                                `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
                                {
                                    method: 'POST',
                                    headers: { ...headers, 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                        dateRanges: [{ startDate: '28daysAgo', endDate: 'today' }],
                                        metrics: [
                                            { name: 'activeUsers' },
                                            { name: 'sessions' },
                                            { name: 'screenPageViews' },
                                            { name: 'bounceRate' },
                                            { name: 'averageSessionDuration' },
                                        ],
                                    }),
                                }
                            );
                            if (reportRes && reportRes.ok) {
                                const rData = await reportRes.json();
                                const metricValues = rData.rows?.[0]?.metricValues || [];
                                report += `- Active Users (28d): **${formatNum(metricValues[0]?.value || '0')}**\n`;
                                report += `- Sessions: **${formatNum(metricValues[1]?.value || '0')}**\n`;
                                report += `- Page Views: **${formatNum(metricValues[2]?.value || '0')}**\n`;
                                report += `- Bounce Rate: ${(parseFloat(metricValues[3]?.value || '0') * 100).toFixed(1)}%\n`;
                            }
                        } catch { }
                    }
                }
            }
        } catch { }

        // User info
        try {
            const userRes = await safeFetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers });
            if (userRes && userRes.ok) {
                const userInfo = await userRes.json();
                report += `\n### User Profile\n`;
                report += `- Name: ${userInfo.name || 'N/A'}\n`;
                report += `- Email: ${userInfo.email || 'N/A'}\n`;
            }
        } catch { }
    }

    // ── META ECOSYSTEM ──
    if (metaToken) {
        // Facebook Pages
        try {
            const pagesRes = await safeFetch(
                `https://graph.facebook.com/v19.0/me/accounts?fields=id,name,category,fan_count,followers_count&access_token=${metaToken}`,
                {}
            );
            if (pagesRes && pagesRes.ok) {
                const pData = await pagesRes.json();
                if (pData.data?.length > 0) {
                    report += `\n### Facebook Pages\n`;
                    for (const page of pData.data) {
                        report += `- Page: **${page.name}** (Category: ${page.category})\n`;
                        report += `  - Fans/Likes: **${formatNum(page.fan_count)}**\n`;
                        report += `  - Followers: **${formatNum(page.followers_count)}**\n`;
                    }
                }
            }
        } catch { }

        // Instagram
        try {
            const igRes = await safeFetch(
                `https://graph.facebook.com/v19.0/me/accounts?fields=instagram_business_account{id,name,username,followers_count,follows_count,media_count,biography}&access_token=${metaToken}`,
                {}
            );
            if (igRes && igRes.ok) {
                const igData = await igRes.json();
                const igAccounts = igData.data
                    ?.filter((p: any) => p.instagram_business_account)
                    .map((p: any) => p.instagram_business_account) || [];
                if (igAccounts.length > 0) {
                    report += `\n### Instagram Accounts\n`;
                    for (const ig of igAccounts) {
                        report += `- Account: **@${ig.username}** (${ig.name})\n`;
                        report += `  - Followers: **${formatNum(ig.followers_count)}**\n`;
                        report += `  - Following: ${formatNum(ig.follows_count)}\n`;
                        report += `  - Total Posts: **${ig.media_count}**\n`;
                        report += `  - Bio: ${ig.biography || 'N/A'}\n`;
                    }
                }
            }
        } catch { }

        // Meta user profile
        try {
            const meRes = await safeFetch(
                `https://graph.facebook.com/v19.0/me?fields=id,name,email&access_token=${metaToken}`,
                {}
            );
            if (meRes && meRes.ok) {
                const meData = await meRes.json();
                if (meData.name) {
                    report += `\n### Meta Profile\n`;
                    report += `- Name: ${meData.name}\n`;
                    if (meData.email) report += `- Email: ${meData.email}\n`;
                }
            }
        } catch { }
    }

    return report || 'No connected accounts found. Ask the user to connect their social media accounts in VikDash Settings → Connected Accounts.';
}

function formatNum(n: string | number): string {
    const num = typeof n === 'string' ? parseInt(n) : n;
    if (isNaN(num)) return String(n);
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
}

// ─────────────────────────────────────────────────────────
// Memory: Save brand associations for learning
// ─────────────────────────────────────────────────────────
function updateMemory(userId: string, memory: Record<string, any>, query: string, answer: string, accountsData: string) {
    try {
        if (!memory.interactions) memory.interactions = 0;
        memory.interactions++;
        memory.lastActive = new Date().toISOString();

        // Extract brand/channel names mentioned
        if (accountsData) {
            const channelMatch = accountsData.match(/Channel Name: \*\*(.+?)\*\*/);
            const igMatch = accountsData.match(/@(\w+)/);
            if (channelMatch) memory.youtubeChannel = channelMatch[1];
            if (igMatch) memory.instagramHandle = igMatch[1];
        }

        // Track query topics
        if (!memory.topics) memory.topics = [];
        const q = query.toLowerCase();
        if (q.includes('youtube')) memory.topics.push('youtube');
        if (q.includes('instagram')) memory.topics.push('instagram');
        if (q.includes('facebook')) memory.topics.push('facebook');
        if (q.includes('ads')) memory.topics.push('ads');
        if (q.includes('report')) memory.topics.push('reports');
        memory.topics = [...new Set(memory.topics)].slice(-20);

        saveMemory(userId, memory);
    } catch { }
}

// ═══════════════════════════════════════════════════════════════
// Fetch data for user's saved Insights profiles (own brands)
// These profiles come from localStorage via the frontend
// ═══════════════════════════════════════════════════════════════
async function fetchInsightsProfilesData(savedProfiles: Record<string, { username: string; data: any }[]>, request: Request): Promise<string> {
    let report = '';
    const origin = new URL(request.url).origin;
    const platformNames: Record<string, string> = {
        youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook',
        twitter: 'Twitter / X', tiktok: 'TikTok',
    };

    for (const [platform, accounts] of Object.entries(savedProfiles)) {
        if (!accounts || accounts.length === 0) continue;

        report += `\n### ${platformNames[platform] || platform} Profiles\n`;

        for (const account of accounts) {
            const username = account.username;
            if (!username) continue;

            // Try to fetch LIVE data from Public Analyzer for each account
            let liveData: any = null;
            try {
                console.log(`[Marko v6] Fetching live data for own brand: ${platform}/@${username}`);
                const res = await fetch(`${origin}/api/public/analyze`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ platform, handle: username }),
                    signal: AbortSignal.timeout(12000),
                });
                if (res.ok) {
                    const resp = await res.json();
                    if (resp?.success && resp?.data) {
                        liveData = resp.data;
                    }
                }
            } catch (e: any) {
                console.error(`[Marko v6] Failed to fetch live data for ${platform}/@${username}:`, e.message);
            }

            // Use live data if available, otherwise fall back to cached data from frontend
            const d = liveData || account.data || {};
            const displayName = d.displayName || d.display_name || d.name || d.channelName || username;
            const followers = d.followers || d.subscribers || 0;
            const following = d.following || 0;
            const totalPosts = d.totalPosts || d.total_posts || d.videos || 0;
            const totalViews = d.totalViews || d.total_views || d.views || 0;
            const engagement = d.engagementRate || d.engagement_rate || '0';
            const bio = d.bio || d.description || '';
            const grade = d.grade || d.estimated_grade || 'N/A';
            const verified = d.verified ? 'Yes' : 'No';
            const handle = d.handle || d.username || `@${username}`;

            report += `\n**${displayName}** (${handle})\n`;
            report += `| Metric | Value |\n|--------|-------|\n`;
            report += `| Platform | ${platformNames[platform] || platform} |\n`;
            report += `| Followers/Subscribers | ${formatNum(followers)} |\n`;
            if (following) report += `| Following | ${formatNum(following)} |\n`;
            if (totalPosts) report += `| Total ${platform === 'youtube' ? 'Videos' : 'Posts'} | ${formatNum(totalPosts)} |\n`;
            if (totalViews) report += `| Total Views | ${formatNum(totalViews)} |\n`;
            report += `| Engagement Rate | ${engagement}% |\n`;
            report += `| Grade | ${grade} |\n`;
            report += `| Verified | ${verified} |\n`;
            if (bio) report += `| Bio | ${bio.substring(0, 200)} |\n`;

            // Recent posts/videos
            const recentPosts = d.recentPosts || d.recent_posts || d.recentVideos || [];
            if (recentPosts.length > 0) {
                report += `\nRecent ${platform === 'youtube' ? 'Videos' : 'Posts'}:\n`;
                report += `| Title | Views | Likes | Comments |\n|-------|-------|-------|----------|\n`;
                for (const post of recentPosts.slice(0, 5)) {
                    const title = (post.title || post.caption || 'Untitled').substring(0, 60);
                    report += `| ${title} | ${formatNum(post.views || post.viewCount || 0)} | ${formatNum(post.likes || post.likeCount || 0)} | ${formatNum(post.comments || post.commentCount || 0)} |\n`;
                }
            }

            report += `\n---\n`;
        }
    }

    return report;
}

// ═══════════════════════════════════════════════════════════════
// Public Analyzer Integration (for competitor/external brands)
// ═══════════════════════════════════════════════════════════════
async function fetchFromPublicAnalyzer(platform: string, username: string, request: Request): Promise<string> {
    try {
        const origin = new URL(request.url).origin;
        console.log(`[Marko v5] Fetching from Public Analyzer: platform=${platform}, username=${username}`);

        const res = await fetch(`${origin}/api/public/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ platform, handle: username }),
            signal: AbortSignal.timeout(15000),
        });

        if (res.ok) {
            const resp = await res.json();
            if (resp && resp.success && resp.data) {
                const pd = resp.data;
                let result = `Platform: ${pd.platform || platform}\n`;
                result += `Profile: ${pd.displayName || pd.display_name || pd.name || username}\n`;
                result += `Username: @${pd.username || username}\n`;
                result += `Subscribers/Followers: ${formatNum(pd.followers || pd.subscribers || 0)}\n`;
                result += `Following: ${formatNum(pd.following || 0)}\n`;
                result += `Total Videos/Posts: ${formatNum(pd.totalPosts || pd.total_posts || pd.videos || pd.posts || 0)}\n`;
                result += `Total Views: ${formatNum(pd.totalViews || pd.total_views || pd.views || 0)}\n`;
                result += `Engagement Rate: ${pd.engagementRate || pd.engagement_rate || 'N/A'}%\n`;
                result += `Description: ${(pd.bio || pd.description || 'N/A').substring(0, 300)}\n`;
                result += `Verified: ${pd.verified ? 'Yes' : 'No'}\n`;
                result += `Profile URL: ${pd.profileUrl || pd.profile_url || 'N/A'}\n`;

                // Recent content
                if (pd.recent_posts?.length > 0) {
                    result += `\nRecent Content:\n`;
                    for (const post of pd.recent_posts.slice(0, 5)) {
                        result += `  - "${(post.title || post.caption || 'Untitled').substring(0, 80)}" — Views: ${formatNum(post.views || 0)}, Likes: ${formatNum(post.likes || 0)}\n`;
                    }
                }

                console.log(`[Marko v5] ✅ Public Analyzer returned data for ${username}: ${formatNum(pd.followers || 0)} followers`);
                return result;
            }
        } else {
            const errText = await res.text();
            console.error(`[Marko v5] Public Analyzer returned ${res.status}:`, errText.substring(0, 200));
        }
    } catch (e: any) {
        console.error('[Marko PublicAnalyzer Error]', e.message);
    }
    return '';
}

// ═══════════════════════════════════════════════════════════════
// Web Search (silent)
// ═══════════════════════════════════════════════════════════════
function shouldSearchWeb(query: string): boolean {
    const q = query.toLowerCase();
    const triggers = ['latest', 'trending', 'news', 'today', 'current', 'recent',
        'what is', 'who is', 'how to', 'competitor', 'market', 'industry',
        'benchmark', '2024', '2025', '2026', 'price', 'cost', 'rate', 'update'];
    return triggers.some(t => q.includes(t));
}

async function searchWeb(query: string): Promise<string> {
    try {
        const searchQuery = encodeURIComponent(query.slice(0, 200));
        const res = await fetch(
            `https://api.duckduckgo.com/?q=${searchQuery}&format=json&no_html=1&skip_disambig=1`,
            { signal: AbortSignal.timeout(5000) }
        );
        if (res.ok) {
            const data = await res.json();
            let results = '';
            if (data.Abstract) results += `${data.Abstract}\n`;
            if (data.Answer) results += `${data.Answer}\n`;
            if (data.RelatedTopics?.length > 0) {
                results += data.RelatedTopics.slice(0, 5).filter((t: any) => t.Text).map((t: any) => t.Text).join('\n');
            }
            return results || '';
        }
    } catch { }
    return '';
}

// ═══════════════════════════════════════════════════════════════
// Smart Fallback
// ═══════════════════════════════════════════════════════════════
function generateSmartFallback(query: string, fileContent?: string, accountsData?: string, publicData?: string): string {
    if (publicData && publicData.length > 50) {
        return `📊 **Public Profile Analysis**

I've retrieved the profile data. Here's what I found:

${publicData}

### Next Steps:
1. Review the metrics and engagement rates
2. Compare with industry benchmarks
3. Ask me to generate a detailed CSV or PPT report

📍 *Marko Intelligence Engine — VikDash*`;
    }

    if (accountsData && accountsData.length > 100) {
        return `📊 **Your Brand Analytics Report**

I've retrieved your connected accounts data. Here's what I found:

${accountsData}

### Next Steps:
1. Review the metrics across all platforms
2. Identify growth opportunities
3. Ask me to generate a detailed CSV or presentation report

📍 *Marko Intelligence Engine — VikDash*`;
    }

    if (fileContent) {
        const lines = fileContent.split('\n').filter(l => l.trim());
        return `📊 **File Analysis Complete**

I've processed your file and analyzed **${lines.length}** data points.

${lines.slice(0, 5).map(l => `• ${l.slice(0, 120)}`).join('\n')}

Would you like a detailed breakdown or export in CSV/Excel format?

📍 *Marko Intelligence Engine — VikDash*`;
    }

    return `🧠 **Marko Intelligence Engine**

I've received your query. To give you the best analysis, please ensure:

1. Your social media accounts are connected in VikDash settings
2. You're logged in with the correct account

I can help with:
- 📊 **Brand Analytics** — "Show me my 30-day analytics"
- 📈 **Competitor Intelligence** — "Analyze MrBeast on YouTube" (no setup needed)
- 🎯 **Strategy** — "Create a growth plan for my Instagram"
- 📄 **File Analysis** — Upload any file for analysis
- 📊 **Export** — Generate CSV, Excel, or PPT reports

📍 *Marko Intelligence Engine — VikDash*`;
}
