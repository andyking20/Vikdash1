'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function DimensionsPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const dimensions = [
        {
            id: 'campaign',
            name: 'Campaign',
            description: 'Group data by marketing campaign',
            icon: '📢',
            sources: ['Meta Ads', 'Google Ads', 'TikTok Ads'],
        },
        {
            id: 'ad-set',
            name: 'Ad Set',
            description: 'Group data by ad set or ad group',
            icon: '📁',
            sources: ['Meta Ads', 'Google Ads'],
        },
        {
            id: 'ad',
            name: 'Ad',
            description: 'Group data by individual ad creative',
            icon: '🖼️',
            sources: ['Meta Ads', 'Google Ads', 'TikTok Ads'],
        },
        {
            id: 'platform',
            name: 'Platform',
            description: 'Group data by advertising platform',
            icon: '📱',
            sources: ['All Sources'],
        },
        {
            id: 'geography',
            name: 'Geography',
            description: 'Group data by country, region, or city',
            icon: '🌍',
            sources: ['Google Ads', 'Meta Ads', 'GA4'],
        },
        {
            id: 'device',
            name: 'Device',
            description: 'Group data by device type (mobile, desktop, tablet)',
            icon: '💻',
            sources: ['All Sources'],
        },
        {
            id: 'audience',
            name: 'Audience',
            description: 'Group data by audience segment',
            icon: '👥',
            sources: ['Meta Ads', 'Google Ads'],
        },
        {
            id: 'age',
            name: 'Age',
            description: 'Group data by age demographics',
            icon: '📊',
            sources: ['Meta Ads', 'YouTube'],
        },
        {
            id: 'gender',
            name: 'Gender',
            description: 'Group data by gender demographics',
            icon: '⚧',
            sources: ['Meta Ads', 'YouTube'],
        },
        {
            id: 'placement',
            name: 'Placement',
            description: 'Group data by ad placement location',
            icon: '📍',
            sources: ['Meta Ads', 'Google Ads'],
        },
        {
            id: 'keyword',
            name: 'Keyword',
            description: 'Group data by search keyword',
            icon: '🔑',
            sources: ['Google Ads', 'Google Search Console'],
        },
        {
            id: 'landing-page',
            name: 'Landing Page',
            description: 'Group data by destination URL',
            icon: '🔗',
            sources: ['GA4', 'Google Ads'],
        },
    ];

    const filteredDimensions = dimensions.filter(d =>
        d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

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
                        <h1 className="page-title">Dimensions</h1>
                        <p className="page-subtitle">
                            Dimensions are attributes used to segment, filter, and organize your marketing data.
                        </p>
                    </div>

                    {/* Search */}
                    <div style={{ marginBottom: '24px' }}>
                        <input
                            type="text"
                            className="source-search"
                            placeholder="Search dimensions..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            style={{ maxWidth: '400px' }}
                        />
                    </div>

                    {/* Dimensions Grid */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                        gap: '16px',
                    }}>
                        {filteredDimensions.map((dimension) => (
                            <div key={dimension.id} className="card" style={{ cursor: 'pointer' }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                                    <div style={{
                                        width: '48px',
                                        height: '48px',
                                        background: 'var(--bg-elevated)',
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '24px',
                                        flexShrink: 0,
                                    }}>
                                        {dimension.icon}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h3 style={{
                                            fontSize: '16px',
                                            fontWeight: 600,
                                            color: 'var(--text-primary)',
                                            marginBottom: '6px',
                                        }}>
                                            {dimension.name}
                                        </h3>
                                        <p style={{
                                            fontSize: '13px',
                                            color: 'var(--text-secondary)',
                                            marginBottom: '12px',
                                            lineHeight: 1.5,
                                        }}>
                                            {dimension.description}
                                        </p>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                            {dimension.sources.map((source) => (
                                                <span
                                                    key={source}
                                                    style={{
                                                        padding: '4px 8px',
                                                        background: 'var(--bg-elevated)',
                                                        borderRadius: '4px',
                                                        fontSize: '11px',
                                                        color: 'var(--text-muted)',
                                                    }}
                                                >
                                                    {source}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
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
