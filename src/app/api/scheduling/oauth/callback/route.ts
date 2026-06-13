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
    const state = searchParams.get('state') || '';
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    if (error) {
        return new NextResponse(renderHTML('❌ Authentication Failed', errorDescription || error, 'error', '/schedule/settings'), { headers: { 'Content-Type': 'text/html' } });
    }
    if (!code) {
        return new NextResponse(renderHTML('❌ No Auth Code', 'Authorization code was not provided.', 'error', '/schedule/settings'), { headers: { 'Content-Type': 'text/html' } });
    }

    // 1. Identify platforms from state
    const requestedPlatform = state.match(/__platform_([a-zA-Z0-9]+)/)?.[1] || 'facebook';
    const redirectDest = state.includes('__dest_') ? Buffer.from(state.match(/__dest_([a-zA-Z0-9+=/]+)/)?.[1] || '', 'base64').toString('utf-8') : '/schedule/settings';
    
    // Bridge data parsing
    const originHost = state.includes('__origin_') ? Buffer.from(state.match(/__origin_([a-zA-Z0-9+=/]+)/)?.[1] || '', 'base64').toString('utf-8') : '';
    const bridgedUid = state.includes('__uid_') ? Buffer.from(state.match(/__uid_([a-zA-Z0-9+=/]+)/)?.[1] || '', 'base64').toString('utf-8') : '';
    
    // Final redirect destination (send user back to their original domain to preserve cookies)
    const finalRedirect = originHost ? `${originHost}${redirectDest}` : redirectDest;
    
    // 2. Map requested platform to API provider (e.g. threads -> facebook API)
    let apiProvider = requestedPlatform;
    if (['instagram', 'threads', 'facebook', 'meta'].includes(requestedPlatform)) apiProvider = 'meta';

    try {
        const session: any = await auth();
        // If session dropped due to cross-domain redirect, use the bridged UID from the state
        const userEmail = session?.user?.email || bridgedUid || '';

        // 3. Exchange Token
        let tokenData: any = null;
        if (apiProvider === 'meta') tokenData = await exchangeMetaToken(code, request);
        else if (apiProvider === 'youtube') tokenData = await exchangeGoogleToken(code, request);
        else if (apiProvider === 'tiktok') tokenData = await exchangeTikTokToken(code, request);
        else if (apiProvider === 'linkedin') tokenData = await exchangeLinkedInToken(code, request);
        else throw new Error(`Unsupported API provider: ${apiProvider}`);

        if (!tokenData?.access_token) {
            console.error("Token Exchange Failed. Response:", tokenData);
            throw new Error(`Token API Response: ${JSON.stringify(tokenData)}`);
        }

        // 4. Persistence for background use
        if (userEmail) {
            const dbProvider = requestedPlatform === 'threads' ? 'threads' : (apiProvider === 'meta' ? 'facebook' : apiProvider);
            await supabase.from('vikdash_provider_tokens').upsert({
                user_email: userEmail,
                provider: dbProvider,
                access_token: tokenData.access_token,
                refresh_token: tokenData.refresh_token || null,
                updated_at: new Date().toISOString(),
            }, { onConflict: 'user_email, provider' });
        }

        // 5. Fetch Profile & Register
        let userName = 'User';
        let userPicture = '';
        let providerUserId = 'unknown';

        if (requestedPlatform === 'threads') {
            const res = await fetch(`https://graph.threads.net/v1.0/me?fields=id,username,threads_profile_picture_url&access_token=${tokenData.access_token}`);
            if (res.ok) {
                const p = await res.json();
                userName = p.username || 'Threads User';
                providerUserId = p.id;
                userPicture = p.threads_profile_picture_url || '';
            }
            if (userEmail) {
                await addChannel({
                    userId: userEmail,
                    platformId: 'threads',
                    accountName: userName + ' (Threads)',
                    accountHandle: '@' + userName,
                    avatarUrl: userPicture,
                    accessToken: tokenData.access_token,
                    metadata: { providerUserId }
                });
            }
        } else if (apiProvider === 'meta') {
            // Meta includes Facebook and Instagram logic
            // We MUST fetch Pages (accounts) as standard User Profile posting is deprecated/blocked
            const pagesRes = await fetch(`https://graph.facebook.com/v21.0/me/accounts?fields=name,id,access_token,picture.type(large),instagram_business_account{id,username,name,profile_picture_url}&access_token=${tokenData.access_token}`);
            const pagesData = await pagesRes.json();
            
            if (pagesData.data && pagesData.data.length > 0) {
                for (const page of pagesData.data) {
                    // Register Facebook Page
                    if (requestedPlatform === 'facebook') {
                        await addChannel({
                            userId: userEmail,
                            platformId: 'facebook',
                            accountName: page.name,
                            accountHandle: 'Page',
                            avatarUrl: page.picture?.data?.url || '',
                            accessToken: page.access_token, // PAGE ACCESS TOKEN
                            metadata: { pageId: page.id }
                        });
                        userName = page.name;
                        userPicture = page.picture?.data?.url || '';
                    }

                    // Register Linked Instagram Business Account
                    if (requestedPlatform === 'instagram' && page.instagram_business_account) {
                        const ig = page.instagram_business_account;
                        await addChannel({
                            userId: userEmail,
                            platformId: 'instagram',
                            accountName: ig.name || ig.username,
                            accountHandle: '@' + ig.username,
                            avatarUrl: ig.profile_picture_url || '',
                            accessToken: tokenData.access_token, // IG uses User token but with Page permissions
                            metadata: { igId: ig.id }
                        });
                        userName = ig.name || ig.username;
                        userPicture = ig.profile_picture_url || '';
                    }
                }
            } else {
                // Fallback to user profile if no pages (will likely fail for posting, but good for testing)
                const res = await fetch(`https://graph.facebook.com/v21.0/me?fields=id,name,picture.type(large)&access_token=${tokenData.access_token}`);
                if (res.ok) {
                    const p = await res.json();
                    userName = p.name;
                    providerUserId = p.id;
                    userPicture = p.picture?.data?.url || '';
                }
                const suffix = (requestedPlatform === 'instagram' ? ' (IG)' : (requestedPlatform === 'threads' ? ' (Threads)' : (requestedPlatform === 'facebook' ? ' Profile (Restricted)' : '')));
                if (userEmail) {
                    await addChannel({
                        userId: userEmail,
                        platformId: requestedPlatform as any,
                        accountName: userName + suffix,
                        accountHandle: '@' + userName.toLowerCase().replace(/\s+/g, ''),
                        avatarUrl: userPicture,
                        accessToken: tokenData.access_token,
                        metadata: { providerUserId }
                    });
                }
            }
        } else if (apiProvider === 'tiktok') {
            if (tokenData.access_token === 'mock_sandbox_token') {
                userName = 'TikTok Sandbox Creator';
                providerUserId = 'sandbox_user_123';
                userPicture = '/icons/platforms/tiktok.svg';
            } else {
                const res = await fetch('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url', { headers: { Authorization: `Bearer ${tokenData.access_token}` } });
                if (res.ok) {
                    const { data } = await res.json();
                    userName = data.user.display_name;
                    providerUserId = data.user.open_id;
                    userPicture = data.user.avatar_url;
                }
            }
            if (userEmail) {
                await addChannel({
                    userId: userEmail,
                    platformId: 'tiktok',
                    accountName: userName + ' (TikTok)',
                    accountHandle: '@' + userName.toLowerCase().replace(/\s+/g, ''),
                    avatarUrl: userPicture,
                    accessToken: tokenData.access_token,
                    metadata: { providerUserId }
                });
            }
        } else if (apiProvider === 'youtube') {
            const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { 
                headers: { Authorization: `Bearer ${tokenData.access_token}` } 
            });
            if (res.ok) {
                const data = await res.json();
                userName = data.name || 'YouTube User';
                providerUserId = data.id;
                userPicture = data.picture || '';
            }
            if (userEmail) {
                await addChannel({
                    userId: userEmail,
                    platformId: 'youtube',
                    accountName: userName + ' (YouTube)',
                    accountHandle: '@' + userName.toLowerCase().replace(/\s+/g, ''),
                    avatarUrl: userPicture,
                    accessToken: tokenData.access_token,
                    metadata: { providerUserId, refreshToken: tokenData.refresh_token }
                });
            }
        } else if (apiProvider === 'linkedin') {
            // LinkedIn uses OpenID Connect /userinfo endpoint
            const res = await fetch('https://api.linkedin.com/v2/userinfo', {
                headers: { Authorization: `Bearer ${tokenData.access_token}` }
            });
            if (res.ok) {
                const data = await res.json();
                userName = data.name || data.given_name || 'LinkedIn User';
                providerUserId = data.sub; // LinkedIn's unique user ID from OIDC
                userPicture = data.picture || '';
            }
            if (userEmail) {
                await addChannel({
                    userId: userEmail,
                    platformId: 'linkedin',
                    accountName: userName + ' (LinkedIn)',
                    accountHandle: '@' + userName.toLowerCase().replace(/\s+/g, ''),
                    avatarUrl: userPicture,
                    accessToken: tokenData.access_token,
                    metadata: { providerUserId, linkedinSub: providerUserId }
                });
            }
        }

        return new NextResponse(renderHTML(
            'Connection Success',
            `Your ${requestedPlatform.toUpperCase()} accounts are now connected.`,
            'success',
            finalRedirect,
            { userName, userPicture, platform: requestedPlatform },
            tokenData.access_token
        ), { headers: { 'Content-Type': 'text/html' } });

    } catch (err: any) {
        return new NextResponse(renderHTML('❌ Connection Error', err.message, 'error', finalRedirect), { headers: { 'Content-Type': 'text/html' } });
    }
}

