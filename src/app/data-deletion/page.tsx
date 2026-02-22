import React from 'react';

export default function DataDeletion() {
    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '60px 20px', lineHeight: '1.6', color: 'var(--text-primary)', textAlign: 'center' }}>
            <h1 style={{ fontSize: '32px', marginBottom: '20px', fontWeight: 'bold' }}>Data Deletion Request</h1>

            <div style={{ background: 'var(--bg-elevated)', padding: '40px', borderRadius: '16px', border: '1px solid var(--border-default)', marginTop: '40px' }}>
                <div style={{ fontSize: '48px', marginBottom: '20px' }}>🗑️</div>
                <h2 style={{ fontSize: '24px', marginBottom: '16px' }}>How to delete your data</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '16px' }}>
                    Users may request complete deletion of their data by emailing us directly.
                </p>

                <div style={{ padding: '20px', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', display: 'inline-block', marginBottom: '24px' }}>
                    <a href="mailto:support@vikdash.com" style={{ fontSize: '20px', color: 'var(--accent-primary)', fontWeight: 'bold', textDecoration: 'none' }}>
                        support@vikdash.com
                    </a>
                </div>

                <p style={{ color: 'var(--text-muted)' }}>
                    We will process and complete all deletion requests within <strong>7 business days</strong>.
                </p>
            </div>

            <div style={{ marginTop: '40px' }}>
                <a href="/privacy" style={{ color: 'var(--text-muted)', textDecoration: 'underline' }}>Back to Privacy Policy</a>
            </div>
        </div>
    );
}
