import { NextResponse, NextRequest } from 'next/server';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ platform: string }> }
) {
    const { platform } = await params;
    const dest = request.nextUrl.searchParams.get('redirect') || '/schedule/settings';
    
    // In production, you would generate a random state string and store it in a cookie/session
    // to prevent CSRF attacks. Here we just use a dummy 'vikdash_state' for the tutorial.
    let state = 'vikdash_state_' + Math.random().toString(36).substring(7);
    
    // Encode our destination into the state for routing after completion
    state += `__dest_${Buffer.from(dest).toString('base64')}`;

    let redirectUrl = '';

    if (platform === 'youtube') {
        const GOOGLE_CLIENT_ID = process.env.YOUTUBE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
        const scopes = [
            'https://www.googleapis.com/auth/youtube.upload',
            'https://www.googleapis.com/auth/youtube.readonly',
            'https://www.googleapis.com/auth/userinfo.profile',
        ].join(' ');

        redirectUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(process.env.NEXTAUTH_URL + '/api/scheduling/oauth/callback')}&response_type=code&scope=${encodeURIComponent(scopes)}&state=${state}&access_type=offline&prompt=consent`;

    } else if (platform === 'tiktok') {
        const TIKTOK_CLIENT_KEY = process.env.TIKTOK_CLIENT_KEY;
        // TikTok strictly requires HTTPS for redirect URLs. For local testing, we might temporarily use http://localhost:3000 if not enforced, 
        // but TikTok usually blocks it. We use the production URL by default if localhost fails.
        const callbackUri = process.env.NEXT_PUBLIC_URL_OVERRIDE || `${process.env.NEXTAUTH_URL}/api/scheduling/oauth/callback`;
        
        redirectUrl = `https://www.tiktok.com/v2/auth/authorize/?client_key=${TIKTOK_CLIENT_KEY}&response_type=code&scope=user.info.basic,video.publish,video.upload&redirect_uri=${encodeURIComponent(callbackUri)}&state=${state}`;

    } else if (platform === 'meta') {
        const META_CLIENT_ID = process.env.META_CLIENT_ID;
        const callbackUri = `${process.env.NEXTAUTH_URL}/api/scheduling/oauth/callback`;
        
        // ── Meta OAuth Scopes ──
        // Basic scopes (always available with Facebook Login use case):
        //   public_profile, email
        //
        // Advanced scopes (require additional Use Cases in Meta Developer Console):
        //   pages_show_list, pages_read_engagement, pages_read_user_content, 
        //   pages_manage_posts → Add "Pages API" use case
        //   instagram_basic, instagram_manage_insights, 
        //   instagram_content_publish → Add "Instagram API" use case
        //
        // Once those use cases are added and approved, uncomment the advanced scopes below.
        const scopes = [
            'public_profile',
            'email',
            // Uncomment after adding "Pages API" use case in Meta console:
            // 'pages_show_list',
            // 'pages_read_engagement',
            // 'pages_read_user_content',
            // 'pages_manage_posts',
            // Uncomment after adding "Instagram API" use case in Meta console:
            // 'instagram_basic',
            // 'instagram_manage_insights',
            // 'instagram_content_publish',
        ].join(',');
        redirectUrl = `https://www.facebook.com/v21.0/dialog/oauth?client_id=${META_CLIENT_ID}&redirect_uri=${encodeURIComponent(callbackUri)}&scope=${scopes}&response_type=code&state=${state}`;

    } else if (platform === 'twitter') {
        const TWITTER_CLIENT_ID = process.env.TWITTER_CLIENT_ID;
        const callbackUri = `${process.env.NEXTAUTH_URL}/api/scheduling/oauth/callback`;
        
        // PKCE and Scopes for Twitter scheduling
        const scopes = 'tweet.read tweet.write users.read offline.access';
        redirectUrl = `https://twitter.com/i/oauth2/authorize?response_type=code&client_id=${TWITTER_CLIENT_ID}&redirect_uri=${encodeURIComponent(callbackUri)}&scope=${encodeURIComponent(scopes)}&state=${state}&code_challenge=challenge&code_challenge_method=plain`;

    } else {
        return NextResponse.json({ error: 'Unsupported platform' }, { status: 400 });
    }

    // Redirect the user to the social platform's login page
    return NextResponse.redirect(redirectUrl);
}
