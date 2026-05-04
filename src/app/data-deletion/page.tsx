import React from 'react';

export default function DataDeletion() {
    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '60px 20px', lineHeight: '1.6', color: 'var(--text-primary)', textAlign: 'left' }}>
            <h1 style={{ fontSize: '36px', marginBottom: '10px', fontWeight: 'bold' }}>Data Deletion Policy</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '40px', fontSize: '18px' }}>
                Instructions for removing your data and platform connections from VikDash.
            </p>

            <div style={{ background: 'var(--bg-elevated)', padding: '40px', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '30px' }}>
                <h2 style={{ fontSize: '24px', marginBottom: '16px', color: '#1877F2' }}>Meta Platform Deletion (Facebook, Instagram, Threads)</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                    VikDash uses the official Graph API to connect your Meta platforms. If you wish to revoke our access and actively delete your connection data regarding Facebook Pages, Instagram Accounts, or Threads, you can remove the VikDash app entirely from your Meta security settings:
                </p>
                <ol style={{ paddingLeft: '20px', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: '1.8' }}>
                    <li>Go to your Facebook profile's <strong>Settings & Privacy</strong>.</li>
                    <li>Click <strong>Settings</strong>.</li>
                    <li>On the left sidebar, navigate to <strong>Apps and Websites</strong>.</li>
                    <li>Search for <strong>"VikDash"</strong> in the active apps list.</li>
                    <li>Click <strong>Remove</strong> and confirm.</li>
                </ol>
                <p style={{ color: 'var(--text-secondary)' }}>
                    Doing this will permanently disconnect VikDash from your Meta platforms and automatically trigger a webhook to purge your authentication tokens from our database within 24 hours.
                </p>
            </div>

            <div style={{ background: 'var(--bg-elevated)', padding: '40px', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '30px' }}>
                <h2 style={{ fontSize: '24px', marginBottom: '16px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img src="/icons/platforms/tiktok.svg" width={24} height={24} alt="" /> TikTok Connection Removal
                </h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                    To revoke VikDash's access to your TikTok account and delete all associated connection data:
                </p>
                <ol style={{ paddingLeft: '20px', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: '1.8' }}>
                    <li>Log in to your TikTok account on a mobile device or web browser.</li>
                    <li>Go to <strong>Settings and Privacy</strong>.</li>
                    <li>Select <strong>Security and Login</strong> (or <strong>Security</strong>).</li>
                    <li>Tap or click on <strong>Manage App Permissions</strong>.</li>
                    <li>Find <strong>VikDash</strong> and select <strong>Remove Access</strong>.</li>
                </ol>
                <p style={{ color: 'var(--text-secondary)' }}>
                    Once access is removed via TikTok, VikDash will no longer be able to access your data, and your connection tokens will be invalidated immediately.
                </p>
            </div>

            <div style={{ background: 'var(--bg-elevated)', padding: '40px', borderRadius: '16px', border: '1px solid var(--border-default)' }}>
                <h2 style={{ fontSize: '24px', marginBottom: '16px' }}>Complete Account Deletion</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    If you want to permanently erase your entire VikDash account, analytics history, scheduled backlog, and all linked profile associations across all platforms, email our compliance team.
                </p>
                <div style={{ padding: '20px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', display: 'inline-block', marginBottom: '20px' }}>
                    <a href="mailto:support@vikdash.com" style={{ fontSize: '18px', color: 'var(--accent-primary)', fontWeight: 'bold', textDecoration: 'none' }}>
                        support@vikdash.com
                    </a>
                </div>
                <p style={{ color: 'var(--text-muted)' }}>
                    Subject line: "Account Deletion Request". We process all complete data removal requests within <strong>7 business days</strong>.
                </p>
            </div>

            <div style={{ marginTop: '40px', textAlign: 'center' }}>
                <a href="/privacy" style={{ color: 'var(--text-muted)', textDecoration: 'underline' }}>Back to Privacy Policy</a>
            </div>
        </div>
    );
}
