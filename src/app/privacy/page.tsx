import React from 'react';

export default function PrivacyPolicy() {
    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '40px 20px', lineHeight: '1.6', color: 'var(--text-primary)' }}>
            <h1 style={{ fontSize: '32px', marginBottom: '20px', fontWeight: 'bold' }}>Privacy Policy &ndash; VikDash</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: '40px' }}>Effective Date: February 22, 2026</p>

            <p style={{ marginBottom: '20px' }}>
                VikDash (&ldquo;we,&rdquo; &ldquo;our,&rdquo; &ldquo;us&rdquo;) operates a marketing analytics platform that integrates with Google APIs, Facebook, TikTok, and Instagram Business accounts via their respective APIs.
            </p>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>1. Information We Collect</h2>
            <p style={{ marginBottom: '10px' }}>When users connect their Meta or Google accounts, we may collect:</p>
            <ul style={{ listStyleType: 'disc', paddingLeft: '20px', marginBottom: '20px' }}>
                <li>Facebook Page IDs, Page names, Page analytics (reach, impressions, engagement metrics)</li>
                <li>Instagram Business profile information, insights, and performance metrics</li>
                <li>Google Ads campaign data, spend, and performance metrics</li>
                <li>Google Analytics 4 (GA4) property data and metrics</li>
                <li>YouTube channel subscibers, view counts, and video metrics</li>
            </ul>
            <p style={{ marginBottom: '10px' }}><strong>We do NOT collect:</strong></p>
            <ul style={{ listStyleType: 'circle', paddingLeft: '20px', marginBottom: '20px' }}>
                <li>Personal Facebook or Google passwords</li>
                <li>Private messages</li>
                <li>Personal profile data outside business assets</li>
            </ul>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>2. How We Use Data</h2>
            <p style={{ marginBottom: '10px' }}>We use Google and Meta API data solely to:</p>
            <ul style={{ listStyleType: 'disc', paddingLeft: '20px', marginBottom: '20px' }}>
                <li>Display analytics dashboards</li>
                <li>Generate performance insights</li>
                <li>Provide marketing intelligence recommendations</li>
                <li>Allow users to monitor social performance</li>
            </ul>
            <p style={{ marginBottom: '20px', fontWeight: 'bold' }}>We do not sell or share Google or Meta data with third parties.</p>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>3. Data Storage &amp; Security</h2>
            <ul style={{ listStyleType: 'disc', paddingLeft: '20px', marginBottom: '20px' }}>
                <li>Access tokens are stored securely.</li>
                <li>Data is encrypted in transit (HTTPS).</li>
                <li>Users may disconnect their Meta and Google accounts at any time.</li>
            </ul>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>4. Data Retention & Storage Limitations</h2>
            <p style={{ marginBottom: '20px' }}>
                We retain data only while the account remains connected.
                Users may request deletion at any time. In order to ensure platform stability, VikDash enforces tiered data storage limitations relative to your active subscription plan. Data that exceeds these limits may be blocked from upload or automatically pruned according to system safety rules. For more details on active limits, contact us on support@vikdash.com.
            </p>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>5. Data Deletion Instructions</h2>
            <p style={{ marginBottom: '10px' }}>To delete your data:</p>
            <ul style={{ listStyleType: 'disc', paddingLeft: '20px', marginBottom: '20px' }}>
                <li>Go to Settings &rarr; Disconnect Meta/Google inside the dashboard.</li>
                <li>Or visit our <a href="/data-deletion" style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }}>Data Deletion</a> page.</li>
                <li>Or email: <strong>support@vikdash.com</strong></li>
            </ul>
            <p style={{ marginBottom: '20px' }}>Upon request, all associated Meta and Google data will be deleted within 7 business days.</p>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>6. Contact Information</h2>
            <p style={{ marginBottom: '5px' }}>VikDash</p>
            <p style={{ marginBottom: '5px' }}>Email: <a href="mailto:support@vikdash.com" style={{ color: 'var(--accent-primary)' }}>support@vikdash.com</a></p>
            <p style={{ marginBottom: '20px' }}>Website: <a href="https://vikdash.com" style={{ color: 'var(--accent-primary)' }}>https://vikdash.com</a></p>
        </div>
    );
}
