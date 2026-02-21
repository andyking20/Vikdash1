'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function AggregationsPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);

    const aggregations = [
        {
            id: 'daily',
            name: 'Daily',
            description: 'Aggregate data by day',
            icon: '📅',
            sample: [
                { date: 'Feb 4', spend: '$1,234', revenue: '$5,678', roas: '4.6x' },
                { date: 'Feb 3', spend: '$1,456', revenue: '$6,234', roas: '4.3x' },
                { date: 'Feb 2', spend: '$1,123', revenue: '$4,890', roas: '4.4x' },
            ],
        },
        {
            id: 'weekly',
            name: 'Weekly',
            description: 'Aggregate data by week',
            icon: '📆',
            sample: [
                { date: 'Week 5', spend: '$8,450', revenue: '$36,780', roas: '4.4x' },
                { date: 'Week 4', spend: '$9,120', revenue: '$41,234', roas: '4.5x' },
                { date: 'Week 3', spend: '$7,890', revenue: '$32,450', roas: '4.1x' },
            ],
        },
        {
            id: 'monthly',
            name: 'Monthly',
            description: 'Aggregate data by month',
            icon: '🗓️',
            sample: [
                { date: 'January', spend: '$45,230', revenue: '$187,650', roas: '4.2x' },
                { date: 'December', spend: '$52,340', revenue: '$234,560', roas: '4.5x' },
                { date: 'November', spend: '$38,900', revenue: '$156,780', roas: '4.0x' },
            ],
        },
    ];

    const breakdowns = [
        {
            id: 'paid-organic',
            name: 'Paid vs Organic',
            description: 'Compare paid advertising performance against organic traffic',
            icon: '⚖️',
            data: [
                { type: 'Paid', revenue: '$142,350', conversions: '3,456', percentage: '76%' },
                { type: 'Organic', revenue: '$45,300', conversions: '1,436', percentage: '24%' },
            ],
        },
        {
            id: 'platform',
            name: 'Platform-wise Breakdown',
            description: 'Performance breakdown by advertising platform',
            icon: '📊',
            data: [
                { platform: 'Google Ads', spend: '$18,450', revenue: '$78,900', roas: '4.3x' },
                { platform: 'Meta Ads', spend: '$15,230', revenue: '$62,340', roas: '4.1x' },
                { platform: 'TikTok Ads', spend: '$8,120', revenue: '$36,890', roas: '4.5x' },
                { platform: 'YouTube', spend: '$3,430', revenue: '$9,520', roas: '2.8x' },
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

                <div className="page-content">
                    {/* Page Header */}
                    <div className="page-header">
                        <h1 className="page-title">Rollups</h1>
                        <p className="page-subtitle">
                            Configure how your data is grouped and summarized over time periods.
                        </p>
                    </div>

                    {/* Time-based Aggregations */}
                    <h2 style={{
                        fontSize: '16px',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        marginBottom: '16px',
                    }}>
                        Time-based Aggregations
                    </h2>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '16px',
                        marginBottom: '32px',
                    }}>
                        {aggregations.map((agg) => (
                            <div key={agg.id} className="card">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                                    <div style={{
                                        width: '44px',
                                        height: '44px',
                                        background: 'var(--bg-elevated)',
                                        borderRadius: '10px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '22px',
                                    }}>
                                        {agg.icon}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                            {agg.name}
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                            {agg.description}
                                        </div>
                                    </div>
                                </div>

                                <table className="data-table" style={{ fontSize: '13px' }}>
                                    <thead>
                                        <tr>
                                            <th>Period</th>
                                            <th>Spend</th>
                                            <th>Revenue</th>
                                            <th>ROAS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {agg.sample.map((row, idx) => (
                                            <tr key={idx}>
                                                <td>{row.date}</td>
                                                <td>{row.spend}</td>
                                                <td style={{ color: 'var(--chart-positive)' }}>{row.revenue}</td>
                                                <td>{row.roas}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ))}
                    </div>

                    {/* Breakdown Aggregations */}
                    <h2 style={{
                        fontSize: '16px',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        marginBottom: '16px',
                    }}>
                        Breakdown Aggregations
                    </h2>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                        {/* Paid vs Organic */}
                        <div className="card">
                            <div className="card-header">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <span style={{ fontSize: '20px' }}>⚖️</span>
                                    <div>
                                        <h3 className="card-title">Paid vs Organic</h3>
                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                            Compare paid advertising against organic traffic
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '16px', marginBottom: '20px' }}>
                                {breakdowns[0].data.map((item: any, idx: number) => (
                                    <div
                                        key={idx}
                                        style={{
                                            flex: 1,
                                            padding: '16px',
                                            background: 'var(--bg-elevated)',
                                            borderRadius: '8px',
                                            textAlign: 'center',
                                        }}
                                    >
                                        <div style={{
                                            fontSize: '12px',
                                            color: 'var(--text-muted)',
                                            marginBottom: '8px',
                                            textTransform: 'uppercase',
                                        }}>
                                            {item.type}
                                        </div>
                                        <div style={{
                                            fontSize: '24px',
                                            fontWeight: 700,
                                            color: 'var(--text-primary)',
                                            marginBottom: '4px',
                                        }}>
                                            {item.revenue}
                                        </div>
                                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                            {item.conversions} conversions
                                        </div>
                                        <div style={{
                                            marginTop: '8px',
                                            padding: '4px 12px',
                                            background: idx === 0 ? 'rgba(255, 0, 0, 0.1)' : 'rgba(0, 230, 118, 0.1)',
                                            borderRadius: '20px',
                                            fontSize: '12px',
                                            fontWeight: 600,
                                            color: idx === 0 ? 'var(--accent-primary)' : 'var(--chart-positive)',
                                            display: 'inline-block',
                                        }}>
                                            {item.percentage}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Platform Breakdown */}
                        <div className="card">
                            <div className="card-header">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <span style={{ fontSize: '20px' }}>📊</span>
                                    <div>
                                        <h3 className="card-title">Platform-wise Breakdown</h3>
                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                            Performance by advertising platform
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Platform</th>
                                        <th>Spend</th>
                                        <th>Revenue</th>
                                        <th>ROAS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {breakdowns[1].data.map((row: any, idx: number) => (
                                        <tr key={idx}>
                                            <td style={{ fontWeight: 500 }}>{row.platform}</td>
                                            <td>{row.spend}</td>
                                            <td style={{ color: 'var(--chart-positive)' }}>{row.revenue}</td>
                                            <td>
                                                <span style={{
                                                    padding: '2px 8px',
                                                    background: parseFloat(row.roas) >= 4
                                                        ? 'rgba(0, 230, 118, 0.15)'
                                                        : 'rgba(255, 82, 82, 0.15)',
                                                    borderRadius: '4px',
                                                    color: parseFloat(row.roas) >= 4
                                                        ? 'var(--chart-positive)'
                                                        : 'var(--chart-warning)',
                                                    fontSize: '12px',
                                                    fontWeight: 600,
                                                }}>
                                                    {row.roas}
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
