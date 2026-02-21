'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function SpacesPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newSpaceName, setNewSpaceName] = useState('');
    const [newSpaceDesc, setNewSpaceDesc] = useState('');
    const [newSpaceIcon, setNewSpaceIcon] = useState('🎯');
    const [newSpaceColor, setNewSpaceColor] = useState('#FF0000');

    const [spaces, setSpaces] = useState([
        {
            id: 'marketing',
            name: 'Marketing Team',
            description: 'Central hub for all marketing campaigns and reports',
            members: 4,
            reports: 12,
            icon: '🎯',
            color: '#FF0000',
        },
        {
            id: 'sales',
            name: 'Sales Dashboard',
            description: 'Revenue tracking and conversion analytics',
            members: 3,
            reports: 8,
            icon: '💰',
            color: '#00E676',
        },
        {
            id: 'social',
            name: 'Social Media',
            description: 'Instagram, TikTok, and YouTube performance',
            members: 2,
            reports: 6,
            icon: '📱',
            color: '#833AB4',
        },
    ]);

    const iconOptions = ['🎯', '💰', '📱', '🚀', '💡', '📊', '🎨', '⚡', '🔥', '🌟'];
    const colorOptions = ['#FF0000', '#00E676', '#833AB4', '#FF6B35', '#1E88E5', '#FFD600', '#00BCD4', '#E91E63'];

    const handleCreateSpace = () => {
        if (!newSpaceName.trim()) return;
        const newSpace = {
            id: `space-${Date.now()}`,
            name: newSpaceName,
            description: newSpaceDesc || 'A new collaborative workspace',
            members: 1,
            reports: 0,
            icon: newSpaceIcon,
            color: newSpaceColor,
        };
        setSpaces([...spaces, newSpace]);
        setNewSpaceName('');
        setNewSpaceDesc('');
        setNewSpaceIcon('🎯');
        setNewSpaceColor('#FF0000');
        setIsCreateModalOpen(false);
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
                            <h1 className="page-title">Spaces</h1>
                            <p className="page-subtitle">
                                Organize your reports and dashboards into collaborative workspaces.
                            </p>
                        </div>
                        <button className="btn btn-primary" onClick={() => setIsCreateModalOpen(true)}>
                            + Create Space
                        </button>
                    </div>

                    {/* Spaces Grid */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
                        gap: '20px',
                    }}>
                        {spaces.map((space) => (
                            <div key={space.id} className="card" style={{ cursor: 'pointer' }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                                    <div style={{
                                        width: '56px',
                                        height: '56px',
                                        background: `${space.color}20`,
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '28px',
                                        flexShrink: 0,
                                    }}>
                                        {space.icon}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h3 style={{
                                            fontSize: '18px',
                                            fontWeight: 600,
                                            color: 'var(--text-primary)',
                                            marginBottom: '6px',
                                        }}>
                                            {space.name}
                                        </h3>
                                        <p style={{
                                            fontSize: '13px',
                                            color: 'var(--text-secondary)',
                                            marginBottom: '16px',
                                            lineHeight: 1.5,
                                        }}>
                                            {space.description}
                                        </p>
                                        <div style={{ display: 'flex', gap: '16px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span style={{ fontSize: '14px' }}>👥</span>
                                                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                                                    {space.members} members
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span style={{ fontSize: '14px' }}>📊</span>
                                                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                                                    {space.reports} reports
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Create New Space Card */}
                        <div
                            className="card"
                            style={{
                                cursor: 'pointer',
                                border: '2px dashed var(--border-default)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minHeight: '180px',
                            }}
                            onClick={() => setIsCreateModalOpen(true)}
                        >
                            <div style={{ textAlign: 'center' }}>
                                <div style={{
                                    width: '56px',
                                    height: '56px',
                                    background: 'var(--bg-elevated)',
                                    borderRadius: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '24px',
                                    margin: '0 auto 12px',
                                    color: 'var(--text-muted)',
                                }}>
                                    +
                                </div>
                                <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                                    Create new space
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Create Space Modal */}
            {isCreateModalOpen && (
                <div className="modal-overlay active" onClick={() => setIsCreateModalOpen(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
                        <div className="modal-header">
                            <div className="modal-title">Create New Space</div>
                            <button className="modal-close" onClick={() => setIsCreateModalOpen(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Space Name</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="e.g. Q1 Campaign Tracker"
                                    value={newSpaceName}
                                    onChange={(e) => setNewSpaceName(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="What is this space for?"
                                    value={newSpaceDesc}
                                    onChange={(e) => setNewSpaceDesc(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label>Icon</label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {iconOptions.map((icon) => (
                                        <button
                                            key={icon}
                                            type="button"
                                            onClick={() => setNewSpaceIcon(icon)}
                                            style={{
                                                width: '40px',
                                                height: '40px',
                                                borderRadius: '8px',
                                                border: newSpaceIcon === icon ? '2px solid var(--accent-primary)' : '1px solid var(--border-default)',
                                                background: newSpaceIcon === icon ? 'rgba(255, 0, 0, 0.1)' : 'var(--bg-elevated)',
                                                fontSize: '20px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            {icon}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Color</label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {colorOptions.map((color) => (
                                        <button
                                            key={color}
                                            type="button"
                                            onClick={() => setNewSpaceColor(color)}
                                            style={{
                                                width: '32px',
                                                height: '32px',
                                                borderRadius: '50%',
                                                border: newSpaceColor === color ? '3px solid white' : '2px solid transparent',
                                                background: color,
                                                cursor: 'pointer',
                                                boxShadow: newSpaceColor === color ? `0 0 0 2px ${color}` : 'none',
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsCreateModalOpen(false)}>
                                    Cancel
                                </button>
                                <button
                                    className="btn btn-primary"
                                    style={{ flex: 1 }}
                                    onClick={handleCreateSpace}
                                    disabled={!newSpaceName.trim()}
                                >
                                    Create Space
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <MarkoModal
                isOpen={isMarkoModalOpen}
                onClose={() => setisMarkoModalOpen(false)}
            />
        </div>
    );
}
