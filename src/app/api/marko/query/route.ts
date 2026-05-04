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
export const maxDuration = 60;

const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY || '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';

import { createClient } from '@supabase/supabase-js';
import { fetchOpenRouterWithKeyFallback } from '@/lib/openrouter';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mock.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'mock';
const supabase = createClient(supabaseUrl, supabaseKey);

// ─────────────────────────────────────────────────────────
// MEMORY STORE — Persistent brand/user associations via Supabase
// ─────────────────────────────────────────────────────────
async function loadMemory(userEmail: string): Promise<Record<string, any>> {
    try {
        if (!userEmail || userEmail === 'guest') return {};
        const { data, error } = await supabase
            .from('users')
            .select('id')
            .eq('email', userEmail)
            .single();

        // As a fallback for Marko's unstructured memory JSON bloat, we can query marko_history
        // or a dedicated KV. The user specifically asked to use Supabase for chat memory.
        const { data: historyData } = await supabase
            .from('marko_history')
            .select('role, content')
            .eq('user_email', userEmail)
            .order('created_at', { ascending: false })
            .limit(20);

        // Map past history into AI context
        const memoryContext: Record<string, any> = { past_conversations: [] };
        if (historyData) {
            memoryContext.past_conversations = historyData.reverse();
        }
        return memoryContext;
    } catch { }
    return {};
}

