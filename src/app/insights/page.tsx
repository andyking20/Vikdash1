'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { getPlatformIcon } from '@/components/PlatformIcons';
import { useSession, signIn } from 'next-auth/react';

export default function InsightsPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [activeSource, setActiveSource] = useState<string | null>(null);
    const [liveData, setLiveData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();
    const { data: session } = useSession();
    const sessionAny = session as any;

    // TikTok state (username-based, no OAuth)
    const [tiktokData, setTiktokData] = useState<any>(null);
    const [tiktokLoading, setTiktokLoading] = useState(false);
    const [tiktokUsername, setTiktokUsername] = useState('');
    const [tiktokConnected, setTiktokConnected] = useState(false);
    const [tiktokError, setTiktokError] = useState<string | null>(null);

    // Manual account entry state (for platforms not found via API)
    const [manualAccounts, setManualAccounts] = useState<Record<string, string>>({});
    const [manualData, setManualData] = useState<Record<string, any>>({});
    const [manualLoading, setManualLoading] = useState<string | null>(null);
    const [manualInput, setManualInput] = useState('');

    useEffect(() => {
        async function fetchLiveData() {
            if (!session) return;
            setIsLoading(true);
            setError(null);
            try {
                const res = await fetch('/api/integrations/live');
                if (res.ok) {
                    const data = await res.json();
                    setLiveData(data);
                    // Auto-select first available source
                    if (data.google?.youtube && !activeSource) setActiveSource('youtube');
                    else if (data.meta?.instagram && !activeSource) setActiveSource('instagram');
                } else {
                    setError('Failed to fetch live data. Please try reconnecting your account.');
                }
            } catch (e) {
                setError('Network error fetching live data.');
            } finally {
                setIsLoading(false);
            }
        }
        fetchLiveData();
    }, [session]);

    // On mount, check if TikTok username is already saved
    useEffect(() => {
        const savedUsername = localStorage.getItem('vikdash_tiktok_username');
        if (savedUsername) {
            setTiktokUsername(savedUsername);
            setTiktokConnected(true);
            fetchTikTokByUsername(savedUsername);
        }
        // Load saved manual accounts
        const saved: Record<string, string> = {};
        ['instagram', 'facebook', 'youtube'].forEach(p => {
            const val = localStorage.getItem(`vikdash_manual_${p}`);
            if (val) saved[p] = val;
        });
        if (Object.keys(saved).length > 0) {
            setManualAccounts(saved);
            // Auto-fetch data for saved manual accounts
            Object.entries(saved).forEach(([platform, username]) => {
                fetchManualAccount(platform, username, false);
            });
        }
    }, []);

    const fetchTikTokByUsername = async (username: string) => {
        setTiktokLoading(true);
        setTiktokError(null);
        try {
            const res = await fetch('/api/public/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ platform: 'tiktok', handle: username }),
            });
            const data = await res.json();
            if (data.success || data.data) {
                setTiktokData(data.data);
                setTiktokConnected(true);
                localStorage.setItem('vikdash_tiktok_username', username);
            } else {
                setTiktokError(data.error || 'Could not find TikTok profile');
            }
        } catch {
            setTiktokError('Network error fetching TikTok data');
        } finally {
            setTiktokLoading(false);
        }
    };

    const connectTikTok = () => {
        if (!tiktokUsername.trim()) return;
        fetchTikTokByUsername(tiktokUsername.trim().replace(/^@/, ''));
    };

    const disconnectTikTok = () => {
        localStorage.removeItem('vikdash_tiktok_username');
        setTiktokConnected(false);
        setTiktokData(null);
        setTiktokError(null);
        setTiktokUsername('');
    };

    const fetchManualAccount = async (platform: string, input: string, isManualEntry = true) => {
        setManualLoading(platform);
        try {
            const res = await fetch('/api/public/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ platform, handle: input }),
            });
            const data = await res.json();
            if (data.success || data.data) {
                setManualData(prev => ({ ...prev, [platform]: data.data || data }));
                setManualAccounts(prev => {
                    const next = { ...prev, [platform]: input };
                    if (isManualEntry) {
                        localStorage.setItem(`vikdash_manual_${platform}`, input);
                    }
                    return next;
                });
            } else if (isManualEntry) {
                alert(`Could not find ${platform} account. Try entering the full URL or exact username.`);
            }
        } catch {
            if (isManualEntry) alert(`Network error fetching ${platform} data`);
        } finally {
            setManualLoading(null);
        }
    };

    const connectManualAccount = (platform: string) => {
        if (!manualInput.trim()) return;
        fetchManualAccount(platform, manualInput.trim());
        setManualInput('');
    };

    const disconnectManualAccount = (platform: string) => {
        localStorage.removeItem(`vikdash_manual_${platform}`);
        setManualAccounts(prev => {
            const next = { ...prev };
            delete next[platform];
            return next;
        });
        setManualData(prev => {
            const next = { ...prev };
            delete next[platform];
            return next;
        });
    };

    const googleSources = [
        { id: 'youtube', name: 'YouTube', icon: '▶️', available: !!liveData?.google?.youtube, restricted: false },
        { id: 'ga4', name: 'Google Analytics 4', icon: '📊', available: !!liveData?.google?.analytics, restricted: false },
        { id: 'google-ads', name: 'Google Ads', icon: '📢', available: !!liveData?.google?.googleAds && !liveData?.google?.googleAds?.error, restricted: false },
    ];

    const metaSources = [
        { id: 'instagram', name: 'Instagram', icon: '📸', available: !!liveData?.meta?.instagram },
        { id: 'facebook', name: 'Facebook', icon: '📘', available: !!liveData?.meta?.pages || !!liveData?.meta?.userProfile },
    ];

    const otherSources = [
        { id: 'tiktok', name: 'TikTok', icon: '🎵', available: tiktokConnected, restricted: false },
    ];

    const provider = liveData?.provider;

    const renderYouTube = () => {
        const platformId = 'youtube';
        if (manualData[platformId]) return renderPublicProfile(platformId, 'YouTube');

        const yt = liveData?.google?.youtube;
        if (!yt) return renderNotAvailable('YouTube', 'google');
        if (yt.error) return renderAPIError('YouTube', yt.error);

        return (
            <div className="animate-fade-in">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <span style={{ color: '#00E676', fontSize: '18px' }}>⚡</span>
                    <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)' }}>Live YouTube Analytics</h1>
                    <span className="nav-badge new" style={{ fontSize: '10px' }}>LIVE</span>
                </div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '14px' }}>
                    Real-time data from YouTube Data API v3 — Connected as <strong>{liveData.google.userInfo.email}</strong>
                </p>

                {/* Channel Card */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px', background: 'var(--bg-elevated)', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '28px' }}>
                    {yt.thumbnail ? (
                        <img src={yt.thumbnail} alt={yt.channelName} style={{ width: '72px', height: '72px', borderRadius: '50%', border: '3px solid #FF0000' }} />
                    ) : (
                        <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: '#FF0000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px' }}>▶️</div>
                    )}
                    <div>
                        <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>{yt.channelName}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>{yt.customUrl || yt.channelId}</div>
                        {yt.description && <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px', maxWidth: '500px' }}>{yt.description}</div>}
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="kpi-grid" style={{ marginBottom: '28px' }}>
                    <StatCard label="Subscribers" value={formatNum(yt.subscribers)} icon="👥" trend="Live Sync" />
                    <StatCard label="Total Views" value={formatNum(yt.views)} icon="👁️" trend="Lifetime" />
                    <StatCard label="Videos" value={formatNum(yt.videos)} icon="🎬" trend="All Time" />
                    <StatCard label="Country" value={yt.country || 'N/A'} icon="🌍" trend={yt.publishedAt ? `Since ${new Date(yt.publishedAt).getFullYear()}` : ''} />
                </div>

                {/* Recent Videos */}
                {yt.recentVideos && yt.recentVideos.length > 0 && (
                    <div className="card" style={{ marginBottom: '24px' }}>
                        <div className="card-header">
                            <h2 className="card-title">📹 Recent Videos</h2>
                        </div>
                        <table className="data-table">
                            <thead>
                                <tr><th>Video</th><th>Views</th><th>Likes</th><th>Comments</th><th>Published</th></tr>
                            </thead>
                            <tbody>
                                {yt.recentVideos.map((v: any, i: number) => (
                                    <tr key={i}>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                {v.thumbnail && <img src={v.thumbnail} alt="" style={{ width: '80px', height: '45px', borderRadius: '6px', objectFit: 'cover' }} />}
                                                <span style={{ fontWeight: 500, maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{v.title}</span>
                                            </div>
                                        </td>
                                        <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{formatNum(v.views)}</td>
                                        <td>{formatNum(v.likes)}</td>
                                        <td>{formatNum(v.comments)}</td>
                                        <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{v.publishedAt ? new Date(v.publishedAt).toLocaleDateString() : 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        );
    };

    const renderGA4 = () => {
        const ga = liveData?.google?.analytics;
        if (!ga) return renderNotAvailable('Google Analytics 4', 'google');
        if (ga.error) return renderAPIError('Google Analytics 4', ga.error);

        return (
            <div className="animate-fade-in">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <span style={{ color: '#00E676', fontSize: '18px' }}>⚡</span>
                    <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)' }}>Live Google Analytics 4</h1>
                    <span className="nav-badge new" style={{ fontSize: '10px' }}>LIVE</span>
                </div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '14px' }}>
                    {ga.totalAccounts} account(s) found — Showing data from GA4 Data API
                </p>

                {/* Accounts */}
                <div className="card" style={{ marginBottom: '24px' }}>
                    <div className="card-header">
                        <h2 className="card-title">🏢 GA4 Accounts</h2>
                    </div>
                    {ga.accounts?.map((acc: any, i: number) => (
                        <div key={i} style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-default)' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{acc.name}</div>
                            {acc.properties?.map((p: any, j: number) => (
                                <div key={j} style={{ fontSize: '13px', color: 'var(--text-muted)', marginLeft: '16px', marginTop: '4px' }}>
                                    📊 {p.name} <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>({p.propertyId})</span>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>

                {/* Report Data */}
                {ga.report && (
                    <div className="kpi-grid" style={{ marginBottom: '28px' }}>
                        <StatCard label="Active Users" value={formatNum(ga.report.activeUsers)} icon="👥" trend={ga.report.period} />
                        <StatCard label="Sessions" value={formatNum(ga.report.sessions)} icon="📈" trend={ga.report.period} />
                        <StatCard label="Page Views" value={formatNum(ga.report.pageViews)} icon="📄" trend={ga.report.period} />
                        <StatCard label="Bounce Rate" value={ga.report.bounceRate} icon="↩️" trend={ga.report.period} />
                    </div>
                )}
            </div>
        );
    };

    // renderSearchConsole and renderGoogleBusiness have been removed
    // These features are no longer part of VikDash

    const renderGoogleAds = () => {
        const ads = liveData?.google?.googleAds;
        if (!ads) return renderNotAvailable('Google Ads', 'google');

        // ── ERROR STATES ──
        if (ads.error) {
            // Developer token not approved
            if (ads.error === 'developer_token_not_approved') {
                return (
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📢</div>
                        <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Google Ads</h2>
                        <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '20px', background: 'rgba(255, 170, 0, 0.15)', color: '#FFAA00', fontSize: '12px', fontWeight: 600, marginBottom: '16px' }}>
                            🔑 Developer Token Needs Approval
                        </span>
                        <p style={{ color: 'var(--text-muted)', maxWidth: '520px', lineHeight: 1.7, marginBottom: '20px', fontSize: '14px' }}>
                            Your developer token is configured, but Google Ads API requires the token to have <strong style={{ color: '#FFAA00' }}>Basic Access</strong> approval to access real accounts. New tokens start with &quot;Test Account&quot; access only.
                        </p>

                        {ads.details && (
                            <div style={{ background: 'rgba(255, 50, 50, 0.06)', padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(255, 50, 50, 0.2)', maxWidth: '520px', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '20px', textAlign: 'left', wordBreak: 'break-word' }}>
                                <strong style={{ color: '#FF6B6B' }}>API Response:</strong> {ads.details}
                            </div>
                        )}

                        <div style={{ background: 'var(--bg-elevated)', padding: '20px 24px', borderRadius: '16px', border: '1px solid var(--border-default)', maxWidth: '520px', textAlign: 'left', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 2 }}>
                            <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '12px', fontSize: '14px' }}>🔧 How to get Basic Access (step-by-step):</strong>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div><strong style={{ color: '#FFAA00' }}>Step 1:</strong> Sign in to <a href="https://ads.google.com" target="_blank" style={{ color: 'var(--accent-primary)' }}>Google Ads</a> with the <strong>same Google account</strong> you used to create your developer token</div>
                                <div><strong style={{ color: '#FFAA00' }}>Step 2:</strong> Click the <strong>Tools &amp; Settings</strong> icon (wrench ⚙️) in the top navigation bar</div>
                                <div><strong style={{ color: '#FFAA00' }}>Step 3:</strong> Under &quot;Setup&quot;, look for <strong>&quot;API Center&quot;</strong> — if you don&apos;t see it, your account may need a Google Ads Manager (MCC) account</div>
                                <div><strong style={{ color: '#FFAA00' }}>Step 4:</strong> In the API Center, you&apos;ll see your Developer Token with access level &quot;Test Account&quot;</div>
                                <div><strong style={{ color: '#FFAA00' }}>Step 5:</strong> Click <strong>&quot;Apply for Basic Access&quot;</strong> button</div>
                                <div><strong style={{ color: '#FFAA00' }}>Step 6:</strong> Fill the compliance form — describe your app as &quot;Marketing analytics dashboard for internal ad performance tracking&quot;</div>
                                <div><strong style={{ color: '#FFAA00' }}>Step 7:</strong> Google reviews and approves within <strong>1-3 business days</strong></div>
                            </div>
                        </div>

                        <div style={{ marginTop: '16px', padding: '14px 20px', borderRadius: '12px', background: 'rgba(255, 170, 0, 0.08)', border: '1px solid rgba(255, 170, 0, 0.2)', fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '520px', textAlign: 'left', lineHeight: 1.7 }}>
                            <strong style={{ color: '#FFAA00' }}>💡 Can&apos;t find API Center?</strong><br />
                            • You need a <a href="https://ads.google.com/home/tools/manager-accounts/" target="_blank" style={{ color: 'var(--accent-primary)' }}>Google Ads Manager Account (MCC)</a> — it&apos;s free to create<br />
                            • The API Center only appears in Manager accounts, not regular advertiser accounts<br />
                            • Create an MCC → Link your regular Ads account → Access API Center
                        </div>

                        <div style={{ marginTop: '12px', padding: '12px 20px', borderRadius: '12px', background: 'rgba(0, 230, 118, 0.06)', border: '1px solid rgba(0, 230, 118, 0.15)', fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '520px' }}>
                            ✅ <strong>Good news:</strong> Your Google account IS connected and YouTube, GA4 are working. Only the Ads API needs this extra approval step.
                        </div>
                    </div>
                );
            }

            // Permission denied (user didn't grant adwords scope)
            if (ads.error === 'permission_denied') {
                return (
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔒</div>
                        <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Google Ads — Permission Required</h2>
                        <p style={{ color: 'var(--text-muted)', maxWidth: '480px', lineHeight: 1.7, marginBottom: '24px', fontSize: '14px' }}>
                            You need to grant Google Ads permission when logging in. Please <strong>log out</strong> and <strong>log back in</strong> — when the Google consent screen appears, make sure to check the <strong>&quot;Google Ads&quot;</strong> permission checkbox.
                        </p>
                        <button className="btn btn-primary" onClick={() => signIn('google', { callbackUrl: '/insights' })}>
                            Re-connect Google Account
                        </button>
                    </div>
                );
            }

            // No developer token configured
            if (ads.error === 'no_developer_token') {
                return renderAPIError('Google Ads', 'Developer token not configured. Add GOOGLE_ADS_DEVELOPER_TOKEN to your .env.local file.');
            }

            // Generic API error
            return renderAPIError('Google Ads', ads.message || ads.error);
        }

        // ── SCENARIO A: No Google Ads account at all ──
        if (ads.scenario === 'no_account') {
            return (
                <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
                    <div style={{ width: '100px', height: '100px', borderRadius: '24px', background: 'linear-gradient(135deg, rgba(100, 181, 246, 0.1), rgba(66, 165, 245, 0.05))', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px', fontSize: '42px' }}>
                        📢
                    </div>
                    <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Google Ads</h2>
                    <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '20px', background: 'rgba(100, 181, 246, 0.15)', color: '#64B5F6', fontSize: '12px', fontWeight: 600, marginBottom: '16px' }}>
                        ℹ️ No Active Account
                    </span>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '24px', maxWidth: '480px', lineHeight: 1.7, fontSize: '14px' }}>
                        No Google Ads account was found linked to your Google account. This is normal if you haven&apos;t created a Google Ads campaign before.
                    </p>
                    <div style={{ background: 'var(--bg-elevated)', padding: '20px 24px', borderRadius: '16px', border: '1px solid var(--border-default)', maxWidth: '480px', textAlign: 'left', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                        <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>🚀 Want to start advertising?</strong>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div>1. Go to <a href="https://ads.google.com" target="_blank" style={{ color: 'var(--accent-primary)' }}>Google Ads</a> and create an account</div>
                            <div>2. Set up your first campaign</div>
                            <div>3. Come back to VikDash — your ads data will appear automatically!</div>
                        </div>
                    </div>
                    <div style={{ marginTop: '16px', padding: '12px 20px', borderRadius: '12px', background: 'rgba(0, 230, 118, 0.06)', border: '1px solid rgba(0, 230, 118, 0.15)', fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '480px' }}>
                        ✅ <strong>Your other services are working fine:</strong> YouTube and GA4 are pulling live data normally.
                    </div>
                </div>
            );
        }

        // ── SCENARIO B & C: Account exists (with or without campaigns) ──
        const hasActivity = ads.scenario === 'active';
        const totalImpressions = ads.accounts?.reduce((a: number, acc: any) => a + parseInt(acc.metrics?.impressions || '0'), 0) || 0;
        const totalClicks = ads.accounts?.reduce((a: number, acc: any) => a + parseInt(acc.metrics?.clicks || '0'), 0) || 0;
        const totalCost = ads.accounts?.reduce((a: number, acc: any) => a + parseFloat(acc.metrics?.cost || '0'), 0) || 0;
        const totalConversions = ads.accounts?.reduce((a: number, acc: any) => a + parseFloat(acc.metrics?.conversions || '0'), 0) || 0;

        return (
            <div className="animate-fade-in">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <span style={{ color: '#00E676', fontSize: '18px' }}>⚡</span>
                    <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)' }}>Live Google Ads</h1>
                    <span className="nav-badge new" style={{ fontSize: '10px' }}>LIVE</span>
                    {!hasActivity && (
                        <span style={{ padding: '3px 10px', borderRadius: '6px', background: 'rgba(255, 170, 0, 0.12)', color: '#FFAA00', fontSize: '11px', fontWeight: 600 }}>
                            No Active Campaigns
                        </span>
                    )}
                </div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '14px' }}>
                    {ads.totalAccounts} accessible ads account(s) • Real-time via Google Ads API v18
                    {!hasActivity && ' • No spend detected in the last 30 days'}
                </p>

                {/* Scenario B: No campaigns — show helpful message */}
                {!hasActivity && (
                    <div style={{ padding: '16px 20px', borderRadius: '12px', background: 'rgba(255, 170, 0, 0.06)', border: '1px solid rgba(255, 170, 0, 0.15)', marginBottom: '24px', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                        <strong style={{ color: '#FFAA00' }}>💡 No active campaigns detected.</strong> Your Google Ads account is connected, but there are no impressions, clicks, or spend in the last 30 days.
                        Once you create or activate a campaign, metrics will appear here automatically.
                    </div>
                )}

                {/* Summary KPIs — shown for both B and C (zero for B, real for C) */}
                <div className="kpi-grid" style={{ marginBottom: '28px' }}>
                    <StatCard label="Total Impressions" value={formatNum(totalImpressions)} icon="👁️" trend="Last 30 days" />
                    <StatCard label="Total Clicks" value={formatNum(totalClicks)} icon="🖱️" trend="Last 30 days" />
                    <StatCard label="Total Cost" value={'$' + totalCost.toFixed(2)} icon="💰" trend="Last 30 days" />
                    <StatCard label="Conversions" value={formatNum(totalConversions.toFixed(0))} icon="🎯" trend="Last 30 days" />
                </div>

                {/* Accounts Table */}
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">📢 Ads Accounts</h2>
                    </div>
                    {ads.accounts && ads.accounts.length > 0 ? (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Account</th>
                                    <th>Status</th>
                                    <th>Impressions</th>
                                    <th>Clicks</th>
                                    <th>Cost</th>
                                    <th>CTR</th>
                                    <th>Avg CPC</th>
                                    <th>Conversions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ads.accounts.map((acc: any, i: number) => (
                                    <tr key={i}>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{acc.name}</div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ID: {acc.customerId} • {acc.currency}</div>
                                        </td>
                                        <td>
                                            <span style={{
                                                display: 'inline-flex', alignItems: 'center', gap: '4px',
                                                padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600,
                                                background: acc.hasActivity ? 'rgba(0, 230, 118, 0.1)' : 'rgba(255, 170, 0, 0.1)',
                                                color: acc.hasActivity ? 'var(--chart-positive)' : '#FFAA00',
                                            }}>
                                                <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: acc.hasActivity ? 'var(--chart-positive)' : '#FFAA00' }}></span>
                                                {acc.hasActivity ? 'Active' : 'Idle'}
                                            </span>
                                        </td>
                                        <td style={{ fontWeight: 600 }}>{formatNum(acc.metrics?.impressions || '0')}</td>
                                        <td style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{formatNum(acc.metrics?.clicks || '0')}</td>
                                        <td>${acc.metrics?.cost || '0.00'}</td>
                                        <td>{acc.metrics?.ctr || '0%'}</td>
                                        <td>${acc.metrics?.avgCpc || '0.00'}</td>
                                        <td style={{ color: 'var(--chart-positive)', fontWeight: 600 }}>{acc.metrics?.conversions || '0'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                            {ads.totalAccounts > 0
                                ? `${ads.totalAccounts} account(s) found but no campaign data accessible for the last 30 days.`
                                : 'No Google Ads accounts found for this user.'}
                        </div>
                    )}
                </div>

                {/* Customer IDs */}
                {ads.accessibleCustomers && ads.accessibleCustomers.length > 0 && (
                    <div style={{ marginTop: '16px', padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>
                        <strong>Customer IDs:</strong> {ads.accessibleCustomers.join(', ')}
                    </div>
                )}
            </div>
        );
    };

    const renderTikTok = () => {
        if (tiktokLoading) {
            return (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' }}>
                    <div style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#69C9D0', borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginBottom: '16px' }}></div>
                    <p style={{ color: 'var(--text-muted)' }}>Loading TikTok analytics for @{tiktokUsername}...</p>
                </div>
            );
        }

        // Connected with data
        if (tiktokConnected && tiktokData) {
            return (
                <div className="animate-fade-in">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <span style={{ color: '#00E676', fontSize: '18px' }}>⚡</span>
                        <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)' }}>TikTok Analytics</h1>
                        <span className="nav-badge new" style={{ fontSize: '10px' }}>CONNECTED</span>
                        <button onClick={disconnectTikTok} style={{ marginLeft: 'auto', padding: '6px 14px', borderRadius: '8px', border: '1px solid rgba(255,82,82,0.3)', background: 'rgba(255,82,82,0.08)', color: '#FF5252', fontSize: '12px', cursor: 'pointer' }}>
                            Disconnect
                        </button>
                    </div>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '14px' }}>
                        Connected as <strong>@{tiktokData.username || tiktokUsername}</strong> — Public profile data
                    </p>

                    {/* Profile Card */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px', background: 'var(--bg-elevated)', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '28px' }}>
                        {tiktokData.avatar ? (
                            <img src={tiktokData.avatar} alt={tiktokData.displayName} style={{ width: '72px', height: '72px', borderRadius: '50%', border: '3px solid #69C9D0' }} />
                        ) : (
                            <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'linear-gradient(135deg, #69C9D0, #EE1D52)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px' }}>🎵</div>
                        )}
                        <div>
                            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>{tiktokData.displayName || tiktokUsername}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>@{tiktokData.username || tiktokUsername}</div>
                            {tiktokData.bio && <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px', maxWidth: '500px' }}>{tiktokData.bio}</div>}
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="kpi-grid" style={{ marginBottom: '28px' }}>
                        <StatCard label="Followers" value={formatNum(tiktokData.followers || 0)} icon="👥" trend="Public Data" />
                        <StatCard label="Following" value={formatNum(tiktokData.following || 0)} icon="👤" trend="Public Data" />
                        <StatCard label="Total Likes" value={formatNum(tiktokData.metrics?.totalViews || 0)} icon="❤️" trend="Lifetime" />
                        <StatCard label="Videos" value={formatNum(tiktokData.metrics?.totalPosts || 0)} icon="🎬" trend="All Time" />
                    </div>

                    {/* Engagement & Grade */}
                    <div className="kpi-grid" style={{ marginBottom: '28px' }}>
                        <StatCard label="Engagement Rate" value={`${tiktokData.engagementRate || 0}%`} icon="📊" trend="Calculated" />
                        <StatCard label="Grade" value={tiktokData.grade || 'N/A'} icon="🏆" trend="VikDash Rating" />
                        <StatCard label="Rank" value={`#${formatNum(tiktokData.rank || 0)}`} icon="📈" trend="Global" />
                    </div>
                </div>
            );
        }

        // Not connected — show username input
        return (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
                <div style={{ width: '100px', height: '100px', borderRadius: '24px', background: 'linear-gradient(135deg, rgba(105, 201, 208, 0.15), rgba(238, 29, 82, 0.1))', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px', fontSize: '42px' }}>
                    🎵
                </div>
                <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>Connect Your TikTok</h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '24px', maxWidth: '480px', lineHeight: 1.7, fontSize: '14px' }}>
                    Enter your TikTok username to view your public profile analytics, engagement metrics, and growth trends.
                </p>

                {tiktokError && (
                    <div style={{ background: 'rgba(255, 50, 50, 0.06)', padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(255, 50, 50, 0.2)', maxWidth: '480px', fontSize: '12px', color: '#FF6B6B', marginBottom: '20px' }}>
                        ⚠️ {tiktokError}
                    </div>
                )}

                <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', width: '100%', maxWidth: '400px' }}>
                    <input
                        type="text"
                        placeholder="@username"
                        value={tiktokUsername}
                        onChange={(e) => setTiktokUsername(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && connectTikTok()}
                        style={{
                            flex: 1, padding: '12px 16px', borderRadius: '10px', fontSize: '15px',
                            background: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                            color: 'var(--text-primary)', outline: 'none',
                        }}
                    />
                    <button
                        onClick={connectTikTok}
                        disabled={!tiktokUsername.trim()}
                        style={{
                            padding: '12px 24px', borderRadius: '10px', fontSize: '14px', fontWeight: 600,
                            background: tiktokUsername.trim() ? 'linear-gradient(135deg, #25F4EE, #FE2C55)' : 'rgba(255,255,255,0.06)',
                            color: 'white', border: 'none', cursor: tiktokUsername.trim() ? 'pointer' : 'not-allowed',
                            opacity: tiktokUsername.trim() ? 1 : 0.5,
                        }}
                    >
                        Connect
                    </button>
                </div>

                <p style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '400px' }}>
                    No login required — we fetch your public profile data. Your username is saved so data loads automatically on return visits.
                </p>
            </div>
        );
    };

    const renderFacebook = () => {
        const platformId = 'facebook';
        if (manualData[platformId]) return renderPublicProfile(platformId, 'Facebook');

        const pages = liveData?.meta?.pages;
        const userProfile = liveData?.meta?.userProfile;
        if (!pages && !userProfile) return renderNotAvailable('Facebook', 'meta');
        if (pages?.error) return renderAPIError('Facebook Pages', pages.error);

        return (
            <div className="animate-fade-in">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <span style={{ color: '#00E676', fontSize: '18px' }}>⚡</span>
                    <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)' }}>Live Facebook Insights</h1>
                    <span className="nav-badge new" style={{ fontSize: '10px' }}>LIVE</span>
                </div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '14px' }}>
                    Connected as <strong>{userProfile?.name || 'Unknown'}</strong> ({userProfile?.email || 'No email'})
                </p>

                {/* User Profile Card */}
                {userProfile && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px', background: 'var(--bg-elevated)', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '28px' }}>
                        {userProfile.picture ? (
                            <img src={userProfile.picture} alt={userProfile.name} style={{ width: '72px', height: '72px', borderRadius: '50%', border: '3px solid #1877F2' }} />
                        ) : (
                            <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: '#1877F2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', color: 'white' }}>f</div>
                        )}
                        <div>
                            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>{userProfile.name}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{userProfile.email} • ID: {userProfile.id}</div>
                        </div>
                    </div>
                )}

                {/* Pages */}
                {pages?.pages && pages.pages.length > 0 && (
                    <div className="card" style={{ marginBottom: '24px' }}>
                        <div className="card-header">
                            <h2 className="card-title">📄 Your Pages ({pages.totalPages})</h2>
                        </div>
                        {pages.pages.map((page: any, i: number) => (
                            <div key={i} style={{ padding: '16px', borderBottom: '1px solid var(--border-default)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
                                    {page.picture ? (
                                        <img src={page.picture} alt={page.name} style={{ width: '48px', height: '48px', borderRadius: '8px' }} />
                                    ) : (
                                        <div style={{ width: '48px', height: '48px', borderRadius: '8px', background: '#1877F2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: '18px' }}>{page.name.charAt(0)}</div>
                                    )}
                                    <div>
                                        <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-primary)' }}>{page.name}</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{page.category} • {formatNum(page.fans)} fans • {formatNum(page.followers)} followers</div>
                                    </div>
                                </div>

                                {/* Page Posts */}
                                {page.recentPosts && page.recentPosts.length > 0 && (
                                    <div style={{ marginLeft: '62px' }}>
                                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Recent Posts</div>
                                        {page.recentPosts.slice(0, 3).map((post: any, j: number) => (
                                            <div key={j} style={{ padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '13px' }}>
                                                <div style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>{post.message}</div>
                                                <div style={{ display: 'flex', gap: '16px', color: 'var(--text-muted)', fontSize: '12px' }}>
                                                    <span>❤️ {post.likes}</span>
                                                    <span>💬 {post.comments}</span>
                                                    <span>🔄 {post.shares}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    const renderInstagram = () => {
        const platformId = 'instagram';
        if (manualData[platformId]) return renderPublicProfile(platformId, 'Instagram');

        const ig = liveData?.meta?.instagram;
        if (!ig) return renderNotAvailable('Instagram', 'meta');
        if (ig.error) return renderAPIError('Instagram', ig.error);

        return (
            <div className="animate-fade-in">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <span style={{ color: '#00E676', fontSize: '18px' }}>⚡</span>
                    <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)' }}>Live Instagram Insights</h1>
                    <span className="nav-badge new" style={{ fontSize: '10px' }}>LIVE</span>
                </div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '14px' }}>
                    {ig.totalAccounts} Instagram business account(s) found
                </p>

                {ig.accounts?.map((acc: any, i: number) => (
                    <div key={i} className="card" style={{ marginBottom: '24px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '20px' }}>
                            {acc.profilePicture ? (
                                <img src={acc.profilePicture} alt={acc.name} style={{ width: '64px', height: '64px', borderRadius: '50%', border: '3px solid #E1306C' }} />
                            ) : (
                                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '24px' }}>📸</div>
                            )}
                            <div>
                                <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>{acc.name || acc.username}</div>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>@{acc.username}</div>
                                {acc.bio && <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>{acc.bio}</div>}
                            </div>
                        </div>
                        <div className="kpi-grid" style={{ padding: '0 20px 20px' }}>
                            <StatCard label="Followers" value={formatNum(acc.followers)} icon="👥" trend="Live" />
                            <StatCard label="Following" value={formatNum(acc.following)} icon="👤" trend="Live" />
                            <StatCard label="Posts" value={formatNum(acc.totalPosts)} icon="📷" trend="All Time" />
                        </div>

                        {acc.recentMedia && acc.recentMedia.length > 0 && (
                            <div style={{ padding: '0 20px 20px' }}>
                                <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', color: 'var(--text-primary)' }}>Recent Media</div>
                                {acc.recentMedia.map((media: any, j: number) => (
                                    <div key={j} style={{ padding: '10px', borderBottom: '1px solid var(--border-default)', fontSize: '13px' }}>
                                        <div style={{ color: 'var(--text-primary)', marginBottom: '4px' }}>{media.caption || 'No caption'}</div>
                                        <div style={{ display: 'flex', gap: '16px', color: 'var(--text-muted)', fontSize: '12px' }}>
                                            <span>❤️ {media.likes}</span>
                                            <span>💬 {media.comments}</span>
                                            <span style={{ textTransform: 'uppercase', fontSize: '10px', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: '4px' }}>{media.type}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        );
    };

    const renderPublicProfile = (platformId: string, name: string) => {
        const data = manualData[platformId];
        if (!data) return null;

        const themeColor = platformId === 'youtube' ? '#FF0000' : platformId === 'instagram' ? '#E1306C' : '#1877F2';

        return (
            <div className="animate-fade-in">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <span style={{ color: '#00E676', fontSize: '18px' }}>⚡</span>
                    <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)' }}>{name} Analytics</h1>
                    <span className="nav-badge new" style={{ fontSize: '10px', background: 'rgba(105, 201, 208, 0.15)', color: '#69C9D0' }}>PUBLIC API</span>
                    <button onClick={() => disconnectManualAccount(platformId)} style={{ marginLeft: 'auto', padding: '6px 14px', borderRadius: '8px', border: '1px solid rgba(255,82,82,0.3)', background: 'rgba(255,82,82,0.08)', color: '#FF5252', fontSize: '12px', cursor: 'pointer' }}>
                        Disconnect
                    </button>
                </div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '14px' }}>
                    Connected as <strong>{data.handle || data.displayName}</strong> — Public profile data
                </p>

                {/* Profile Card */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px', background: 'var(--bg-elevated)', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '28px' }}>
                    {data.avatar && !data.avatar.startsWith('👤') && !data.avatar.startsWith('▶️') && !data.avatar.startsWith('📸') && !data.avatar.startsWith('📘') ? (
                        <img src={data.avatar} alt={data.displayName} style={{ width: '72px', height: '72px', borderRadius: '50%', border: `3px solid ${themeColor}` }} />
                    ) : (
                        <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: themeColor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', color: 'white' }}>{name.charAt(0)}</div>
                    )}
                    <div>
                        <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>{data.displayName || data.handle}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{data.handle}</div>
                        {data.bio && <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px', maxWidth: '500px', whiteSpace: 'pre-wrap' }}>{data.bio}</div>}
                    </div>
                </div>

                {/* Stats */}
                <div className="kpi-grid" style={{ marginBottom: '28px' }}>
                    <StatCard label="Followers/Subs" value={formatNum(data.followers || 0)} icon="👥" trend="Public Data" />
                    <StatCard label="Following" value={formatNum(data.following || 0)} icon="👤" trend="Public Data" />
                    <StatCard label="Total Views/Likes" value={formatNum(data.totalViews || data.metrics?.totalViews || 0)} icon="👁️" trend="Lifetime" />
                    <StatCard label="Posts/Videos" value={formatNum(data.totalPosts || data.metrics?.totalPosts || 0)} icon="🎬" trend="All Time" />
                </div>

                {/* Engagement & Grade */}
                <div className="kpi-grid" style={{ marginBottom: '28px' }}>
                    <StatCard label="Engagement Rate" value={typeof data.engagementRate === 'string' && data.engagementRate.includes('%') ? data.engagementRate : `${data.engagementRate || 0}%`} icon="📊" trend="Calculated" />
                    <StatCard label="Grade" value={data.grade || 'N/A'} icon="🏆" trend="VikDash Rating" />
                    <StatCard label="Rank" value={`#${formatNum(data.rank || 0)}`} icon="📈" trend="Global" />
                </div>
            </div>
        );
    };

    const renderNotAvailable = (name: string, loginProvider: string) => {
        const platformId = name.toLowerCase().replace(/ /g, '-');
        const isConnected = loginProvider === 'google' ? !!liveData?.providers?.google : !!liveData?.providers?.meta;

        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
                <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px', fontSize: '32px' }}>
                    {loginProvider === 'google' ? '🔵' : '🔵'}
                </div>
                <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-primary)' }}>
                    {isConnected ? `We couldn't detect your ${name} account automatically` : `Connect ${loginProvider === 'google' ? 'Google' : 'Meta'} to view ${name}`}
                </h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '24px', maxWidth: '400px', lineHeight: 1.6 }}>
                    {isConnected
                        ? `You linked your ${loginProvider === 'google' ? 'Google' : 'Meta'} email, but no ${name} account was found. You can enter your account username or URL manually below to pull your insights.`
                        : `Sign in with ${loginProvider === 'google' ? 'Google' : 'Meta'} to automatically connect and view live ${name} data.`}
                </p>

                {!isConnected ? (
                    <button
                        className="btn btn-primary"
                        onClick={() => signIn(loginProvider === 'google' ? 'google' : 'facebook', { callbackUrl: '/insights' })}
                    >
                        Connect with {loginProvider === 'google' ? 'Google' : 'Meta'}
                    </button>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', maxWidth: '400px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                type="text"
                                placeholder={`Enter ${name} username or URL`}
                                value={manualInput}
                                onChange={(e) => setManualInput(e.target.value)}
                                style={{
                                    flex: 1, padding: '12px 16px', borderRadius: '10px', fontSize: '15px',
                                    background: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                                    color: 'var(--text-primary)', outline: 'none',
                                }}
                            />
                            <button
                                onClick={() => connectManualAccount(platformId)}
                                disabled={!manualInput.trim() || manualLoading === platformId}
                                style={{
                                    padding: '12px 24px', borderRadius: '10px', fontSize: '14px', fontWeight: 600,
                                    background: manualInput.trim() ? 'var(--accent-primary)' : 'rgba(255,255,255,0.06)',
                                    color: 'white', border: 'none', cursor: manualInput.trim() ? 'pointer' : 'not-allowed',
                                    opacity: manualInput.trim() ? (manualLoading === platformId ? 0.7 : 1) : 0.5,
                                }}
                            >
                                {manualLoading === platformId ? 'Loading...' : 'Connect'}
                            </button>
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            We'll save this and auto-fetch it for you next time.
                        </p>
                    </div>
                )}
            </div>
        );
    };

    const renderAPIError = (name: string, errorMsg: string) => (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '40vh', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
            <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-primary)' }}>{name} — API Notice</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '16px', maxWidth: '500px' }}>{errorMsg}</p>
            <div style={{ background: 'var(--bg-elevated)', padding: '16px 20px', borderRadius: '12px', border: '1px solid rgba(255,170,0,0.3)', maxWidth: '500px', textAlign: 'left', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                <strong style={{ color: '#FFAA00' }}>💡 To fix this:</strong><br />
                • Enable the API in your GCP/Meta developer console<br />
                • Ensure the correct OAuth scopes are granted<br />
                • Re-login to VikDash to refresh your access token
            </div>
        </div>
    );

    const renderContent = () => {
        if (isLoading) return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' }}>
                <div style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginBottom: '16px' }}></div>
                <p style={{ color: 'var(--text-muted)' }}>Loading live analytics data...</p>
            </div>
        );

        switch (activeSource) {
            case 'youtube': return renderYouTube();
            case 'ga4': return renderGA4();
            case 'google-ads': return renderGoogleAds();
            case 'facebook': return renderFacebook();
            case 'instagram': return renderInstagram();
            case 'tiktok': return renderTikTok();
            default: return (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center' }}>
                    <div style={{ width: '160px', height: '160px', background: 'linear-gradient(135deg, rgba(66, 133, 244, 0.1), rgba(131, 58, 180, 0.1))', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
                        <div style={{ fontSize: '50px' }}>🔍</div>
                    </div>
                    <h2 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                        Let&apos;s get your insights started
                    </h2>
                    <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '24px', maxWidth: '400px' }}>
                        {session ? 'Select a source from the left panel to view your live analytics data.' : 'Sign in with Google or Meta to connect your data sources automatically.'}
                    </p>
                    {!session && (
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button className="btn btn-primary" onClick={() => signIn('google', { callbackUrl: '/insights' })}>
                                Connect Google
                            </button>
                            <button className="btn btn-secondary" onClick={() => signIn('facebook', { callbackUrl: '/insights' })}>
                                Connect Meta
                            </button>
                        </div>
                    )}
                </div>
            );
        }
    };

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
                        flexShrink: 0,
                    }}>
                        <div style={{ padding: '0 16px 16px', borderBottom: '1px solid var(--border-default)' }}>
                            {/* Google Connection */}
                            <div style={{ marginBottom: '12px' }}>
                                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                                    Google Account
                                </div>
                                {provider === 'google' ? (
                                    <div>
                                        <div style={{ fontSize: '12px', color: '#00E676', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676' }}></span>
                                            Connected: {liveData?.google?.userInfo?.email || 'Google Account'}
                                        </div>
                                        <button
                                            onClick={() => signIn('google', { callbackUrl: '/insights' })}
                                            style={{ fontSize: '10px', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', textDecoration: 'underline' }}
                                        >
                                            Switch Google Account
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        className="btn btn-primary"
                                        style={{ width: '100%', fontSize: '11px', padding: '8px 12px' }}
                                        onClick={() => signIn('google', { callbackUrl: '/insights' })}
                                    >
                                        🔗 Connect Google
                                    </button>
                                )}
                            </div>
                            {/* Meta Connection */}
                            <div>
                                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                                    Meta Account
                                </div>
                                {provider === 'facebook' ? (
                                    <div>
                                        <div style={{ fontSize: '12px', color: '#00E676', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676' }}></span>
                                            Connected: {liveData?.meta?.userProfile?.name || 'Meta Account'}
                                        </div>
                                        <button
                                            onClick={() => signIn('facebook', { callbackUrl: '/insights' })}
                                            style={{ fontSize: '10px', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', textDecoration: 'underline' }}
                                        >
                                            Switch Meta Account
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        className="btn btn-secondary"
                                        style={{ width: '100%', fontSize: '11px', padding: '8px 12px' }}
                                        onClick={() => signIn('facebook', { callbackUrl: '/insights' })}
                                    >
                                        🔗 Connect Meta
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Google Sources */}
                        <div style={{ padding: '16px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                                Google
                            </div>
                            {googleSources.map((source) => (
                                <div
                                    key={source.id}
                                    className={`nav-link ${activeSource === source.id ? 'active' : ''}`}
                                    onClick={() => setActiveSource(source.id)}
                                    style={{ marginBottom: '4px', opacity: source.available || provider === 'google' ? 1 : 0.4 }}
                                >
                                    <span style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{getPlatformIcon(source.name, 20)}</span>
                                    <span className="nav-link-text">{source.name}</span>
                                    {source.restricted ? (
                                        <span style={{ marginLeft: 'auto', flexShrink: 0, fontSize: '12px', opacity: 0.5 }} title="Requires app verification">🔒</span>
                                    ) : source.available ? (
                                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676', marginLeft: 'auto', flexShrink: 0 }}></span>
                                    ) : null}
                                </div>
                            ))}
                        </div>

                        {/* Meta Sources */}
                        <div style={{ padding: '0 16px 16px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                                Meta
                            </div>
                            {metaSources.map((source) => (
                                <div
                                    key={source.id}
                                    className={`nav-link ${activeSource === source.id ? 'active' : ''}`}
                                    onClick={() => setActiveSource(source.id)}
                                    style={{ marginBottom: '4px', opacity: source.available || provider === 'facebook' ? 1 : 0.4 }}
                                >
                                    <span style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{getPlatformIcon(source.name, 20)}</span>
                                    <span className="nav-link-text">{source.name}</span>
                                    {source.available && (
                                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676', marginLeft: 'auto', flexShrink: 0 }}></span>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Other Sources */}
                        <div style={{ padding: '0 16px 16px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                                Other
                            </div>
                            {otherSources.map((source) => (
                                <div
                                    key={source.id}
                                    className={`nav-link ${activeSource === source.id ? 'active' : ''}`}
                                    onClick={() => setActiveSource(source.id)}
                                    style={{ marginBottom: '4px', opacity: source.available ? 1 : 0.7 }}
                                >
                                    <span style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{getPlatformIcon(source.name, 20)}</span>
                                    <span className="nav-link-text">{source.name}</span>
                                    {source.available ? (
                                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676', marginLeft: 'auto', flexShrink: 0 }}></span>
                                    ) : (
                                        <span style={{ marginLeft: 'auto', fontSize: '9px', padding: '2px 6px', borderRadius: '4px', background: 'rgba(105, 201, 208, 0.15)', color: '#69C9D0', fontWeight: 600 }}>CONNECT</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right Panel */}
                    <div style={{ flex: 1, paddingLeft: '40px', paddingTop: '24px', minHeight: '60vh' }}>
                        {renderContent()}
                    </div>
                </div>
            </main>
            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setisMarkoModalOpen(false)} />
        </div>
    );
}

// ─── Utility Components ───
function StatCard({ label, value, icon, trend }: { label: string; value: string; icon: string; trend: string }) {
    return (
        <div className="kpi-card" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
            <div className="kpi-header">
                <span className="kpi-icon">{icon}</span>
            </div>
            <div className="kpi-value">{value}</div>
            <div className="kpi-label">{label}</div>
            <div className="kpi-trend positive" style={{ fontSize: '11px', marginTop: '6px' }}>{trend}</div>
        </div>
    );
}

function formatNum(val: string | number): string {
    const num = typeof val === 'string' ? parseInt(val.replace(/,/g, ''), 10) : val;
    if (isNaN(num)) return String(val);
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
}
