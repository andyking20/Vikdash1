import React from 'react';
import Link from 'next/link';

export default function CancellationPolicyPage() {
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
                <h1 style={{ fontSize: '40px', fontWeight: 800, marginBottom: '16px' }}>Cancellation Policy</h1>
                <p style={{ color: 'var(--text-muted)', marginBottom: '40px' }}>Last Updated: {new Date().toLocaleDateString()}</p>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>1. Subscription Cancellations</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        You may cancel your continuous VikDash subscription (monthly or yearly plan) at any time. There is no minimum commitment period beyond the cycle you have already paid for.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>2. How to Cancel</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        To cancel your subscription, simply log into your VikDash account, navigate to the <strong>Settings</strong> module, select the <strong>Billing</strong> or <strong>Subscription</strong> tab, and click on "Cancel Subscription". Note that uninstalling any associated browser extensions or merely logging out does not constitute a formal subscription cancellation.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>3. Effective Date of Cancellation & Card Mandates</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Upon cancellation, your request takes effect at the end of your current paid billing cycle. You will not be charged again in the future. Any recurring payment mandates setup via Razorpay across Credit Cards, Debit Cards, Net Banking, or Diners Club will be permanently halted upon the expiration of your cycle.<br /><br />
                        You will retain full access to all your paid tier features until the exact expiration date of that active billing period. After expiration, your account will be downgraded to the Free tier, and you may lose access to historic reports or features that exceed the Free tier limits.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>4. Assistance</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        If you encounter any issues while attempting to cancel through the dashboard, you must proactively inform our support team before your next billing date. We are here to assist you.<br /><br />
                        <strong>Email:</strong> support@vikdash.com<br />
                        <strong>Operating Address:</strong> VikDash HQ, 1st Floor, Tech Park, Pune, MH, India, 411014 (Placeholder)<br />
                        <strong>Phone Number:</strong> +91 9876543210 (Placeholder)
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
