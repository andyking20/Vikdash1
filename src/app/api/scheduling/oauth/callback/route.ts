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

        if (platform === 'meta' || platform === 'facebook' || platform === 'instagram' || platform === 'threads') {
            tokenData = await exchangeMetaToken(code, request);
        } else if (platform === 'youtube' || platform === 'google') {
            tokenData = await exchangeGoogleToken(code, request);
        } else if (platform === 'tiktok') {
            tokenData = await exchangeTikTokToken(code, request);
        } else {
            tokenData = await exchangeMetaToken(code, request);
        }

        if (!tokenData || !tokenData.access_token) {
            throw new Error('Token exchange failed — no access_token in response');
        }

        // Save token to Supabase
        if (userEmail) {
            const providerName = platform === 'youtube' ? 'google' : 
                                 (['instagram', 'facebook', 'threads'].includes(platform)) ? 'facebook' : platform;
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
            } catch (dbErr) { console.error('DB save failed:', dbErr); }
        }

        // Fetch user profile
        let userName = 'Social Account';
        let userPicture = '';
        let userId = 'unknown';
        
        if (['meta', 'facebook', 'instagram', 'threads'].includes(platform)) {
            try {
                const profileRes = await fetch(`https://graph.facebook.com/v21.0/me?fields=id,name,picture.type(large)&access_token=${tokenData.access_token}`);
                if (profileRes.ok) {
                    const profile = await profileRes.json();
                    userName = profile.name || '';
                    userId = profile.id || '';
                    userPicture = profile.picture?.data?.url || '';
                }
            } catch (profileErr) { console.error('Profile fetch failed:', profileErr); }
        }

        // Register SINGLE channel
        if (userEmail) {
            const requestedPlatform = exactRequestedPlatform || platform;
            try {
                const suffix = requestedPlatform === 'instagram' ? ' (IG)' : (requestedPlatform === 'threads' ? ' (Threads)' : (requestedPlatform === 'facebook' ? ' Page' : ''));
                await addChannel({
                    userId: userEmail,
                    platformId: requestedPlatform as any,
                    accountName: userName + suffix,
                    accountHandle: userName ? `@${userName.toLowerCase().replace(/\s+/g, '')}` : undefined,
                    avatarUrl: userPicture || undefined,
                    accessToken: tokenData.access_token || undefined,
                    metadata: { providerUserId: userId }
                });
            } catch (e) { console.error('Backend channel auto-register failed:', e); }
        }

        return new NextResponse(renderHTML(
            `Connection Successful`,
            `Your account has been securely linked to VikDash. Access and insights are active.`,
            'success',
            undefined,
            redirectDest,
            { userName, userPicture, userId, platform: exactRequestedPlatform || platform },
            tokenData.access_token || ''
        ), { headers: { 'Content-Type': 'text/html' } });

    } catch (err: any) {
        return new NextResponse(renderHTML('❌ Token Exchange Failed', err.message, 'error', undefined, redirectDest), { headers: { 'Content-Type': 'text/html' } });
    }
}

function detectPlatform(state: string): string {
    const platformMatch = state.match(/__platform_([a-zA-Z0-9]+)/);
    if (platformMatch) {
        const p = platformMatch[1];
        if (['facebook', 'instagram', 'threads', 'meta'].includes(p)) return p === 'meta' ? 'facebook' : p;
        if (p === 'youtube' || p === 'google') return 'youtube';
        if (p === 'tiktok') return 'tiktok';
        return p;
    }
    return 'facebook';
}

async function exchangeMetaToken(code, req) {
    const proto = req.headers.get('x-forwarded-proto') || 'http';
    const host = req.headers.get('host') || 'localhost:3000';
    const callbackUri = `${process.env.NEXT_PUBLIC_URL_OVERRIDE || (proto+'://'+host)}/api/scheduling/oauth/callback`;
    const res = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?client_id=${process.env.META_CLIENT_ID}&client_secret=${process.env.META_CLIENT_SECRET}&redirect_uri=${callbackUri}&code=${code}`);
    return await res.json();
}

async function exchangeGoogleToken(code, req) {
    const proto = req.headers.get('x-forwarded-proto') || 'http';
    const host = req.headers.get('host') || 'localhost:3000';
    const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({
        code, client_id: process.env.GOOGLE_CLIENT_ID || '', client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
        redirect_uri: `${process.env.NEXT_PUBLIC_URL_OVERRIDE || (proto+'://'+host)}/api/scheduling/oauth/callback`, grant_type: 'authorization_code'
    }) });
    return await res.json();
}

async function exchangeTikTokToken(code, req) {
    const proto = req.headers.get('x-forwarded-proto') || 'http';
    const host = req.headers.get('host') || 'localhost:3000';
    const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', { method: 'POST', body: new URLSearchParams({
        client_key: process.env.TIKTOK_CLIENT_KEY || '', client_secret: process.env.TIKTOK_CLIENT_SECRET || '',
        code, grant_type: 'authorization_code', redirect_uri: `${process.env.NEXT_PUBLIC_URL_OVERRIDE || (proto+'://'+host)}/api/scheduling/oauth/callback`
    }) });
    return await res.json();
}

function renderHTML(title, message, status, tp, redirectTo, userProfile, fullAccessToken) {
    const accentColor = status === 'success' ? '#8B5CF6' : '#EF4444';
    const profileJSON = JSON.stringify(userProfile);
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>VikDash | Auth</title>
    <style>body{background:#030712;color:#fff;font-family:Inter,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}.card{background:#111827;padding:2.5rem;border-radius:24px;border:1px solid rgba(255,255,255,0.1);text-align:center;max-width:400px;width:100%}.icon{width:64px;height:64px;border-radius:50%;background:${accentColor}20;color:${accentColor};display:flex;align-items:center;justify-content:center;margin:0 auto 1.5rem;font-size:32px}.bar{height:4px;background:rgba(255,255,255,0.1);border-radius:10px;overflow:hidden;margin:1.5rem 0}.fill{height:100%;width:0;background:${accentColor};animation:load 1.3s forwards}@keyframes load{to{width:100%}}</style></head>
    <body><div class="card"><div class="icon">${status==='success'?'✓':'✕'}</div><h1 style="font-size:1.25rem">${title}</h1><p style="color:#9CA3AF;font-size:0.875rem">${message}</p><div class="bar"><div class="fill"></div></div><div style="font-size:0.75rem;color:#6B7280">Redirecting to Dashboard...</div></div>
    <script>(function(){ var profile=${profileJSON}; if(!profile||!profile.userName)return; var p=profile.platform||'facebook'; var s=(p==='instagram'?' (IG)':(p==='threads'?' (Threads)':(p==='facebook'?' Page':'')));
    fetch('/api/scheduling/channels',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({platformId:p,accountName:profile.userName+s,accountHandle:'@'+profile.userName.toLowerCase().replace(/\\s+/g,''),avatarUrl:profile.userPicture,accessToken:'${fullAccessToken}',metadata:{sourceUserId:profile.userId}})}).catch(e=>console.error(e));
    })();setTimeout(()=>window.location.href='${redirectTo}',1300);</script></body></html>`;
}
