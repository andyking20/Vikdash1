import React from 'react';
import Link from 'next/link';

export default function PrivacyPolicyPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-primary)', display: 'flex', flexDirection: 'column' }}>
            {/* Header */}
            <header style={{ padding: '20px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-default)' }}>
                <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', color: 'inherit' }}>
                    <video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '8px' }} />
                    <img src="/vikdash-wordmark-new.png" alt="VikDash" style={{ height: '24px', objectFit: 'contain' }} />
                </Link>
                <div>
                    <Link href="/login" className="btn btn-primary" style={{ textDecoration: 'none' }}>Log In</Link>
                </div>
            </header>

            {/* Content */}
            <main style={{ flex: 1, padding: '60px 20px', maxWidth: '800px', margin: '0 auto', width: '100%', lineHeight: '1.7' }}>
                <h1 style={{ fontSize: '40px', fontWeight: 800, marginBottom: '16px' }}>Privacy Policy</h1>
                <p style={{ color: 'var(--text-muted)', marginBottom: '40px' }}>Last Updated: {new Date().toLocaleDateString()}</p>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>1. Introduction</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Welcome to VikDash ("we," "our," or "us"). We are committed to protecting your privacy globally. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our web application and use our AI-Native Marketing Analytics platform. Please read this Privacy Policy carefully to understand our strict data handling practices.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>2. Information We Collect</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '12px' }}>We may collect information about you in a variety of ways. The information we may collect includes:</p>
                    <ul style={{ color: 'var(--text-secondary)', listStyleType: 'disc', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <li><strong>Personal Data:</strong> Personally identifiable information, such as your name, email address, and demographic information that you voluntarily give to us when you register.</li>
                        <li><strong>OAuth & API Data:</strong> Data retrieved securely via authorized third-party APIs (such as Google, Meta, TikTok) when you connect your accounts. This may include profile metrics, ad spend, subscriber counts, and campaign data.</li>
                        <li><strong>Usage Data:</strong> Information automatically collected when you access the platform, such as your IP address, browser type, operating system, and interaction with our features.</li>
                        <li><strong>Payment Information:</strong> We do not store or process complete credit card, debit card, net banking, or Diners Club card numbers on our servers. All international and domestic payments are securely handled by our PCI-DSS compliant partner, <strong>Razorpay</strong>. We only store transaction IDs and subscription status identifiers returned by their robust webhook API.</li>
                    </ul>
                </section>

                <section style={{ marginBottom: '32px', padding: '24px', background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-default)' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--chart-positive)' }}>3. Google API Services User Data Policy Compliance</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        VikDash strictly complies with the Google API Services User Data Policy, including the Limited Use requirements.
                        <strong> VikDash's use and transfer to any other app of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>Google API Services User Data Policy</a>, including the Limited Use requirements.</strong>
                        <br /><br />
                        We request read-only access to YouTube Analytics and Google Ads strictly to present visualizations and reports within your requested dashboard. We do not sell this data, nor do we transfer it to third parties out of scope of your direct usage of our application.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>4. Meta and Third-Party Integrations</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        When connecting Meta (Facebook/Instagram) or other third-party accounts, we authenticate securely via modern OAuth 2.0 protocols. We only pull read-only metric data to populate your marketing dashboards. You maintain ownership of your platform data and can revoke VikDash's access at any time through your respective platform settings.
                    </p>
                </section>

                <section style={{ marginBottom: '32px', padding: '24px', background: 'rgba(0, 230, 118, 0.05)', borderRadius: '12px', border: '1px solid rgba(0, 230, 118, 0.2)' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--chart-positive)' }}>5. Highest Data Privacy Standard (Strict Rule)</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        We follow the highest privacy of data. Unlike other open-source or public AI platforms that use your data or prompts to train their generalized models, VikDash exclusively powers its own localized models which strictly <strong>secures your data</strong>.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>6. Data Security and Retention</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        We use administrative, technical, and physical security measures to help protect your personal information. While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable. Data is retained only as long as necessary to fulfill the purposes outlined in this privacy policy unless a longer retention period is required by law.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>7. Your Privacy Rights & Data Deletion</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Depending on your location (e.g., GDPR in Europe, CCPA in California), you may have the right to request access to the personal information we collect from you, change that information, or delete it in some circumstances.
                        <br /><br />
                        <strong>Platform Disconnection & Data Removal:</strong> If you wish to revoke access or delete your data associated with third-party platforms (like Meta, Instagram, Threads, Facebook, YouTube, or TikTok), please review our comprehensive <Link href="/data-deletion" style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }}>Data Deletion Policy</Link> for step-by-step instructions.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>8. Data Storage Limitations</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        In order to ensure performance and maintain compliance, VikDash enforces specific data storage limitations mapped directly to your active subscription plan. Once you hit your personal storage limit, uploaded files or reports may be restricted until space is cleared or the plan is upgraded. For more details, contact us on support@vikdash.com.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>9. Contact Us & Merchant Details</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        If you have questions or comments about this Privacy Policy, or want to report an issue, contact us on:
                        <br />
                        <strong>Email:</strong> support@vikdash.com<br />
                        <strong>Operating Address:</strong> VikDash HQ, 1st Floor, Tech Park, Pune, MH, India, 411014<br />
                        <strong>Phone Number:</strong> +91 8828388005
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
