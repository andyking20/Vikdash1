'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Brain, LayoutDashboard, ArrowLeft, ChevronLeft } from 'lucide-react';
import { trackLogin, trackSignup } from '@/lib/gtm';

// Blocked disposable/temporary email domains
const BLOCKED_EMAIL_DOMAINS = [
    'tempmail.com', 'throwaway.email', 'guerrillamail.com', 'mailinator.com',
    'yopmail.com', 'sharklasers.com', 'grr.la', 'guerrillamailblock.com',
    'pokemail.net', 'spam4.me', 'bccto.me', 'trashmail.com',
    'dispostable.com', 'maildrop.cc', 'temp-mail.org', 'fakeinbox.com',
    'tempail.com', '10minutemail.com', 'getnada.com', 'mohmal.com',
    'emailondeck.com', 'mintemail.com', 'trashmail.me', 'harakirimail.com',
    'discard.email', 'mailnesia.com', 'tempr.email', 'burnermail.io',
    'guerrillamail.info', 'throwaway.email', 'mailcatch.com', 'mytemp.email',
    'tempinbox.com', 'trash-mail.com', 'jetable.org', 'fakemailgenerator.com'
];

function isDisposableEmail(email: string): boolean {
    const domain = email.split('@')[1]?.toLowerCase();
    if (!domain) return true;
    return BLOCKED_EMAIL_DOMAINS.includes(domain);
}

