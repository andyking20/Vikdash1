'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
    const searchParams = useSearchParams();
    const { data: session } = useSession();
    const sessionAny = session as any;

    // TikTok state
    const [tiktokData, setTiktokData] = useState<any>(null);
    const [tiktokLoading, setTiktokLoading] = useState(false);
    const [tiktokAuthUrl, setTiktokAuthUrl] = useState<string | null>(null);
    const [tiktokConnected, setTiktokConnected] = useState(false);
    const [tiktokError, setTiktokError] = useState<string | null>(null);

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
                    else if (data.meta?.pages && !activeSource) setActiveSource('facebook');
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

    // Check for TikTok OAuth callback params
    useEffect(() => {
        const connected = searchParams.get('tiktok_connected');
        const token = searchParams.get('tiktok_token');
        const refresh = searchParams.get('tiktok_refresh');
        const err = searchParams.get('tiktok_error');

        if (err) {
            setTiktokError(err);
            setActiveSource('tiktok');
            // Clean URL
            window.history.replaceState({}, '', '/insights');
        }

        if (connected === 'true' && token) {
            // Store tokens and fetch data
            localStorage.setItem('vikdash_tiktok_token', token);
            if (refresh) localStorage.setItem('vikdash_tiktok_refresh', refresh);
            setTiktokConnected(true);
            setActiveSource('tiktok');
            fetchTikTokData(token, refresh || undefined);
            // Clean URL
            window.history.replaceState({}, '', '/insights');
        }
    }, [searchParams]);

    // On mount, check if TikTok is already connected
    useEffect(() => {
        const savedToken = localStorage.getItem('vikdash_tiktok_token');
        const savedRefresh = localStorage.getItem('vikdash_tiktok_refresh');
        if (savedToken) {
            setTiktokConnected(true);
            fetchTikTokData(savedToken, savedRefresh || undefined);
        }
        // Fetch TikTok auth URL
        fetchTikTokAuthUrl();
    }, []);

    const fetchTikTokAuthUrl = async () => {
        try {
            const res = await fetch('/api/tiktok');
            if (res.ok) {
                const data = await res.json();
                if (data.configured && data.authUrl) {
                    setTiktokAuthUrl(data.authUrl);
                }
            }
        } catch { }
    };

    const fetchTikTokData = async (token: string, refreshToken?: string) => {
        setTiktokLoading(true);
        setTiktokError(null);
        try {
            const res = await fetch('/api/tiktok', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ accessToken: token, refreshToken }),
            });
            const data = await res.json();
            if (data.success) {
                setTiktokData(data);
                setTiktokConnected(true);
                // If token was refreshed, update storage
                if (data.tokenRefreshed && data.accessToken) {
                    localStorage.setItem('vikdash_tiktok_token', data.accessToken);
                    if (data.refreshToken) localStorage.setItem('vikdash_tiktok_refresh', data.refreshToken);
                }
            } else if (data.needsReauth) {
                setTiktokConnected(false);
                localStorage.removeItem('vikdash_tiktok_token');
                localStorage.removeItem('vikdash_tiktok_refresh');
                setTiktokError('TikTok session expired. Please reconnect.');
            } else {
                setTiktokError(data.error || 'Failed to fetch TikTok data');
            }
        } catch {
            setTiktokError('Network error fetching TikTok data');
        } finally {
            setTiktokLoading(false);
        }
    };

    const disconnectTikTok = () => {
        localStorage.removeItem('vikdash_tiktok_token');
        localStorage.removeItem('vikdash_tiktok_refresh');
        setTiktokConnected(false);
        setTiktokData(null);
        setTiktokError(null);
    };

    const googleSources = [
        { id: 'youtube', name: 'YouTube', icon: '▶️', available: !!liveData?.google?.youtube, restricted: false },
        { id: 'ga4', name: 'Google Analytics 4', icon: '📊', available: !!liveData?.google?.analytics, restricted: false },
        { id: 'google-ads', name: 'Google Ads', icon: '📢', available: !!liveData?.google?.googleAds && !liveData?.google?.googleAds?.error, restricted: false },
    ];

    const metaSources = [
        { id: 'facebook', name: 'Facebook Pages', icon: '📘', available: !!liveData?.meta?.pages },
        { id: 'instagram', name: 'Instagram', icon: '📸', available: !!liveData?.meta?.instagram },
    ];

    const otherSources = [
        { id: 'tiktok', name: 'TikTok', icon: '🎵', available: tiktokConnected, restricted: false },
    ];

    const provider = liveData?.provider;

    const renderYouTube = () => {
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
        // Loading state
        if (tiktokLoading) {
            return (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' }}>
                    <div style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#69C9D0', borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginBottom: '16px' }}></div>
                    <p style={{ color: 'var(--text-muted)' }}>Loading TikTok analytics...</p>
                </div>
            );
        }

        // Connected state with live data
        if (tiktokConnected && tiktokData?.userInfo) {
            const user = tiktokData.userInfo;
            const videos = tiktokData.videos || [];

            return (
                <div className="animate-fade-in">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <span style={{ color: '#00E676', fontSize: '18px' }}>⚡</span>
                        <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)' }}>Live TikTok Analytics</h1>
                        <span className="nav-badge new" style={{ fontSize: '10px' }}>LIVE</span>
                        <button
                            onClick={disconnectTikTok}
                            style={{ marginLeft: 'auto', padding: '6px 14px', borderRadius: '8px', border: '1px solid rgba(255,82,82,0.3)', background: 'rgba(255,82,82,0.08)', color: '#FF5252', fontSize: '12px', cursor: 'pointer' }}
                        >
                            Disconnect
                        </button>
                    </div>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '14px' }}>
                        Real-time data from TikTok API — Connected to your account
                    </p>

                    {/* Profile Card */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px', background: 'var(--bg-elevated)', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '28px' }}>
                        {user.avatar_url ? (
                            <img src={user.avatar_url} alt={user.display_name} style={{ width: '72px', height: '72px', borderRadius: '50%', border: '3px solid #69C9D0' }} />
                        ) : (
                            <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'linear-gradient(135deg, #69C9D0, #EE1D52)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px' }}>🎵</div>
                        )}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>{user.display_name}</div>
                                {user.is_verified && <span style={{ color: '#69C9D0', fontSize: '16px' }}>✓</span>}
                            </div>
                            {user.bio_description && <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px', maxWidth: '500px' }}>{user.bio_description}</div>}
                            {user.profile_deep_link && <a href={user.profile_deep_link} target="_blank" style={{ color: '#69C9D0', fontSize: '12px', marginTop: '4px', display: 'block' }}>View Profile on TikTok →</a>}
                        </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="kpi-grid" style={{ marginBottom: '28px' }}>
                        <StatCard label="Followers" value={formatNum(user.follower_count || 0)} icon="👥" trend="Live Sync" />
                        <StatCard label="Following" value={formatNum(user.following_count || 0)} icon="👤" trend="Live" />
                        <StatCard label="Total Likes" value={formatNum(user.likes_count || 0)} icon="❤️" trend="Lifetime" />
                        <StatCard label="Videos" value={formatNum(user.video_count || 0)} icon="🎬" trend="All Time" />
                    </div>

                    {/* Recent Videos */}
                    {videos.length > 0 && (
                        <div className="card" style={{ marginBottom: '24px' }}>
                            <div className="card-header">
                                <h2 className="card-title">📹 Recent Videos</h2>
                            </div>
                            <table className="data-table">
                                <thead>
                                    <tr><th>Video</th><th>Views</th><th>Likes</th><th>Comments</th><th>Shares</th><th>Duration</th></tr>
                                </thead>
                                <tbody>
                                    {videos.slice(0, 10).map((v: any, i: number) => (
                                        <tr key={i}>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                    {v.cover_image_url && <img src={v.cover_image_url} alt="" style={{ width: '45px', height: '60px', borderRadius: '6px', objectFit: 'cover' }} />}
                                                    <div>
                                                        <span style={{ fontWeight: 500, maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                                                            {v.title || v.video_description || 'Untitled'}
                                                        </span>
                                                        {v.share_url && <a href={v.share_url} target="_blank" style={{ fontSize: '11px', color: '#69C9D0' }}>Open →</a>}
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{formatNum(v.view_count || 0)}</td>
                                            <td>{formatNum(v.like_count || 0)}</td>
                                            <td>{formatNum(v.comment_count || 0)}</td>
                                            <td>{formatNum(v.share_count || 0)}</td>
                                            <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{v.duration ? `${v.duration}s` : 'N/A'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            );
        }

        // Not connected state — show connect button
        return (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
                <div style={{ width: '100px', height: '100px', borderRadius: '24px', background: 'linear-gradient(135deg, rgba(105, 201, 208, 0.15), rgba(238, 29, 82, 0.1))', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px', fontSize: '42px' }}>
                    🎵
                </div>
                <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>TikTok Analytics</h2>
                <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '20px', background: 'rgba(0, 230, 118, 0.15)', color: '#00E676', fontSize: '12px', fontWeight: 600, marginBottom: '16px' }}>
                    ✅ Ready to Connect
                </span>
                <p style={{ color: 'var(--text-muted)', marginBottom: '24px', maxWidth: '480px', lineHeight: 1.7, fontSize: '14px' }}>
                    Connect your TikTok account to view your video performance, follower analytics, and engagement metrics in real-time.
                </p>

                {tiktokError && (
                    <div style={{ background: 'rgba(255, 50, 50, 0.06)', padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(255, 50, 50, 0.2)', maxWidth: '480px', fontSize: '12px', color: '#FF6B6B', marginBottom: '20px' }}>
                        ⚠️ {tiktokError}
                    </div>
                )}

                {tiktokAuthUrl ? (
                    <a
                        href={tiktokAuthUrl}
                        style={{
                            display: 'inline-flex', alignItems: 'center', gap: '10px',
                            padding: '14px 28px', borderRadius: '12px', fontSize: '15px', fontWeight: 600,
                            background: 'linear-gradient(135deg, #25F4EE, #FE2C55)', color: 'white',
                            textDecoration: 'none', transition: 'all 0.2s', boxShadow: '0 4px 15px rgba(254, 44, 85, 0.3)',
                        }}
                    >
                        🎵 Connect TikTok Account
                    </a>
                ) : (
                    <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Loading TikTok configuration...</div>
                )}

                <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
                    <button
                        className="btn btn-secondary"
                        onClick={() => router.push('/public/analyzer')}
                        style={{ padding: '10px 20px' }}
                    >
                        🔍 Try Public Analyzer Instead
                    </button>
                </div>
            </div>
        );
    };

    const renderFacebook = () => {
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

    const renderNotAvailable = (name: string, loginProvider: string) => (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
            <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px', fontSize: '32px' }}>
                {loginProvider === 'google' ? '🔵' : '🔵'}
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-primary)' }}>
                {provider ? `${name} data not available` : `Connect ${loginProvider === 'google' ? 'Google' : 'Meta'} to view ${name}`}
            </h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px', maxWidth: '400px', lineHeight: 1.6 }}>
                {provider
                    ? `The ${name} API may not be enabled in your ${loginProvider === 'google' ? 'GCP' : 'Meta Developer'} console, or you may not have access. Check the setup guide below.`
                    : `Sign in with ${loginProvider === 'google' ? 'Google' : 'Meta'} to automatically connect and view live ${name} data.`}
            </p>
            {!provider && (
                <button
                    className="btn btn-primary"
                    onClick={() => signIn(loginProvider === 'google' ? 'google' : 'facebook', { callbackUrl: '/insights' })}
                >
                    Connect with {loginProvider === 'google' ? 'Google' : 'Meta'}
                </button>
            )}
            {provider && (
                <div style={{ background: 'var(--bg-elevated)', padding: '16px 20px', borderRadius: '12px', border: '1px solid var(--border-default)', maxWidth: '500px', textAlign: 'left', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                    <strong style={{ color: 'var(--text-primary)' }}>🔧 How to enable {name}:</strong><br />
                    1. Go to <a href="https://console.cloud.google.com/apis/library" target="_blank" style={{ color: 'var(--accent-primary)' }}>GCP API Library</a><br />
                    2. Search for &quot;{name}&quot;<br />
                    3. Click &quot;Enable&quot;<br />
                    4. Re-login to VikDash to refresh scopes
                </div>
            )}
        </div>
    );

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
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                                {provider ? `Connected: ${provider === 'google' ? '🔵 Google' : '🔵 Meta'}` : '⚪ Not connected'}
                            </div>
                            {!session && (
                                <button className="btn btn-primary" style={{ width: '100%', fontSize: '12px' }} onClick={() => signIn('google', { callbackUrl: '/insights' })}>
                                    🔗 Connect Account
                                </button>
                            )}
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
