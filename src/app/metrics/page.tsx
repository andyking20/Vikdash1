'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function MetricsPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [activeCategory, setActiveCategory] = useState('all');

    const categories = [
        { id: 'all', name: 'All Metrics' },
        { id: 'spend', name: 'Spend' },
        { id: 'revenue', name: 'Revenue' },
        { id: 'performance', name: 'Performance' },
        { id: 'engagement', name: 'Engagement' },
        { id: 'conversion', name: 'Conversion' },
    ];

    const metrics = [
        {
            id: 'spend',
            name: 'Spend',
            description: 'Total advertising spend',
            value: '$45,230',
            change: '+12%',
            changeType: 'neutral',
            category: 'spend',
            icon: '💰',
        },
        {
            id: 'revenue',
            name: 'Revenue',
            description: 'Total revenue generated',
            value: '$187,650',
            change: '+23%',
            changeType: 'positive',
            category: 'revenue',
            icon: '💵',
        },
        {
            id: 'profit',
            name: 'Profit',
            description: 'Revenue minus spend',
            value: '$142,420',
            change: '+28%',
            changeType: 'positive',
            category: 'revenue',
            icon: '📈',
        },
        {
            id: 'roas',
            name: 'ROAS',
            description: 'Return on Ad Spend',
            value: '4.15x',
            change: '+8%',
            changeType: 'positive',
            category: 'performance',
            icon: '🎯',
        },
        {
            id: 'poas',
            name: 'POAS',
            description: 'Profit on Ad Spend',
            value: '3.15x',
            change: '+15%',
            changeType: 'positive',
            category: 'performance',
            icon: '💹',
        },
        {
            id: 'cac',
            name: 'CAC',
            description: 'Customer Acquisition Cost',
            value: '$24.50',
            change: '-5%',
            changeType: 'positive',
            category: 'spend',
            icon: '👤',
        },
        {
            id: 'ctr',
            name: 'CTR',
            description: 'Click-Through Rate',
            value: '3.2%',
            change: '+0.4%',
            changeType: 'positive',
            category: 'engagement',
            icon: '👆',
        },
        {
            id: 'cpc',
            name: 'CPC',
            description: 'Cost Per Click',
            value: '$1.24',
            change: '-8%',
            changeType: 'positive',
            category: 'spend',
            icon: '💲',
        },
        {
            id: 'cpm',
            name: 'CPM',
            description: 'Cost Per Thousand Impressions',
            value: '$8.50',
            change: '+3%',
            changeType: 'neutral',
            category: 'spend',
            icon: '👁️',
        },
        {
            id: 'impressions',
            name: 'Impressions',
            description: 'Total ad impressions',
            value: '5.3M',
            change: '+45%',
            changeType: 'positive',
            category: 'engagement',
            icon: '📊',
        },
        {
            id: 'clicks',
            name: 'Clicks',
            description: 'Total ad clicks',
            value: '169.6K',
            change: '+52%',
            changeType: 'positive',
            category: 'engagement',
            icon: '🖱️',
        },
        {
            id: 'conversions',
            name: 'Conversions',
            description: 'Total conversions',
            value: '4,892',
            change: '+18%',
            changeType: 'positive',
            category: 'conversion',
            icon: '✅',
        },
        {
            id: 'conversion-rate',
            name: 'Conversion Rate',
            description: 'Percentage of clicks that convert',
            value: '2.88%',
            change: '-0.2%',
            changeType: 'negative',
            category: 'conversion',
            icon: '📉',
        },
        {
            id: 'aov',
            name: 'AOV',
            description: 'Average Order Value',
            value: '$38.35',
            change: '+4%',
            changeType: 'positive',
            category: 'revenue',
            icon: '🛒',
        },
        {
            id: 'ltv',
            name: 'LTV',
            description: 'Customer Lifetime Value',
            value: '$245',
            change: '+12%',
            changeType: 'positive',
            category: 'revenue',
            icon: '💎',
        },
        {
            id: 'engagement-rate',
            name: 'Engagement Rate',
            description: 'Overall engagement percentage',
            value: '5.8%',
            change: '+1.2%',
            changeType: 'positive',
            category: 'engagement',
            icon: '❤️',
        },
    ];

    const filteredMetrics = activeCategory === 'all'
        ? metrics
        : metrics.filter(m => m.category === activeCategory);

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
                        <h1 className="page-title">Metrics</h1>
                        <p className="page-subtitle">
                            Track your key performance indicators across all marketing channels.
                        </p>
                    </div>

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
        </div>
    );
}
