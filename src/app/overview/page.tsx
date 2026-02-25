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
        { label: 'Total Spend', value: '$24,500', change: '+5%', positive: false },
        { label: 'Impressions', value: '1.2M', change: '+12%', positive: true },
        { label: 'Clicks', value: '45,200', change: '+8%', positive: true },
        { label: 'Conversions', value: '1,240', change: '+15%', positive: true },
        { label: 'Conv. Value', value: '$84,300', change: '+22%', positive: true },
        { label: 'ROAS', value: '3.44x', change: '+11%', positive: true },
    ];

    const topCampaigns = [
        { name: 'PMax - Catch All', type: 'Performance Max', spend: '$8,200', revenue: '$34,440', roas: '4.2x' },
        { name: 'Search - Brand Terms', type: 'Search', spend: '$3,100', revenue: '$26,350', roas: '8.5x' },
        { name: 'Shopping - Top Sellers', type: 'Shopping', spend: '$5,400', revenue: '$20,520', roas: '3.8x' },
        { name: 'Video - Awareness Q3', type: 'Video', spend: '$4,800', revenue: '$6,720', roas: '1.4x' },
        { name: 'Display - Retargeting', type: 'Display', spend: '$3,000', revenue: '$8,700', roas: '2.9x' },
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
                                        <th>Type</th>
                                        <th>Spend</th>
                                        <th>Revenue</th>
                                        <th>ROAS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {topCampaigns.map((campaign, idx) => (
                                        <tr key={idx}>
                                            <td style={{ fontWeight: 500 }}>{campaign.name}</td>
                                            <td>
                                                <span style={{
                                                    padding: '2px 8px',
                                                    background: 'var(--bg-elevated)',
                                                    borderRadius: '4px',
                                                    color: 'var(--text-secondary)',
                                                    fontSize: '12px',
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


                </div>
            </main>

            <MarkoModal
                isOpen={isMarkoModalOpen}
                onClose={() => setisMarkoModalOpen(false)}
            />
        </div>
    );
}
