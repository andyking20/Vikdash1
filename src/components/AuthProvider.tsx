'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

// --- Auth Context ---
interface User {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    plan: 'free' | 'basic' | 'pro' | 'max';
    onboarded: boolean;
    identities: string[];
}

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<void>;
    loginWithGoogle: () => Promise<void>;
    loginWithMeta: () => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}

// Mock user for demo purposes
const MOCK_USER: User = {
    id: 'usr_demo_001',
    name: 'VikDash User',
    email: 'user@vikdash.com',
    avatar: undefined,
    plan: 'pro',
    onboarded: true,
    identities: [],
};

// --- Auth Provider ---
export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Simulate checking auth state
        // In production, this would check Supabase session
        const storedAuth = typeof window !== 'undefined'
            ? localStorage.getItem('vikdash_auth')
            : null;
        const storedIdentities = typeof window !== 'undefined'
            ? localStorage.getItem('vikdash_identities')
            : null;

        if (storedAuth === 'true') {
            setUser({
                ...MOCK_USER,
                identities: storedIdentities ? JSON.parse(storedIdentities) : [],
            });
        }
        setIsLoading(false);
    }, []);

    const login = async (email: string, password: string) => {
        // TODO: Replace with Supabase auth
        setIsLoading(true);
        await new Promise(resolve => setTimeout(resolve, 800));
        setUser(MOCK_USER);
        if (typeof window !== 'undefined') {
            localStorage.setItem('vikdash_auth', 'true');
            localStorage.setItem('vikdash_identities', JSON.stringify([]));
        }
        setIsLoading(false);
    };

    const loginWithGoogle = async () => {
        // TODO: Replace with Supabase Google OAuth
        setIsLoading(true);
        await new Promise(resolve => setTimeout(resolve, 1000));
        const userWithGoogle = { ...MOCK_USER, identities: ['google'] };
        setUser(userWithGoogle);
        if (typeof window !== 'undefined') {
            localStorage.setItem('vikdash_auth', 'true');
            localStorage.setItem('vikdash_identities', JSON.stringify(['google']));
        }
        setIsLoading(false);
    };

    const loginWithMeta = async () => {
        setIsLoading(true);
        await new Promise(resolve => setTimeout(resolve, 1000));
        const userWithMeta = { ...MOCK_USER, identities: ['meta'] };
        setUser(userWithMeta);
        if (typeof window !== 'undefined') {
            localStorage.setItem('vikdash_auth', 'true');
            localStorage.setItem('vikdash_identities', JSON.stringify(['meta']));
        }
        setIsLoading(false);
    };

    const logout = () => {
        setUser(null);
        if (typeof window !== 'undefined') {
            localStorage.removeItem('vikdash_auth');
            localStorage.removeItem('vikdash_identities');
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            isLoading,
            isAuthenticated: !!user,
            login,
            loginWithGoogle,
            loginWithMeta,
            logout,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

// --- Protected Route Wrapper ---
const PUBLIC_ROUTES = ['/', '/login', '/pricing', '/public/analyzer', '/onboarding'];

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
