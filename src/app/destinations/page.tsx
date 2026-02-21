'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function DestinationsPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);

    const destinations = [
        {
            id: 'google-sheets',
            name: 'Google Sheets',
            description: 'Export data to Google Sheets automatically',
            icon: '📊',
            color: '#34A853',
            status: 'connected',
        },
        {
            id: 'bigquery',
            name: 'BigQuery',
            description: 'Send data to Google BigQuery data warehouse',
            icon: '🗄️',
            color: '#4285F4',
            status: 'connected',
        },
        {
            id: 'looker',
            name: 'Looker Studio',
            description: 'Connect to Looker Studio for advanced visualization',
            icon: '📈',
            color: '#4285F4',
            status: 'available',
        },
        {
            id: 'slack',
            name: 'Slack',
            description: 'Send automated reports to Slack channels',
            icon: '💬',
            color: '#4A154B',
            status: 'available',
        },
        {
            id: 'email',
            name: 'Email',
            description: 'Schedule and send reports via email',
            icon: '📧',
            color: '#EA4335',
            status: 'connected',
        },
        {
            id: 'webhook',
            name: 'Webhook',
            description: 'Send data to custom webhooks and APIs',
            icon: '🔗',
            color: '#6E6E6E',
            status: 'available',
        },
    ];

    const connectedDestinations = destinations.filter(d => d.status === 'connected');
    const availableDestinations = destinations.filter(d => d.status === 'available');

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
                        <h1 className="page-title">Destinations</h1>
                        <p className="page-subtitle">
                            Configure where your data and reports are exported.
                        </p>
                    </div>

                    {/* Connected Destinations */}
                    <div style={{ marginBottom: '32px' }}>
                        <h2 style={{
                            fontSize: '16px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            marginBottom: '16px',
                        }}>
                            Connected Destinations ({connectedDestinations.length})
                        </h2>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                            gap: '16px',
                        }}>
                            {connectedDestinations.map((dest) => (
                                <div key={dest.id} className="card">
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                                        <div style={{
                                            width: '48px',
                                            height: '48px',
                                            background: `${dest.color}20`,
                                            borderRadius: '12px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '24px',
                                            flexShrink: 0,
                                        }}>
                                            {dest.icon}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                                                <h3 style={{
                                                    fontSize: '16px',
                                                    fontWeight: 600,
                                                    color: 'var(--text-primary)',
                                                }}>
                                                    {dest.name}
                                                </h3>
                                                <span style={{
                                                    padding: '2px 8px',
                                                    background: 'rgba(0, 230, 118, 0.15)',
                                                    borderRadius: '10px',
                                                    fontSize: '10px',
                                                    fontWeight: 600,
                                                    color: 'var(--chart-positive)',
                                                    textTransform: 'uppercase',
                                                }}>
                                                    Connected
                                                </span>
                                            </div>
                                            <p style={{
                                                fontSize: '13px',
                                                color: 'var(--text-secondary)',
                                                marginBottom: '12px',
                                            }}>
                                                {dest.description}
                                            </p>
                                            <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                                                Configure
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Available Destinations */}
                    <div>
                        <h2 style={{
                            fontSize: '16px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            marginBottom: '16px',
                        }}>
                            Available Destinations
                        </h2>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                            gap: '16px',
                        }}>
                            {availableDestinations.map((dest) => (
                                <div key={dest.id} className="card" style={{ opacity: 0.8 }}>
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
                                            {dest.icon}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <h3 style={{
                                                fontSize: '16px',
                                                fontWeight: 600,
                                                color: 'var(--text-primary)',
                                                marginBottom: '6px',
                                            }}>
                                                {dest.name}
                                            </h3>
                                            <p style={{
                                                fontSize: '13px',
                                                color: 'var(--text-secondary)',
                                                marginBottom: '12px',
                                            }}>
                                                {dest.description}
                                            </p>
                                            <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                                                + Connect
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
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
