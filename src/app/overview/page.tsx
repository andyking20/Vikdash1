'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function OverviewPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [dateRange, setDateRange] = useState('last7');

    const dateRanges = [
        { id: 'today', label: 'Today' },
        { id: 'yesterday', label: 'Yesterday' },
        { id: 'last7', label: 'Last 7 days' },
        { id: 'last30', label: 'Last 30 days' },
        { id: 'thisMonth', label: 'This month' },
        { id: 'lastMonth', label: 'Last month' },
    ];

    const overviewStats = [
        { label: 'Total Spend', value: '$45,230', change: '+12%', positive: true },
        { label: 'Total Revenue', value: '$187,650', change: '+23%', positive: true },
        { label: 'Profit', value: '$142,420', change: '+28%', positive: true },
        { label: 'ROAS', value: '4.15x', change: '+8%', positive: true },
        { label: 'Conversions', value: '4,892', change: '+18%', positive: true },
        { label: 'Avg. Order Value', value: '$38.35', change: '+4%', positive: true },
    ];

    const platformPerformance = [
        {
            platform: 'Google Ads',
            icon: '🔵',
            spend: '$18,450',
            revenue: '$78,900',
            roas: '4.3x',
            conversions: '1,892',
            ctr: '3.4%',
        },
        {
            platform: 'Meta Ads',
            icon: '📘',
            spend: '$15,230',
            revenue: '$62,340',
            roas: '4.1x',
            conversions: '1,456',
            ctr: '2.8%',
        },
        {
            platform: 'TikTok Ads',
            icon: '🎵',
            spend: '$8,120',
            revenue: '$36,890',
            roas: '4.5x',
            conversions: '987',
            ctr: '4.2%',
        },
        {
            platform: 'YouTube',
            icon: '▶️',
            spend: '$3,430',
            revenue: '$9,520',
            roas: '2.8x',
            conversions: '557',
            ctr: '1.9%',
        },
    ];

    const topCampaigns = [
        { name: 'Black Friday Retargeting', spend: '$4,200', revenue: '$28,560', roas: '6.8x' },
        { name: 'Holiday Sale - Lookalike', spend: '$3,800', revenue: '$19,450', roas: '5.1x' },
        { name: 'Winter Collection Launch', spend: '$2,900', revenue: '$13,920', roas: '4.8x' },
        { name: 'Brand Awareness - Video', spend: '$5,200', revenue: '$22,360', roas: '4.3x' },
        { name: 'Cart Abandonment - Email', spend: '$1,200', revenue: '$4,920', roas: '4.1x' },
    ];

    return (
        <div className="app-container">
            <Sidebar />

            <main className="main-content">
                <TopBar>
                    <MarkoSearch onOpenModal={() => setisMarkoModalOpen(true)} />
                </TopBar>

                <div className="page-content">
                    {/* Page Header */}
                    <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h1 className="page-title">Overview</h1>
                            <p className="page-subtitle">
                                Your marketing performance at a glance
                            </p>
                        </div>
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
                        </div>
                    </div>

                    {/* Overview Stats */}
                    <div className="stats-grid" style={{ marginBottom: '24px' }}>
                        {overviewStats.map((stat, idx) => (
                            <div key={idx} className="stat-card">
                                <div className="stat-label">{stat.label}</div>
                                <div className="stat-value">
                                    {stat.value}
                                    <span className={`stat-trend ${stat.positive ? 'positive' : 'negative'}`}>
                                        {stat.change}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="dashboard-grid" style={{ marginBottom: '24px' }}>
                        {/* Revenue Chart Placeholder */}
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
                            }}>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '60px', marginBottom: '12px' }}>📈</div>
                                    <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                                        Revenue vs Spend Chart
                                    </div>
                                    <div style={{
                                        marginTop: '16px',
                                        display: 'flex',
                                        gap: '24px',
                                        justifyContent: 'center',
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <div style={{ width: '12px', height: '12px', background: 'var(--chart-positive)', borderRadius: '2px' }}></div>
                                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Revenue</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <div style={{ width: '12px', height: '12px', background: 'var(--chart-warning)', borderRadius: '2px' }}></div>
                                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Spend</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Top Campaigns */}
                        <div className="card">
                            <div className="card-header">
                                <h2 className="card-title">Top Campaigns</h2>
                            </div>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Campaign</th>
                                        <th>Spend</th>
                                        <th>Revenue</th>
                                        <th>ROAS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {topCampaigns.map((campaign, idx) => (
                                        <tr key={idx}>
                                            <td style={{ fontWeight: 500 }}>{campaign.name}</td>
                                            <td>{campaign.spend}</td>
                                            <td style={{ color: 'var(--chart-positive)' }}>{campaign.revenue}</td>
                                            <td>
                                                <span style={{
                                                    padding: '2px 8px',
                                                    background: 'rgba(0, 230, 118, 0.15)',
                                                    borderRadius: '4px',
                                                    color: 'var(--chart-positive)',
                                                    fontSize: '12px',
                                                    fontWeight: 600,
                                                }}>
                                                    {campaign.roas}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Platform Performance */}
                    <div className="card">
                        <div className="card-header">
                            <h2 className="card-title">Platform Performance</h2>
                        </div>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Platform</th>
                                    <th>Spend</th>
                                    <th>Revenue</th>
                                    <th>ROAS</th>
                                    <th>Conversions</th>
                                    <th>CTR</th>
                                </tr>
                            </thead>
                            <tbody>
                                {platformPerformance.map((platform, idx) => (
                                    <tr key={idx}>
                                        <td style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 500 }}>
                                            <span>{platform.icon}</span>
                                            {platform.platform}
                                        </td>
                                        <td>{platform.spend}</td>
                                        <td style={{ color: 'var(--chart-positive)' }}>{platform.revenue}</td>
                                        <td>
                                            <span style={{
                                                padding: '2px 8px',
                                                background: parseFloat(platform.roas) >= 4
                                                    ? 'rgba(0, 230, 118, 0.15)'
                                                    : 'rgba(255, 82, 82, 0.15)',
                                                borderRadius: '4px',
                                                color: parseFloat(platform.roas) >= 4
                                                    ? 'var(--chart-positive)'
                                                    : 'var(--chart-warning)',
                                                fontSize: '12px',
                                                fontWeight: 600,
                                            }}>
                                                {platform.roas}
                                            </span>
                                        </td>
                                        <td>{platform.conversions}</td>
                                        <td>{platform.ctr}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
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
