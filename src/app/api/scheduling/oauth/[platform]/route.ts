import { NextResponse, NextRequest } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ platform: string }> }
) {
    const { platform } = await params;
    const dest = request.nextUrl.searchParams.get('redirect') || '/schedule/settings';
    
    // Grab session to bridge cross-domain auth drops
    const session: any = await auth();
    const userEmail = session?.user?.email || '';
    
    // Determine the exact current domain to prevent redirect_uri_mismatch on Vercel preview/production urls
    const protocol = request.headers.get('x-forwarded-proto') || 'https';
    const host = request.headers.get('host') || 'vikdash.com';
    const actualOrigin = `${protocol}://${host}`;
    
    // For callback URI, we MUST use the Vercel URL if set, because OAuth providers require an exact match registered in their portal.
    const vercelOverride = process.env.NEXT_PUBLIC_URL_OVERRIDE || actualOrigin;
    
    const requestedPlatform = request.nextUrl.searchParams.get('requested_platform') || platform;
    
    // In production, you would generate a random state string and store it in a cookie/session
    // to prevent CSRF attacks. Here we just use a dummy 'vikdash_state' for the tutorial.
    let state = 'vikdash_state_' + Math.random().toString(36).substring(7);
    
    // Encode the platform name into state so callback can detect which OAuth flow this is
    state += `__platform_${requestedPlatform}`;
    
    // Encode our destination into the state for routing after completion
    state += `__dest_${Buffer.from(dest).toString('base64')}`;
    
    // Bridge data to restore session if cross-domain drop occurs
    state += `__origin_${Buffer.from(actualOrigin).toString('base64')}`;
    if (userEmail) {
        state += `__uid_${Buffer.from(userEmail).toString('base64')}`;
    }

    let redirectUrl = '';

    if (platform === 'youtube') {
        const GOOGLE_CLIENT_ID = process.env.YOUTUBE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
        const scopes = [
            'https://www.googleapis.com/auth/youtube.upload',
            'https://www.googleapis.com/auth/youtube.readonly',
            'https://www.googleapis.com/auth/userinfo.profile',
        ].join(' ');

        redirectUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(vercelOverride + '/api/scheduling/oauth/callback')}&response_type=code&scope=${encodeURIComponent(scopes)}&state=${encodeURIComponent(state)}&access_type=offline&prompt=consent`;

    } else if (platform === 'tiktok') {
        const TIKTOK_CLIENT_KEY = process.env.TIKTOK_CLIENT_KEY;
        const callbackUri = `${vercelOverride}/api/scheduling/oauth/callback`;
        
        redirectUrl = `https://www.tiktok.com/v2/auth/authorize/?client_key=${TIKTOK_CLIENT_KEY}&response_type=code&scope=user.info.basic,video.publish,video.upload&redirect_uri=${encodeURIComponent(callbackUri)}&state=${encodeURIComponent(state)}`;

    } else if (platform === 'meta') {
        const META_CLIENT_ID = process.env.META_CLIENT_ID;
        const callbackUri = `${vercelOverride}/api/scheduling/oauth/callback`;
        
        // ── Social Media Scheduler Permissions ──
        const scopes = [
            'public_profile',
            'pages_show_list',
            'pages_manage_posts',
            'pages_manage_engagement',
            'pages_read_engagement',
            'read_insights',
            'instagram_basic',
            'instagram_content_publish',
            'instagram_manage_comments',
            'instagram_manage_insights',
        ].join(',');
        redirectUrl = `https://www.facebook.com/v21.0/dialog/oauth?client_id=${META_CLIENT_ID}&redirect_uri=${encodeURIComponent(callbackUri)}&scope=${scopes}&response_type=code&state=${encodeURIComponent(state)}`;

    } else if (platform === 'threads') {
        const META_CLIENT_ID = process.env.META_CLIENT_ID;
        const callbackUri = `${vercelOverride}/api/scheduling/oauth/callback`;
        
        // ── Threads Dedicated OAuth ──
        // This makes the auth window specifically about Threads
        const scopes = [
            'threads_basic',
            'threads_content_publish',
            'threads_manage_replies',
            'threads_read_insights'
        ].join(',');
        
        redirectUrl = `https://www.facebook.com/v21.0/dialog/oauth?client_id=${META_CLIENT_ID}&redirect_uri=${encodeURIComponent(callbackUri)}&scope=${scopes}&response_type=code&state=${encodeURIComponent(state)}`;

    } else if (platform === 'linkedin') {
        const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID || '779rv0xypykq23';
        
        // LinkedIn requires EXACT match for redirect URI. 
        // User has only registered the vercel.app URL in their portal
        const isLocal = host.includes('localhost');
        const callbackUri = isLocal 
            ? 'http://localhost:3000/api/scheduling/oauth/callback'
            : 'https://vikdash.vercel.app/api/scheduling/oauth/callback';
        
        // LinkedIn OAuth 2.0 — "Share on LinkedIn" + OpenID Connect
        const scopes = [
            'openid',
            'profile',
            'email',
            'w_member_social',
        ].join(' ');
        redirectUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${LINKEDIN_CLIENT_ID}&redirect_uri=${encodeURIComponent(callbackUri)}&scope=${encodeURIComponent(scopes)}&state=${encodeURIComponent(state)}`;

    } else if (platform === 'twitter') {
        const TWITTER_CLIENT_ID = process.env.TWITTER_CLIENT_ID;
        const callbackUri = `${vercelOverride}/api/scheduling/oauth/callback`;
        
        // PKCE and Scopes for Twitter scheduling
        const scopes = 'tweet.read tweet.write users.read offline.access';
        redirectUrl = `https://twitter.com/i/oauth2/authorize?response_type=code&client_id=${TWITTER_CLIENT_ID}&redirect_uri=${encodeURIComponent(callbackUri)}&scope=${encodeURIComponent(scopes)}&state=${encodeURIComponent(state)}&code_challenge=challenge&code_challenge_method=plain`;

    } else {
        return NextResponse.json({ error: 'Unsupported platform' }, { status: 400 });
    }

    // Redirect the user to the social platform's login page
    return NextResponse.redirect(redirectUrl);
}
