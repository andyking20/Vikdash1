// ============================================================
// VikDash — Session Utility
// Extracts user email from NextAuth JWT cookies
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';

/**
 * Extract the user's email from the NextAuth session.
 */
export async function getUserEmailFromRequest(req: NextRequest): Promise<string | null> {
  try {
    const session: any = await auth();
    if (session?.user?.email) {
      return session.user.email;
    }
    
    // Fallback if auth() fails, but do not use hardcoded test email anymore unless in extreme dev mode.
    console.log('[Session] No active session found via auth()');
    return null;
  } catch (err) {
    console.error('[Session] getUserEmail error:', err);
    return null;
  }
}