export default function LoginPage() {
    // Auth Input States
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [jobRole, setJobRole] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');

    // Flow Toggle States
    const [isSignUp, setIsSignUp] = useState(false);
    const [isVerifyingRegister, setIsVerifyingRegister] = useState(false);
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [isVerifyingForgot, setIsVerifyingForgot] = useState(false);

    // Context & UI
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const router = useRouter();

    // --- Sign In ---
    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMsg('');
        if (!email.trim()) {
            setError('Please enter your email address.');
            return;
        }
        if (!password.trim()) {
            setError('Please enter your password.');
            return;
        }

        setIsSubmitting(true);
        try {
            // Step 1: Pre-validate credentials via API
            // We do this because NextAuth v5 swallows specific error messages
            const res = await fetch('/api/auth/custom', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'pre_login', email: email.trim().toLowerCase(), password: password.trim() })
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to authenticate');
            }

            // Step 2: NextAuth sign-in
            const signRes = await signIn('credentials', {
                redirect: false,
                email: email.trim().toLowerCase(),
                password: password.trim(),
            });

            if (signRes?.error) {
                throw new Error('Login failed. Please verify your credentials and try again.');
            } else {
                setSuccessMsg('Login successful! Redirecting...');
                trackLogin(email.trim().toLowerCase());
                window.location.href = '/';
            }
        } catch (err: any) {
            setError(err.message || 'Something went wrong. Please try again.');
            setIsSubmitting(false);
        }
    };

    // --- Sign Up ---
    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMsg('');
        if (!name.trim()) { setError('Please enter your full name.'); return; }
        if (!email.trim()) { setError('Please enter your email address.'); return; }
        if (!password.trim()) { setError('Please enter a password.'); return; }
        if (password.trim().length < 6) { setError('Password must be at least 6 characters long.'); return; }
        if (!jobRole.trim()) { setError('Please enter your job role.'); return; }

        // Block disposable/temporary email addresses
        if (isDisposableEmail(email.trim())) {
            setError('Temporary or disposable email addresses are not accepted. Please use a professional or business email address (e.g., Google, Microsoft, or company email).');
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await fetch('/api/auth/custom', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'register', name: name.trim(), email: email.trim().toLowerCase(), password, jobRole: jobRole.trim() })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to register');

            setSuccessMsg('Verification OTP sent! Please check your email inbox.');
            setIsVerifyingRegister(true);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- Verify Register OTP ---
    const handleVerifyRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMsg('');
        if (!otp.trim()) {
            setError('Please enter the OTP.');
            return;
        }

        setIsSubmitting(true);
        try {
            // Step 1: Verify the OTP via API
            const res = await fetch('/api/auth/custom', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'verify_register', email: email.trim().toLowerCase(), otp: otp.trim() })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to verify');

            // Step 2: OTP verified! Show instant success feedback
            setSuccessMsg('Account verified! Redirecting to dashboard...');
            setError('');
        } catch (err: any) {
            setError(err.message);
            setIsSubmitting(false);
            return; // Stop here if OTP verification failed
        }

        // Step 3: Auto sign-in and redirect
        try {
            const signRes = await signIn('credentials', {
                redirect: false,
                email: email.trim().toLowerCase(),
                password,
            });

            if (signRes?.error) {
                setError('Account verified! Please manually sign in.');
                setIsVerifyingRegister(false);
                setIsSignUp(false);
                setOtp('');
                setIsSubmitting(false);
            } else {
                setSuccessMsg('Account verified! Redirecting to dashboard...');
                trackSignup(email.trim().toLowerCase());
                window.location.href = '/';
            }
        } catch (err: any) {
            setError('Account verified, but auto-login failed. Please sign in manually.');
            setIsVerifyingRegister(false);
            setIsSignUp(false);
            setOtp('');
            setIsSubmitting(false);
        }
    };

    // --- Forgot Password ---
    const handleForgotPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!email.trim()) {
            setError('Please enter your registered email address.');
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await fetch('/api/auth/custom', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'forgot', email })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to trigger reset');

            setSuccessMsg('Reset OTP sent! Check your email.');
            setIsVerifyingForgot(true);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- Verify & Reset Password ---
    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!otp.trim() || !newPassword.trim()) {
            setError('Please complete all fields.');
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await fetch('/api/auth/custom', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'verify_and_reset', email, otp, newPassword })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to reset password');

            setSuccessMsg('Password successfully reset! Please sign in.');
            setIsVerifyingForgot(false);
            setShowForgotPassword(false);
            setOtp('');
            setNewPassword('');
            setPassword('');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- Google OAuth ---
    const handleGoogleAuth = async () => {
        setError('');
        setIsSubmitting(true);
        try {
            trackLogin('google_auth'); // We don't have the user object yet, but we track the attempt
            await signIn('google', { callbackUrl: '/' });
        } catch {
            setError('Google authentication failed. Please try again.');
            setIsSubmitting(false);
        }
    };

    // === VIEWS ===

    // 1. Forgot Password / Reset Flow
    if (showForgotPassword) {
        return (
            <div className="login-page">
                <div className="login-bg">
                    <div className="login-orb login-orb-1"></div>
                    <div className="login-orb login-orb-2"></div>
                    <div className="login-orb login-orb-3"></div>
                    <div className="login-grid-overlay"></div>
                    <div className="login-noise"></div>
                </div>

                <div className="login-container" style={{ justifyContent: 'center' }}>
                    <div className="login-form-panel">
                        <div className="login-card">
                            <h2>{isVerifyingForgot ? 'Set New Password' : 'Reset your password'}</h2>
                            <p className="login-card-subtitle">
                                {isVerifyingForgot ? 'Enter the OTP sent to your email and your new password' : 'Enter your email and we\'ll send you an OTP'}
                            </p>

                            {error && <div style={{ padding: '10px 14px', background: 'rgba(255, 82, 82, 0.1)', border: '1px solid rgba(255, 82, 82, 0.3)', borderRadius: '8px', color: '#FF5252', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}
                            {successMsg && <div style={{ padding: '10px 14px', background: 'rgba(0, 230, 118, 0.1)', border: '1px solid rgba(0, 230, 118, 0.3)', borderRadius: '8px', color: '#00E676', fontSize: '13px', marginBottom: '16px' }}>{successMsg}</div>}

                            {isVerifyingForgot ? (
                                <form onSubmit={handleResetPassword}>
                                    <div className="form-group">
                                        <label htmlFor="otp">6-Digit OTP Code</label>
                                        <input id="otp" type="text" className="form-input" placeholder="123456" value={otp} onChange={(e) => setOtp(e.target.value)} />
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="newPassword">New Password</label>
                                        <input id="newPassword" type="password" className="form-input" placeholder="••••••••" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                                    </div>
                                    <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px' }} disabled={isSubmitting}>
                                        {isSubmitting ? 'Resetting...' : 'Save New Password'}
                                    </button>
                                </form>
                            ) : (
                                <form onSubmit={handleForgotPassword}>
                                    <div className="form-group">
                                        <label htmlFor="forgot-email">Email address</label>
                                        <input id="forgot-email" type="email" className="form-input" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
                                    </div>
                                    <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px' }} disabled={isSubmitting}>
                                        {isSubmitting ? 'Sending...' : 'Send OTP'}
                                    </button>
                                </form>
                            )}
                            <button className="form-link" style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: '20px auto 0', textAlign: 'center' }} onClick={() => { setShowForgotPassword(false); setIsVerifyingForgot(false); setError(''); setSuccessMsg(''); }}>
                                <ArrowLeft size={16} /> Back to Sign In
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // 2. Main Login / Sign Up View
    return (
        <div className="login-page">
            <div className="login-bg">
                <div className="login-orb login-orb-1"></div>
                <div className="login-orb login-orb-2"></div>
                <div className="login-orb login-orb-3"></div>
                <div className="login-grid-overlay"></div>
                <div className="login-noise"></div>
            </div>

            <div className="login-container">
                {/* Left Panel - Branding */}
                <div className="login-branding">
                    <div className="login-logo">
                        <video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline className="logo-icon" style={{ width: 48, height: 48, borderRadius: '8px', objectFit: 'contain' }} />
                        <img src="/vikdash-wordmark-new.png" alt="VIKDASH" className="logo-text" style={{ height: '32px', objectFit: 'contain' }} />
                    </div>
                    <h1 className="login-headline">
                        The Future of<br />
                        <span className="gradient-text" style={{ textShadow: '0 0 20px rgba(255,0,0,0.3)' }}>Marketing Intelligence</span>
                    </h1>
                    <p className="login-subheadline" style={{ color: 'rgba(255,255,255,0.7)' }}>
                        Next-generation analytics infused with <strong className="text-white">Marko</strong> your super-intelligent marketing agent.
                    </p>

                    <div className="login-features">
                        <div className="login-feature">
                            <div className="login-feature-icon" style={{ background: 'rgba(255,0,0,0.1)', borderColor: 'rgba(255,0,0,0.2)' }}>
                                <LayoutDashboard size={22} className="text-vik-red" />
                            </div>
                            <div>
                                <strong style={{ letterSpacing: '0.5px' }}>Omnichannel Intelligence</strong>
                                <p style={{ color: 'rgba(255,255,255,0.5)' }}>Unify every marketing stream into a single, cohesive source of truth.</p>
                            </div>
                        </div>
                        <div className="login-feature">
                            <div className="login-feature-icon" style={{ background: 'rgba(123,97,255,0.1)', borderColor: 'rgba(123,97,255,0.2)' }}>
                                <Brain size={22} className="text-vik-purple" />
                            </div>
                            <div>
                                <strong style={{ letterSpacing: '0.5px' }}>Marko AI Marketing Agent</strong>
                                <p style={{ color: 'rgba(255,255,255,0.5)' }}>Converse with your data through Marko and extract brilliant insights instantly.</p>
                            </div>
                        </div>
                    </div>

                    {/* Global Trust & Compliance Badges */}
                    <div style={{ marginTop: '40px', paddingTop: '32px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '1px' }}>Global Trust & Compliance</div>
                        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'center' }}>
                            {/* CASA */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', opacity: 0.8 }}>
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'rgba(255,255,255,0.85)' }}>
                                    <path d="M12 2L4 5V11C4 16.5 8 21.3 12 22C16 21.3 20 16.5 20 11V5L12 2Z" fill="rgba(255,255,255,0.02)"/>
                                    <path d="M9 11L11 13L15 9" stroke="#00E676" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>CASA</span>
                                    <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)' }}>Tier 3 Certified</span>
                                </div>
                            </div>
                            
                            {/* GDPR */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', opacity: 0.8 }}>
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'rgba(255,255,255,0.85)' }}>
                                    <rect x="9" y="11" width="6" height="5" rx="1.2" strokeWidth="1.5" />
                                    <path d="M10.5 11V8.5C10.5 7.67 11.17 7 12 7C12.83 7 13.5 7.67 13.5 8.5V11" strokeLinecap="round" />
                                    <circle cx="12" cy="3.5" r="0.75" fill="currentColor" />
                                    <circle cx="16.25" cy="4.64" r="0.75" fill="currentColor" />
                                    <circle cx="19.36" cy="7.75" r="0.75" fill="currentColor" />
                                    <circle cx="20.5" cy="12" r="0.75" fill="currentColor" />
                                    <circle cx="19.36" cy="16.25" r="0.75" fill="currentColor" />
                                    <circle cx="16.25" cy="19.36" r="0.75" fill="currentColor" />
                                    <circle cx="12" cy="20.5" r="0.75" fill="currentColor" />
                                    <circle cx="7.75" cy="19.36" r="0.75" fill="currentColor" />
                                    <circle cx="4.64" cy="16.25" r="0.75" fill="currentColor" />
                                    <circle cx="3.5" cy="12" r="0.75" fill="currentColor" />
                                    <circle cx="4.64" cy="7.75" r="0.75" fill="currentColor" />
                                    <circle cx="7.75" cy="4.64" r="0.75" fill="currentColor" />
                                </svg>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>GDPR</span>
                                    <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)' }}>Aligned</span>
                                </div>
                            </div>
                            
                            {/* CCPA */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', opacity: 0.8 }}>
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" style={{ color: 'rgba(255,255,255,0.85)' }}>
                                    <path d="M15 3.5 L13 4.2 L12.5 5.8 L13 6.8 L12.2 7.8 L12 9 L12.8 10.2 L12.8 12 L13.5 13 L13.5 14.8 L12.8 15.8 L13 17 L13.8 18 L13 19 L11 19 L11 20.8 L10.2 21.8 L9.2 22.8 L8.2 22.8 L8.2 23.8 L10 24.8 L11 24.8 L12 23.8 L12.5 22.8 L13.5 22.8 L14 21.8 L14.5 20.8 L15.5 20.8 L15.5 19.8 L16.5 19.8 L17.5 18.8 L17.5 17.8 L18.5 17.8 L18.5 16.8 L19.5 16.8 L19.5 15.8 L20.5 14.8 L20.5 13.8 L21.5 12.8 L21.5 11.8 L22.5 10.8 L21.5 9.8 L21.5 8.8 L20.5 7.8 L20.5 5.8 L19.5 4.8 L18.5 4.8 L17.5 3.8 L15.5 3.8 Z" fill="currentColor" fillOpacity="0.15"/>
                                    <rect x="13.5" y="11" width="5.5" height="4.5" rx="1" strokeWidth="1.5" />
                                    <path d="M14.75 11V9.5C14.75 8.7 15.25 8.2 16.25 8.2C17.25 8.2 17.75 8.7 17.75 9.5V11" strokeWidth="1.5" strokeLinecap="round" />
                                </svg>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>CCPA</span>
                                    <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)' }}>Compliant</span>
                                </div>
                            </div>
                            
                            {/* SOC 2 */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', opacity: 0.8 }}>
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'rgba(255,255,255,0.85)' }}>
                                    <path d="M12 2L4 5v6c0 5.5 8 11 8 11s8-5.5 8-11V5l-8-3Z" />
                                    <circle cx="12" cy="11" r="5" strokeWidth="1.2" strokeDasharray="2 2" />
                                    <path d="M10 11L11.5 12.5L14.5 9.5" stroke="#FF0000" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>SOC 2</span>
                                    <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)' }}>Type 1 Audited</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Panel - Auth Form */}
                <div className="login-form-panel">
                    <div className="login-card">
                        <h2>
                            {isVerifyingRegister ? 'Check your email' : (isSignUp ? 'Create your account' : 'Welcome back')}
                        </h2>
                        <p className="login-card-subtitle">
                            {isVerifyingRegister ? 'Enter the OTP we sent you to verify your identity' : (isSignUp ? 'Start your free trial today' : 'Sign in to your VikDash dashboard')}
                        </p>

                        {error && <div style={{ padding: '10px 14px', background: 'rgba(255, 82, 82, 0.1)', border: '1px solid rgba(255, 82, 82, 0.3)', borderRadius: '8px', color: '#FF5252', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}
                        {successMsg && <div style={{ padding: '10px 14px', background: 'rgba(0, 230, 118, 0.1)', border: '1px solid rgba(0, 230, 118, 0.3)', borderRadius: '8px', color: '#00E676', fontSize: '13px', marginBottom: '16px' }}>{successMsg}</div>}

                        {!isSignUp && !isVerifyingRegister && (
                            <>
                                <button className="google-auth-btn" onClick={handleGoogleAuth} disabled={isSubmitting} type="button">
                                    {isSubmitting ? (
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span className="analyzer-spinner" style={{ borderColor: 'rgba(0,0,0,0.2)', borderTopColor: '#333' }} /> Connecting...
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
                                <div className="login-divider"><span>or manual login</span></div>
                            </>
                        )}

                        {isVerifyingRegister ? (
                            <form onSubmit={handleVerifyRegister}>
                                <div className="form-group">
                                    <label htmlFor="otp">6-Digit OTP Code</label>
                                    <input id="otp" type="text" className="form-input" placeholder="123456" value={otp} onChange={(e) => setOtp(e.target.value)} />
                                </div>
                                <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', marginTop: 16 }} disabled={isSubmitting}>
                                    {isSubmitting ? 'Verifying...' : 'Verify & Login'}
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={isSignUp ? handleSignUp : handleSignIn}>
                                {isSignUp && (
                                    <>
                                        <div className="form-group">
                                            <label htmlFor="name">Full Name</label>
                                            <input id="name" type="text" className="form-input" placeholder="John Doe" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} />
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor="jobRole">Job Role</label>
                                            <input id="jobRole" type="text" className="form-input" placeholder="Marketing Manager" value={jobRole} onChange={(e) => { setJobRole(e.target.value); setError(''); }} />
                                        </div>
                                    </>
                                )}
                                <div className="form-group">
                                    <label htmlFor="email">Email address</label>
                                    <input id="email" type="email" className="form-input" placeholder="your@email.com" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="password">Password</label>
                                    <input id="password" type="password" className="form-input" placeholder="••••••••" value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} />
                                </div>

                                {!isSignUp && (
                                    <div className="form-footer">
                                        <label className="form-checkbox">
                                            <input type="checkbox" />
                                            <span>Remember me</span>
                                        </label>
                                        <button type="button" className="form-link" onClick={() => { setShowForgotPassword(true); setError(''); setSuccessMsg(''); }}>
                                            Forgot password?
                                        </button>
                                    </div>
                                )}

                                <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', marginTop: 16 }} disabled={isSubmitting}>
                                    {isSubmitting ? <span className="analyzer-spinner" style={{ margin: '0 auto' }} /> : (isSignUp ? 'Create Account' : 'Sign In')}
                                </button>
                            </form>
                        )}

                        {!isVerifyingRegister && (
                            <p className="login-switch">
                                {isSignUp ? (
                                    <>Already have an account? <button type="button" onClick={() => { setIsSignUp(false); setError(''); }} className="form-link">Sign in</button></>
                                ) : (
                                    <>Don&apos;t have an account? <button type="button" onClick={() => { setIsSignUp(true); setError(''); }} className="form-link">Create one</button></>
                                )}
                            </p>
                        )}

                        <p className="login-terms">
                            By continuing, you agree to VikDash&apos;s <Link href="/terms-of-service">Terms of Service</Link> and <Link href="/privacy-policy">Privacy Policy</Link>
                        </p>
                    </div>

                    <Link href="/" className="login-back" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'center', width: '100%' }}>
                        <ChevronLeft size={16} /> Back to VikDash
                    </Link>
                </div>
            </div>
        </div>
    );
}
