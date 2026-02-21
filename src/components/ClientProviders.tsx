'use client';

import { AuthProvider, ProtectedRoute } from '@/components/AuthProvider';
import { SessionProvider } from "next-auth/react";

export function ClientProviders({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            <AuthProvider>
                <ProtectedRoute>{children}</ProtectedRoute>
            </AuthProvider>
        </SessionProvider>
    );
}
