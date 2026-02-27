import React from 'react';

export default function TermsOfService() {
    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '40px 20px', lineHeight: '1.6', color: 'var(--text-primary)' }}>
            <h1 style={{ fontSize: '32px', marginBottom: '20px', fontWeight: 'bold' }}>Terms of Service &ndash; VikDash</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: '40px' }}>Effective Date: February 22, 2026</p>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>1. Introduction</h2>
            <p style={{ marginBottom: '20px' }}>
                Welcome to VikDash. By accessing or using our platform, you agree to be bound by these Terms of Service.
                VikDash provides multi-channel marketing analytics and insights powered by artificial intelligence.
            </p>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>2. Use of Third-Party APIs</h2>
            <p style={{ marginBottom: '10px' }}>Our service heavily relies on integrations with third-party platforms:</p>
            <ul style={{ listStyleType: 'disc', paddingLeft: '20px', marginBottom: '20px' }}>
                <li><strong>Google APIs:</strong> We use Google&apos;s Application Programming Interfaces (APIs) to access YouTube, Google Analytics 4, and Google Ads data. By authenticating your Google account, you grant us permission to view this data as strictly necessary to return marketing insights to you.</li>
                <li><strong>Meta APIs:</strong> We use Meta&apos;s APIs to access Facebook Pages and Instagram Insights. The requested permissions are only used to populate performance dashboards visible to you.</li>
                <li><strong>TikTok APIs:</strong> We use TikTok APIs for compiling video views and audience insights.</li>
            </ul>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>3. User Data &amp; Security</h2>
            <p style={{ marginBottom: '20px' }}>
                You retain all rights and ownership of your data fetched from external platforms. VikDash acts strictly as an analytical tool to visualize and derive insights from your data, but does not sell your analytics to third parties. We use industry-standard encryption to protect authentication tokens.
            </p>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>4. Termination</h2>
            <p style={{ marginBottom: '20px' }}>
                We reserve the right to terminate or suspend access to our service immediately, without prior notice or liability, for any reason, including without limitation if you breach the Terms of Service.
            </p>

            <h2 style={{ fontSize: '24px', margin: '30px 0 15px', borderBottom: '1px solid var(--border-default)', paddingBottom: '10px' }}>5. Contact Us</h2>
            <p style={{ marginBottom: '5px' }}>If you have any questions about these Terms, feel free to contact us.</p>
            <p style={{ marginBottom: '20px' }}>Email: <a href="mailto:support@vikdash.com" style={{ color: 'var(--accent-primary)' }}>support@vikdash.com</a></p>
        </div>
    );
}
