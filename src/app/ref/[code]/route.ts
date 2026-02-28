import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
    const { code } = await context.params;

    // Set cookie that expires in 30 days
    const cookieStore = await cookies();
    cookieStore.set('vikdash_ref', code, {
        path: '/',
        maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    // Redirect to login page or signup page
    return NextResponse.redirect(new URL('/login?ref=applied', request.url));
}
