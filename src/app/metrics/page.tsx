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
        { id: 'performance', name: 'Performance' },
        { id: 'conversion', name: 'Conversions' },
        { id: 'competitive', name: 'Competitive' },
        { id: 'video', name: 'Video' },
    ];

    const metrics = [
        { id: 'impressions', name: 'Impressions', description: 'How often your ad is shown', value: '4.2M', change: '+12%', changeType: 'positive', category: 'performance', icon: '👀' },
        { id: 'clicks', name: 'Clicks', description: 'When someone clicks your ad', value: '142.5K', change: '+8%', changeType: 'positive', category: 'performance', icon: '🖱️' },
        { id: 'cost', name: 'Cost (Spend)', description: 'The sum of your CPC and CPM costs', value: '$45,230', change: '+4%', changeType: 'neutral', category: 'performance', icon: '💰' },
        { id: 'ctr', name: 'CTR', description: 'Click-Through Rate: Clicks divided by impressions', value: '3.38%', change: '+0.4%', changeType: 'positive', category: 'performance', icon: '👆' },
        { id: 'cpc', name: 'Avg. CPC', description: 'Average amount paid for each click', value: '$0.32', change: '-5%', changeType: 'positive', category: 'performance', icon: '💲' },
        { id: 'cpm', name: 'Avg. CPM', description: 'Average cost for 1,000 impressions', value: '$10.70', change: '+3%', changeType: 'negative', category: 'performance', icon: '💸' },

        { id: 'conversions', name: 'Conversions', description: 'Actions people take after interacting with an ad', value: '8,430', change: '+18%', changeType: 'positive', category: 'conversion', icon: '✅' },
        { id: 'conv-rate', name: 'Conversion Rate', description: 'Conversions divided by total interactions', value: '5.9%', change: '+1.2%', changeType: 'positive', category: 'conversion', icon: '📈' },
        { id: 'cost-per-conv', name: 'Cost / Conv. (CPA)', description: 'Total cost divided by conversions', value: '$5.36', change: '-12%', changeType: 'positive', category: 'conversion', icon: '🎯' },
        { id: 'conv-value', name: 'Conversion Value', description: 'The total value of all your conversions', value: '$315,600', change: '+24%', changeType: 'positive', category: 'conversion', icon: '💎' },
        { id: 'roas', name: 'Conv. Value / Cost (ROAS)', description: 'Return on ad spend', value: '6.97', change: '+12%', changeType: 'positive', category: 'conversion', icon: '🏆' },

        { id: 'search-is', name: 'Search Imp. Share', description: 'Impressions received divided by eligible impressions', value: '68%', change: '+4%', changeType: 'positive', category: 'competitive', icon: '🥇' },
        { id: 'search-lost-budget', name: 'Search Lost IS (Budget)', description: 'Time ads weren\'t shown due to insufficient budget', value: '15%', change: '-2%', changeType: 'positive', category: 'competitive', icon: '⚠️' },
        { id: 'search-lost-rank', name: 'Search Lost IS (Rank)', description: 'Time ads weren\'t shown due to poor ad rank', value: '17%', change: '-3%', changeType: 'positive', category: 'competitive', icon: '📉' },

        { id: 'video-views', name: 'Video Views', description: 'Number of times your video ad was viewed', value: '250.3K', change: '+15%', changeType: 'positive', category: 'video', icon: '▶️' },
        { id: 'video-view-rate', name: 'Video View Rate', description: 'Views divided by impressions', value: '22%', change: '+1.5%', changeType: 'positive', category: 'video', icon: '📺' },
        { id: 'video-avg-cpv', name: 'Avg. CPV', description: 'Average cost per video view', value: '$0.04', change: '-0.01%', changeType: 'positive', category: 'video', icon: '🪙' },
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
