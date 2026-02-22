import { NextResponse } from 'next/server';

// TikTok OAuth callback handler
// After user authorizes on TikTok, they are redirected here with a "code" parameter
export async function GET(request: Request) {
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const error = url.searchParams.get('error');
    const errorDescription = url.searchParams.get('error_description');

    if (error) {
        // User denied access or some other error
        const redirectUrl = new URL('/insights', process.env.NEXTAUTH_URL || 'http://localhost:3000');
        redirectUrl.searchParams.set('tiktok_error', errorDescription || error);
        return NextResponse.redirect(redirectUrl.toString());
    }

    if (!code) {
        const redirectUrl = new URL('/insights', process.env.NEXTAUTH_URL || 'http://localhost:3000');
        redirectUrl.searchParams.set('tiktok_error', 'No authorization code received');
        return NextResponse.redirect(redirectUrl.toString());
    }

    // Exchange code for token via our own API
    try {
        const tokenRes = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/tiktok`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code }),
        });

        const tokenData = await tokenRes.json();

        if (tokenData.success) {
            // Redirect to insights with token data encoded (will be stored client-side)
            const redirectUrl = new URL('/insights', process.env.NEXTAUTH_URL || 'http://localhost:3000');
            redirectUrl.searchParams.set('tiktok_connected', 'true');
            redirectUrl.searchParams.set('tiktok_token', tokenData.accessToken);
            redirectUrl.searchParams.set('tiktok_refresh', tokenData.refreshToken || '');
            return NextResponse.redirect(redirectUrl.toString());
        } else {
            const redirectUrl = new URL('/insights', process.env.NEXTAUTH_URL || 'http://localhost:3000');
            redirectUrl.searchParams.set('tiktok_error', tokenData.error || 'Failed to connect');
            return NextResponse.redirect(redirectUrl.toString());
        }
    } catch (e) {
        const redirectUrl = new URL('/insights', process.env.NEXTAUTH_URL || 'http://localhost:3000');
        redirectUrl.searchParams.set('tiktok_error', 'Connection failed - please try again');
        return NextResponse.redirect(redirectUrl.toString());
    }
}
