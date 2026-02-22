'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { getPlatformIcon } from '@/components/PlatformIcons';
import { useSession } from 'next-auth/react';

export default function PublicAnalyzerPage() {
    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
    const [platform, setPlatform] = useState('youtube');
    const [handle, setHandle] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [results, setResults] = useState<any>(null);
    const [isLive, setIsLive] = useState(false);
    const router = useRouter();
    const { data: session } = useSession();

    const platforms = [
        { value: 'youtube', label: 'YouTube', color: '#FF0000' },
        { value: 'instagram', label: 'Instagram', color: '#E1306C' },
        { value: 'tiktok', label: 'TikTok', color: '#69C9D0' },
        { value: 'facebook', label: 'Facebook', color: '#1877F2' },
    ];

    const handleAnalyze = async () => {
        if (!handle.trim()) return;
        setIsAnalyzing(true);
        setResults(null);
        setIsLive(false);

        try {
            const response = await fetch('/api/public/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ platform, handle: handle.trim() }),
            });

            const data = await response.json();

            if (data.success) {
                setResults(data.data);
                setIsLive(!!data.isLive);
            } else {
                setResults(null);
            }
        } catch (error) {
            console.error("Analyzer error:", error);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const platformColor = platforms.find(p => p.value === platform)?.color || '#FF0000';

    return (
        <div className="app-container">
            <Sidebar />
            <main className="main-content">
                <TopBar>
                    <MarkoSearch onOpenModal={() => setIsMarkoModalOpen(true)} />
                </TopBar>

                <div className="page-content">
                    {/* Subscription Banner at Top */}
                    <div style={{
                        background: 'linear-gradient(135deg, rgba(131, 58, 180, 0.15), rgba(255, 0, 0, 0.1))',
                        border: '1px solid rgba(131, 58, 180, 0.3)',
                        borderRadius: '16px',
                        padding: '16px 24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '28px',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={{ fontSize: '24px' }}>🔓</span>
                            <div>
                                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '14px' }}>
                                    Unlock Full Competitor Analytics
                                </div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                    Get unlimited searches, deep audience insights, and AI-powered recommendations
                                </div>
                            </div>
                        </div>
                        <button
                            className="btn btn-primary"
                            onClick={() => router.push('/pricing')}
                            style={{ padding: '10px 24px', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap' }}
                        >
                            ⚡ View Plans
                        </button>
                    </div>

                    {/* Hero Section */}
                    <div className="analyzer-hero">
                        <div className="analyzer-hero-glow"></div>
                        <h1 className="analyzer-title">
                            <span className="gradient-text">Public Profile</span> Analyzer
                        </h1>
                        <p className="analyzer-subtitle">
                            Enter any username or profile URL to get instant public metrics, engagement analysis, and growth trends.
                            {!session && (
                                <span style={{ display: 'block', marginTop: '8px', color: '#FFAA00', fontSize: '13px' }}>
                                    💡 Login with Google or Meta for LIVE real-time data from APIs
                                </span>
                            )}
                        </p>
                    </div>

                    {/* Search Section */}
                    <div className="analyzer-search-section">
                        <div className="analyzer-search-card">
                            <div className="analyzer-platform-selector">
                                {platforms.map((p) => (
                                    <button
                                        key={p.value}
                                        className={`analyzer-platform-btn ${platform === p.value ? 'active' : ''}`}
                                        onClick={() => setPlatform(p.value)}
                                        style={platform === p.value ? { borderColor: p.color } : {}}
                                    >
                                        <span style={{ width: '18px', height: '18px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginRight: '6px', verticalAlign: 'middle' }}>{getPlatformIcon(p.label, 18)}</span>
                                        {p.label}
                                    </button>
                                ))}
                            </div>

                            <div className="analyzer-input-row">
                                <div className="analyzer-input-wrapper">
                                    <span className="analyzer-input-prefix">@</span>
                                    <input
                                        type="text"
                                        className="analyzer-input"
                                        placeholder={`Enter ${platforms.find(p => p.value === platform)?.label} username or profile URL`}
                                        value={handle}
                                        onChange={(e) => setHandle(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                                    />
                                </div>
                                <button
                                    className="btn btn-primary analyzer-btn"
                                    onClick={handleAnalyze}
                                    disabled={!handle.trim() || isAnalyzing}
                                >
                                    {isAnalyzing ? (
                                        <span className="analyzer-spinner"></span>
                                    ) : (
                                        <>
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <circle cx="11" cy="11" r="8" />
                                                <path d="M21 21l-4.35-4.35" />
                                            </svg>
                                            Analyze
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Loading State */}
                    {isAnalyzing && (
                        <div className="analyzer-loading">
                            <div className="analyzer-loading-spinner"></div>
                            <p>Analyzing public profile data...</p>
                            <p className="analyzer-loading-sub">
                                {session ? 'Fetching live data from API...' : 'Preparing preview data...'}
                            </p>
                        </div>
                    )}

                    {/* Results */}
                    {results && !isAnalyzing && (
                        <div className="analyzer-results animate-fade-in">
                            {/* Live Badge */}
                            {isLive && (
                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: '10px',
                                    padding: '12px 20px', marginBottom: '20px',
                                    background: 'rgba(0, 230, 118, 0.08)',
                                    border: '1px solid rgba(0, 230, 118, 0.2)',
                                    borderRadius: '12px',
                                }}>
                                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#00E676', animation: 'pulse-glow 2s ease-in-out infinite' }}></span>
                                    <span style={{ color: '#00E676', fontWeight: 600, fontSize: '13px' }}>⚡ LIVE DATA — Fetched from real API in real-time</span>
                                </div>
                            )}

                            {/* Profile Header */}
                            <div className="profile-card-container">
                                <div className="profile-card-header">
                                    <div className="profile-avatar-wrapper">
                                        <div className="profile-avatar" style={{ borderColor: platformColor, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                                            {results.avatar && results.avatar.startsWith('http') ? (
                                                <img src={results.avatar} alt={results.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                                            ) : (
                                                getPlatformIcon(platforms.find(p => p.value === results.platform)?.label || 'YouTube', 40) || 'V'
                                            )}
                                        </div>
                                        <div className="profile-platform-badge" style={{ background: platformColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {getPlatformIcon(platforms.find(p => p.value === results.platform)?.label || 'YouTube', 14)}
                                        </div>
                                    </div>
                                    <div className="profile-info">
                                        <h3 className="profile-name">{results.name}</h3>
                                        <p className="profile-handle">{results.handle}</p>
                                        <p className="profile-bio">{results.bio}</p>
                                    </div>
                                </div>

                                {/* Metrics Grid */}
                                <div className="profile-metrics-grid">
                                    <div className="profile-metric">
                                        <div className="profile-metric-value">{results.metrics.followers}</div>
                                        <div className="profile-metric-label">Followers</div>
                                    </div>
                                    <div className="profile-metric">
                                        <div className="profile-metric-value">{results.metrics.engagement}</div>
                                        <div className="profile-metric-label">Engagement</div>
                                    </div>
                                    <div className="profile-metric">
                                        <div className="profile-metric-value">{results.metrics.views30d}</div>
                                        <div className="profile-metric-label">Total Views</div>
                                    </div>
                                    <div className="profile-metric">
                                        <div className="profile-metric-value" style={{ color: isLive ? '#00E676' : 'var(--chart-positive)' }}>{results.metrics.growth}</div>
                                        <div className="profile-metric-label">Status</div>
                                    </div>
                                </div>

                                {/* Extra Stats (if available) */}
                                {results.extra && (
                                    <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-default)' }}>
                                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>📊 Detailed Stats</div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '10px' }}>
                                            {results.extra.totalSubscribers && (
                                                <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Subscribers</div>
                                                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{results.extra.totalSubscribers}</div>
                                                </div>
                                            )}
                                            {results.extra.totalViews && (
                                                <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Views</div>
                                                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{results.extra.totalViews}</div>
                                                </div>
                                            )}
                                            {results.extra.totalVideos && (
                                                <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Videos</div>
                                                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{results.extra.totalVideos}</div>
                                                </div>
                                            )}
                                            {results.extra.country && (
                                                <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Country</div>
                                                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{results.extra.country}</div>
                                                </div>
                                            )}
                                            {results.extra.joinedDate && (
                                                <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Joined</div>
                                                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{results.extra.joinedDate !== 'N/A' ? new Date(results.extra.joinedDate).toLocaleDateString() : 'N/A'}</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Mini Chart */}
                                <div className="profile-chart">
                                    <div className="profile-chart-title">Follower Trend (30 days)</div>
                                    <div className="profile-chart-visual">
                                        <svg width="100%" height="60" viewBox="0 0 300 60" preserveAspectRatio="none">
                                            <defs>
                                                <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor={platformColor} stopOpacity="0.3" />
                                                    <stop offset="100%" stopColor={platformColor} stopOpacity="0" />
                                                </linearGradient>
                                            </defs>
                                            <path d="M0,45 L30,40 L60,35 L90,38 L120,30 L150,25 L180,28 L210,20 L240,15 L270,18 L300,10" fill="none" stroke={platformColor} strokeWidth="2" />
                                            <path d="M0,45 L30,40 L60,35 L90,38 L120,30 L150,25 L180,28 L210,20 L240,15 L270,18 L300,10 L300,60 L0,60 Z" fill="url(#chartGrad)" />
                                        </svg>
                                    </div>
                                </div>

                                {/* Top Posts */}
                                {results.topPosts && results.topPosts.length > 0 && (
                                    <div className="profile-top-posts">
                                        <h4>🏆 Top Performing Content</h4>
                                        {results.topPosts.map((post: any, idx: number) => (
                                            <div key={idx} className="profile-post-item">
                                                <div className="profile-post-rank">#{idx + 1}</div>
                                                <div className="profile-post-info">
                                                    <div className="profile-post-title">{post.title}</div>
                                                    <div className="profile-post-stats">
                                                        <span>👁️ {post.views}</span>
                                                        <span>❤️ {post.likes}</span>
                                                        {post.comments && <span>💬 {post.comments}</span>}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* ═══ PAYWALL / UPGRADE CTA ═══ */}
                                <div style={{
                                    margin: '24px 20px 20px',
                                    padding: '28px 24px',
                                    background: 'linear-gradient(135deg, rgba(131, 58, 180, 0.12), rgba(255, 0, 0, 0.08))',
                                    borderRadius: '16px',
                                    border: '1px solid rgba(131, 58, 180, 0.25)',
                                    textAlign: 'center',
                                }}>
                                    <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔒</div>
                                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                                        Want the Full Competitor Analysis?
                                    </h3>
                                    <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '8px', lineHeight: 1.6, maxWidth: '500px', margin: '0 auto 20px' }}>
                                        Upgrade to <strong style={{ color: 'var(--accent-primary)' }}>VikDash Pro</strong> to unlock:
                                    </p>
                                    <div style={{
                                        display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px',
                                        maxWidth: '420px', margin: '0 auto 24px', textAlign: 'left',
                                    }}>
                                        {[
                                            '📊 Full audience demographics',
                                            '📈 Growth rate & projections',
                                            '🎯 Content performance analysis',
                                            '🤖 AI-powered recommendations',
                                            '📅 Posting schedule insights',
                                            '🏆 Competitor benchmarking',
                                            '💰 Estimated earnings',
                                            '🔔 Real-time alerts',
                                        ].map((feature, i) => (
                                            <div key={i} style={{ fontSize: '12px', color: 'var(--text-secondary)', padding: '6px 0' }}>
                                                {feature}
                                            </div>
                                        ))}
                                    </div>

                                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                                        <button
                                            className="btn btn-primary"
                                            onClick={() => router.push('/pricing')}
                                            style={{ padding: '14px 32px', fontSize: '15px', fontWeight: 700 }}
                                        >
                                            ⚡ Upgrade to Pro — $200/mo
                                        </button>
                                    </div>

                                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '12px' }}>
                                        14-day free trial • No credit card required • Cancel anytime
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Empty State */}
                    {!results && !isAnalyzing && (
                        <div className="analyzer-empty">
                            <div className="analyzer-empty-icon">🔍</div>
                            <h3>Enter a profile to analyze</h3>
                            <p>Select a platform and enter a username to see public metrics, engagement rates, and growth trends.</p>
                            <div className="analyzer-examples">
                                <span>Try: </span>
                                <button onClick={() => { setHandle('MrBeast'); setPlatform('youtube'); }}>@MrBeast</button>
                                <button onClick={() => { setHandle('nike'); setPlatform('instagram'); }}>@nike</button>
                                <button onClick={() => { setHandle('charlidamelio'); setPlatform('tiktok'); }}>@charlidamelio</button>
                                <button onClick={() => { setHandle('MKBHD'); setPlatform('youtube'); }}>@MKBHD</button>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
        </div>
    );
}
