'use client';

// ============================================================
// VikDash Scheduling — Channel Sidebar Component
// Premium design with real platform logos
// © VikDash. All rights reserved.
// ============================================================

import React, { useState } from 'react';
import { Plus, X, Check, Wifi, BarChart3 } from 'lucide-react';
import PlatformLogo from '@/components/scheduling/PlatformLogo';
import type { Channel, PlatformId } from '@/types/scheduling';
import { PLATFORM_CONFIGS, ACTIVE_PLATFORMS, COMING_SOON_PLATFORMS } from '@/types/scheduling';

interface ChannelSidebarProps {
  channels: Channel[];
  onAddChannel: (platformId: PlatformId, name: string, handle: string) => void;
  onRemoveChannel: (id: string) => void;
  onCreatePost: () => void;
  selectedChannelIds: string[];
  onToggleChannel: (id: string) => void;
  onAddPlatformClick?: () => boolean | void; // Return false to prevent default behavior
}

export default function ChannelSidebar({
  channels, onAddChannel, onRemoveChannel, onCreatePost, selectedChannelIds, onToggleChannel, onAddPlatformClick
}: ChannelSidebarProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [addStep, setAddStep] = useState<'select' | 'details'>('select');
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId | null>(null);
  const [accountName, setAccountName] = useState('');
  const [accountHandle, setAccountHandle] = useState('');
  const [showAnalytics, setShowAnalytics] = useState(false);

  const handleAddChannel = () => {
    if (selectedPlatform && accountName) {
      onAddChannel(selectedPlatform, accountName, accountHandle || `@${accountName.toLowerCase().replace(/\s+/g, '')}`);
      setShowAddModal(false);
      setAddStep('select');
      setSelectedPlatform(null);
      setAccountName('');
      setAccountHandle('');
    }
  };

  return (
    <>
      <div style={{
        width: '240px',
        minWidth: '240px',
        background: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border-default)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border-default)' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
            Platforms
          </h3>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {channels.length} connected
          </p>
        </div>

        {/* Channel List */}
        <div style={{ flex: 1, overflow: 'auto', padding: '8px' }}>
          {channels.map(channel => {
            const config = PLATFORM_CONFIGS[channel.platformId] || { name: channel.platformId || 'Unknown', color: '#888', icon: '' };
            const isSelected = selectedChannelIds.includes(channel.id);

            return (
              <div
                key={channel.id}
                onClick={() => onToggleChannel(channel.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  background: isSelected ? `${config.color}15` : 'transparent',
                  border: `1px solid ${isSelected ? `${config.color}40` : 'transparent'}`,
                  marginBottom: '4px',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-hover)'; }}
                onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
              >
                <div style={{ position: 'relative', width: 28, height: 28, flexShrink: 0 }}>
                  {channel.avatarUrl ? (
                    <img 
                      src={channel.avatarUrl} 
                      alt="" 
                      style={{ width: '100%', height: '100%', borderRadius: '6px', objectFit: 'cover', background: 'var(--bg-elevated)' }} 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <PlatformLogo platformId={channel.platformId} size={28} />
                  )}
                  {channel.avatarUrl && (
                    <div style={{ position: 'absolute', bottom: -6, right: -6, background: config.color, borderRadius: '4px', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--bg-sidebar)' }}>
                      <PlatformLogo platformId={channel.platformId} size={10} />
                    </div>
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {channel.accountName}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {config.name}
                  </div>
                </div>
                {/* Disconnect Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Disconnect ${config.name} channel?`)) {
                      onRemoveChannel(channel.id);
                    }
                  }}
                  style={{
                    background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                    padding: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'color 0.15s'
                  }}
                  title="Disconnect Channel"
                  onMouseEnter={(e) => e.currentTarget.style.color = '#EF4444'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <X size={14} />
                </button>
                <div style={{
                  width: '8px', height: '8px', borderRadius: '50%',
                  background: channel.isActive ? '#22C55E' : '#EF4444',
                  flexShrink: 0,
                }} />
              </div>
            );
          })}

          {channels.length === 0 && (
            <div style={{ padding: '20px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
              No platforms connected yet. Add your first platform to start scheduling!
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <button onClick={() => {
            if (onAddPlatformClick) {
              const result = onAddPlatformClick();
              if (result === false) return;
            }
            setShowAddModal(true);
          }} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
            padding: '10px', borderRadius: '8px', border: '1px solid var(--border-default)',
            background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '12px',
            fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s',
          }}>
            <Wifi size={14} /> Add Platform
          </button>
          <button onClick={onCreatePost} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
            padding: '10px', borderRadius: '8px', border: 'none',
            background: '#8B5CF6', color: 'white', fontSize: '12px',
            fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s',
          }}>
            <Plus size={14} /> Create New Post
          </button>

        </div>
      </div>

      {/* ── Add Channel Modal ── */}
      {showAddModal && (
        <div onClick={() => setShowAddModal(false)} style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
        }}>
          <div onClick={(e) => e.stopPropagation()} style={{
            width: '100%', maxWidth: '520px', maxHeight: '80vh', overflow: 'auto',
            background: 'var(--bg-card)', borderRadius: '16px',
            border: '1px solid var(--border-default)', boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '20px 24px', borderBottom: '1px solid var(--border-default)',
            }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                {addStep === 'select' ? 'Select Platform' : `Connect ${PLATFORM_CONFIGS[selectedPlatform!]?.name}`}
              </h3>
              <button onClick={() => setShowAddModal(false)} style={{
                background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
              }}>
                <X size={20} />
              </button>
            </div>

            {/* Step 1: Select Platform */}
            {addStep === 'select' && (
              <div style={{ padding: '20px 24px' }}>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                  Choose a platform to connect your account
                </p>

                <div style={{ marginBottom: '20px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Active Platforms
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                    {ACTIVE_PLATFORMS.map(pid => {
                      const cfg = PLATFORM_CONFIGS[pid];
                      return (
                        <button
                          key={pid}
                          onClick={() => { setSelectedPlatform(pid); setAddStep('details'); }}
                          style={{
                            display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: '12px',
                            padding: '12px 14px', borderRadius: '8px',
                            border: '1px solid var(--border-default)',
                            background: 'var(--bg-elevated)', cursor: 'pointer',
                            transition: 'all 0.2s', color: 'var(--text-primary)',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = cfg.color;
                            e.currentTarget.style.background = `${cfg.color}11`;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = 'var(--border-default)';
                            e.currentTarget.style.background = 'var(--bg-elevated)';
                          }}
                        >
                          <PlatformLogo platformId={pid} size={24} />
                          <span style={{ fontSize: '13px', fontWeight: 500 }}>{cfg.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Coming Soon
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                    {COMING_SOON_PLATFORMS.map(pid => {
                      const cfg = PLATFORM_CONFIGS[pid];
                      return (
                        <div key={pid} style={{
                          display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: '8px',
                          padding: '10px 12px', borderRadius: '8px',
                          border: '1px solid var(--border-default)',
                          background: 'var(--bg-elevated)', opacity: 0.4, cursor: 'not-allowed',
                        }}>
                          <PlatformLogo platformId={pid} size={20} />
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{cfg.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Account Details */}
            {addStep === 'details' && selectedPlatform && (
              <div style={{ padding: '20px 24px' }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px',
                  padding: '14px', borderRadius: '12px',
                  background: `${PLATFORM_CONFIGS[selectedPlatform].color}0D`,
                  border: `1px solid ${PLATFORM_CONFIGS[selectedPlatform].color}33`,
                }}>
                  <PlatformLogo platformId={selectedPlatform} size={40} />
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {PLATFORM_CONFIGS[selectedPlatform].name}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      Enter your account details to connect
                    </div>
                  </div>
                </div>

                {selectedPlatform === 'tiktok' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ padding: '12px 14px', background: 'rgba(37, 244, 238, 0.05)', border: '1px solid rgba(37, 244, 238, 0.15)', borderRadius: '10px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                      <span style={{ fontSize: '16px', marginTop: '2px' }}>🧪</span>
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>TikTok Developer Sandbox (Mockup)</div>
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.4, margin: '0 0 8px' }}>
                          Simulates Login Kit, Video List, and Content Posting API. Perfect for reviewer verification.
                        </p>
                        <button onClick={() => {
                          const state = `vikdash_state_${Math.random().toString(36).substring(7)}__platform_tiktok__dest_${Buffer.from('/schedule').toString('base64')}__origin_${Buffer.from(window.location.origin).toString('base64')}`;
                          window.location.href = `/sandbox/tiktok/authorize?redirect=scheduler&state=${state}`;
                        }} style={{
                          padding: '8px 16px', borderRadius: '6px', border: 'none',
                          background: 'linear-gradient(90deg, #25F4EE 0%, #FE2C55 100%)', color: 'white',
                          fontSize: '11px', fontWeight: 700, cursor: 'pointer',
                        }}>
                          Connect Sandbox / Mockup
                        </button>
                      </div>
                    </div>

                    <div style={{ padding: '12px 14px', background: 'var(--bg-elevated)', borderRadius: '10px', display: 'flex', gap: '10px', alignItems: 'flex-start', border: '1px solid var(--border-default)' }}>
                      <span style={{ fontSize: '16px', marginTop: '2px' }}>🔑</span>
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>TikTok Production API</div>
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.4, margin: '0 0 8px' }}>
                          Connect using the real TikTok API. Requires client keys and developer registration.
                        </p>
                        <button onClick={() => {
                          window.location.href = '/api/scheduling/oauth/tiktok?redirect=' + encodeURIComponent('/schedule') + '&requested_platform=tiktok';
                        }} style={{
                          padding: '8px 16px', borderRadius: '6px', border: '1px solid var(--border-default)',
                          background: 'var(--bg-elevated)', color: 'var(--text-primary)',
                          fontSize: '11px', fontWeight: 600, cursor: 'pointer',
                        }}>
                          Connect Production API
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                      <button onClick={() => { setAddStep('select'); setSelectedPlatform(null); }} style={{
                        flex: 1, padding: '10px', borderRadius: '8px',
                        border: '1px solid var(--border-default)', background: 'var(--bg-elevated)',
                        color: 'var(--text-primary)', fontSize: '13px', cursor: 'pointer',
                      }}>
                        Back
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center', padding: '10px 0' }}>
                      <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                         You are about to securely connect your {PLATFORM_CONFIGS[selectedPlatform].name} account.<br/><br/>
                         VikDash will request permission to authenticate and automatically schedule content on your behalf. We will never post without your explicit calendar scheduling.
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', marginTop: '20px' }}>
                      <button onClick={() => { setAddStep('select'); setSelectedPlatform(null); }} style={{
                        flex: 1, padding: '10px', borderRadius: '8px',
                        border: '1px solid var(--border-default)', background: 'var(--bg-elevated)',
                        color: 'var(--text-primary)', fontSize: '13px', cursor: 'pointer',
                      }}>
                        Back
                      </button>
                      <button onClick={() => {
                          let routeMap: Record<string, string> = {
                              'instagram': 'meta',
                              'facebook': 'meta',
                              'threads': 'meta',
                              'youtube': 'youtube',
                              'tiktok': 'tiktok',
                              'x': 'twitter',
                          };
                          window.location.href = '/api/scheduling/oauth/' + (routeMap[selectedPlatform] || selectedPlatform) + '?redirect=' + encodeURIComponent('/schedule') + '&requested_platform=' + selectedPlatform;
                      }} style={{
                        flex: 1, padding: '10px', borderRadius: '8px', border: 'none',
                        background: PLATFORM_CONFIGS[selectedPlatform].color, color: 'white',
                        fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                      }}>
                        <Check size={14} /> Connect via OAuth
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Analytics Modal ── */}
      {showAnalytics && (
        <div onClick={() => setShowAnalytics(false)} style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
        }}>
          <div onClick={(e) => e.stopPropagation()} style={{
            width: '100%', maxWidth: '700px', maxHeight: '80vh', overflow: 'auto',
            background: 'var(--bg-card)', borderRadius: '16px',
            border: '1px solid var(--border-default)', boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            padding: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)' }}>Channel Analytics</h3>
              <button onClick={() => setShowAnalytics(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {channels.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)', fontSize: '14px', background: 'var(--bg-elevated)', borderRadius: '12px' }}>
                    Connect a platform to view analytics.
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {channels.map(ch => {
                        const config = PLATFORM_CONFIGS[ch.platformId] || {};
                        // Mock analytics based on channel ID hash for stable values
                        const hash = ch.id.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
                        const times = ['9:00 AM', '12:30 PM', '5:00 PM', '7:45 PM', '10:00 AM'];
                        const bestTime = times[hash % times.length];
                        const posts = 10 + (hash % 50);
                        const imp = (hash * 12.5).toFixed(1) + 'K';
                        const likes = (hash * 1.2).toFixed(1) + 'K';
                        const comments = 100 + (hash % 500);
                        const shares = 50 + (hash % 300);

                        return (
                            <div key={ch.id} style={{ padding: '16px', background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-default)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                                    <PlatformLogo platformId={ch.platformId} size={24} />
                                    <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>{ch.accountName}</div>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '12px' }}>
                                    <div style={{ padding: '12px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px solid var(--border-default)' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Best Time</div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: 'white' }}>{bestTime}</div>
                                    </div>
                                    <div style={{ padding: '12px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px solid var(--border-default)' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Total Posts</div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: 'white' }}>{posts}</div>
                                    </div>
                                    <div style={{ padding: '12px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px solid var(--border-default)' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Impressions</div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#A78BFA' }}>{imp}</div>
                                    </div>
                                    <div style={{ padding: '12px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px solid var(--border-default)' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Likes</div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#34D399' }}>{likes}</div>
                                    </div>
                                    <div style={{ padding: '12px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px solid var(--border-default)' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Comments</div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#F472B6' }}>{comments}</div>
                                    </div>
                                    <div style={{ padding: '12px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px solid var(--border-default)' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Shares</div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#60A5FA' }}>{shares}</div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
