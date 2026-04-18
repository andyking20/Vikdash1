import { NextResponse, NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { addChannel, getChannels } from '@/lib/scheduling-db';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mock.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'mock'
);

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    if (error) {
        console.error(`[OAuth Callback] Error: ${error} — ${errorDescription}`);
        return new NextResponse(renderHTML(
            '❌ OAuth Authorization Failed',
            `Error: ${error}. ${errorDescription || 'Please try again.'}`,
            'error',
            undefined,
            '/schedule/settings'
        ), { headers: { 'Content-Type': 'text/html' } });
    }

    if (!code) {
        return new NextResponse(renderHTML(
            '❌ No Authorization Code',
            'No authorization code returned from provider. Please try connecting again.',
            'error',
            undefined,
            '/schedule/settings'
        ), { headers: { 'Content-Type': 'text/html' } });
    }

    // Detect platform from state parameter or scope
    const scope = searchParams.get('scope');
    let platform = detectPlatform(state || '');
    
    // Safely fallback if state was dropped but scope contains Google/YouTube
    if (platform === 'meta' && scope && scope.includes('googleapis.com')) {
        platform = 'youtube';
    }
    
    // Also extract the EXACT requested platform without normalization
    let exactRequestedPlatform = platform;
    const exactMatch = (state || '').match(/__platform_([a-zA-Z0-9]+)/);
    if (exactMatch) exactRequestedPlatform = exactMatch[1];
    
    // Parse redirect destination from state (encoded as __dest_base64)
    let redirectDest = '/schedule/settings';
    if (state && state.includes('__dest_')) {
        try {
            const destPart = state.split('__dest_')[1];
            redirectDest = Buffer.from(destPart, 'base64').toString('utf-8') || '/schedule/settings';
        } catch { /* fallback */ }
    }
    console.log(`[OAuth Callback] Received code for platform: ${platform}, redirect: ${redirectDest}`);

    // VALIDATION: Ensure platform is recognized to prevent garbage data in DB
    const KNOWN_PLATFORMS = ['meta', 'facebook', 'instagram', 'youtube', 'google', 'tiktok', 'threads', 'twitter', 'x', 'linkedin'];
    if (!KNOWN_PLATFORMS.includes(platform.toLowerCase())) {
        console.warn(`[OAuth Callback] ⚠️ Unknown platform detected: ${platform}. Defaulting to meta.`);
        platform = 'meta';
    }
    if (exactRequestedPlatform && !KNOWN_PLATFORMS.includes(exactRequestedPlatform.toLowerCase())) {
        exactRequestedPlatform = platform;
    }

    // Get the logged-in user's email for saving the token
    let userEmail = '';
    try {
        const session: any = await auth();
        userEmail = session?.user?.email || '';
    } catch (e) {
        console.error('[OAuth Callback] Could not get session:', e);
    }

    // ═══════════════════════════════════════════
    // Exchange the auth code for an access token
    // ═══════════════════════════════════════════
    try {
        let tokenData: any = null;

        if (platform === 'meta' || platform === 'facebook' || platform === 'instagram') {
            tokenData = await exchangeMetaToken(code, request);
        } else if (platform === 'youtube' || platform === 'google') {
            tokenData = await exchangeGoogleToken(code, request);
        } else if (platform === 'tiktok') {
            tokenData = await exchangeTikTokToken(code, request);
        } else {
            // Attempt Meta as default since that's the most common flow
            tokenData = await exchangeMetaToken(code, request);
        }

        if (!tokenData || !tokenData.access_token) {
            throw new Error('Token exchange failed — no access_token in response');
        }

        console.log(`[OAuth Callback] ✅ Token obtained for ${platform}. Token type: ${tokenData.token_type}, expires: ${tokenData.expires_in}s`);

        // ═══════════════════════════════════════════
        // Save token to Supabase for persistence
        // ═══════════════════════════════════════════
        if (userEmail) {
            const providerName = platform === 'youtube' ? 'google' : 
                                 (platform === 'instagram' || platform === 'facebook') ? 'facebook' : platform;
            try {
                await supabase.from('vikdash_provider_tokens').upsert({
                    user_email: userEmail,
                    provider: providerName,
                    access_token: tokenData.access_token,
                    refresh_token: tokenData.refresh_token || null,
                    token_type: tokenData.token_type || 'bearer',
                    expires_in: tokenData.expires_in || null,
                    updated_at: new Date().toISOString(),
                }, { onConflict: 'user_email, provider' });

                console.log(`[OAuth Callback] ✅ Token saved to DB for ${userEmail} / ${providerName}`);
            } catch (dbErr) {
                console.error('[OAuth Callback] DB save failed (non-critical):', dbErr);
            }

            // For Meta: also attempt to get a long-lived token (60 days)
            if (providerName === 'facebook' && tokenData.access_token) {
                try {
                    const longLivedRes = await fetch(
                        `https://graph.facebook.com/v21.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${process.env.META_CLIENT_ID}&client_secret=${process.env.META_CLIENT_SECRET}&fb_exchange_token=${tokenData.access_token}`
                    );
                    if (longLivedRes.ok) {
                        const longLivedData = await longLivedRes.json();
                        if (longLivedData.access_token) {
                            console.log(`[OAuth Callback] ✅ Long-lived Meta token obtained (${longLivedData.expires_in}s)`);
                            await supabase.from('vikdash_provider_tokens').upsert({
                                user_email: userEmail,
                                provider: 'facebook',
                                access_token: longLivedData.access_token,
                                refresh_token: null,
                                token_type: longLivedData.token_type || 'bearer',
                                expires_in: longLivedData.expires_in || 5184000,
                                updated_at: new Date().toISOString(),
                            }, { onConflict: 'user_email, provider' });
                        }
                    }
                } catch (llErr) {
                    console.error('[OAuth Callback] Long-lived token exchange failed (non-critical):', llErr);
                }
            }
        } else {
            console.warn('[OAuth Callback] ⚠️ No user email — token NOT saved to DB. User must be logged in.');
        }

        // ═══════════════════════════════════════════
        // Fetch connected user profile info
        // ═══════════════════════════════════════════
        let userName = '';
        let userPicture = '';
        let userId = '';
        
        if (platform === 'meta' || platform === 'facebook' || platform === 'instagram') {
            try {
                const profileRes = await fetch(`https://graph.facebook.com/v21.0/me?fields=id,name,picture.type(large)&access_token=${tokenData.access_token}`);
                if (profileRes.ok) {
                    const profile = await profileRes.json();
                    userName = profile.name || '';
                    userId = profile.id || '';
                    userPicture = profile.picture?.data?.url || '';
                    console.log(`[OAuth Callback] ✅ Got Meta profile: ${userName} (ID: ${userId})`);
                }
            } catch (profileErr) {
                console.error('[OAuth Callback] Meta profile fetch failed (non-critical):', profileErr);
            }
        } else if (platform === 'tiktok') {
            try {
                const profileRes = await fetch('https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name', {
                    headers: { 'Authorization': `Bearer ${tokenData.access_token}` }
                });
                if (profileRes.ok) {
                    const profile = await profileRes.json();
                    if (profile.data && profile.data.user) {
                        const user = profile.data.user;
                        userName = user.display_name || '';
                        userId = user.open_id || '';
                        userPicture = user.avatar_url || '';
                        console.log(`[OAuth Callback] ✅ Got TikTok profile: ${userName} (ID: ${userId})`);
                    } else if (tokenData.open_id) {
                        // Fallback if user info fails but we have tokenData defaults
                        userName = 'TikTok User';
                        userId = tokenData.open_id;
                    }
                }
            } catch (profileErr) {
                console.error('[OAuth Callback] TikTok profile fetch failed (non-critical):', profileErr);
            }
        }

        // ═══════════════════════════════════════════
        // Auto-Register Channels in Backend
        // ═══════════════════════════════════════════
        if (userEmail) {
            let platformsToRegister = [exactRequestedPlatform || platform];
            // Normalize meta to facebook if exact is missing
            if (platformsToRegister[0] === 'meta') platformsToRegister = ['facebook'];
            
            // Final sanitize: remove any corrupted strings that aren't clean account IDs
            platformsToRegister = platformsToRegister.filter(p => !p.includes('_') && !p.includes('dest'));
            
            try {
                const existingChannels = await getChannels(userEmail);
                for (const pid of platformsToRegister) {
                    const suffix = '';
                    const accountName = userName ? userName + suffix : pid;
                    
                    const existing = existingChannels.find((c: any) => c.platformId === pid && c.userId === userEmail && c.accountName === accountName);
                    if (!existing) {
                        await addChannel({
                            userId: userEmail,
                            platformId: pid as any,
                            accountName: accountName,
                            accountHandle: userName ? `@${userName.toLowerCase().replace(/\s+/g, '')}` : undefined,
                            avatarUrl: userPicture || undefined,
                            accessToken: tokenData.access_token || undefined,
                            metadata: { providerUserId: userId }
                        });
                        console.log(`[OAuth Callback] ✅ Backend channel registered for ${pid}`);
                    }
                }
            } catch (e) {
                console.error('[OAuth Callback] Backend channel register failed:', e);
            }
        }

        // ═══════════════════════════════════════════
        // Success page — auto register channel + redirect
        // ═══════════════════════════════════════════
        const platformLabel = platform === 'meta' || platform === 'facebook' ? 'Meta (Facebook/Instagram)' :
                              platform === 'youtube' ? 'YouTube' :
                              platform === 'tiktok' ? 'TikTok' : platform;

        return new NextResponse(renderHTML(
            `✅ ${platformLabel} Connected Successfully!`,
            `Your ${platformLabel} account has been securely linked to VikDash. Analytics, insights, and scheduling are now active for this account.`,
            'success',
            tokenData.access_token ? tokenData.access_token.substring(0, 15) + '...' : 'secured',
            redirectDest,
            { userName, userPicture, userId, platform: exactRequestedPlatform },
            tokenData.access_token || ''
        ), { headers: { 'Content-Type': 'text/html' } });

    } catch (err: any) {
        console.error('[OAuth Callback] Token exchange error:', err);
        return new NextResponse(renderHTML(
            '❌ Token Exchange Failed',
            `Could not complete the connection: ${err.message}. Please try again.`,
            'error',
            undefined,
            redirectDest
        ), { headers: { 'Content-Type': 'text/html' } });
    }
}

