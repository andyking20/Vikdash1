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
            description: 'The highest level of your Google Ads account hierarchy. Organizes your ad groups.',
            icon: '📢',
            sources: ['Google Ads API'],
        },
        {
            id: 'ad-group',
            name: 'Ad Group',
            description: 'Organizes your individual ads and keywords. Contains one or more ads.',
            icon: '📁',
            sources: ['Google Ads API'],
        },
        {
            id: 'ad',
            name: 'Ad',
            description: 'The specific creative (text, image, or video) shown to users.',
            icon: '🖼️',
            sources: ['Google Ads API'],
        },
        {
            id: 'keyword',
            name: 'Keyword',
            description: 'Words or phrases used to match your ads with the terms people are searching for.',
            icon: '🔑',
            sources: ['Google Ads API'],
        },
        {
            id: 'search-term',
            name: 'Search Term',
            description: 'The exact word or set of words a person entered when searching on Google.',
            icon: '🔍',
            sources: ['Google Ads API'],
        },
        {
            id: 'audience',
            name: 'Audience Segment',
            description: 'Groups of users based on specific interests, intents, or demographic information.',
            icon: '👥',
            sources: ['Google Ads API'],
        },
        {
            id: 'geography',
            name: 'Geography',
            description: 'The physical country, state, city, or zip code where the ad was served.',
            icon: '🌍',
            sources: ['Google Ads API'],
        },
        {
            id: 'device',
            name: 'Device Type',
            description: 'The type of device the user was on (Mobile, Desktop, Tablet, or TV).',
            icon: '💻',
            sources: ['Google Ads API'],
        },
        {
            id: 'network',
            name: 'Ad Network',
            description: 'Where the ad appeared (Google Search, Search Partners, Display Network, YouTube).',
            icon: '🌐',
            sources: ['Google Ads API'],
        },
        {
            id: 'day',
            name: 'Day / Date',
            description: 'Break down performance by specific dates or days of the week.',
            icon: '📅',
            sources: ['Google Ads API'],
        },
        {
            id: 'asset',
            name: 'Creative Asset',
            description: 'Specific headlines, descriptions, or images from Responsive or Performance Max ads.',
            icon: '🧩',
            sources: ['Google Ads API'],
        }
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
