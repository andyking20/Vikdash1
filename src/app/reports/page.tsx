'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function ReportsPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('regular');

    const tabs = [
        { id: 'regular', label: 'Regular reports', count: 0 },
        { id: 'automated', label: 'Automated reports', count: 1 },
        { id: 'templates', label: 'Team templates', count: 0 },
        { id: 'archived', label: 'Archived', count: 0 },
    ];

    const filters = [
        { id: 'space', label: 'Space' },
        { id: 'channel', label: 'Channel' },
        { id: 'source', label: 'Source' },
        { id: 'edited', label: 'Edited by' },
        { id: 'date', label: 'All data' },
        { id: 'view', label: 'List view' },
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
                    <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <h1 className="page-title">Reports</h1>
                            <p className="page-subtitle">A centralized, filterable list of all team reports, including report automations and templates.</p>
                        </div>
                        <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{
                                width: '20px',
                                height: '20px',
                                background: 'white',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--accent-primary)',
                                fontSize: '14px',
                                fontWeight: 'bold',
                            }}>
                                ✨
                            </span>
                            Create Report with IQ
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="tabs">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                className={`tab ${activeTab === tab.id ? 'active' : ''}`}
                                onClick={() => setActiveTab(tab.id)}
                            >
                                {tab.label}
                                <span className="tab-count">{tab.count}</span>
                            </button>
                        ))}
                    </div>

                    {/* Filters */}
                    <div className="filters-row">
                        {filters.map((filter) => (
                            <button key={filter.id} className="filter-btn">
                                {filter.label}
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                                    <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>
                        ))}
                        <div style={{ marginLeft: 'auto' }}>
                            <button className="filter-btn">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                    <path d="M4 6H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                    <path d="M4 12H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                    <path d="M4 18H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Empty State */}
                    <div className="card">
                        <div className="empty-state">
                            <div className="empty-state-icon">📊</div>
                            <h3 className="empty-state-title">No reports created yet</h3>
                            <p className="empty-state-text">All reports will appear here</p>
                            <button className="btn btn-secondary">
                                Start with Blank Report
                            </button>
                        </div>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            padding: '16px 20px',
                            borderTop: '1px solid var(--border-default)',
                            color: 'var(--text-muted)',
                            fontSize: '13px',
                        }}>
                            Showing 0 Regular reports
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
