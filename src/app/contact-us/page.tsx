import React from 'react';
import Link from 'next/link';

export default function ContactUsPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-primary)', display: 'flex', flexDirection: 'column' }}>
            {/* Header */}
            <header style={{ padding: '20px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-default)' }}>
                <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #FF0000, #833AB4)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>V</div>
                    <span style={{ fontSize: '20px', fontWeight: 'bold' }}>VikDash</span>
                </Link>
                <div>
                    <Link href="/login" className="btn btn-primary" style={{ textDecoration: 'none' }}>Log In</Link>
                </div>
            </header>

            {/* Content */}
            <main style={{ flex: 1, padding: '60px 20px', maxWidth: '800px', margin: '0 auto', width: '100%', lineHeight: '1.7' }}>
                <h1 style={{ fontSize: '40px', fontWeight: 800, marginBottom: '16px' }}>Contact Us</h1>
                <p style={{ color: 'var(--text-muted)', marginBottom: '40px' }}>We're here to help and answer any questions you might have.</p>

                <div style={{ background: 'var(--bg-elevated)', padding: '40px', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px', color: 'var(--accent-primary)' }}>Merchant & Support Information</h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div>
                            <strong style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '4px' }}>Email Address</strong>
                            <a href="mailto:support@vikdash.com" style={{ color: 'var(--text-primary)', textDecoration: 'none', fontSize: '18px' }}>support@vikdash.com</a>
                        </div>

                        <div>
                            <strong style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '4px' }}>Phone Number</strong>
                            <span style={{ color: 'var(--text-primary)', fontSize: '18px' }}>+91 9876543210 (Placeholder)</span>
                        </div>

                        <div>
                            <strong style={{ display: 'block', color: 'var(--text-secondary)', marginBottom: '4px' }}>Operating Address</strong>
                            <span style={{ color: 'var(--text-primary)', fontSize: '16px', lineHeight: '1.5' }}>
                                VikDash HQ<br />
                                1st Floor, Tech Park<br />
                                Pune, MH, India, 411014 (Placeholder)
                            </span>
                        </div>
                    </div>
                </div>

                <section style={{ marginBottom: '32px' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        <strong>Payment Support:</strong> If you are experiencing issues with payments via Credit Card, Debit Card, Net Banking, or Diners Club, please contact us immediately at the email address above along with your transaction ID from Razorpay.
                    </p>
                </section>
            </main>

            {/* Footer */}
            <footer style={{ borderTop: '1px solid var(--border-default)', padding: '40px', background: 'var(--bg-elevated)', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                    © {new Date().getFullYear()} VikDash Analytics. All rights reserved.
                </p>
            </footer>
        </div>
    );
}
