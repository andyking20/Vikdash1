import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl;

    // Public paths and API routes that DO NOT require authentication
    if (
        pathname.startsWith('/_next') ||
        pathname.startsWith('/api/') || // API routes handle their own session verifications
        pathname.startsWith('/api') ||
        pathname.startsWith('/login') || // Allowing the internal login page just in case
        pathname.endsWith('.ico') ||
        pathname.endsWith('.png') ||
        pathname.endsWith('.jpg') ||
        pathname.endsWith('.svg') ||
        pathname.endsWith('.html') ||
        pathname.endsWith('.js')
    ) {
        return NextResponse.next();
    }

    // Check for authentic NextAuth/Auth.js session cookies
    // This catches users regardless of local/production and HTTP/HTTPS cookie prefixes
    const hasSession =
        req.cookies.has('next-auth.session-token') ||
        req.cookies.has('__Secure-next-auth.session-token') ||
        req.cookies.has('authjs.session-token') ||
        req.cookies.has('__Secure-authjs.session-token');

    // If the user has NO session (not logged in at all via Google or Manually)
    if (!hasSession) {
        // Redirect them completely outside the web application to the main landing page
        return NextResponse.redirect('https://vikdash.com/');
    }

    // If session exists, let them proceed strictly to internal dashboard pages
    return NextResponse.next();
}

export const config = {
    // Run this on all routes except static Next.js assets
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
