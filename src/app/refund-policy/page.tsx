import React from 'react';
import Link from 'next/link';

export default function RefundPolicyPage() {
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
                <h1 style={{ fontSize: '40px', fontWeight: 800, marginBottom: '16px' }}>Refund Policy</h1>
                <p style={{ color: 'var(--text-muted)', marginBottom: '40px' }}>Last Updated: {new Date().toLocaleDateString()}</p>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>1. Digital Subscription Services</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        VikDash operates as a Software-as-a-Service (SaaS) application providing access to digital analytics and AI insights. Due to the immediate access to digital resources and computational costs associated with generating analytics, our standard policy is that all subscription purchases are non-refundable once the billing cycle has begun and access has been granted.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>2. Exceptions for Refunds</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '12px' }}>We may issue a refund under the following strict circumstances, compliant with Razorpay guidelines:</p>
                    <ul style={{ color: 'var(--text-secondary)', listStyleType: 'disc', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <li><strong>Duplicate Charges:</strong> If you were accidentally charged twice for the same billing cycle due to a technical error.</li>
                        <li><strong>Service Outages:</strong> If a persistent, documented technical fault on our platform prevents you entirely from accessing your paid tier features for a majority of your billing cycle.</li>
                    </ul>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>3. Processing Time & Payment Methods</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        If an exception is granted and a refund is approved by our team, it will be processed directly through <strong>Razorpay</strong> to your original payment method (e.g., Credit Card, Debit Card, Net Banking, UPI, or International Payment methods like Diners Club).<br /><br />
                        Please allow a standard timeframe of <strong>5-7 business days</strong> for the reversed amount to reflect in your bank account or credit card statement, depending heavily on your specific banking partner's internal rules. International transactions or specialized cards (like Diners Club) might occasionally take the full 7 business days to settle.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>4. How to Request</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        To request a refund exception, you must contact our support staff within 7 days of the transaction date. Please include your VikDash User ID, the transaction receipt, and the detailed reason for your request.
                        <br /><br />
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
