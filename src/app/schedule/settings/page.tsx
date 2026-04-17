'use client';

// ============================================================
// VikDash Scheduling — Settings Page
// Posting Sets, Signatures, RSS, Post Delays, etc.
// © VikDash. All rights reserved.
// ============================================================

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import {
  Calendar, PenSquare, BarChart3, Plug, Settings2,
  Plus, Trash2, X, Check, Layers, FileSignature, Rss,
  Clock, Repeat, Share2, Webhook, Users, Wifi
} from 'lucide-react';
import PlatformLogo from '@/components/scheduling/PlatformLogo';
import { PLATFORM_CONFIGS, Channel } from '@/types/scheduling';

type SettingsTab = 'platforms' | 'posting-sets' | 'signatures' | 'rss' | 'delays' | 'webhooks' | 'cross-posting' | 'groups';

export default function SettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SettingsTab>('platforms');
  const [channels, setChannels] = React.useState<Channel[]>([]);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string }>>({});

  React.useEffect(() => {
    fetch('/api/scheduling/channels').then(r => r.json()).then(d => setChannels(d.channels || []));
  }, []);

  const disconnectChannel = async (id: string) => {
    await fetch('/api/scheduling/channels?id=' + id, { method: 'DELETE' });
    setChannels(prev => prev.filter(c => c.id !== id));
  };

  const testConnection = async (id: string, platformId: string) => {
    setTestingId(id);
    try {
        const channel = channels.find(c => c.id === id);
        if (!channel) return;

        // Use the existing TikTok API endpoint for verification
        const res = await fetch('/api/tiktok', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                accessToken: channel.accessToken,
                refreshToken: channel.refreshToken
            })
        });

        const data = await res.json();
        if (data.success && data.userInfo) {
            setTestResults(prev => ({ ...prev, [id]: { success: true, message: `Connected as ${data.userInfo.display_name}` } }));
            
            // If the token was refreshed, we should ideally update the local channel object or refresh the list
            if (data.tokenRefreshed) {
                fetch('/api/scheduling/channels').then(r => r.json()).then(d => setChannels(d.channels || []));
            }
        } else {
            const isAuthError = data.needsReauth || res.status === 401;
            setTestResults(prev => ({ ...prev, [id]: { 
                success: false, 
                message: isAuthError ? 'Session expired. Please click Re-connect.' : (data.error || 'Connection failed') 
            } }));
        }
    } catch (e) {
        setTestResults(prev => ({ ...prev, [id]: { success: false, message: 'Server error' } }));
    } finally {
        setTestingId(null);
        // keep errors visible longer, but clear success quickly
        setTimeout(() => setTestResults(prev => {
            if (!prev[id] || !prev[id].success) return prev; 
            const next = { ...prev };
            delete next[id];
            return next;
        }), 8000);
    }
  };

  const subTabs = [
    { label: 'Calendar', href: '/schedule', icon: <Calendar size={14} /> },
    { label: 'Create Post', href: '/schedule/create', icon: <PenSquare size={14} /> },
    { label: 'Analytics', href: '/schedule/analytics', icon: <BarChart3 size={14} /> },
    { label: 'Plugs', href: '/schedule/plugs', icon: <Plug size={14} /> },
    { label: 'Settings', href: '/schedule/settings', icon: <Settings2 size={14} /> },
  ];

  const settingsTabs = [
    { id: 'platforms' as const, label: 'Connected Platforms', icon: <Wifi size={14} /> },
    { id: 'posting-sets' as const, label: 'Posting Sets', icon: <Layers size={14} /> },
    { id: 'signatures' as const, label: 'Signatures', icon: <FileSignature size={14} /> },
    { id: 'rss' as const, label: 'RSS Auto-Post', icon: <Rss size={14} /> },
    { id: 'delays' as const, label: 'Post Delays', icon: <Clock size={14} /> },
    { id: 'cross-posting' as const, label: 'Cross Posting', icon: <Share2 size={14} /> },
    { id: 'webhooks' as const, label: 'Webhooks', icon: <Webhook size={14} /> },
    { id: 'groups' as const, label: 'Customer Groups', icon: <Users size={14} /> },
  ];

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <TopBar />
        <div className="page-content">
          {/* Sub-navigation */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '4px',
            padding: '8px 0', marginBottom: '16px',
            borderBottom: '1px solid var(--border-default)', overflowX: 'auto',
          }}>
            {subTabs.map(tab => (
              <button key={tab.href} onClick={() => router.push(tab.href)} style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '8px 14px', borderRadius: '8px', border: 'none',
                background: tab.href === '/schedule/settings' ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
                color: tab.href === '/schedule/settings' ? '#A78BFA' : 'var(--text-muted)',
                fontSize: '12px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
              }}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* Header */}
          <div style={{ marginBottom: '24px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>Schedule Settings</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Configure posting rules, signatures, RSS feeds, and more</p>
          </div>

          {/* Settings Layout */}
          <div style={{ display: 'flex', gap: '20px', minHeight: '500px' }}>
            {/* Settings Sidebar */}
            <div style={{
              width: '200px', minWidth: '200px',
              background: 'var(--bg-card)', borderRadius: '12px',
              border: '1px solid var(--border-default)', padding: '8px',
            }}>
              {settingsTabs.map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                  display: 'flex', alignItems: 'center', gap: '8px', width: '100%',
                  padding: '10px 12px', borderRadius: '8px', border: 'none',
                  background: activeTab === tab.id ? 'rgba(139, 92, 246, 0.12)' : 'transparent',
                  color: activeTab === tab.id ? '#A78BFA' : 'var(--text-muted)',
                  fontSize: '12px', fontWeight: 500, cursor: 'pointer', textAlign: 'left',
                  transition: 'all 0.15s', marginBottom: '2px',
                }}>
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>

            {/* Settings Content */}
            <div style={{ flex: 1 }}>
              {/* Connected Platforms */}
              {activeTab === 'platforms' && (
                <div style={{
                  background: 'var(--bg-card)', borderRadius: '12px',
                  border: '1px solid var(--border-default)', padding: '24px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Connected Platforms</h3>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Manage your connected social platforms and accounts
                      </p>
                    </div>
                  </div>
                  {channels.length === 0 ? (
                    <div style={{
                      textAlign: 'center', padding: '40px', color: 'var(--text-muted)',
                      fontSize: '13px', borderRadius: '8px', background: 'var(--bg-elevated)',
                    }}>
                      <Wifi size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
                      <p>No platforms connected. Use the sidebar to add a platform.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {channels.map(ch => {
                        const config = PLATFORM_CONFIGS[ch.platformId] || {};
                        return (
                          <div key={ch.id} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px', background: 'var(--bg-elevated)', borderRadius: '10px', border: '1px solid var(--border-default)' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '8px', overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
                              {ch.avatarUrl ? <img src={ch.avatarUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={ch.accountName} /> : <PlatformLogo platformId={ch.platformId} size={40} />}
                              {ch.avatarUrl && <div style={{ position: 'absolute', bottom: -2, right: -2, background: config.color, padding: '2px', borderRadius: '4px' }}><PlatformLogo platformId={ch.platformId} size={12} /></div>}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{ch.accountName}</div>
                              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{config.name}</div>
                              {testResults[ch.id] && (
                                  <div style={{ fontSize: '11px', color: testResults[ch.id].success ? '#22C55E' : '#EF4444', marginTop: '4px' }}>
                                      {testResults[ch.id].message}
                                  </div>
                              )}
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                {ch.platformId === 'tiktok' && (
                                    <button 
                                        onClick={() => testResults[ch.id] && !testResults[ch.id].success && testResults[ch.id].message.includes('Re-connect') ? router.push('/api/scheduling/oauth/tiktok') : testConnection(ch.id, ch.platformId)} 
                                        disabled={testingId === ch.id}
                                        style={{ 
                                            padding: '8px 16px', borderRadius: '6px', border: '1px solid var(--border-default)', 
                                            background: testResults[ch.id] && !testResults[ch.id].success && testResults[ch.id].message.includes('Re-connect') ? '#8B5CF6' : 'transparent', 
                                            color: testResults[ch.id] && !testResults[ch.id].success && testResults[ch.id].message.includes('Re-connect') ? 'white' : 'var(--text-primary)', 
                                            fontSize: '12px', 
                                            fontWeight: 500, cursor: testingId === ch.id ? 'wait' : 'pointer', transition: 'all 0.15s' 
                                        }}
                                    >
                                        {testingId === ch.id ? 'Testing...' : testResults[ch.id] && !testResults[ch.id].success && testResults[ch.id].message.includes('Re-connect') ? 'Re-connect Now' : 'Test Connection'}
                                    </button>
                                )}
                                <button onClick={() => { if(confirm(`Disconnect ${ch.accountName}?`)) disconnectChannel(ch.id); }} style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #EF4444', background: 'transparent', color: '#EF4444', fontSize: '12px', fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s' }} onMouseEnter={(e) => { e.currentTarget.style.background = '#EF444415'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
                                  Disconnect
                                </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Posting Sets */}
              {activeTab === 'posting-sets' && (
                <div style={{
                  background: 'var(--bg-card)', borderRadius: '12px',
                  border: '1px solid var(--border-default)', padding: '24px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Posting Sets</h3>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Group posts with specific posting schedules
                      </p>
                    </div>
                    <button style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '8px 14px', borderRadius: '8px', border: 'none',
                      background: '#8B5CF6', color: 'white', fontSize: '12px', cursor: 'pointer',
                    }}>
                      <Plus size={14} /> Create Set
                    </button>
                  </div>
                  <div style={{
                    textAlign: 'center', padding: '40px', color: 'var(--text-muted)',
                    fontSize: '13px', borderRadius: '8px', background: 'var(--bg-elevated)',
                  }}>
                    <Layers size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
                    <p>No posting sets yet. Create one to organize your posting schedule.</p>
                  </div>
                </div>
              )}

              {/* Signatures */}
              {activeTab === 'signatures' && (
                <div style={{
                  background: 'var(--bg-card)', borderRadius: '12px',
                  border: '1px solid var(--border-default)', padding: '24px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Signatures</h3>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Auto-append text or hashtags to your posts
                      </p>
                    </div>
                    <button style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '8px 14px', borderRadius: '8px', border: 'none',
                      background: '#8B5CF6', color: 'white', fontSize: '12px', cursor: 'pointer',
                    }}>
                      <Plus size={14} /> Add Signature
                    </button>
                  </div>
                  <div style={{
                    textAlign: 'center', padding: '40px', color: 'var(--text-muted)',
                    fontSize: '13px', borderRadius: '8px', background: 'var(--bg-elevated)',
                  }}>
                    <FileSignature size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
                    <p>No signatures yet. Add one to auto-append text to your posts.</p>
                  </div>
                </div>
              )}

              {/* RSS Auto-Post */}
              {activeTab === 'rss' && (
                <div style={{
                  background: 'var(--bg-card)', borderRadius: '12px',
                  border: '1px solid var(--border-default)', padding: '24px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>RSS Auto-Post</h3>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Automatically create posts from RSS feeds
                      </p>
                    </div>
                    <button style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '8px 14px', borderRadius: '8px', border: 'none',
                      background: '#8B5CF6', color: 'white', fontSize: '12px', cursor: 'pointer',
                    }}>
                      <Plus size={14} /> Add Feed
                    </button>
                  </div>
                  <div style={{
                    textAlign: 'center', padding: '40px', color: 'var(--text-muted)',
                    fontSize: '13px', borderRadius: '8px', background: 'var(--bg-elevated)',
                  }}>
                    <Rss size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
                    <p>No RSS feeds configured. Add a feed URL to auto-post content.</p>
                  </div>
                </div>
              )}

              {/* Post Delays */}
              {activeTab === 'delays' && (
                <div style={{
                  background: 'var(--bg-card)', borderRadius: '12px',
                  border: '1px solid var(--border-default)', padding: '24px',
                }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>Post Delays</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '20px' }}>
                    Set minimum delay between posts per channel to avoid spam detection
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <label style={{ fontSize: '13px', color: 'var(--text-secondary)', minWidth: '120px' }}>Default Delay</label>
                      <input type="number" defaultValue={5} min={0} max={120} style={{
                        width: '100px', padding: '8px 12px', borderRadius: '8px',
                        border: '1px solid var(--border-default)', background: 'var(--bg-main)',
                        color: 'var(--text-primary)', fontSize: '13px', outline: 'none',
                      }} />
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>minutes</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <label style={{ fontSize: '13px', color: 'var(--text-secondary)', minWidth: '120px' }}>Max Posts/Hour</label>
                      <input type="number" defaultValue={10} min={1} max={100} style={{
                        width: '100px', padding: '8px 12px', borderRadius: '8px',
                        border: '1px solid var(--border-default)', background: 'var(--bg-main)',
                        color: 'var(--text-primary)', fontSize: '13px', outline: 'none',
                      }} />
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>per channel</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Cross Posting */}
              {activeTab === 'cross-posting' && (
                <div style={{
                  background: 'var(--bg-card)', borderRadius: '12px',
                  border: '1px solid var(--border-default)', padding: '24px',
                }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>Cross Posting</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '20px' }}>
                    Automatically publish to multiple platforms when posting to one
                  </p>
                  <div style={{
                    textAlign: 'center', padding: '40px', color: 'var(--text-muted)',
                    fontSize: '13px', borderRadius: '8px', background: 'var(--bg-elevated)',
                  }}>
                    <Share2 size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
                    <p>No cross-posting rules configured. Set up rules to auto-publish across platforms.</p>
                  </div>
                </div>
              )}

              {/* Webhooks */}
              {activeTab === 'webhooks' && (
                <div style={{
                  background: 'var(--bg-card)', borderRadius: '12px',
                  border: '1px solid var(--border-default)', padding: '24px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Webhooks</h3>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Send HTTP notifications to external services
                      </p>
                    </div>
                    <button style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '8px 14px', borderRadius: '8px', border: 'none',
                      background: '#8B5CF6', color: 'white', fontSize: '12px', cursor: 'pointer',
                    }}>
                      <Plus size={14} /> Add Webhook
                    </button>
                  </div>
                  <div style={{
                    textAlign: 'center', padding: '40px', color: 'var(--text-muted)',
                    fontSize: '13px', borderRadius: '8px', background: 'var(--bg-elevated)',
                  }}>
                    <Webhook size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
                    <p>No webhooks configured.</p>
                  </div>
                </div>
              )}

              {/* Customer Groups */}
              {activeTab === 'groups' && (
                <div style={{
                  background: 'var(--bg-card)', borderRadius: '12px',
                  border: '1px solid var(--border-default)', padding: '24px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Customer Groups</h3>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Group your channels for organized management
                      </p>
                    </div>
                    <button style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '8px 14px', borderRadius: '8px', border: 'none',
                      background: '#8B5CF6', color: 'white', fontSize: '12px', cursor: 'pointer',
                    }}>
                      <Plus size={14} /> Create Group
                    </button>
                  </div>
                  <div style={{
                    textAlign: 'center', padding: '40px', color: 'var(--text-muted)',
                    fontSize: '13px', borderRadius: '8px', background: 'var(--bg-elevated)',
                  }}>
                    <Users size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
                    <p>No customer groups yet.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
