'use client';

import React, { useState, useEffect } from 'react';
import { useSession, signIn } from 'next-auth/react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function OverviewPage() {
    const { data: session }: any = useSession();
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [dateRange, setDateRange] = useState('last7');
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');
    const [loading, setLoading] = useState(true);
    const [adsData, setAdsData] = useState<any>(null);

    const isGoogleConnected = !!session?.googleAccessToken;

    useEffect(() => {
        if (isGoogleConnected) {
            fetchData();
        } else {
            setLoading(false);
        }
    }, [isGoogleConnected, dateRange]);

    const fetchData = async () => {
        setLoading(true);
        try {
            let url = `/api/integrations/live?range=${dateRange}`;
            if (dateRange === 'custom') {
                if (customStartDate && customEndDate) {
                    url += `&start=${customStartDate}&end=${customEndDate}`;
                } else {
                    url = `/api/integrations/live?range=last7`; // fallback
                }
            }
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                setAdsData(data?.google?.googleAds);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const dateRanges = [
        { id: 'today', label: 'Today' },
        { id: 'yesterday', label: 'Yesterday' },
        { id: 'last7', label: 'Last 7 days' },
        { id: 'last30', label: 'Last 30 days' },
        { id: 'thisMonth', label: 'This month' },
        { id: 'lastMonth', label: 'Last month' },
    ];

    const totals = adsData?.totals || {
        cost: '0.00',
        impressions: '0',
        clicks: '0',
        conversions: '0',
        revenue: '0.00',
        roas: '0.00x'
    };

    const overviewStats = [
        { label: 'Total Spend', value: `$${totals.cost}`, change: '', positive: false },
        { label: 'Impressions', value: totals.impressions, change: '', positive: true },
        { label: 'Clicks', value: totals.clicks, change: '', positive: true },
        { label: 'Conversions', value: totals.conversions, change: '', positive: true },
        { label: 'Conv. Value', value: `$${totals.revenue}`, change: '', positive: true },
        { label: 'ROAS', value: totals.roas, change: '', positive: true },
    ];

    const topCampaigns = adsData?.topCampaigns || [];

    return (
        <div className="app-container">
            <Sidebar />

            <main className="main-content">
                <TopBar>
                    <MarkoSearch />
                </TopBar>

                <div className="page-content">
                    {/* Page Header */}
                    <div className="page-header">
                        <div>
                            <h1 className="page-title">Overview</h1>
                            <p className="page-subtitle">
                                Your marketing performance at a glance
                            </p>
                        </div>
                        <div className="page-header-actions">
                            {loading && <div className="spinner-small" style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>}
                            {isGoogleConnected && adsData && !adsData.error && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: 'rgba(0, 230, 118, 0.1)', borderRadius: '20px', border: '1px solid rgba(0, 230, 118, 0.2)', color: 'var(--text-primary)', fontSize: '13px', fontWeight: 500 }}>
                                    <div style={{ width: '8px', height: '8px', background: '#00e676', borderRadius: '50%', boxShadow: '0 0 8px #00e676' }}></div>
                                    <span>Google Ads Connected</span>
                                </div>
                            )}
                            <div className="filters-row" style={{ marginBottom: 0 }}>
                                {dateRanges.map((range) => (
                                    <button
                                        key={range.id}
                                        className={`filter-btn ${dateRange === range.id ? 'active' : ''}`}
                                        onClick={() => setDateRange(range.id)}
                                    >
                                        {range.label}
                                    </button>
                                ))}
                                <button className={`filter-btn ${dateRange === 'custom' ? 'active' : ''}`} onClick={() => setDateRange('custom')}>Custom</button>
                            </div>
                        </div>
                    </div>

                    {dateRange === 'custom' && (
                        <div className="custom-range-row">
                            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>Select Custom Range:</span>
                            <input type="date" value={customStartDate} onChange={e => setCustomStartDate(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none', fontSize: '13px' }} />
                            <span style={{ color: 'var(--text-muted)' }}>to</span>
                            <input type="date" value={customEndDate} onChange={e => setCustomEndDate(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none', fontSize: '13px' }} />
                            <button onClick={() => fetchData()} style={{ padding: '8px 16px', borderRadius: '8px', background: 'var(--accent-primary)', color: 'white', border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: '13px' }}>Apply Filter</button>
                        </div>
                    )}

                    {!isGoogleConnected ? (
                        <div style={{
                            marginBottom: '28px',
                            padding: '32px',
                            background: 'var(--bg-card)',
                            borderRadius: '16px',
                            border: '1px solid var(--border-default)',
                            textAlign: 'center',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '16px'
                        }}>
                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
                            <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>Connect Google Ads</h2>
                            <p style={{ color: 'var(--text-muted)', maxWidth: '480px', fontSize: '14px' }}>
                                To see your real marketing data, please connect your Google Ads account.
                                Until then, metrics will show as 0.
                            </p>
                            <button
                                onClick={() => signIn('google', { callbackUrl: '/overview' })}
                                style={{
                                    padding: '12px 24px',
                                    borderRadius: '10px',
                                    background: 'var(--accent-primary)',
                                    color: 'white',
                                    border: 'none',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                }}
                            >
                                🔗 Login with Google Ads
                            </button>
                        </div>
                    ) : adsData?.error ? (
                        <div style={{
                            marginBottom: '28px',
                            padding: '24px',
                            background: 'var(--bg-card)',
                            borderRadius: '16px',
                            border: '1px solid rgba(255, 50, 50, 0.2)',
                            color: 'var(--text-primary)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            textAlign: 'center',
                            gap: '12px'
                        }}>
                            <div style={{ fontSize: '24px' }}>📊</div>
                            <div style={{ fontWeight: 600, fontSize: '16px' }}>Google Ads Connection Error</div>
                            <div style={{ fontSize: '13px', color: 'var(--text-muted)', maxWidth: '400px' }}>
                                It looks like we're having trouble accessing your Google Ads data. Your session might have expired or you may need to grant additional permissions.
                            </div>
                            {adsData.details && (
                                <div style={{ fontSize: '11px', color: 'rgba(255,100,100,0.8)', background: 'rgba(255,0,0,0.1)', padding: '6px 10px', borderRadius: '4px', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {adsData.details}
                                </div>
                            )}
                            <div style={{ display: 'flex', gap: '12px', marginTop: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                                <button
                                    onClick={() => signIn('google', { callbackUrl: '/overview', prompt: 'consent' })}
                                    style={{ padding: '10px 20px', borderRadius: '8px', background: 'var(--accent-primary)', color: 'white', border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: '13px' }}
                                >
                                    🔗 Re-Connect Google Ads
                                </button>
                                <button
                                    onClick={() => fetchData()}
                                    style={{ padding: '10px 20px', borderRadius: '8px', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', fontWeight: 600, cursor: 'pointer', fontSize: '13px' }}
                                >
                                    Try Refreshing
                                </button>
                            </div>
                        </div>
                    ) : null}

                    {/* Overview Stats */}
                    <div className="stats-grid" style={{ marginBottom: '24px', opacity: isGoogleConnected ? 1 : 0.6 }}>
                        {overviewStats.map((stat, idx) => (
                            <div key={idx} className="stat-card">
                                <div className="stat-label">{stat.label}</div>
                                <div className="stat-value">
                                    {stat.value}
                                    {stat.change && (
                                        <span className={`stat-trend ${stat.positive ? 'positive' : 'negative'}`}>
                                            {stat.change}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="dashboard-grid" style={{ marginBottom: '24px', opacity: isGoogleConnected ? 1 : 0.6 }}>
                        {/* Revenue Chart */}
                        <div className="card">
                            <div className="card-header">
                                <h2 className="card-title">Revenue & Spend Trend</h2>
                            </div>
                            <div className="chart-container" style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'var(--bg-elevated)',
                                borderRadius: '8px',
                                minHeight: '240px'
                            }}>
                                {(!isGoogleConnected || !adsData?.trendData?.length) ? (
                                    <div style={{ textAlign: 'center' }}>
                                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                                            No trend data available for this range
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{ width: '100%', height: '100%', padding: '20px', display: 'flex', alignItems: 'flex-end', gap: '4px' }}>
                                        {adsData.trendData.map((t: any, idx: number) => (
                                            <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px', height: '100%', justifyContent: 'flex-end' }}>
                                                <div style={{
                                                    height: `${Math.min(100, (t.revenue / (Math.max(...adsData.trendData.map((x: any) => x.revenue)) || 1)) * 100)}%`,
                                                    background: 'var(--chart-positive)',
                                                    borderRadius: '2px',
                                                    width: '100%'
                                                }} title={`Revenue: $${t.revenue}`}></div>
                                                <div style={{
                                                    height: `${Math.min(100, (t.spend / (Math.max(...adsData.trendData.map((x: any) => x.spend)) || 1)) * 100)}%`,
                                                    background: 'var(--chart-warning)',
                                                    borderRadius: '2px',
                                                    width: '100%'
                                                }} title={`Spend: $${t.spend}`}></div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {(isGoogleConnected && adsData?.trendData?.length > 0) && (
                                <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', padding: '12px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
                                        <div style={{ width: '8px', height: '8px', background: 'var(--chart-positive)', borderRadius: '2px' }}></div> Revenue
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
                                        <div style={{ width: '8px', height: '8px', background: 'var(--chart-warning)', borderRadius: '2px' }}></div> Spend
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Top Campaigns */}
                        <div className="card">
                            <div className="card-header">
                                <h2 className="card-title">Top Campaigns</h2>
                            </div>
                            <div className="table-responsive">
                                <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Campaign</th>
                                        <th>Type</th>
                                        <th>Spend</th>
                                        <th>Revenue</th>
                                        <th>ROAS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(!isGoogleConnected || topCampaigns.length === 0) ? (
                                        <tr>
                                            <td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                                No active campaigns found.
                                            </td>
                                        </tr>
                                    ) : (
                                        topCampaigns.map((campaign: any, idx: number) => (
                                            <tr key={idx}>
                                                <td style={{ fontWeight: 500 }}>{campaign.name}</td>
                                                <td>
                                                    <span style={{
                                                        padding: '2px 8px',
                                                        background: 'var(--bg-elevated)',
                                                        borderRadius: '4px',
                                                        color: 'var(--text-secondary)',
                                                        fontSize: '11px',
                                                    }}>
                                                        {campaign.type}
                                                    </span>
                                                </td>
                                                <td>{campaign.spend}</td>
                                                <td style={{ color: 'var(--chart-positive)' }}>{campaign.revenue}</td>
                                                <td>
                                                    <span style={{
                                                        padding: '2px 8px',
                                                        background: 'rgba(0, 230, 118, 0.15)',
                                                        borderRadius: '4px',
                                                        color: 'var(--chart-positive)',
                                                        fontSize: '11px',
                                                        fontWeight: 600,
                                                    }}>
                                                        {campaign.roas}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </main>

            <MarkoModal
                isOpen={isMarkoModalOpen}
                onClose={() => setisMarkoModalOpen(false)}
            />

            <style jsx>{`
                .spinner-small {
                    display: inline-block;
                }
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
