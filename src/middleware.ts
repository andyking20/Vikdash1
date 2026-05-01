import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;

    // Check for authentic NextAuth/Auth.js session cookies
    // This catches users regardless of local/production and HTTP/HTTPS cookie prefixes
    const hasSession =
        req.cookies.has('next-auth.session-token') ||
        req.cookies.has('__Secure-next-auth.session-token') ||
        req.cookies.has('authjs.session-token') ||
        req.cookies.has('__Secure-authjs.session-token');

    // Redirect old /view/score/ID URLs to new /social-score/share/ID (server-side, preserves query params)
    if (pathname.startsWith('/view/score/')) {
        const newUrl = new URL(req.url);
        newUrl.pathname = pathname.replace('/view/score/', '/social-score/share/');
        return NextResponse.redirect(newUrl, 301);
    }

    // Serve new landing page on the root URL for unauthenticated users
    if (pathname === '/' && !hasSession) {
        return NextResponse.rewrite(new URL('/landing.html', req.url));
    }

    // Serve public Social Score feature page for unauthenticated users at /social-score
    if (pathname === '/social-score' && !hasSession) {
        return NextResponse.rewrite(new URL('/social-score.html', req.url));
    }

    // Serve public Social Media Scheduler page for unauthenticated users
    if (pathname === '/social-media-scheduler' && !hasSession) {
        return NextResponse.rewrite(new URL('/social-media-scheduler.html', req.url));
    }

    // Public paths and API routes that DO NOT require authentication
    if (
        pathname === '/' || // Allow the landing/hero page
        pathname === '/hero' ||
        pathname.startsWith('/pitch') ||
        pathname.startsWith('/king') ||
        pathname.startsWith('/features') ||
        pathname.startsWith('/marko-ai') ||
        pathname.startsWith('/pricing') ||
        pathname.startsWith('/about') ||
        pathname.startsWith('/blog') ||
        pathname.startsWith('/contact-us') ||
        pathname.startsWith('/privacy') ||
        pathname.startsWith('/privacy-policy') ||
        pathname.startsWith('/terms') ||
        pathname.startsWith('/terms-of-service') ||
        pathname.startsWith('/reports') ||
        pathname.startsWith('/automated-reports') ||
        pathname.startsWith('/public-analyzer') ||
        pathname.startsWith('/view/score') || // Public social score share pages (backward compat)
        pathname.startsWith('/social-score/share') || // New public social score share pages
        pathname === '/social-score' || // Public social score feature page
        pathname === '/social-media-scheduler' || // Public social media scheduler page
        pathname.startsWith('/workspaces') ||
        pathname.startsWith('/docs') || // Public scheduling documentation
        pathname.startsWith('/documentation') ||
        pathname.startsWith('/api-docs') ||
        pathname.startsWith('/help-center') ||
        pathname.startsWith('/compliance') ||
        pathname.startsWith('/cookie-policy') ||
        pathname.startsWith('/refund-policy') ||
        pathname.startsWith('/cancellation-policy') ||
        pathname.startsWith('/data-deletion') ||
        pathname.endsWith('.mp4') ||
        pathname.startsWith('/_next') ||
        pathname.startsWith('/api/') || // API routes handle their own session verifications
        pathname.startsWith('/api') ||
        pathname.startsWith('/login') || // Allowing the internal login page just in case
        pathname.endsWith('.ico') ||
        pathname.endsWith('.png') ||
        pathname.endsWith('.jpg') ||
        pathname.endsWith('.svg') ||
        pathname.endsWith('.html') ||
        pathname.endsWith('.js') ||
        pathname.endsWith('.css') ||
        pathname.endsWith('.txt') ||
        pathname.endsWith('.json') ||
        pathname.endsWith('.xml') ||
        pathname.endsWith('.pdf')
    ) {
        return NextResponse.next();
    }

    // If the user has NO session (not logged in at all via Google or Manually)
    if (!hasSession) {
        // Redirect them to the login page
        return NextResponse.redirect(new URL('/login', req.url));
    }

    // If session exists, let them proceed strictly to internal dashboard pages
    return NextResponse.next();
}

export const config = {
    // Run this on all routes except static Next.js assets
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
