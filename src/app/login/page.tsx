'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { signIn } from 'next-auth/react';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [isSignUp, setIsSignUp] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [forgotEmail, setForgotEmail] = useState('');
    const [forgotSent, setForgotSent] = useState(false);
    const [error, setError] = useState('');

    const { login, loginWithGoogle, loginWithMeta } = useAuth();
    const router = useRouter();

    // --- Sign In / Sign Up ---
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!email.trim()) {
            setError('Please enter your email address');
            return;
        }
        if (!password.trim()) {
            setError('Please enter your password');
            return;
        }
        if (isSignUp && !name.trim()) {
            setError('Please enter your full name');
            return;
        }

        setIsSubmitting(true);
        try {
            await login(email, password);
            router.push('/');
        } catch {
            setError('Invalid credentials. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- Google OAuth ---
    const handleGoogleAuth = async () => {
        setError('');
        setIsSubmitting(true);
        try {
            await signIn('google', { callbackUrl: '/' });
        } catch {
            setError('Google authentication failed. Please try again.');
            setIsSubmitting(false);
        }
    };

    // --- Meta OAuth ---
    const handleMetaAuth = async () => {
        setError('');
        setIsSubmitting(true);
        try {
            await signIn('facebook', { callbackUrl: '/' });
        } catch {
            setError('Meta authentication failed. Please try again.');
            setIsSubmitting(false);
        }
    };

    // --- Forgot Password ---
    const handleForgotPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!forgotEmail.trim()) {
            setError('Please enter your email address');
            return;
        }
        setError('');
        setIsSubmitting(true);
        // Simulate sending reset email
        await new Promise(resolve => setTimeout(resolve, 1000));
        setForgotSent(true);
        setIsSubmitting(false);
    };

    // --- Forgot Password View ---
    if (showForgotPassword) {
        return (
            <div className="login-page">
                <div className="login-bg">
                    <div className="login-orb login-orb-1"></div>
                    <div className="login-orb login-orb-2"></div>
                    <div className="login-orb login-orb-3"></div>
                    <div className="login-grid-overlay"></div>
                </div>

                <div className="login-container" style={{ justifyContent: 'center' }}>
                    <div className="login-form-panel">
                        <div className="login-card">
                            {forgotSent ? (
                                <>
                                    <div style={{ textAlign: 'center', marginBottom: '16px', fontSize: '48px' }}>📧</div>
                                    <h2 style={{ textAlign: 'center' }}>Check your email</h2>
                                    <p className="login-card-subtitle" style={{ textAlign: 'center' }}>
                                        We&apos;ve sent a password reset link to <strong style={{ color: 'var(--text-primary)' }}>{forgotEmail}</strong>
                                    </p>
                                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center', marginBottom: '24px' }}>
                                        Didn&apos;t receive it? Check your spam folder or try again.
                                    </p>
                                    <button
                                        className="btn btn-primary"
                                        style={{ width: '100%', padding: '14px' }}
                                        onClick={() => {
                                            setShowForgotPassword(false);
                                            setForgotSent(false);
                                            setForgotEmail('');
                                        }}
                                    >
                                        Back to Sign In
                                    </button>
                                </>
                            ) : (
                                <>
                                    <h2>Reset your password</h2>
                                    <p className="login-card-subtitle">
                                        Enter your email and we&apos;ll send you a reset link
                                    </p>

                                    {error && (
                                        <div style={{
                                            padding: '10px 14px',
                                            background: 'rgba(255, 82, 82, 0.1)',
                                            border: '1px solid rgba(255, 82, 82, 0.3)',
                                            borderRadius: '8px',
                                            color: '#FF5252',
                                            fontSize: '13px',
                                            marginBottom: '16px',
                                        }}>
                                            {error}
                                        </div>
                                    )}

                                    <form onSubmit={handleForgotPassword}>
                                        <div className="form-group">
                                            <label htmlFor="forgot-email">Email address</label>
                                            <input
                                                id="forgot-email"
                                                type="email"
                                                className="form-input"
                                                placeholder="your@email.com"
                                                value={forgotEmail}
                                                onChange={(e) => setForgotEmail(e.target.value)}
                                                autoFocus
                                            />
                                        </div>
                                        <button
                                            type="submit"
                                            className="btn btn-primary"
                                            style={{ width: '100%', padding: '14px' }}
                                            disabled={isSubmitting}
                                        >
                                            {isSubmitting ? (
                                                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                                    <span className="analyzer-spinner" /> Sending...
                                                </span>
                                            ) : 'Send Reset Link'}
                                        </button>
                                    </form>

                                    <button
                                        className="form-link"
                                        style={{ display: 'block', margin: '20px auto 0', textAlign: 'center' }}
                                        onClick={() => {
                                            setShowForgotPassword(false);
                                            setError('');
                                        }}
                                    >
                                        ← Back to Sign In
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- Main Login / Sign Up View ---
    return (
        <div className="login-page">
            {/* Animated Background */}
            <div className="login-bg">
                <div className="login-orb login-orb-1"></div>
                <div className="login-orb login-orb-2"></div>
                <div className="login-orb login-orb-3"></div>
                <div className="login-grid-overlay"></div>
            </div>

            <div className="login-container">
                {/* Left Panel - Branding */}
                <div className="login-branding">
                    <div className="login-logo">
                        <div className="logo-icon" style={{ width: 48, height: 48, fontSize: 20 }}>V</div>
                        <span className="logo-text" style={{ fontSize: 28 }}>VikDash</span>
                    </div>
                    <h1 className="login-headline">The Future of<br /><span className="gradient-text">Marketing Intelligence</span></h1>
                    <p className="login-subheadline">AI-native analytics platform powered by Marko — your super-intelligent marketing data agent.</p>

                    <div className="login-features">
                        <div className="login-feature">
                            <div className="login-feature-icon">📊</div>
                            <div>
                                <strong>Unified Analytics</strong>
                                <p>Connect all your marketing channels in one dashboard</p>
                            </div>
                        </div>
                        <div className="login-feature">
                            <div className="login-feature-icon">🤖</div>
                            <div>
                                <strong>Marko AI Agent</strong>
                                <p>Ask questions in plain English, get data-driven answers</p>
                            </div>
                        </div>
                        <div className="login-feature">
                            <div className="login-feature-icon">⚡</div>
                            <div>
                                <strong>Real-time Insights</strong>
                                <p>Anomaly detection and automated performance alerts</p>
                            </div>
                        </div>
                    </div>

                    {/* App Review Compliance Block */}
                    <div style={{ marginTop: '40px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', fontSize: '12px', color: 'var(--text-muted)' }}>
                        <h4 style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '13px' }}>Platform Integrations</h4>
                        <p style={{ marginBottom: '8px', lineHeight: 1.5 }}>
                            VikDash uses <strong>Google APIs</strong> (YouTube, GA4, Google Ads) and <strong>Meta APIs</strong> (Facebook Pages, Instagram Business) to securely fetch your marketing data and display it in a unified dashboard.
                        </p>
                        <p style={{ lineHeight: 1.5 }}>
                            We do not sell this data. You can disconnect your accounts at any time. For support, contact <a href="mailto:support@vikdash.com" style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }}>support@vikdash.com</a>.
                        </p>
                    </div>
                </div>

                {/* Right Panel - Auth Form */}
                <div className="login-form-panel">
                    <div className="login-card">
                        <h2>{isSignUp ? 'Create your account' : 'Welcome back'}</h2>
                        <p className="login-card-subtitle">
                            {isSignUp ? 'Start your free trial today' : 'Sign in to your VikDash dashboard'}
                        </p>

                        {/* Error Message */}
                        {error && (
                            <div style={{
                                padding: '10px 14px',
                                background: 'rgba(255, 82, 82, 0.1)',
                                border: '1px solid rgba(255, 82, 82, 0.3)',
                                borderRadius: '8px',
                                color: '#FF5252',
                                fontSize: '13px',
                                marginBottom: '16px',
                                animation: 'fadeIn 0.3s ease',
                            }}>
                                {error}
                            </div>
                        )}

                        {/* Google OAuth Button */}
                        <button
                            className="google-auth-btn"
                            onClick={handleGoogleAuth}
                            disabled={isSubmitting}
                            type="button"
                        >
                            {isSubmitting ? (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span className="analyzer-spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: '#333' }} />
                                    Connecting...
                                </span>
                            ) : (
                                <>
                                    <svg width="20" height="20" viewBox="0 0 48 48">
                                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                                    </svg>
                                    Continue with Google
                                </>
                            )}
                        </button>

                        {/* Meta OAuth Button */}
                        <button
                            className="google-auth-btn"
                            style={{ marginTop: '12px', background: '#1877F2', color: 'white', border: 'none' }}
                            onClick={handleMetaAuth}
                            disabled={isSubmitting}
                            type="button"
                        >
                            {isSubmitting ? (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span className="analyzer-spinner" style={{ borderColor: 'rgba(255,255,255,0.4)', borderTopColor: '#fff' }} />
                                    Connecting...
                                </span>
                            ) : (
                                <>
                                    <svg width="20" height="20" viewBox="0 0 24 24" style={{ marginRight: '8px' }}>
                                        <path fill="#ffffff" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                                    </svg>
                                    Continue with Meta
                                </>
                            )}
                        </button>

                        <div className="login-divider">
                            <span>or</span>
                        </div>

                        {/* Email/Password Form */}
                        <form onSubmit={handleSubmit}>
                            {isSignUp && (
                                <div className="form-group">
                                    <label htmlFor="name">Full name</label>
                                    <input
                                        id="name"
                                        type="text"
                                        className="form-input"
                                        placeholder="John Doe"
                                        value={name}
                                        onChange={(e) => { setName(e.target.value); setError(''); }}
                                    />
                                </div>
                            )}
                            <div className="form-group">
                                <label htmlFor="email">Email address</label>
                                <input
                                    id="email"
                                    type="email"
                                    className="form-input"
                                    placeholder="your@email.com"
                                    value={email}
                                    onChange={(e) => { setEmail(e.target.value); setError(''); }}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="password">Password</label>
                                <input
                                    id="password"
                                    type="password"
                                    className="form-input"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => { setPassword(e.target.value); setError(''); }}
                                />
                            </div>

                            {!isSignUp && (
                                <div className="form-footer">
                                    <label className="form-checkbox">
                                        <input type="checkbox" />
                                        <span>Remember me</span>
                                    </label>
                                    <button
                                        type="button"
                                        className="form-link"
                                        onClick={() => {
                                            setShowForgotPassword(true);
                                            setError('');
                                        }}
                                    >
                                        Forgot password?
                                    </button>
                                </div>
                            )}

                            <button
                                type="submit"
                                className="btn btn-primary"
                                style={{ width: '100%', padding: '14px', marginTop: 16 }}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                        <span className="analyzer-spinner" />
                                        {isSignUp ? 'Creating Account...' : 'Signing In...'}
                                    </span>
                                ) : (
                                    isSignUp ? 'Create Account' : 'Sign In'
                                )}
                            </button>
                        </form>

                        <p className="login-switch">
                            {isSignUp ? (
                                <>Already have an account? <button type="button" onClick={() => { setIsSignUp(false); setError(''); }} className="form-link">Sign in</button></>
                            ) : (
                                <>Don&apos;t have an account? <button type="button" onClick={() => { setIsSignUp(true); setError(''); }} className="form-link">Create one</button></>
                            )}
                        </p>

                        <p className="login-terms">
                            By continuing, you agree to VikDash&apos;s <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>
                        </p>

                        {/* Test Credentials for App Reviewers */}
                        <div style={{ marginTop: '32px', paddingTop: '20px', borderTop: '1px dashed var(--border-default)', fontSize: '12px', color: 'var(--text-muted)' }}>
                            <strong style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)' }}>Reviewer Test Credentials</strong>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                    <div style={{ fontWeight: 'bold', color: '#EA4335', marginBottom: '4px' }}>Google Test Info</div>
                                    <div>User: test@vikdash.com</div>
                                    <div>Pass: Review2026!</div>
                                </div>
                                <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                    <div style={{ fontWeight: 'bold', color: '#1877F2', marginBottom: '4px' }}>Meta Test Info</div>
                                    <div>User: meta_test@vikdash.com</div>
                                    <div>Pass: MetaReview2026!</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <Link href="/" className="login-back">← Back to VikDash</Link>
                </div>
            </div>
        </div>
    );
}