// ═══════════════════════════════════════════
// Platform Detection from State
// ═══════════════════════════════════════════
function detectPlatform(state: string): string {
    // Parse platform from state parameter: vikdash_state_XXXXX__platform_meta__dest_base64
    const platformMatch = state.match(/__platform_([a-zA-Z0-9]+)/);
    if (platformMatch) {
        const p = platformMatch[1];
        // Normalize platform names
        if (p === 'meta' || p === 'facebook' || p === 'instagram') return 'meta';
        if (p === 'youtube' || p === 'google') return 'youtube';
        if (p === 'tiktok') return 'tiktok';
        if (p === 'twitter' || p === 'x') return 'twitter';
        return p;
    }
    // Fallback: default to 'meta' for backward compatibility
    return 'meta';
}

// ═══════════════════════════════════════════
// Meta Token Exchange
// ═══════════════════════════════════════════
async function exchangeMetaToken(code: string, request: NextRequest): Promise<any> {
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const host = request.headers.get('host') || 'localhost:3000';
    const baseUrl = process.env.NEXT_PUBLIC_URL_OVERRIDE || `${protocol}://${host}`;
    const callbackUri = `${baseUrl}/api/scheduling/oauth/callback`;
    
    const tokenUrl = `https://graph.facebook.com/v21.0/oauth/access_token`;
    const params = new URLSearchParams({
        client_id: process.env.META_CLIENT_ID || '',
        client_secret: process.env.META_CLIENT_SECRET || '',
        redirect_uri: callbackUri,
        code: code,
    });

    console.log(`[Meta Token] Exchanging code at ${tokenUrl}`);
    const res = await fetch(`${tokenUrl}?${params.toString()}`);
    
    if (!res.ok) {
        const errBody = await res.text();
        console.error(`[Meta Token] Error ${res.status}: ${errBody}`);
        throw new Error(`Meta token exchange failed (${res.status}): ${errBody}`);
    }

    return await res.json();
}

