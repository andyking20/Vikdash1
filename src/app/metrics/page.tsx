'use client';

import React, { useState, useEffect } from 'react';
import { useSession, signIn } from 'next-auth/react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function MetricsPage() {
    const { data: session }: any = useSession();
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [activeCategory, setActiveCategory] = useState('all');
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
    }, [isGoogleConnected]);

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
        roas: '0.00x',
        ctr: '0.00%',
        cpc: '0.00'
    };

    // Calculate derived metrics
    const clicksRaw = parseInt(totals.clicks.replace(/,/g, '')) || 0;
    const convsRaw = parseFloat(totals.conversions.replace(/,/g, '')) || 0;
    const costRaw = parseFloat(totals.cost.replace(/,/g, '')) || 0;

    const convRate = clicksRaw > 0 ? ((convsRaw / clicksRaw) * 100).toFixed(2) + '%' : '0.00%';
    const cpa = convsRaw > 0 ? '$' + (costRaw / convsRaw).toFixed(2) : '$0.00';

    const categories = [
        { id: 'all', name: 'All Metrics' },
        { id: 'performance', name: 'Performance' },
        { id: 'conversion', name: 'Conversions' },
        { id: 'competitive', name: 'Competitive' },
    ];

    const metrics = [
        { id: 'impressions', name: 'Impressions', description: 'How often your ad is shown', value: totals.impressions, change: '', changeType: 'neutral', category: 'performance', icon: '👀' },
        { id: 'clicks', name: 'Clicks', description: 'When someone clicks your ad', value: totals.clicks, change: '', changeType: 'neutral', category: 'performance', icon: '🖱️' },
        { id: 'cost', name: 'Cost (Spend)', description: 'The sum of your CPC and CPM costs', value: `$${totals.cost}`, change: '', changeType: 'neutral', category: 'performance', icon: '💰' },
        { id: 'ctr', name: 'CTR', description: 'Click-Through Rate: Clicks divided by impressions', value: totals.ctr, change: '', changeType: 'neutral', category: 'performance', icon: '👆' },
        { id: 'cpc', name: 'Avg. CPC', description: 'Average amount paid for each click', value: `$${totals.cpc}`, change: '', changeType: 'neutral', category: 'performance', icon: '💲' },

        { id: 'conversions', name: 'Conversions', description: 'Actions people take after interacting with an ad', value: totals.conversions, change: '', changeType: 'neutral', category: 'conversion', icon: '✅' },
        { id: 'conv-rate', name: 'Conversion Rate', description: 'Conversions divided by total interactions', value: convRate, change: '', changeType: 'neutral', category: 'conversion', icon: '📈' },
        { id: 'cost-per-conv', name: 'Cost / Conv. (CPA)', description: 'Total cost divided by conversions', value: cpa, change: '', changeType: 'neutral', category: 'conversion', icon: '🎯' },
        { id: 'conv-value', name: 'Conversion Value', description: 'The total value of all your conversions', value: `$${totals.revenue}`, change: '', changeType: 'neutral', category: 'conversion', icon: '💎' },
        { id: 'roas', name: 'Conv. Value / Cost (ROAS)', description: 'Return on ad spend', value: totals.roas.replace('x', ''), change: '', changeType: 'neutral', category: 'conversion', icon: '🏆' },

        { id: 'search-is', name: 'Search Imp. Share', description: 'Impressions received divided by eligible impressions', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: '🥇' },
        { id: 'search-lost-budget', name: 'Search Lost IS (Budget)', description: 'Time ads weren\'t shown due to insufficient budget', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: '⚠️' },
    ];

    const filteredMetrics = activeCategory === 'all'
        ? metrics
        : metrics.filter(m => m.category === activeCategory);

    return (
        <div className="app-container">
            <Sidebar />

            <main className="main-content">
                <TopBar>
                    <MarkoSearch />
                </TopBar>

                <div className="page-content">
                    {/* Page Header */}
                    <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <h1 className="page-title">Metrics</h1>
                            <p className="page-subtitle">
                                Track your key performance indicators across all marketing channels.
                            </p>
                        </div>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', borderRadius: '12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', marginBottom: '24px' }}>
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
                            padding: '24px',
                            background: 'var(--bg-card)',
                            borderRadius: '16px',
                            border: '1px solid var(--border-default)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                <div style={{ fontSize: '24px' }}>📊</div>
                                <div>
                                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Connect your Google Ads account</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Get real metrics and live insights directly in your dashboard.</div>
                                </div>
                            </div>
                            <button
                                onClick={() => signIn('google', { callbackUrl: '/metrics' })}
                                style={{
                                    padding: '10px 20px',
                                    borderRadius: '8px',
                                    background: 'var(--accent-primary)',
                                    color: 'white',
                                    border: 'none',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    fontSize: '13px'
                                }}
                            >
                                Connect Now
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
                                    onClick={() => signIn('google', { callbackUrl: '/metrics', prompt: 'consent' })}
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

                    {/* Category Tabs */}
                    <div className="tabs" style={{ marginBottom: '24px' }}>
                        {categories.map((cat) => (
                            <button
                                key={cat.id}
                                className={`tab ${activeCategory === cat.id ? 'active' : ''}`}
                                onClick={() => setActiveCategory(cat.id)}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>

                    {/* Metrics Grid */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                        gap: '16px',
                        opacity: isGoogleConnected ? 1 : 0.6
                    }}>
                        {filteredMetrics.map((metric) => (
                            <div key={metric.id} className="stat-card">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        background: 'var(--bg-elevated)',
                                        borderRadius: '10px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '20px',
                                    }}>
                                        {metric.icon}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                            {metric.name}
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                            {metric.description}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                                    <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                        {metric.value}
                                    </div>
                                    {metric.change && (
                                        <span
                                            className={`stat-trend ${metric.changeType}`}
                                            style={{
                                                background: metric.changeType === 'positive'
                                                    ? 'rgba(0, 230, 118, 0.15)'
                                                    : metric.changeType === 'negative'
                                                        ? 'rgba(255, 82, 82, 0.15)'
                                                        : 'rgba(64, 196, 255, 0.15)',
                                                color: metric.changeType === 'positive'
                                                    ? 'var(--chart-positive)'
                                                    : metric.changeType === 'negative'
                                                        ? 'var(--chart-warning)'
                                                        : 'var(--chart-neutral)',
                                            }}
                                        >
                                            {metric.change}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>

            <MarkoModal
                isOpen={isMarkoModalOpen}
                onClose={() => setisMarkoModalOpen(false)}
            />

            <style jsx>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