function getStandardCallbackUri(req) {
    const host = req.headers.get('host') || 'vikdash.com';
    const isLocal = host.includes('localhost');
    return isLocal 
        ? 'http://localhost:3000/api/scheduling/oauth/callback'
        : 'https://vikdash.com/api/scheduling/oauth/callback';
}

async function exchangeMetaToken(code, req) {
    const callbackUri = getStandardCallbackUri(req);
    const res = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?client_id=${process.env.META_CLIENT_ID}&client_secret=${process.env.META_CLIENT_SECRET}&redirect_uri=${callbackUri}&code=${code}`);
    if (!res.ok) throw new Error('Meta API token exchange failed');
    return await res.json();
}

async function exchangeGoogleToken(code, req) {
    const callbackUri = getStandardCallbackUri(req);
    const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID || '', client_secret: process.env.GOOGLE_CLIENT_SECRET || '', redirect_uri: callbackUri, grant_type: 'authorization_code' }) });
    return await res.json();
}

async function exchangeTikTokToken(code, req) {
    if (code === 'mock_sandbox_code') {
        return {
            access_token: 'mock_sandbox_token',
            refresh_token: 'mock_sandbox_refresh_token',
            expires_in: 86400,
        };
    }
    const callbackUri = getStandardCallbackUri(req);
    const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Cache-Control': 'no-cache' },
        body: new URLSearchParams({ 
            client_key: process.env.TIKTOK_CLIENT_KEY || '', 
            client_secret: process.env.TIKTOK_CLIENT_SECRET || '', 
            code, 
            grant_type: 'authorization_code', 
            redirect_uri: callbackUri 
        }) 
    });
    const data = await res.json();
    if (!res.ok || data.error) {
        console.error("TikTok Token Exchange Error:", data);
    }
    return data;
}

async function exchangeLinkedInToken(code, req) {
    const callbackUri = getStandardCallbackUri(req);
    const res = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            client_id: process.env.LINKEDIN_CLIENT_ID || '779rv0xypykq23',
            client_secret: process.env.LINKEDIN_CLIENT_SECRET || 'WPL_AP1.o1gwJwZ8g8yL7u0W.RyJljw==',
            redirect_uri: callbackUri,
        }).toString(),
    });
    const data = await res.json();
    if (!res.ok || data.error) {
        console.error("LinkedIn Token Exchange Error:", data);
    }
    return data;
}

function renderHTML(title, message, status, redirectTo, profile?, token?) {
    const color = status === 'success' ? '#8B5CF6' : '#EF4444';
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>VikDash | Auth</title>
    <style>body{background:#030712;color:#fff;font-family:Inter,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}.card{background:#111827;padding:2rem;border-radius:20px;border:1px solid rgba(255,255,255,0.1);text-align:center;max-width:380px;width:100%}.icon{width:50px;height:50px;border-radius:50%;background:${color}20;color:${color};display:flex;align-items:center;justify-content:center;margin:0 auto 1rem;font-size:24px}.bar{height:3px;background:rgba(255,255,255,0.05);border-radius:10px;overflow:hidden;margin:1.5rem 0}.fill{height:100%;width:0;background:${color};animation:load 1.2s forwards}@keyframes load{to{width:100%}}</style></head>
    <body><div class="card"><div class="icon">${status==='success'?'✓':'✕'}</div><h1 style="font-size:1.1rem;margin-bottom:0.5rem">${title}</h1><p style="color:#9CA3AF;font-size:0.85rem">${message}</p><div class="bar"><div class="fill"></div></div><div style="font-size:0.7rem;color:#4B5563">Redirecting to Dashboard...</div></div>
    <script>setTimeout(()=>window.location.href='${redirectTo}',1200);</script></body></html>`;
}