// ═══════════════════════════════════════════
// Google/YouTube Token Exchange
// ═══════════════════════════════════════════
async function exchangeGoogleToken(code: string, request: NextRequest): Promise<any> {
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const host = request.headers.get('host') || 'localhost:3000';
    const baseUrl = process.env.NEXT_PUBLIC_URL_OVERRIDE || `${protocol}://${host}`;
    const callbackUri = `${baseUrl}/api/scheduling/oauth/callback`;
    
    const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            code: code,
            client_id: process.env.YOUTUBE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || '',
            client_secret: process.env.YOUTUBE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET || '',
            redirect_uri: callbackUri,
            grant_type: 'authorization_code',
        }),
    });

    if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Google token exchange failed (${res.status}): ${errBody}`);
    }

    return await res.json();
}

// ═══════════════════════════════════════════
// TikTok Token Exchange
// ═══════════════════════════════════════════
async function exchangeTikTokToken(code: string, request: NextRequest): Promise<any> {
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const host = request.headers.get('host') || 'localhost:3000';
    const baseUrl = process.env.NEXT_PUBLIC_URL_OVERRIDE || `${protocol}://${host}`;
    
    const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_key: process.env.TIKTOK_CLIENT_KEY || '',
            client_secret: process.env.TIKTOK_CLIENT_SECRET || '',
            code: code,
            grant_type: 'authorization_code',
            redirect_uri: `${baseUrl}/api/scheduling/oauth/callback`,
        }),
    });

    if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`TikTok token exchange failed (${res.status}): ${errBody}`);
    }

    return await res.json();
}

