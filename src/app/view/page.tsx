'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';

export default function ViewPage() {
    const router = useRouter();
    const [status, setStatus] = useState('Authenticating and preparing your dashboard...');

    useEffect(() => {
        const autoLogin = async () => {
            try {
                // Sign in with the demo credentials to bypass the normal manual login process
                const res = await signIn('credentials', {
                    redirect: false,
                    email: 'demo@wedash.com',
                    password: 'wedashdemo',
                });

                if (res?.error) {
                    setStatus('Authentication failed. Please contact support.');
                    console.error('Demo login error:', res.error);
                } else {
                    setStatus('Success! Redirecting to dashboard...');
                    // Redirect to the main dashboard
                    router.push('/');
                }
            } catch (err) {
                setStatus('An error occurred during authentication.');
                console.error(err);
            }
        };

        autoLogin();
    }, [router]);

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
            color: 'white',
            fontFamily: 'Inter, sans-serif'
        }}>
            <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #FF0000, #833AB4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 700,
                fontSize: '28px',
                animation: 'pulse-glow 1.5s ease-in-out infinite',
                boxShadow: '0 0 20px rgba(255, 0, 0, 0.4)'
            }}>
                V
            </div>
            <div style={{
                marginTop: '16px',
                width: '40px',
                height: '40px',
                border: '3px solid rgba(255, 255, 255, 0.1)',
                borderTopColor: '#FF0000',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
            }} />
            <p style={{ marginTop: '24px', fontSize: '18px', fontWeight: 500 }}>{status}</p>
        </div>
    );
}
