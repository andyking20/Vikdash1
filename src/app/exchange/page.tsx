'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function ExchangePage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);

    const syncStatus = [
        {
            source: 'Google Ads',
            icon: '🔵',
            status: 'healthy',
            lastSync: '2 minutes ago',
            nextSync: '28 minutes',
            dataPoints: '245,678',
            errors: 0,
        },
        {
            source: 'Meta Ads',
            icon: '📘',
            status: 'healthy',
            lastSync: '5 minutes ago',
            nextSync: '25 minutes',
            dataPoints: '189,456',
            errors: 0,
        },
        {
            source: 'TikTok Ads',
            icon: '🎵',
            status: 'healthy',
            lastSync: '8 minutes ago',
            nextSync: '22 minutes',
            dataPoints: '87,234',
            errors: 0,
        },
        {
            source: 'Google Analytics 4',
            icon: '📊',
            status: 'syncing',
            lastSync: '12 minutes ago',
            nextSync: 'In progress...',
            dataPoints: '1,234,567',
            errors: 0,
        },
        {
            source: 'Shopify',
            icon: '🛍️',
            status: 'healthy',
            lastSync: '1 minute ago',
            nextSync: '29 minutes',
            dataPoints: '45,678',
            errors: 0,
        },
        {
            source: 'Stripe',
            icon: '💳',
            status: 'warning',
            lastSync: '45 minutes ago',
            nextSync: '15 minutes',
            dataPoints: '23,456',
            errors: 2,
        },
        {
            source: 'Instagram',
            icon: '📸',
            status: 'healthy',
            lastSync: '3 minutes ago',
            nextSync: '27 minutes',
            dataPoints: '56,789',
            errors: 0,
        },
        {
            source: 'YouTube',
            icon: '▶️',
            status: 'healthy',
            lastSync: '7 minutes ago',
            nextSync: '23 minutes',
            dataPoints: '34,567',
            errors: 0,
        },
    ];

    const errorLogs = [
        {
            timestamp: '2026-02-04 15:23:45',
            source: 'Stripe',
            type: 'Rate Limit',
            message: 'API rate limit exceeded. Retrying in 60 seconds.',
            severity: 'warning',
        },
        {
            timestamp: '2026-02-04 15:20:12',
            source: 'Stripe',
            type: 'Auth Error',
            message: 'Token refresh required. Please re-authenticate.',
            severity: 'error',
        },
        {
            timestamp: '2026-02-04 14:45:00',
            source: 'Meta Ads',
            type: 'Timeout',
            message: 'Request timeout after 30s. Auto-retried successfully.',
            severity: 'info',
        },
    ];

    const apiTokens = [
        { source: 'Google Ads', expiresIn: '89 days', status: 'valid' },
        { source: 'Meta Ads', expiresIn: '45 days', status: 'valid' },
        { source: 'TikTok Ads', expiresIn: '12 days', status: 'expiring' },
        { source: 'Stripe', expiresIn: 'Expired', status: 'expired' },
        { source: 'Shopify', expiresIn: '120 days', status: 'valid' },
    ];

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'healthy': return 'var(--chart-positive)';
            case 'syncing': return 'var(--chart-neutral)';
            case 'warning': return '#FCAF45';
            case 'error': return 'var(--chart-warning)';
            default: return 'var(--text-muted)';
        }
    };

    const getStatusBg = (status: string) => {
        switch (status) {
            case 'healthy': return 'rgba(0, 230, 118, 0.15)';
            case 'syncing': return 'rgba(64, 196, 255, 0.15)';
            case 'warning': return 'rgba(252, 175, 69, 0.15)';
            case 'error': return 'rgba(255, 82, 82, 0.15)';
            default: return 'var(--bg-elevated)';
        }
    };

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
                            <h1 className="page-title">Data Exchange</h1>
                            <p className="page-subtitle">
                                Monitor data sync status, API health, and manage token refreshes.
                            </p>
                        </div>
                        <button className="btn btn-primary">
                            🔄 Sync All Sources
                        </button>
                    </div>

                    {/* Quick Stats */}
                    <div className="stats-grid" style={{ marginBottom: '24px' }}>
                        <div className="stat-card">
                            <div className="stat-label">Total Data Points</div>
                            <div className="stat-value">1.92M</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-label">Sources Connected</div>
                            <div className="stat-value" style={{ color: 'var(--chart-positive)' }}>8</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-label">Last Full Sync</div>
                            <div className="stat-value" style={{ fontSize: '20px' }}>12 min ago</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-label">Sync Errors (24h)</div>
                            <div className="stat-value" style={{ color: 'var(--chart-warning)' }}>2</div>
                        </div>
                    </div>

                    {/* Sync Status Table */}
                    <div className="card" style={{ marginBottom: '24px' }}>
                        <div className="card-header">
                            <h2 className="card-title">Data Sync Status</h2>
                        </div>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Source</th>
                                    <th>Status</th>
                                    <th>Last Sync</th>
                                    <th>Next Sync</th>
                                    <th>Data Points</th>
                                    <th>Errors</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {syncStatus.map((source, idx) => (
                                    <tr key={idx}>
                                        <td style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 500 }}>
                                            <span>{source.icon}</span>
                                            {source.source}
                                        </td>
                                        <td>
                                            <span style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                padding: '4px 10px',
                                                background: getStatusBg(source.status),
                                                borderRadius: '20px',
                                                fontSize: '12px',
                                                fontWeight: 500,
                                                color: getStatusColor(source.status),
                                                textTransform: 'capitalize',
                                            }}>
                                                <span style={{
                                                    width: '6px',
                                                    height: '6px',
                                                    borderRadius: '50%',
                                                    background: getStatusColor(source.status),
                                                    animation: source.status === 'syncing' ? 'pulse 1.5s infinite' : 'none',
                                                }}></span>
                                                {source.status}
                                            </span>
                                        </td>
                                        <td>{source.lastSync}</td>
                                        <td>{source.nextSync}</td>
                                        <td>{source.dataPoints}</td>
                                        <td>
                                            <span style={{
                                                color: source.errors > 0 ? 'var(--chart-warning)' : 'var(--chart-positive)'
                                            }}>
                                                {source.errors}
                                            </span>
                                        </td>
                                        <td>
                                            <button className="btn btn-secondary" style={{ padding: '4px 12px', fontSize: '11px' }}>
                                                Sync Now
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="dashboard-grid">
                        {/* API Token Health */}
                        <div className="card">
                            <div className="card-header">
                                <h2 className="card-title">API Token Health</h2>
                            </div>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Source</th>
                                        <th>Expires In</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {apiTokens.map((token, idx) => (
                                        <tr key={idx}>
                                            <td style={{ fontWeight: 500 }}>{token.source}</td>
                                            <td>{token.expiresIn}</td>
                                            <td>
                                                <span style={{
                                                    padding: '3px 10px',
                                                    borderRadius: '20px',
                                                    fontSize: '11px',
                                                    fontWeight: 600,
                                                    textTransform: 'uppercase',
                                                    background: token.status === 'valid'
                                                        ? 'rgba(0, 230, 118, 0.15)'
                                                        : token.status === 'expiring'
                                                            ? 'rgba(252, 175, 69, 0.15)'
                                                            : 'rgba(255, 82, 82, 0.15)',
                                                    color: token.status === 'valid'
                                                        ? 'var(--chart-positive)'
                                                        : token.status === 'expiring'
                                                            ? '#FCAF45'
                                                            : 'var(--chart-warning)',
                                                }}>
                                                    {token.status}
                                                </span>
                                            </td>
                                            <td>
                                                {token.status !== 'valid' && (
                                                    <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '11px' }}>
                                                        Refresh
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Error Logs */}
                        <div className="card">
                            <div className="card-header">
                                <h2 className="card-title">Recent Error Logs</h2>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {errorLogs.map((log, idx) => (
                                    <div
                                        key={idx}
                                        style={{
                                            padding: '12px 16px',
                                            background: 'var(--bg-elevated)',
                                            borderRadius: '8px',
                                            borderLeft: `3px solid ${log.severity === 'error'
                                                    ? 'var(--chart-warning)'
                                                    : log.severity === 'warning'
                                                        ? '#FCAF45'
                                                        : 'var(--chart-neutral)'
                                                }`,
                                        }}
                                    >
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            marginBottom: '6px',
                                        }}>
                                            <span style={{
                                                fontSize: '12px',
                                                fontWeight: 600,
                                                color: 'var(--text-primary)',
                                            }}>
                                                {log.source} — {log.type}
                                            </span>
                                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                                {log.timestamp}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
                                            {log.message}
                                        </p>
                                    </div>
                                ))}
                            </div>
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
