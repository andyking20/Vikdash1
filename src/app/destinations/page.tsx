'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { getPlatformIcon } from '@/components/PlatformIcons';

export default function DestinationsPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);

    const destinations = [
        {
            id: 'google-drive',
            name: 'Google Drive',
            description: 'Export and backup your assets directly to Google Drive',
            color: '#1FA463',
            status: 'connected',
            url: 'https://drive.google.com'
        },
        {
            id: 'email',
            name: 'Email',
            description: 'Schedule and send reports via email',
            color: '#EA4335',
            status: 'connected',
            url: 'https://mail.google.com'
        },
    ];

    const connectedDestinations = destinations.filter(d => d.status === 'connected');

    const handleConfigure = (url: string) => {
        window.open(url, '_blank');
    };

    return (
        <div className="app-container">
            <Sidebar />

            <main className="main-content">
                <TopBar>
                    <MarkoSearch />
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
                            gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
                            gap: '20px',
                        }}>
                            {connectedDestinations.map((dest) => (
                                <div key={dest.id} className="card" style={{ padding: '24px' }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '20px' }}>
                                        <div style={{
                                            width: '56px',
                                            height: '56px',
                                            background: `${dest.color}15`,
                                            borderRadius: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0,
                                            border: `1px solid ${dest.color}30`
                                        }}>
                                            {getPlatformIcon(dest.name, 32)}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                                <h3 style={{
                                                    fontSize: '18px',
                                                    fontWeight: 700,
                                                    color: 'var(--text-primary)',
                                                }}>
                                                    {dest.name}
                                                </h3>
                                                <span style={{
                                                    padding: '2px 10px',
                                                    background: 'rgba(0, 230, 118, 0.12)',
                                                    borderRadius: '12px',
                                                    fontSize: '11px',
                                                    fontWeight: 700,
                                                    color: '#00E676',
                                                    textTransform: 'uppercase',
                                                }}>
                                                    Connected
                                                </span>
                                            </div>
                                            <p style={{
                                                fontSize: '14px',
                                                color: 'var(--text-secondary)',
                                                marginBottom: '20px',
                                                lineHeight: '1.5'
                                            }}>
                                                {dest.description}
                                            </p>
                                            <button
                                                className="btn btn-secondary"
                                                style={{ padding: '8px 20px', fontSize: '13px', fontWeight: 600 }}
                                                onClick={() => handleConfigure(dest.url)}
                                            >
                                                Configure
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Available Destinations Section Removed as requested */}
                </div>
            </main>

            <MarkoModal
                isOpen={isMarkoModalOpen}
                onClose={() => setisMarkoModalOpen(false)}
            />
        </div>
    );
}
