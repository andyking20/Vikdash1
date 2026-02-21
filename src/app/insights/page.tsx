'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { getPlatformIcon } from '@/components/PlatformIcons';
import { useSession, getSession } from 'next-auth/react';

export default function InsightsPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [activeSource, setActiveSource] = useState<string | null>(null);
    const [liveData, setLiveData] = useState<any>(null);
    const router = useRouter();
    const { data: session } = useSession();

    React.useEffect(() => {
        async function fetchDocs() {
            try {
                const sessionData = await getSession();
                if (!sessionData) return;

                const res = await fetch('/api/integrations/live');
                if (res.ok) {
                    const data = await res.json();
                    setLiveData(data);
                }
            } catch (error) {
                console.error("Live integration fetch error:", error);
            }
        }
        fetchDocs();
    }, [session]);

    const insightCategories = [
        {
            name: 'Analytics',
            items: [
                { id: 'ga4', name: 'Google Analytics 4', icon: '📊', color: '#F9AB00' },
            ],
        },
        {
            name: 'Social Media',
            items: [
                { id: 'facebook', name: 'Facebook Page', icon: '📘', color: '#1877F2' },
                { id: 'youtube', name: 'Youtube', icon: '▶️', color: '#FF0000' },
                { id: 'instagram', name: 'Instagram', icon: '📸', color: '#E4405F' },
                { id: 'tiktok', name: 'TikTok', icon: '🎵', color: '#000000' },
            ],
        },
        {
            name: 'PPC',
            items: [
                { id: 'facebook-ads', name: 'Facebook Ads', icon: '📘', color: '#1877F2' },
                { id: 'tiktok-ads', name: 'TikTok Ads', icon: '🎵', color: '#000000' },
                { id: 'google-ads', name: 'Google Ads', icon: '🔵', color: '#4285F4' },
            ],
        },
        {
            name: 'SEO',
            items: [
                { id: 'gmb', name: 'Google My Business', icon: '📍', color: '#4285F4' },
                { id: 'gsc', name: 'Google Search Console', icon: '🔍', color: '#4285F4' },
            ],
        },
    ];

    return (
        <div className="app-container">
            <Sidebar />

            <main className="main-content">
                <TopBar>
                    <MarkoSearch onOpenModal={() => setisMarkoModalOpen(true)} />
                </TopBar>

                <div className="page-content" style={{ display: 'flex', gap: '0' }}>
                    {/* Left Panel - Source Selection */}
                    <div style={{
                        width: '280px',
                        borderRight: '1px solid var(--border-default)',
                        marginLeft: '-24px',
                        marginTop: '-24px',
                        marginBottom: '-24px',
                        paddingTop: '24px',
                        background: 'var(--bg-card)',
                    }}>
                        <div style={{ padding: '0 16px 16px', borderBottom: '1px solid var(--border-default)' }}>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                                Other insights
                            </div>
                            <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'flex-start' }}>
                                ⓘ View All Insights
                            </button>
                        </div>

                        {insightCategories.map((category) => (
                            <div key={category.name} style={{ padding: '16px' }}>
                                <div style={{
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    color: 'var(--text-muted)',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px',
                                    marginBottom: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                }}>
                                    {category.name}
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                                        <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </div>
                                {category.items.map((item) => (
                                    <div
                                        key={item.id}
                                        className={`nav-link ${activeSource === item.id ? 'active' : ''}`}
                                        onClick={() => setActiveSource(item.id)}
                                        style={{ marginBottom: '4px' }}
                                    >
                                        <span style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{getPlatformIcon(item.name, 20)}</span>
                                        <span className="nav-link-text">{item.name}</span>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>

                    {/* Right Panel - Content */}
                    <div style={{ flex: 1, paddingLeft: '40px', paddingTop: '24px' }}>
                        {/* Live YouTube Data Render */}
                        {activeSource === 'youtube' && liveData?.analytics?.youtube && liveData?.provider === 'google' ? (
                            <div className="animate-fade-in">
                                <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ color: 'var(--chart-positive)' }}>⚡</span> Live YouTube Insights
                                </h1>
                                <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>
                                    Displaying real-time channel statistics corresponding to your connected Google Account: <strong>{liveData.analytics.primaryEmail}</strong>
                                </p>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px', padding: '16px', background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-default)' }}>
                                    <div style={{ width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {getPlatformIcon('Youtube', 60)}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>{liveData.analytics.youtube.channelName}</div>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Channel ID: {liveData.analytics.accountId}</div>
                                    </div>
                                </div>

                                <div className="kpi-grid">
                                    <div className="kpi-card" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
                                        <div className="kpi-label">Total Subscribers</div>
                                        <div className="kpi-value">{liveData.analytics.youtube.subscribers === "N/A" ? "N/A" : Number(liveData.analytics.youtube.subscribers).toLocaleString()}</div>
                                        <div className="kpi-trend positive" style={{ fontSize: '12px', marginTop: '8px' }}>Authentic API Match</div>
                                    </div>
                                    <div className="kpi-card" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
                                        <div className="kpi-label">Lifetime Views</div>
                                        <div className="kpi-value">{liveData.analytics.youtube.views === "N/A" ? "N/A" : Number(liveData.analytics.youtube.views).toLocaleString()}</div>
                                        <div className="kpi-trend positive" style={{ fontSize: '12px', marginTop: '8px' }}>Real-time Count</div>
                                    </div>
                                    <div className="kpi-card" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
                                        <div className="kpi-label">Uploaded Videos</div>
                                        <div className="kpi-value">{liveData.analytics.youtube.videos === "N/A" ? "N/A" : Number(liveData.analytics.youtube.videos).toLocaleString()}</div>
                                        <div className="kpi-trend positive" style={{ fontSize: '12px', marginTop: '8px' }}>Content Extracted</div>
                                    </div>
                                </div>
                            </div>
                        ) : activeSource === 'facebook' && liveData?.analytics?.metaName && liveData?.provider === 'facebook' ? (
                            <div className="animate-fade-in">
                                <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ color: 'var(--chart-positive)' }}>⚡</span> Live Meta / Facebook Insights
                                </h1>
                                <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>
                                    Displaying real-time authentic Graph API identity corresponding to your connected Facebook Account.
                                </p>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px', padding: '16px', background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-default)' }}>
                                    <div style={{ width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {getPlatformIcon('Facebook Page', 60)}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>{liveData.analytics.metaName}</div>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Graph ID: {liveData.analytics.accountId}</div>
                                    </div>
                                </div>
                            </div>
                        ) : activeSource ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center' }}>
                                <div style={{ marginBottom: '16px', fontSize: '48px' }}>🤖</div>
                                <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px' }}>No Live API Data connected for {insightCategories.flatMap(c => c.items).find(i => i.id === activeSource)?.name || 'this source'}</h2>
                                <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Go back to Sources and connect the corresponding real account via OAuth to unleash data here.</p>
                                <button className="btn btn-secondary" onClick={() => router.push('/sources')}>Manage Connections</button>
                            </div>
                        ) : (
                            /* Empty Default State when NO source is selected in left sidebar */
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minHeight: '60vh',
                                textAlign: 'center',
                            }}>
                                <div style={{
                                    width: '160px',
                                    height: '160px',
                                    background: 'linear-gradient(135deg, rgba(66, 133, 244, 0.1), rgba(131, 58, 180, 0.1))',
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginBottom: '24px',
                                }}>
                                    <div style={{ fontSize: '50px' }}>🔍</div>
                                </div>
                                <h2 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                    Let&apos;s get your insights started
                                </h2>
                                <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '24px' }}>
                                    Select a connected source from the left menu to view live architecture metrics.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <MarkoModal
                isOpen={isMarkoModalOpen}
                onClose={() => setisMarkoModalOpen(false)}
            />
        </div>
    );
}
