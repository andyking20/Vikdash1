'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';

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
            const res = await signIn('credentials', {
                redirect: false,
                email: email.trim().toLowerCase(),
                password,
            });

            if (res?.error) {
                // Map NextAuth errors to user-friendly messages
                const err = res.error;
                if (err.includes('not found') || err.includes('Invalid credentials')) {
                    setError('No account found with this email address. Please create an account first.');
                } else if (err.includes('Invalid password')) {
                    setError('Incorrect password. Please try again or click "Forgot password?" to reset it.');
                } else if (err.includes('verify')) {
                    setError('Your email is not verified yet. Please sign up again to receive a new OTP.');
                } else if (err.includes('registered via')) {
                    setError(err);
                } else if (err === 'CredentialsSignin' || err === 'Configuration') {
                    setError('Invalid email or password. Please check your credentials and try again.');
                } else {
                    setError(err);
                }
            } else {
                router.push('/');
            }
        } catch (err: any) {
            setError('Something went wrong. Please try again.');
        } finally {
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

        // Step 3: Auto sign-in and redirect (separate try-catch for redirect handling)
        try {
            // signIn with redirect=true throws NEXT_REDIRECT which is actually the redirect happening
            await signIn('credentials', {
                email: email.trim().toLowerCase(),
                password,
                callbackUrl: '/',
            });
        } catch (redirectErr: any) {
            // In NextAuth v5, successful redirect throws NEXT_REDIRECT — this is expected
            // If it's a real error, the redirect to /login?error= will handle it
            // As ultimate fallback, force redirect
            if (redirectErr?.digest?.includes('NEXT_REDIRECT') || redirectErr?.message?.includes('NEXT_REDIRECT')) {
                // This is the redirect happening — normal behavior, let it propagate
                throw redirectErr;
            }
            // For any other error, just force redirect to home
            // The account IS verified at this point, worst case user signs in manually
            console.error('[LOGIN] Sign-in redirect error (non-critical):', redirectErr);
            window.location.href = '/';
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
                            <button className="form-link" style={{ display: 'block', margin: '20px auto 0', textAlign: 'center' }} onClick={() => { setShowForgotPassword(false); setIsVerifyingForgot(false); setError(''); setSuccessMsg(''); }}>
                                ← Back to Sign In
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
            </div>

            <div className="login-container">
                {/* Left Panel - Branding */}
                <div className="login-branding">
                    <div className="login-logo">
                        <img src="/logo.png" alt="VikDash" className="logo-icon" style={{ width: 48, height: 48 }} />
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
                    </div>

                    <div style={{ marginTop: '40px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', fontSize: '12px', color: 'var(--text-muted)' }}>
                        <h4 style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '13px' }}>Highest Data Privacy Standard</h4>
                        <p style={{ marginBottom: '8px', lineHeight: 1.5 }}>
                            We follow the highest privacy standard. Unlike other open AI platforms that use your data to train their models, VikDash exclusively powers its own localized models which <strong>strictly secures your data</strong>.
                        </p>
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

                    <Link href="/" className="login-back">← Back to VikDash</Link>
                </div>
            </div>
        </div>
    );
}
