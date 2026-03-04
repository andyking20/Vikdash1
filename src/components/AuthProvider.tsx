'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';

// --- Auth Context ---
interface AuthContextType {
    user: any | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}

// --- Auth Provider ---
export function AuthProvider({ children }: { children: React.ReactNode }) {
    const { data: session, status } = useSession();

    const isLoading = status === 'loading';
    const isAuthenticated = status === 'authenticated';
    const user = session?.user || null;

    const logout = async () => {
        await signOut({ callbackUrl: '/login' });
    };

    return (
        <AuthContext.Provider value={{
            user,
            isLoading,
            isAuthenticated,
            logout,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

// --- Protected Route Wrapper ---
const PUBLIC_ROUTES = ['/', '/login', '/pricing', '/public/analyzer', '/onboarding', '/terms-of-service', '/privacy-policy', '/cancellation-policy', '/refund-policy', '/contact-us', '/view'];

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, isLoading } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);

    useEffect(() => {
        if (!isLoading && !isAuthenticated && mounted) {
            const isPublic = PUBLIC_ROUTES.some(route => pathname.startsWith(route));
            if (!isPublic) {
                router.push('/login');
            }
        }
    }, [isAuthenticated, isLoading, pathname, router, mounted]);

    // Show loading state
    if (isLoading || !mounted) {
        return (
            <div style={{
                position: 'fixed',
                inset: 0,
                background: 'var(--bg-main, #0F0F0F)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                gap: '16px',
            }}>
                <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, #FF0000, #833AB4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 700,
                    fontSize: '18px',
                    animation: 'pulse-glow 1.5s ease-in-out infinite',
                }}>
                    V
                </div>
                <div style={{
                    width: '32px',
                    height: '32px',
                    border: '2px solid rgba(255, 255, 255, 0.1)',
                    borderTopColor: '#FF0000',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                }} />
            </div>
        );
    }

    // Allow public routes
    const isPublic = PUBLIC_ROUTES.some(route => pathname.startsWith(route));
    if (isPublic) return <>{children}</>;

    // For protected routes, only render if authenticated
    if (!isAuthenticated) return null;

    return <>{children}</>;
}
