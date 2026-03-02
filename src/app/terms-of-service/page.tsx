import React from 'react';
import Link from 'next/link';

export default function TermsOfServicePage() {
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
                <h1 style={{ fontSize: '40px', fontWeight: 800, marginBottom: '16px' }}>Terms of Service</h1>
                <p style={{ color: 'var(--text-muted)', marginBottom: '40px' }}>Last Updated: {new Date().toLocaleDateString()}</p>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>1. Acceptance of Terms</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        By accessing, authenticating via OAuth 2.0 (such as Google or Meta), or using the VikDash ("we", "our", "us") website, Application, or any generated reports, you confirm that you have read, understood, and agreed to be globally bound by these Terms of Service. If you disagree with any part of these terms, you must not use our Application.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>2. Our Service Description</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        VikDash operates as a centralized AI-Native Marketing Analytics platform. We integrate with third-party APIs (including Google Ads, YouTube, Meta, TikTok) to pull real-time read-only data to consolidate your marketing dashboards and generate actionable insights via our proprietary "Marko AI" system. We explicitly do not claim ownership of external API data properties.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>3. User Obligations and Account Security</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '12px' }}>When you register or authenticate through third-party platforms:</p>
                    <ul style={{ color: 'var(--text-secondary)', listStyleType: 'disc', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <li><strong>Accuracy:</strong> You must provide accurate and complete setup information.</li>
                        <li><strong>Authorization:</strong> You confirm that you have legal permission to authorize us to read data from connected accounts (Google Analytics, YouTube, Facebook, etc.).</li>
                        <li><strong>Security:</strong> You are responsible for safeguarding the credentials associated with your linked accounts. We hold no liability for unauthorized account logins outside the scope of our Application.</li>
                    </ul>
                </section>

                <section style={{ marginBottom: '32px', padding: '24px', background: 'rgba(255, 214, 0, 0.05)', borderRadius: '12px', border: '1px solid rgba(255, 214, 0, 0.2)' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: '#FFD600' }}>4. AI Intelligence & Data Usage (Strict Consent)</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Our ability to provide intelligent, predictive reporting heavily relies on Large Language Models (LLMs) and Artificial Intelligence (AI).
                        <br /><br />
                        <strong>By utilizing VikDash, you provide unequivocal, strict, and irreversible consent for VikDash to process, aggregate, sanitize, and utilize analytical metric insights, performance data, and generic platform usage logs to train, calibrate, and enhance our proprietary or partnered AI models for future predictive accuracy.</strong>
                        <br /><br />
                        We guarantee that no Personally Identifiable Information (PII) mapped back to individual customers will be utilized directly in the raw un-sanitized weights of generative text outputs, preserving complete privacy while drastically increasing aggregate accuracy worldwide.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>5. Fees, Billing, and Payments</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Reports and Workplaces are generated based on Subscription tiers (e.g., Free, Basic, Pro, Enterprise).
                        We enforce strict limits on the number of generated reports, total members per workplace, and total aggregated file storage capacity (MBs) in accordance with your chosen tier. By using the app, you explicitly acknowledge that uploading files past your storage limit requires deleting files to free up space or upgrading your plan. Any attempt to deliberately bypass report download limit counters, manipulate API restrictions, or abuse endpoints via automated scripting will result in immediate API revocation and account closure. For more details on your active plan limits or other queries, contact us on support@vikdash.com.
                    </p>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '16px' }}>
                        <strong>Accepted Payment Methods:</strong> We accept a variety of payment options through our secure payment gateway partner, Razorpay. This includes <strong>Credit Cards, Debit Cards, Net Banking, UPI, Wallets, and International Payments (including Diners Club, Visa, Mastercard, and Amex)</strong>. All transactions are securely processed and subject to the terms and conditions of our payment gateway provider, Razorpay.
                    </p>
                </section>

                <section style={{ marginBottom: '32px', padding: '24px', background: 'rgba(0, 150, 255, 0.05)', borderRadius: '12px', border: '1px solid rgba(0, 150, 255, 0.2)' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: '#0096FF' }}>6. Shipping & Delivery Policy</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        VikDash is a strictly digital Software-as-a-Service (SaaS) platform. <strong>No physical goods are shipped or delivered.</strong> Upon successful verification of your payment (via Razorpay), access to your purchased subscription tools, datasets, and reports is granted instantly and automatically applied to your VikDash account. If you face any delays in account activation post-payment, please contact support immediately.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>7. Modifications to Service & Termination</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        We reserve the right to temporarily or permanently modify, suspend, or discontinue our Service (or any part or content thereof) at any time with or without notice.
                        We may terminate or suspend your account access immediately, without prior notice or liability, under our sole discretion, for any reason whatsoever and without limitation, including but not limited to a breach of the Terms.
                    </p>
                </section>

                <section style={{ marginBottom: '32px', padding: '24px', background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-default)' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--chart-negative)' }}>7. Limitation of Liability</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        In no event shall VikDash, its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from (i) your access to or use of or inability to access or use the application; (ii) any conduct or content of any third party; or (iii) unauthorized access, use or alteration of your transmissions or content.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>8. Highest Data Privacy Standard</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        We follow the highest privacy standard of data handling. Unlike other open-source or public AI platforms that may use your data to train their generalized models, VikDash exclusively powers its own localized models which strictly secures your data.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>9. Governing Law</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        These Terms shall be governed and construed in accordance with the laws of the jurisdiction of the company operations globally, without regard to its conflict of law provisions. Our failure to enforce any right or provision of these Terms will not be considered a waiver of those rights.
                    </p>
                </section>

                <section style={{ marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-primary)' }}>11. Contact Us & Merchant Information</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        If you have any questions relating directly to these Terms of Service, for more details, contact us on:<br />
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
