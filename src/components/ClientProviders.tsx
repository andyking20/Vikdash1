'use client';

import { AuthProvider, ProtectedRoute } from '@/components/AuthProvider';
import { SessionProvider } from "next-auth/react";
import { MobileMenuProvider } from '@/components/MobileMenuProvider';
import { AnalyticsProvider } from '@/components/AnalyticsProvider';

export function ClientProviders({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            <AuthProvider>
                <MobileMenuProvider>
                    <AnalyticsProvider />
                    <ProtectedRoute>{children}</ProtectedRoute>
                </MobileMenuProvider>
            </AuthProvider>
        </SessionProvider>
    );
}