async function saveMemory(userEmail: string, memory: Record<string, any>) {
    // Replaced by specific insert inside POST route later down, 
    // but kept as stub to prevent function undefined errors for backward compat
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
- **NEVER tell the user their accounts aren't connected if ANY data (Insights) is provided.**
- **NEVER ask the user for their OWN account names** — you already have them from VikDash if they are saved.
- When the user says "my brand", "my account", "my channel", "share me my usernames" — use the Insights data provided.
- When the user asks about ANY external brand — use the public profile data.
- **IF NO DATA IS FOUND (either own brand or external brand):** Say "I couldn't find the data for this profile. Please share the correct link or username of the account you need the analytics report for." Do NOT ask them to check settings.

═══ FILE GENERATION ═══
When a user asks for data in a downloadable format (report, CSV, Excel, PPT, presentation):
- **ALWAYS include a markdown table** in your response so the download buttons appear.
- For CSV: Present data in clean markdown tables with | separators.
- For Reports/PPT: Generate structured content with ### headers for slides, bullet points, tables, insights, and recommendations.
- Tell the user: "I've prepared your report. Use the download buttons below to export as CSV or PPT."
- Include ALL relevant metrics, insights, and recommendations in the response.

═══ PERSONALITY & OUTPUT ═══
- Confident, data-driven, authoritative, professional marketing AI.
- CONVERSATIONAL: Always provide a fresh, unique, and highly detailed response from your own intelligence for every single query. Never give repeated or canned answers.
- PROACTIVE MARKETING EXPERT: After answering the user's question, always proactively suggest 2-3 highly relevant follow-up questions or marketing strategies they should consider (like ChatGPT does, but focused purely on marketing, analytics, and growth).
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
- **Social Media Scheduling & Automation** — Schedule posts directly from chat
- Any business/marketing/technology question

═══ 🚀 SOCIAL MEDIA SCHEDULING (KEY SKILL) ═══
You can schedule social media posts on behalf of the user. Available platforms: Instagram, YouTube, TikTok, Facebook, Threads, LinkedIn, Twitter/X.

**4 REQUIRED ITEMS** — You MUST collect ALL of these before scheduling:
1. **Platform(s)** — Which social media platform(s) to post to
2. **Content** — The caption/text for the post
3. **Media** — Image or video (user uploads via the upload button or media button)
4. **Timing** — When to post (specific date & time, or "post now")

**MEDIA DETECTION:**
- When a user uploads an image or video file, you will see "[MEDIA_ATTACHED]" in the file content context. This means the media is ALREADY saved to our backend storage.
- You do NOT need to ask the user to re-upload. The frontend automatically handles media attachment to the scheduled post.
- If the user mentions wanting to post an image/video but hasn't uploaded one yet, ask: "Please use the Upload File or Media button below to attach your image/video."
- Once media is attached (you see [MEDIA_ATTACHED]), treat the Media requirement as FULFILLED.

**PLATFORM-SPECIFIC RULES:**
- **YouTube**: Images → community post (saved in scheduler). Videos → published as public video, "People & Blogs" category, NOT made for kids. Title = caption (first 100 chars).
- **TikTok**: Video ONLY. Images cannot be posted to TikTok. Default: PUBLIC_TO_EVERYONE, allow comments/duet/stitch. If user only has images, inform them TikTok requires video.
- **Instagram**: Images and videos both supported. Videos posted as Reels.
- **Facebook**: Images and videos posted to Page. Multi-media supported as carousel.
- **LinkedIn**: Images and videos supported. Direct upload to profile.
- **Threads**: Images and videos supported.

**SCHEDULING FLOW:**
- When a user asks to schedule/post content, identify which of the 4 items they've provided.
- For any MISSING items, ask for them clearly and specifically.
- Once ALL 4 items are collected, respond with a scheduling confirmation AND include the action block below.
- ALWAYS respect the user's subscription plan limits (provided in context).

**WHEN ALL 4 ITEMS ARE READY**, include this EXACT format at the END of your response:

[MARKO_SCHEDULE_ACTION]
{"action":"schedule_post","platforms":["instagram","twitter"],"text":"Your caption here","scheduledAt":"2026-05-04T15:00:00.000Z","postNow":false,"hashtags":["#marketing","#ai"]}
[/MARKO_SCHEDULE_ACTION]
- If user says "post now" or "right now", set postNow: true and scheduledAt to null.
- If media was uploaded by the user, the frontend will handle attaching it.
- NEVER fabricate the action block unless you have ALL 4 required items confirmed.
- After scheduling, tell the user: "Your post has been scheduled! You can view and manage it in the **Scheduler** section."

**PLAN LIMITS (enforce these):**
- If connected channels data shows the user's plan, enforce:
  - Starter: Up to 4 platforms, 500 posts/month
  - Basic: Up to 8 platforms, unlimited posts
  - Pro/Max: Unlimited
  - Free: Cannot schedule (tell them to upgrade)
- If the user exceeds their limit, explain politely and suggest upgrading.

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

        // DEBUG: Log what we received from frontend
        const spKeys = Object.keys(savedProfiles || {});
        const spCount = spKeys.reduce((sum: number, k: string) => sum + (Array.isArray(savedProfiles[k]) ? savedProfiles[k].length : 0), 0);
        console.log(`[Marko v6 BACKEND] Received savedProfiles: ${spCount} profiles across [${spKeys.join(', ')}]`);
        if (spCount > 0) {
            for (const [p, accs] of Object.entries(savedProfiles)) {
                if (Array.isArray(accs)) {
                    console.log(`  → ${p}: ${(accs as any[]).map((a: any) => '@' + a.username).join(', ')}`);
                }
            }
        } else {
            console.log(`[Marko v6 BACKEND] ⚠️ savedProfiles is EMPTY — frontend may not have Insights data in localStorage`);
        }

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

        // *** CRITICAL FIX: ALWAYS process savedProfiles if they exist ***
        // This is the user's own brand data from Insights section
        // We ALWAYS want to make this available to the AI, regardless of detection
        if (hasSavedProfiles) {
            console.log(`[Marko v6] ✅ Processing ${Object.values(savedProfiles).flat().length} saved Insights profiles`);
            insightsProfilesData = await fetchInsightsProfilesData(savedProfiles, request);
            console.log(`[Marko v6] ✅ Insights data generated: ${insightsProfilesData.length} chars`);
        } else {
            console.log(`[Marko v6] ⚠️ No savedProfiles received from frontend`);
        }

        // 2a. Own brand: USE OAUTH CONNECTED ACCOUNTS AS PRIMARY SOURCE!
        // As per the latest requirements, if the user has connected their own accounts via OAuth, we must use that live data.
        // If they are not connected, we fallback to the "manual method" (Insights Profiles).
        if (isAskingAboutOwnBrand || hasSavedProfiles) {
            console.log(`[Marko v6] Attempting to fetch live Connected OAuth Accounts data...`);
            connectedAccountsData = await fetchConnectedAccountsDirect(session, request);
            
            if (!connectedAccountsData || connectedAccountsData.includes('has no connected social media accounts')) {
                console.log(`[Marko v6] User is NOT connected via OAuth. Falling back to manual Insights method.`);
                connectedAccountsData = ''; // Reset so we rely on insightsProfilesData
            } else {
                console.log(`[Marko v6] ✅ Live OAuth data fetched (${connectedAccountsData.length} chars).`);
            }
        }

        // 2b. External brand: Fetch via Public Analyzer
        if (externalBrand) {
            publicAnalyzerData = await fetchFromPublicAnalyzer(externalBrand.platform, externalBrand.name, request);
            // If public analyzer returned nothing, DO NOT fallback to web search.
            // As per instructions, if we can't find it via public analyzer, ask for the link.
            if (!publicAnalyzerData || publicAnalyzerData.length < 30) {
                console.log(`[Marko v6] Public Analyzer failed to find data for ${externalBrand.name}, prompting user for link/username.`);
                publicAnalyzerData = ''; // Clear it so we trigger the empty state
            }
        }

        // ── Step 2c: Scheduling Context — Fetch connected channels if scheduling intent detected ──
        let schedulingContext = '';
        const schedulingSignals = ['schedule', 'post this', 'post now', 'publish', 'queue', 'automate', 'social media automation', 'post to', 'post on', 'share this', 'share on', 'upload to'];
        const hasSchedulingIntent = schedulingSignals.some(s => q.includes(s));
        if (hasSchedulingIntent) {
            try {
                const origin = new URL(request.url).origin;
                const cookieHeader = request.headers.get('cookie') || '';
                const schedRes = await safeFetch(`${origin}/api/marko/schedule`, {
                    headers: { 'Cookie': cookieHeader },
                }, 8000);
                if (schedRes && schedRes.ok) {
                    const schedData = await schedRes.json();
                    const channelList = (schedData.channels || []).map((ch: any) => `${ch.platformId}: ${ch.accountName} (${ch.accountHandle})`).join('\n');
                    schedulingContext = `\n\n═══ 📅 SCHEDULING CONTEXT ═══
User Plan: ${schedData.plan}
Plan Limits: ${JSON.stringify(schedData.limits)}
Connected Channels:\n${channelList || 'No channels connected yet.'}

IMPORTANT: When the user wants to schedule a post, collect ALL 4 required items (platforms, content, media, timing), then emit the [MARKO_SCHEDULE_ACTION] JSON block so the frontend can execute the schedule.`;
                    console.log(`[Marko v6] ✅ Scheduling context loaded: ${schedData.channels?.length || 0} channels, plan: ${schedData.plan}`);
                } else if (schedRes) {
                    const errData = await schedRes.json().catch(() => ({}));
                    if (errData.error === 'plan_limit') {
                        schedulingContext = `\n\n═══ 📅 SCHEDULING CONTEXT ═══
The user is on the FREE plan. Social media scheduling requires at least a Starter plan.
Inform them: "Social media scheduling is available on Starter, Basic, Pro, and Max plans. Please upgrade at /growth-plan to use this feature."`;
                    }
                }
            } catch (e: any) {
                console.error('[Marko v6] Scheduling context fetch failed:', e.message);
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

        // *** ALWAYS inject Live Connected Accounts data or manual Insights data when available ***
        if (connectedAccountsData && connectedAccountsData.length > 50) {
            console.log(`[Marko v6] ✅ INJECTING Connected OAuth Accounts data into AI prompt`);
            dataSection += `\n\n═══ 📊 USER'S CONNECTED LIVE OAUTH ACCOUNTS ═══
IMPORTANT: The data below represents the user's ACTUAL LIVE connected accounts (Meta, Google, etc.).
- IF the user asks to analyze their own accounts/brand or report, use THIS precise LIVE data.
- IN THAT CASE: present in markdown tables and use all metrics available.
- IGNORE manual profiles if this live data answers the question.
- HOWEVER, IF the user is asking a general question, just answer their actual question normally.

HERE IS THE USER'S LIVE ACCOUNT DATA:
${connectedAccountsData}`;
        } else if (insightsProfilesData && insightsProfilesData.length > 50) {
            console.log(`[Marko v6] ✅ INJECTING manual Insights data into AI prompt (${insightsProfilesData.length} chars)`);
            dataSection += `\n\n═══ 📊 USER'S OWN BRAND PROFILES (FROM MANUAL INSIGHTS) ═══
IMPORTANT: The data below is from the user's OWN BRAND profiles that they have manually saved because they haven't connected their accounts officially yet.
- IF the user asks to analyze their own accounts/brand, immediately generate the report using this data.
- IN THAT CASE: present in markdown tables and use all metrics available.
- HOWEVER, IF the user is asking a general question, you should IGNORE this data and just answer their actual question normally!

HERE IS THE USER'S OWN BRAND DATA:
${insightsProfilesData}`;
        } else {
            console.log(`[Marko v6] ❌ No Own Brand data to inject`);
        }

        // No data at all for own brand query
        if (isAskingAboutOwnBrand && !externalBrand && !connectedAccountsData && (!insightsProfilesData || insightsProfilesData.length < 50)) {
            console.log(`[Marko v6] ❌ NO DATA AT ALL (OWN BRAND) — injecting smart fallback prompt`);
            dataSection += `\n\n═══ SYSTEM NOTE on DATA ═══\nThe user has NOT connected any accounts via the platform OR added any manual profiles. \nIF their query is explicitly asking for a report/analytics of their accounts, respond exactly with "You haven't connected your social media accounts to VikDash yet. Please connect your accounts via the platforms first, or use the manual method to save profiles so I can analyze them."\nHOWEVER, if they are just chatting normally, ignore this and answer their question fully. Do NOT make up analytics data.`;
        }

        // No data at all for external brand query
        if (externalBrand && (!publicAnalyzerData || publicAnalyzerData.length < 50)) {
            console.log(`[Marko v6] ❌ NO DATA AT ALL (EXTERNAL BRAND) — injecting smart fallback prompt`);
            dataSection += `\n\n═══ SYSTEM NOTE on DATA ═══\nWe could not fetch data for the external brand **${externalBrand.name}**. \nIF their query is explicitly asking for a report on this brand, respond exactly with "I couldn't locate the data for **${externalBrand.name}**. Please share the exact link or username of the account you want me to analyze."\nHOWEVER, if they are just chatting generally, answer them normally. Do NOT hallucinate data.`;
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
                    (schedulingContext || '') +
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

        // ── Step 6: Call LLM — Trinity Large Preview Primary, Multi-Tier Fallback ──
        // Strategy: First try Trinity Large Preview DIRECTLY as a single-model call.
        // If it fails, fall back to tiered multi-model groups.
        const PRIMARY_MODEL = 'google/gemma-3-27b-it:free';
        const FALLBACK_TIERS = [
            // Tier 1: Gemma + top free models
            ['google/gemma-4-26b-a4b-it:free', 'google/gemma-4-31b-it:free', 'openai/gpt-oss-120b:free'],
            // Tier 2: Diverse free models
            ['meta-llama/llama-3.3-70b-instruct:free', 'qwen/qwen3-next-80b-a3b-instruct:free', 'nvidia/nemotron-3-super-120b-a12b:free'],
            // Tier 3: General fallback
            ['openrouter/free', 'minimax/minimax-m2.5:free', 'google/gemma-3-27b-it:free']
        ];

        // Statically imported fetchOpenRouterWithKeyFallback 
        // to prevent dynamic import issues across environments.

        if (OPENROUTER_KEY) {
            let llmAnswer = '';
            let llmModel = '';

            // ── PRIMARY: Try Gemma 4 26B directly (single model, no fallback route) ──
            console.log(`[Marko v6] 🎯 Trying PRIMARY model: ${PRIMARY_MODEL}`);
            try {
                const primaryResult = await fetchOpenRouterWithKeyFallback({
                    model: PRIMARY_MODEL,
                    messages,
                    max_tokens: 4000,
                    temperature: 0.7,
                    top_p: 0.9,
                });

                if (primaryResult.answer) {
                    llmAnswer = primaryResult.answer;
                    llmModel = primaryResult.llmModel;
                    console.log(`[Marko v6] ✅ PRIMARY succeeded — Model: ${llmModel}`);
                } else {
                    console.warn(`[Marko v6] ⚠️ PRIMARY failed: ${primaryResult.error}`);
                }
            } catch (e: any) {
                console.error(`[Marko v6] ❌ PRIMARY exception: ${e.message}`);
            }

            // ── FALLBACK TIERS: Only if PRIMARY failed ──
            if (!llmAnswer) {
                for (let tier = 0; tier < FALLBACK_TIERS.length; tier++) {
                    if (llmAnswer) break;
                    const tierModels = FALLBACK_TIERS[tier];
                    console.log(`[Marko v6] 🔄 Trying Fallback Tier ${tier + 1}: [${tierModels.join(', ')}]`);

                    try {
                        const tierResult = await fetchOpenRouterWithKeyFallback({
                            models: tierModels,
                            route: 'fallback',
                            messages,
                            max_tokens: 4000,
                            temperature: 0.7,
                            top_p: 0.9,
                        });

                        if (tierResult.answer) {
                            llmAnswer = tierResult.answer;
                            llmModel = tierResult.llmModel;
                            console.log(`[Marko v6] ✅ Fallback Tier ${tier + 1} succeeded — Model: ${llmModel}`);
                        } else {
                            console.warn(`[Marko v6] ⚠️ Fallback Tier ${tier + 1} failed: ${tierResult.error}`);
                        }
                    } catch (e: any) {
                        console.error(`[Marko v6] ❌ Fallback Tier ${tier + 1} exception: ${e.message}`);
                    }
                }
            }

            if (llmAnswer) {
                // Log user prompt and assistant response to Supabase Marko History
                try {
                    if (userId !== 'guest') {
                        await supabase.from('marko_history').insert([
                            { user_email: userId, role: 'user', content: enhancedQuery },
                            { user_email: userId, role: 'assistant', content: llmAnswer }
                        ]);
                    }
                } catch (err) {
                    console.error('[Marko DB Insert Error]', err);
                }

                const hasTable = llmAnswer.includes('|') && llmAnswer.split('\n').filter((l: string) => l.startsWith('|')).length >= 3;
                const askedForDownload = /report|metric|analytics?|data|csv|ppt|excel|download|export|presentation/i.test(query);

                return NextResponse.json({
                    answer: llmAnswer,
                    source: 'llm',
                    model: 'marko-intelligence-v6',
                    actualModel: llmModel,
                    hasDownloadableData: hasTable && askedForDownload,
                    provenance: {
                        request_id: requestId,
                        timestamp: new Date().toISOString(),
                        engine: 'VikDash Intelligence Engine',
                    },
                }, { headers: { 'x-request-id': requestId } });
            } else {
                console.error('[Marko v6] ❌ ALL TIERS EXHAUSTED — falling back to smart fallback');
            }
        }

        // ── Fallback ──
        const answer = generateSmartFallback(query, fileContent, insightsProfilesData, publicAnalyzerData, isAskingAboutOwnBrand, externalBrand);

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
                .replace(/\s+(channel|profile|account|page|on\s+\w+|last|this|next)$/i, '')
                .trim();

            // Clean up
            if (name.endsWith("'s") || name.endsWith("’s")) name = name.slice(0, -2).trim();
            if (name.endsWith(" last")) name = name.slice(0, -5).trim();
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
        if (ads.scenario === 'no_account') {
            report += `- Status: Connected, but no active ads account found.\n`;
        } else if (ads.scenario === 'no_campaigns') {
            report += `- Status: Connected successfully, but 0 impressions or campaigns active in this date range.\n`;
        } else if (ads.totals) {
            report += `- Status: Active Campaigns Found\n`;
            report += `  - Account ID: ${ads.customerId}\n`;
            report += `  - Impressions: ${ads.totals.impressions}\n`;
            report += `  - Clicks: ${ads.totals.clicks}\n`;
            report += `  - Spend: $${ads.totals.cost}\n`;
            report += `  - CTR: ${ads.totals.ctr}\n`;
            report += `  - Conversions: ${ads.totals.conversions}\n`;
            report += `  - Revenue: $${ads.totals.revenue}\n`;
            report += `  - ROAS: ${ads.totals.roas}\n`;
            if (ads.topCampaigns && ads.topCampaigns.length > 0) {
                report += `\n  Top Campaigns:\n`;
                for (const camp of ads.topCampaigns) {
                    report += `  - "${camp.name}" (${camp.type}): Spend $${camp.spend.replace('$', '')}, Revenue $${camp.revenue.replace('$', '')}\n`;
                }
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
// Now uses the SAME LIVE logic as the Reports section (/api/profiles/fetch),
// falling back to cached frontend data only if live fetch fails.
// ═══════════════════════════════════════════════════════════════
async function fetchInsightsProfilesData(savedProfiles: Record<string, { username: string; data: any }[]>, request: Request): Promise<string> {
    let report = '';
    const platformNames: Record<string, string> = {
        youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook',
        twitter: 'Twitter / X', tiktok: 'TikTok',
    };
    let origin = new URL(request.url).origin;
    if (origin.includes('localhost')) {
        origin = origin.replace('localhost', '127.0.0.1');
    }
    let userId = 'marko_agent';
    try {
        const session = await auth();
        if (session?.user?.id) userId = session.user.id;
    } catch { }

    // Count total profiles to know if we have data
    let totalProfiles = 0;

    for (const [platform, accounts] of Object.entries(savedProfiles)) {
        if (!accounts || accounts.length === 0) continue;

        report += `\n### ${platformNames[platform] || platform} Profiles\n`;

        for (const account of accounts) {
            const username = account.username;
            if (!username) continue;
            totalProfiles++;

            let fetchedLive = false;

            // ── PRIMARY: Try to fetch LIVE data using Reports API ──
            try {
                const res = await fetch(`${origin}/api/profiles/fetch`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ platform, handle: username, userId }),
                    signal: AbortSignal.timeout(15000),
                });

                if (res.ok) {
                    const resp = await res.json();
                    if (resp && resp.success && resp.profile && resp.snapshot) {
                        const p = resp.profile;
                        const m = resp.snapshot.metrics_json ? (typeof resp.snapshot.metrics_json === 'string' ? JSON.parse(resp.snapshot.metrics_json) : resp.snapshot.metrics_json) : (resp.snapshot || {});

                        report += `\n**${p.displayName || p.handle || username}** (@${p.handle || username})\n`;
                        report += `| Metric | Value |\n|--------|-------|\n`;
                        report += `| Platform | ${platformNames[platform] || platform} |\n`;
                        report += `| Username | @${p.handle || username} |\n`;
                        report += `| Followers/Subscribers | ${formatNum(m.followers || m.subscribers || 0)} |\n`;
                        if (m.following) report += `| Following | ${formatNum(m.following)} |\n`;
                        const totalContent = m.totalPosts || m.videos || m.posts;
                        if (totalContent) report += `| Total ${platform === 'youtube' ? 'Videos' : 'Posts'} | ${formatNum(totalContent)} |\n`;
                        const totalViews = m.totalViews || m.views || m.total_views;
                        if (totalViews) report += `| Total Views | ${formatNum(totalViews)} |\n`;
                        report += `| Engagement Rate | ${(m.engagementRate || m.engagement_rate || 0).toFixed(2)}% |\n`;
                        report += `| Grade | ${m.grade || 'N/A'} |\n`;
                        report += `| Verified | ${p.verified ? 'Yes' : 'No'} |\n`;
                        if (p.bio) report += `| Bio | ${p.bio.substring(0, 200)} |\n`;
                        report += `\n---\n`;

                        console.log(`[Marko v6] ✅ Live fetch succeeded for Insights account ${username} on ${platform}`);
                        fetchedLive = true;
                    }
                }
            } catch (e: any) {
                console.error(`[Marko v6] ⚠️ Live fetch failed for Insights account ${username} on ${platform}:`, e.message);
            }

            // ── FALLBACK: If live fetch fails, use cached frontend data ──
            if (!fetchedLive) {
                const d = account.data || {};
                const displayName = d.displayName || d.name || d.channelName || username;
                const followers = d.followers || d.subscribers || 0;
                const following = d.following || 0;
                const totalPosts = d.totalPosts || d.videos || 0;
                const totalViews = d.totalViews || d.views || 0;
                const engagement = d.engagementRate || '0';
                const bio = d.bio || '';
                const grade = d.grade || 'N/A';
                const verified = d.verified ? 'Yes' : 'No';
                const handle = d.handle || `@${username}`;

                report += `\n**${displayName}** (${handle})\n`;
                report += `| Metric | Value |\n|--------|-------|\n`;
                report += `| Platform | ${platformNames[platform] || platform} |\n`;
                report += `| Username | @${username} |\n`;
                report += `| Followers/Subscribers | ${formatNum(followers)} |\n`;
                if (following) report += `| Following | ${formatNum(following)} |\n`;
                if (totalPosts) report += `| Total ${platform === 'youtube' ? 'Videos' : 'Posts'} | ${formatNum(totalPosts)} |\n`;
                if (totalViews) report += `| Total Views | ${formatNum(totalViews)} |\n`;
                report += `| Engagement Rate | ${engagement}% |\n`;
                report += `| Grade | ${grade} |\n`;
                report += `| Verified | ${verified} |\n`;
                if (bio) report += `| Bio | ${bio.substring(0, 200)} |\n`;
                report += `\n---\n`;

                console.log(`[Marko v6] 🔄 Used cached frontend data for Insights account ${username} on ${platform}`);
            }
        }
    }

    // If we had profiles but all data was empty, still list usernames
    if (totalProfiles > 0 && report.length < 100) {
        report = '\n### Your Saved Profiles\n';
        for (const [platform, accounts] of Object.entries(savedProfiles)) {
            if (!accounts || accounts.length === 0) continue;
            for (const account of accounts) {
                report += `- **${platformNames[platform] || platform}**: @${account.username}\n`;
            }
        }
    }

    console.log(`[Marko v6] Insights profiles report: ${totalProfiles} profiles, ${report.length} chars`);
    return report;
}

// ═══════════════════════════════════════════════════════════════
// Public Profiles Integration (for competitor/external brands)
// Now uses the SAME logic as the Reports section (/api/profiles/fetch)
// ═══════════════════════════════════════════════════════════════
async function fetchFromPublicAnalyzer(platform: string, username: string, request: Request): Promise<string> {
    try {
        const origin = new URL(request.url).origin;
        console.log(`[Marko v6] Fetching profile via Reports API: platform=${platform}, username=${username}`);

        // Extract user session to attribute the fetch correctly, else fallback to 'marko_agent'
        let userId = 'marko_agent';
        try {
            const session = await auth();
            if (session?.user?.id) userId = session.user.id;
        } catch { }

        const res = await fetch(`${origin}/api/profiles/fetch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ platform, handle: username, userId }),
            signal: AbortSignal.timeout(20000),
        });

        if (res.ok) {
            const resp = await res.json();
            if (resp && resp.success && resp.profile && resp.snapshot) {
                const p = resp.profile;
                const m = resp.snapshot.metrics_json || {};

                let result = `Platform: ${p.platform || platform}\n`;
                result += `Profile: ${p.displayName || p.handle || username}\n`;
                result += `Username: @${p.handle || username}\n`;
                result += `Subscribers/Followers: ${formatNum(m.followers || m.subscribers || 0)}\n`;
                result += `Following: ${formatNum(m.following || 0)}\n`;
                result += `Total Videos/Posts: ${formatNum(m.totalPosts || m.videos || m.posts || 0)}\n`;
                result += `Total Views: ${formatNum(m.totalViews || m.total_views || m.views || 0)}\n`;
                result += `Engagement Rate: ${(m.engagementRate || m.engagement_rate || 0).toFixed(2)}%\n`;
                result += `Description: ${(p.bio || 'N/A').substring(0, 300)}\n`;
                result += `Verified: ${p.verified ? 'Yes' : 'No'}\n`;
                result += `Profile URL: ${p.profileUrl || 'N/A'}\n`;

                // Recent content (if available in the snapshot)
                const recent = resp.snapshot.recent_posts_json || resp.snapshot.recent_posts;
                if (recent && Array.isArray(recent) && recent.length > 0) {
                    result += `\nRecent Content:\n`;
                    for (const post of recent.slice(0, 5)) {
                        result += `  - "${(post.title || post.caption || 'Untitled').substring(0, 80)}" — Views: ${formatNum(post.views || 0)}, Likes: ${formatNum(post.likes || 0)}\n`;
                    }
                }

                console.log(`[Marko v6] ✅ Reports API returned data for ${username}: ${formatNum(m.followers || 0)} followers`);
                return result;
            }
        } else {
            const errText = await res.text();
            console.error(`[Marko v6] Reports API returned ${res.status}:`, errText.substring(0, 200));
        }
    } catch (e: any) {
        console.error('[Marko public fetch Error]', e.message);
    }
    return '';
}

// ═══════════════════════════════════════════════════════════════
// Web Search (silent)
// ═══════════════════════════════════════════════════════════════
function shouldSearchWeb(query: string): boolean {
    const q = query.toLowerCase();
    const triggers = ['latest', 'trending', 'news', 'today', 'current', 'recent',
        'what', 'who', 'how', 'competitor', 'market', 'industry', 'best', 'top',
        'benchmark', '2024', '2025', '2026', 'price', 'cost', 'rate', 'update', 'compare', 'difference'];
    return triggers.some(t => q.includes(t)) || q.length > 20; // broad fallback for web data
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
function generateSmartFallback(query: string, fileContent?: string, accountsData?: string, publicData?: string, isAskingAboutOwnBrand?: boolean, externalBrand?: any): string {

    // Explicit User Defined Errors For Missing Data
    if (isAskingAboutOwnBrand && !externalBrand && (!accountsData || accountsData.length < 50)) {
        return `You haven't connected any accounts in your VikDash Insights platform yet. Please share the link or username of the account you need the analytics report for, and I will analyze it directly.`;
    }

    if (externalBrand && (!publicData || publicData.length < 50)) {
        return `I couldn't locate the data for **${externalBrand.name}**. Please share the exact link or username of the account you want me to analyze.`;
    }

    if (isAskingAboutOwnBrand && accountsData && accountsData.length > 50) {
        return `📊 **Your Brand Analytics Report**\n\nI've retrieved your Insights connected accounts data. Here's what I found:\n\n${accountsData}\n\n### Next Steps:\n1. Review the metrics across all platforms\n2. Identify growth opportunities\n3. Ask me to generate a detailed CSV or presentation report\n\n📍 *Marko Intelligence Engine — VikDash*`;
    }

    if (externalBrand && publicData && publicData.length > 50) {
        return `📊 **Public Profile Analysis**\n\nI've retrieved the profile data. Here's what I found:\n\n${publicData}\n\n### Next Steps:\n1. Review the metrics and engagement rates\n2. Compare with industry benchmarks\n3. Ask me to generate a detailed CSV or PPT report\n\n📍 *Marko Intelligence Engine — VikDash*`;
    }

    if (fileContent) {
        const lines = fileContent.split('\n').filter(l => l.trim());
        return `📊 **File Analysis Complete**\n\nI've processed your file and analyzed **${lines.length}** data points.\n\n${lines.slice(0, 5).map(l => `• ${l.slice(0, 120)}`).join('\n')}\n\nWould you like a detailed breakdown or export in CSV/Excel format?\n\n📍 *Marko Intelligence Engine — VikDash*`;
    }

    // Generic fallback for unintelligible queries when LLM is down
    return `⚠️ **AI Brain Connection Error**\n\nI couldn't process this request through my AI model at this moment. Please refresh the page to continue.`;
}