// ═══════════════════════════════════════════
// HTML Renderer
// ═══════════════════════════════════════════
function renderHTML(
    title: string, message: string, status: 'success' | 'error', 
    tokenPreview?: string, redirectTo?: string,
    userProfile?: { userName: string; userPicture: string; userId: string; platform: string },
    fullAccessToken?: string
): string {
    const redirectPath = redirectTo || '/schedule/settings';
    const color = status === 'success' ? '#00E676' : '#ff5252';
    const icon = status === 'success' ? '✅' : '❌';
    const profileJSON = userProfile ? JSON.stringify(userProfile) : 'null';
    const safeToken = fullAccessToken || '';
    
    return `<!DOCTYPE html>
<html>
<head>
    <title>VikDash — OAuth ${status === 'success' ? 'Success' : 'Error'}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Inter', -apple-system, sans-serif;
            background: linear-gradient(135deg, #0a0a1a 0%, #1a1a3e 50%, #0a0a1a 100%);
            color: #fff;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .card {
            background: rgba(255,255,255,0.05);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 20px;
            padding: 48px;
            max-width: 500px;
            text-align: center;
        }
        .icon { font-size: 48px; margin-bottom: 16px; }
        h2 { color: ${color}; font-size: 22px; margin-bottom: 12px; }
        p { color: rgba(255,255,255,0.7); font-size: 15px; line-height: 1.6; margin-bottom: 20px; }
        .token-preview {
            background: rgba(0,230,118,0.1);
            border: 1px solid rgba(0,230,118,0.3);
            border-radius: 10px;
            padding: 12px;
            font-family: monospace;
            font-size: 13px;
            color: #00E676;
            margin-bottom: 20px;
        }
        .redirect-note { font-size: 13px; color: rgba(255,255,255,0.4); }
        .spinner { 
            display: inline-block; width: 16px; height: 16px; 
            border: 2px solid rgba(255,255,255,0.3); border-top-color: ${color};
            border-radius: 50%; animation: spin 1s linear infinite; margin-right: 8px; vertical-align: middle;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
    </style>
</head>
<body>
    <div class="card">
        <div class="icon">${icon}</div>
        <h2>${title}</h2>
        <p>${message}</p>
        ${tokenPreview ? `<div class="token-preview">🔐 Token: ${tokenPreview}</div>` : ''}
        <p class="redirect-note"><span class="spinner"></span>Redirecting to VikDash in 3 seconds...</p>
    </div>
    <script>
        // Auto-save connected account to localStorage
        (function() {
            var profile = ${profileJSON};
            if (profile && profile.userName) {
                try {
                    // Save to vikdash_connected_sources (for Sources page)
                    var sources = JSON.parse(localStorage.getItem('vikdash_connected_sources') || '[]');
                    var platformMap = {
                        'meta': ['facebook', 'instagram', 'threads'],
                        'facebook': ['facebook', 'instagram', 'threads'],
                        'instagram': ['instagram'],
                        'youtube': ['youtube'],
                        'tiktok': ['tiktok']
                    };
                    var platforms = platformMap[profile.platform] || [profile.platform];
                    
                    // Save to vikdash_connected_sources (for Sources page)
                    var sources = JSON.parse(localStorage.getItem('vikdash_connected_sources') || '[]');
                    platforms.forEach(function(p) {
                        if (sources.indexOf(p) === -1) sources.push(p);
                    });
                    localStorage.setItem('vikdash_connected_sources', JSON.stringify(sources));
                    
                    // Save profile for channel display
                    var channels = JSON.parse(localStorage.getItem('vikdash_meta_channels') || '[]');
                    
                    // Create an entry for each supported Meta platform
                    platforms.forEach(function(pid) {
                        var suf = '';
                        if (pid === 'instagram') suf = ' (IG)';
                        else if (pid === 'threads') suf = ' (Threads)';
                        else if (pid === 'facebook') suf = ' Page';
                        else if (pid === 'tiktok') suf = ' (TikTok)';
                        else if (pid === 'youtube') suf = ' (YT)';

                        var existingIdx = channels.findIndex(function(c) { return c.platform === pid && c.userId === profile.userId; });
                        var ch = {
                            id: profile.userId + '_' + pid, // Unique ID for the channel
                            userId: profile.userId,
                            userName: profile.userName + suf,
                            userPicture: profile.userPicture,
                            platformId: pid,
                            platform: pid,
                            isActive: true,
                            connectedAt: new Date().toISOString()
                        };
                        
                        if (existingIdx >= 0) {
                            channels[existingIdx] = ch; // Update existing
                        } else {
                            channels.push(ch); // Add new
                        }
                    });
                    
                    localStorage.setItem('vikdash_meta_channels', JSON.stringify(channels));
                    
                    // Auto-register each platform as a scheduling channel via API
                    // CRITICAL: Include the access token so the channel can publish
                    var oauthToken = '${safeToken}';
                    platforms.forEach(function(pid) {
                        var suffix = '';
                        if (pid === 'instagram') suffix = ' (IG)';
                        else if (pid === 'threads') suffix = ' (Threads)';
                        else if (pid === 'facebook') suffix = ' Page';
                        else if (pid === 'tiktok') suffix = ' (TikTok)';
                        else if (pid === 'youtube') suffix = ' (YT)';

                        fetch('/api/scheduling/channels', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                platformId: pid,
                                accountName: profile.userName + suffix,
                                accountHandle: '@' + profile.userName.toLowerCase().replace(/\\s+/g, ''),
                                avatarUrl: profile.userPicture,
                                accessToken: oauthToken,
                                metadata: { facebookUserId: profile.userId }
                            })
                        }).catch(function(e) { console.error('Channel register failed:', e); });
                    });
                    
                    console.log('[VikDash] Auto-registered:', profile.userName);
                } catch(e) { console.error('[VikDash] Save failed:', e); }
            }
        })();
        
        // Notify parent/opener window if exists
        if (window.opener) {
            window.opener.postMessage({ type: 'vikdash-oauth-${status}', platform: '${userProfile?.platform || 'meta'}' }, '*');
        }
        setTimeout(function() {
            window.location.href = '${redirectPath}';
        }, 3000);
    </script>
</body>
</html>`;
}

