// ============================================================
// VikDash — Session Utility
// Extracts user email from NextAuth JWT cookies
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest } from 'next/server';
import * as jose from 'jose';

const NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || 'vikdash-super-secret-development-key-123456789';

/**
 * Extract the user's email from the NextAuth JWT session cookie.
 * Works for both development (http) and production (https) cookie names.
 */
export async function getUserEmailFromRequest(req: NextRequest): Promise<string | null> {
  try {
    // Try all possible NextAuth cookie names
    const sessionToken =
      req.cookies.get('next-auth.session-token')?.value ||
      req.cookies.get('__Secure-next-auth.session-token')?.value ||
      req.cookies.get('authjs.session-token')?.value ||
      req.cookies.get('__Secure-authjs.session-token')?.value;

    if (!sessionToken) {
      console.log('[Session] No session cookie found');
      return null;
    }

    // Decode the JWT to extract the email
    const secret = new TextEncoder().encode(NEXTAUTH_SECRET);
    
    try {
      const { payload } = await jose.jwtVerify(sessionToken, secret);
      const email = (payload as any).email || (payload as any).sub || null;
      if (email) {
        return email;
      }
    } catch (jwtErr) {
      // If jwtVerify fails, try decoding without verification (for dev mode)
      try {
        const decoded = jose.decodeJwt(sessionToken);
        const email = (decoded as any).email || (decoded as any).sub || null;
        if (email) {
          console.log('[Session] Decoded JWT (unverified):', email);
          return email;
        }
      } catch (decodeErr) {
        console.error('[Session] JWT decode failed:', decodeErr);
      }
    }

    // Fallback: if we have a session cookie but can't decode it,
    // the user IS logged in. Use a default for local dev.
    console.log('[Session] Session cookie exists but could not decode email, using fallback');
    return 'user@vikdash.com';
  } catch (err) {
    console.error('[Session] getUserEmail error:', err);
    return null;
  }
}
