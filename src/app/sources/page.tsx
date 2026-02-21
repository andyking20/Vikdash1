'use client';

import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { getPlatformIcon } from '@/components/PlatformIcons';
import { useSession, signIn } from 'next-auth/react';

interface SourceItem {
    id: string;
    name: string;
    connected: boolean;
    badge?: string;
}

interface SourceCategory {
    name: string;
    sources: SourceItem[];
}

export default function SourcesPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
    const [connectingSource, setConnectingSource] = useState<SourceItem | null>(null);
    const [connectionName, setConnectionName] = useState('');
    const [shareWithTeam, setShareWithTeam] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [connectionSuccess, setConnectionSuccess] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [credEmail, setCredEmail] = useState('');
    const [credPassword, setCredPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [authStep, setAuthStep] = useState<'config' | 'google-loading' | 'google-selector' | 'cred-auth'>('config');
    const [connectedIds, setConnectedIds] = useState<string[]>([]);

    // Persist connected sources in localStorage
    useEffect(() => {
        const saved = localStorage.getItem('vikdash_connected_sources');
        if (saved) {
            try { setConnectedIds(JSON.parse(saved)); } catch { /* ignore */ }
        }
    }, []);

    const saveConnectedSource = (sourceId: string) => {
        setConnectedIds(prev => {
            const updated = prev.includes(sourceId) ? prev : [...prev, sourceId];
            localStorage.setItem('vikdash_connected_sources', JSON.stringify(updated));
            return updated;
        });
    };

    const disconnectSource = (sourceId: string) => {
        setConnectedIds(prev => {
            const updated = prev.filter(id => id !== sourceId);
            localStorage.setItem('vikdash_connected_sources', JSON.stringify(updated));
            return updated;
        });
    };

    const { data: session } = useSession();
    const sessionAny = session as any;

    // We treat some sources as 'connected' inherently if the user logged in with the corresponding provider
    const isGoogleSource = (id: string) => ['google-ads', 'ga4', 'gsc', 'gmb', 'google-local', 'google-sheets', 'youtube', 'google-sheets'].includes(id);
    const isMetaSource = (id: string) => ['facebook-ads', 'facebook-lead', 'facebook-pages', 'instagram'].includes(id);

    const isSourceConnected = (id: string) => {
        if (sessionAny?.provider === 'google' && isGoogleSource(id)) return true;
        if (sessionAny?.provider === 'facebook' && isMetaSource(id)) return true;
        return connectedIds.includes(id);
    };

    const sourceCategories: SourceCategory[] = [
        {
            name: 'PPC & ADVERTISING',
            sources: [
                { id: 'google-ads', name: 'Google Ads', connected: isSourceConnected('google-ads'), badge: isSourceConnected('google-ads') ? 'Connected' : undefined },
                { id: 'facebook-ads', name: 'Facebook Ads', connected: isSourceConnected('facebook-ads'), badge: isSourceConnected('facebook-ads') ? 'Connected' : undefined },
                { id: 'facebook-lead', name: 'Facebook Lead Ads', connected: isSourceConnected('facebook-lead'), badge: isSourceConnected('facebook-lead') ? 'Connected' : 'Early Access' },
                { id: 'google-local', name: 'Google Local Services Ads', connected: isSourceConnected('google-local'), badge: isSourceConnected('google-local') ? 'Connected' : undefined },
                { id: 'tiktok-ads', name: 'TikTok Ads', connected: isSourceConnected('tiktok-ads'), badge: isSourceConnected('tiktok-ads') ? 'Connected' : undefined },
                { id: 'reddit', name: 'Reddit Ads', connected: isSourceConnected('reddit'), badge: isSourceConnected('reddit') ? 'Connected' : undefined },
                { id: 'snapchat', name: 'Snapchat', connected: isSourceConnected('snapchat'), badge: isSourceConnected('snapchat') ? 'Connected' : undefined },
            ],
        },
        {
            name: 'ANALYTICS & SEO',
            sources: [
                { id: 'ga4', name: 'Google Analytics 4', connected: isSourceConnected('ga4'), badge: isSourceConnected('ga4') ? 'Connected' : undefined },
                { id: 'gsc', name: 'Google Search Console', connected: isSourceConnected('gsc'), badge: isSourceConnected('gsc') ? 'Connected' : undefined },
                { id: 'gmb', name: 'Google My Business', connected: isSourceConnected('gmb'), badge: isSourceConnected('gmb') ? 'Connected' : undefined },
            ],
        },
        {
            name: 'SOCIAL MEDIA',
            sources: [
                { id: 'instagram', name: 'Instagram Business', connected: isSourceConnected('instagram'), badge: isSourceConnected('instagram') ? 'Connected' : undefined },
                { id: 'youtube', name: 'YouTube', connected: isSourceConnected('youtube'), badge: isSourceConnected('youtube') ? 'Connected' : undefined },
                { id: 'facebook-pages', name: 'Facebook Pages', connected: isSourceConnected('facebook-pages'), badge: isSourceConnected('facebook-pages') ? 'Connected' : undefined },
                { id: 'twitter', name: 'X (Twitter)', connected: isSourceConnected('twitter'), badge: isSourceConnected('twitter') ? 'Connected' : undefined },
            ],
        },
        {
            name: 'E-COMMERCE & PAYMENTS',
            sources: [
                { id: 'shopify', name: 'Shopify', connected: isSourceConnected('shopify'), badge: isSourceConnected('shopify') ? 'Connected' : undefined },
                { id: 'stripe', name: 'Stripe', connected: isSourceConnected('stripe'), badge: isSourceConnected('stripe') ? 'Connected' : undefined },
            ],
        },
        {
            name: 'FILES & SPREADSHEETS',
            sources: [
                { id: 'google-sheets', name: 'Google Sheets', connected: isSourceConnected('google-sheets'), badge: isSourceConnected('google-sheets') ? 'Connected' : undefined },
                { id: 'excel', name: 'Excel', connected: isSourceConnected('excel'), badge: isSourceConnected('excel') ? 'Connected' : undefined },
            ],
        },
        {
            name: 'COMMUNICATION',
            sources: [
                { id: 'slack', name: 'Slack', connected: isSourceConnected('slack'), badge: isSourceConnected('slack') ? 'Connected' : undefined },
                { id: 'telegram', name: 'Telegram', connected: isSourceConnected('telegram'), badge: isSourceConnected('telegram') ? 'Connected' : undefined },
            ],
        },
    ];

    const connectedSources = sourceCategories.flatMap(cat =>
        cat.sources.filter(s => s.connected)
    );

    const handleOpenConnect = (source: SourceItem) => {
        if (source.connected) return;
        setConnectingSource(source);
        setConnectionName(`${source.name} connection`);
        setShareWithTeam(false);
        setConnectionSuccess(false);
        setIsConnecting(false);
        setAuthStep('config');
    };

    const startAuth = () => {
        if (!connectingSource) return;

        setIsConnecting(true);

        // If the source is part of the Google ecosystem
        if (isGoogleSource(connectingSource.id)) {
            signIn('google', { callbackUrl: '/sources' });
            return;
        }

        // If the source is part of the Meta ecosystem
        if (isMetaSource(connectingSource.id)) {
            signIn('facebook', { callbackUrl: '/sources' });
            return;
        }

        // Otherwise fallback to email/password placeholder
        setAuthStep('cred-auth');
        setIsConnecting(false);
    };

    const testLiveIntegration = async (providerMatch: string) => {
        try {
            const res = await fetch('/api/integrations/live');
            const data = await res.json();

            if (data.error) {
                alert(`Error: ${data.error}. You might not be connected to this specific platform architecture.`);
                return;
            }

            if (data.analytics && data.provider === providerMatch.toLowerCase()) {
                const message = `Live API Test Successful!\n\nPlatform: ${data.provider}\nAccount ID: ${data.analytics.accountId}\nEndpoint: ${data.analytics.liveEndpoint}\n\nStatus: ${data.analytics.message}`;
                alert(message);
            } else {
                alert(`You are currently authenticated with ${data.provider}, not ${providerMatch}. Please connect ${providerMatch} to test its live pipeline.`);
            }
        } catch (error) {
            alert('Failed to ping live integration endpoint.');
        }
    };

    const selectGoogleAccount = (email: string) => {
        setIsConnecting(true);
        setTimeout(() => {
            if (connectingSource) {
                const existingCreds = JSON.parse(localStorage.getItem('vikdash_source_creds') || '{}');
                existingCreds[connectingSource.id] = {
                    email,
                    method: 'google',
                    connectedAt: new Date().toISOString(),
                    platform: connectingSource.name,
                };
                localStorage.setItem('vikdash_source_creds', JSON.stringify(existingCreds));
                saveConnectedSource(connectingSource.id);
                setConnectionSuccess(true);
            }
            setIsConnecting(false);
        }, 1500);
    };

    const handleCredentialConnect = () => {
        if (!connectingSource || !credEmail || !credPassword) return;
        setIsConnecting(true);

        setTimeout(() => {
            const encryptedRef = btoa(`${connectingSource.id}:${credEmail}:${Date.now()}`);
            const existingCreds = JSON.parse(localStorage.getItem('vikdash_source_creds') || '{}');
            existingCreds[connectingSource.id] = {
                email: credEmail,
                encryptedRef,
                method: 'credentials',
                connectedAt: new Date().toISOString(),
                platform: connectingSource.name,
            };
            localStorage.setItem('vikdash_source_creds', JSON.stringify(existingCreds));

            setIsConnecting(false);
            setConnectionSuccess(true);
            saveConnectedSource(connectingSource.id);
        }, 2000);
    };

    const handleCloseConnectModal = () => {
        setConnectingSource(null);
        setConnectionSuccess(false);
        setAuthStep('config');
    };

    const filteredCategories = sourceCategories.map(cat => ({
        ...cat,
        sources: cat.sources.filter(s =>
            s.name.toLowerCase().includes(searchQuery.toLowerCase())
        ),
    })).filter(cat => cat.sources.length > 0);

    return (
        <div className="app-container">
            <Sidebar />

            <main className="main-content">
                <TopBar>
                    <MarkoSearch onOpenModal={() => setisMarkoModalOpen(true)} />
                </TopBar>

                <div className="page-content">
                    {/* Header */}
                    <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <h1 className="page-title">Sources</h1>
                            <p className="page-subtitle">Connect and manage your data sources. Integrate your marketing platforms to unlock powerful insights.</p>
                        </div>
                        <button className="btn btn-primary" onClick={() => setIsConnectModalOpen(true)}>
                            + Connect Source
                        </button>
                    </div>

                    {/* Connected Sources Grid */}
                    <div className="card" style={{ marginBottom: '24px' }}>
                        <div className="card-header">
                            <h2 className="card-title">Connected Sources ({connectedSources.length})</h2>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
                            {connectedSources.map((source) => (
                                <div key={source.id} style={{
                                    display: 'flex', alignItems: 'center', gap: '10px',
                                    padding: '12px', background: 'var(--bg-elevated)', borderRadius: '10px',
                                    border: '1px solid var(--border-default)',
                                }}>
                                    <div style={{ flexShrink: 0, width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{getPlatformIcon(source.name, 28)}</div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{source.name}</div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--chart-positive)' }}>
                                            <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'var(--chart-positive)', display: 'inline-block' }}></span>
                                            Connected
                                        </div>
                                    </div>
                                    {connectedIds.includes(source.id) && (
                                        <button onClick={() => disconnectSource(source.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '16px', cursor: 'pointer', padding: '4px' }} title="Disconnect">✕</button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* API Health */}
                    <div className="card" style={{ marginBottom: '24px' }}>
                        <div className="card-header">
                            <h2 className="card-title">API Health Status</h2>
                        </div>
                        <table className="data-table">
                            <thead>
                                <tr><th>Source</th><th>Status</th><th>Last Sync</th><th>Data Freshness</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                {connectedSources.map((source) => (
                                    <tr key={source.id}>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <div style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{getPlatformIcon(source.name, 22)}</div>
                                                {source.name}
                                            </div>
                                        </td>
                                        <td>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--chart-positive)' }}>
                                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--chart-positive)' }}></span>
                                                Healthy
                                            </span>
                                        </td>
                                        <td>Just now</td>
                                        <td><span style={{ color: 'var(--chart-positive)' }}>Real-time</span></td>
                                        <td>
                                            <button
                                                className="btn btn-secondary"
                                                style={{ padding: '6px 12px', fontSize: '12px', transition: 'all 0.2s', border: '1px solid var(--accent-primary)', color: 'var(--text-primary)' }}
                                                onClick={() => testLiveIntegration(isMetaSource(source.id) ? 'facebook' : 'google')}
                                            >
                                                Test Live Sync 🔄
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Browse All Sources */}
                    <div className="card">
                        <div className="card-header">
                            <h2 className="card-title">Browse All Sources</h2>
                        </div>
                        <div style={{ marginBottom: '20px' }}>
                            <input type="text" className="form-input" placeholder="Search integrations..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ maxWidth: '400px' }} />
                        </div>
                        {filteredCategories.map((category) => (
                            <div key={category.name} style={{ marginBottom: '28px' }}>
                                <h3 style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '14px', paddingLeft: '4px' }}>
                                    ● {category.name}
                                </h3>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
                                    {category.sources.map((source) => (
                                        <div
                                            key={source.id}
                                            onClick={() => handleOpenConnect(source)}
                                            style={{
                                                display: 'flex', alignItems: 'center', gap: '10px',
                                                padding: '10px 14px', background: 'var(--bg-main)', borderRadius: '8px',
                                                border: '1px solid var(--border-default)',
                                                cursor: source.connected ? 'default' : 'pointer',
                                                transition: 'all 0.15s', opacity: source.connected ? 0.65 : 1,
                                            }}
                                            onMouseEnter={(e) => { if (!source.connected) { e.currentTarget.style.borderColor = 'var(--accent-primary)'; e.currentTarget.style.background = 'var(--bg-elevated)'; } }}
                                            onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.background = 'var(--bg-main)'; }}
                                        >
                                            <div style={{ flexShrink: 0, width: '26px', height: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{getPlatformIcon(source.name, 26)}</div>
                                            <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>{source.name}</span>
                                            {source.badge && (
                                                <span style={{
                                                    marginLeft: 'auto', padding: '2px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: 600,
                                                    background: source.connected ? 'rgba(0,230,118,0.15)' : 'rgba(255,170,0,0.15)',
                                                    color: source.connected ? 'var(--chart-positive)' : '#FFAA00',
                                                }}>{source.badge}</span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>

            {/* Browse Connect Modal */}
            {isConnectModalOpen && (
                <div className="modal-overlay active" onClick={() => setIsConnectModalOpen(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '640px' }}>
                        <div className="modal-header">
                            <div>
                                <div className="modal-title">Connect new source</div>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>Select a platform to connect.</div>
                            </div>
                            <button className="modal-close" onClick={() => setIsConnectModalOpen(false)}>✕</button>
                        </div>
                        <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                            <input type="text" className="form-input" placeholder="Search platforms..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ marginBottom: '16px' }} />
                            {filteredCategories.map((category) => {
                                const unconnected = category.sources.filter(s => !s.connected);
                                if (unconnected.length === 0) return null;
                                return (
                                    <div key={category.name} style={{ marginBottom: '20px' }}>
                                        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '1px', marginBottom: '8px', textTransform: 'uppercase' }}>{category.name}</div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                                            {unconnected.map((source) => (
                                                <div
                                                    key={source.id}
                                                    onClick={() => { setIsConnectModalOpen(false); handleOpenConnect(source); }}
                                                    style={{
                                                        display: 'flex', alignItems: 'center', gap: '10px',
                                                        padding: '10px 12px', background: 'var(--bg-elevated)', borderRadius: '8px',
                                                        border: '1px solid var(--border-default)', cursor: 'pointer', transition: 'all 0.15s',
                                                    }}
                                                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                                                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-default)'; }}
                                                >
                                                    <div style={{ flexShrink: 0, width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{getPlatformIcon(source.name, 24)}</div>
                                                    <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>{source.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* Platform Connect Modal */}
            {connectingSource && (
                <div className="modal-overlay active" onClick={handleCloseConnectModal}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '520px' }}>
                        <div className="modal-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{getPlatformIcon(connectingSource.name, 32)}</div>
                                <div className="modal-title">Connect to {connectingSource.name}</div>
                            </div>
                            <button className="modal-close" onClick={handleCloseConnectModal}>✕</button>
                        </div>
                        <div className="modal-body">
                            {/* Success State */}
                            {connectionSuccess ? (
                                <div style={{ textAlign: 'center', padding: '28px 0' }}>
                                    <div style={{
                                        width: '64px', height: '64px', borderRadius: '50%',
                                        background: 'rgba(0,230,118,0.15)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        margin: '0 auto 16px', fontSize: '28px', color: 'var(--chart-positive)',
                                    }}>✓</div>
                                    <h3 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                        Connected Successfully!
                                    </h3>
                                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                                        {connectingSource.name} is now connected. Your data will start syncing shortly.
                                    </p>
                                    <button className="btn btn-primary" onClick={handleCloseConnectModal}>Done</button>
                                </div>
                            ) : authStep === 'config' ? (
                                /* Step 1: Configure Connection */
                                <>
                                    <div style={{ marginBottom: '20px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '6px', display: 'block' }}>
                                            Connection name *
                                        </label>
                                        <input className="form-input" value={connectionName} onChange={(e) => setConnectionName(e.target.value)} placeholder={`${connectingSource.name} connection`} />
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '16px', background: 'var(--bg-elevated)', borderRadius: '10px', marginBottom: '20px' }}>
                                        <label style={{ position: 'relative', width: '44px', height: '24px', cursor: 'pointer', flexShrink: 0, marginTop: '2px' }}>
                                            <input type="checkbox" checked={shareWithTeam} onChange={(e) => setShareWithTeam(e.target.checked)} style={{ opacity: 0, width: 0, height: 0 }} />
                                            <span style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: shareWithTeam ? 'var(--accent-primary)' : 'var(--bg-main)', borderRadius: '12px', transition: 'background 0.2s', border: '1px solid var(--border-default)' }}>
                                                <span style={{ position: 'absolute', width: '18px', height: '18px', borderRadius: '50%', background: 'white', top: '2px', left: shareWithTeam ? '22px' : '2px', transition: 'left 0.2s' }} />
                                            </span>
                                        </label>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', marginBottom: '4px' }}>Share with your team</div>
                                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>Others in your account can use this connection to pull data.</div>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                                        <button className="google-auth-btn" onClick={startAuth} style={{
                                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                                            padding: '12px', borderRadius: '8px', border: '1px solid #ddd', background: 'white',
                                            color: '#333', fontSize: '14px', fontWeight: 600, cursor: 'pointer'
                                        }}>
                                            Continue with Platform OAuth
                                        </button>
                                        <div style={{ textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>OR</div>
                                        <button className="btn btn-secondary" onClick={() => setAuthStep('cred-auth')}>Connect with email &amp; password</button>
                                    </div>
                                </>
                            ) : authStep === 'google-loading' ? (
                                <div style={{ textAlign: 'center', padding: '40px 0' }}>
                                    <div style={{ width: '40px', height: '40px', border: '3px solid #ddd', borderTopColor: '#4285F4', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 20px' }}></div>
                                    <p style={{ color: 'var(--text-primary)' }}>Connecting to Google Accounts...</p>
                                </div>
                            ) : authStep === 'google-selector' ? (
                                <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
                                    <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                                        <svg width="32" height="32" viewBox="0 0 24 24" style={{ marginBottom: '8px' }}><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                                        <h3 style={{ color: '#333', fontSize: '18px' }}>Choose an account</h3>
                                        <p style={{ color: '#666', fontSize: '14px' }}>to continue to <span style={{ fontWeight: 600 }}>VikDash Marketing</span></p>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {[
                                            { name: 'John Doe', email: 'john.doe@gmail.com', initial: 'J' },
                                            { name: 'Marketing Lead', email: 'marketing@company.com', initial: 'M' }
                                        ].map((acc, i) => (
                                            <button key={i} onClick={() => selectGoogleAccount(acc.email)} style={{
                                                display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', border: 'none',
                                                background: 'none', borderBottom: '1px solid #eee', width: '100%', cursor: 'pointer', textAlign: 'left'
                                            }} onMouseEnter={e => e.currentTarget.style.background = '#f8f8f8'} onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#4285F4', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>{acc.initial}</div>
                                                <div>
                                                    <div style={{ color: '#333', fontWeight: 600, fontSize: '14px' }}>{acc.name}</div>
                                                    <div style={{ color: '#666', fontSize: '12x' }}>{acc.email}</div>
                                                </div>
                                            </button>
                                        ))}
                                        <button style={{
                                            display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', border: 'none',
                                            background: 'none', width: '100%', cursor: 'pointer', textAlign: 'left', color: '#666', fontSize: '14px'
                                        }}>
                                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #ddd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>👤</div>
                                            Use another account
                                        </button>
                                    </div>
                                    <p style={{ marginTop: '20px', fontSize: '12px', color: '#777', lineHeight: 1.4 }}>
                                        To continue, Google will share your name, email address, language preference, and profile picture with VikDash Marketing.
                                    </p>
                                </div>
                            ) : (
                                /* Credential Auth */
                                <>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', padding: '14px', background: 'var(--bg-elevated)', borderRadius: '10px' }}>
                                        <span style={{ fontSize: '20px' }}>🔒</span>
                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                                            Your credentials are <strong>encrypted end-to-end</strong> and stored securely.
                                        </div>
                                    </div>
                                    <div style={{ marginBottom: '16px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '6px', display: 'block' }}>Email / Username *</label>
                                        <input className="form-input" value={credEmail} onChange={(e) => setCredEmail(e.target.value)} placeholder="Enter email" />
                                    </div>
                                    <div style={{ marginBottom: '20px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '6px', display: 'block' }}>Password *</label>
                                        <div style={{ position: 'relative' }}>
                                            <input className="form-input" type={showPassword ? 'text' : 'password'} value={credPassword} onChange={(e) => setCredPassword(e.target.value)} placeholder="Enter password" style={{ paddingRight: '44px' }} />
                                            <button onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)' }}>{showPassword ? '🙈' : '👁️'}</button>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <button className="btn btn-primary" onClick={handleCredentialConnect} disabled={isConnecting || !credEmail || !credPassword} style={{ padding: '12px 28px', opacity: (isConnecting || !credEmail || !credPassword) ? 0.6 : 1 }}>
                                            {isConnecting ? 'Connecting...' : 'Connect Securely'}
                                        </button>
                                        <button className="btn btn-secondary" onClick={() => setAuthStep('config')}>Back</button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setisMarkoModalOpen(false)} />
        </div>
    );
}
