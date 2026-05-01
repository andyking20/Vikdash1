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
  Calendar, PenSquare, BarChart3, Settings2,
  Plus, Trash2, X, Check, Layers, FileSignature, Rss,
  Clock, Repeat, Share2, Webhook, Users, Wifi
} from 'lucide-react';
import PlatformLogo from '@/components/scheduling/PlatformLogo';
import { PLATFORM_CONFIGS, Channel } from '@/types/scheduling';

type SettingsTab = 'platforms' | 'groups';

export default function SettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SettingsTab>('platforms');
  const [channels, setChannels] = React.useState<Channel[]>([]);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string }>>({});
  
  // Custom Groups State
  const [groups, setGroups] = useState<{ id: string, name: string, channelIds: string[] }[]>([]);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupChannels, setNewGroupChannels] = useState<string[]>([]);

  React.useEffect(() => {
    fetch('/api/scheduling/channels').then(r => r.json()).then(d => setChannels(d.channels || []));
    // Try loading groups from localStorage
    try {
        const saved = localStorage.getItem('vikdash_custom_groups');
        if (saved) setGroups(JSON.parse(saved));
    } catch(e) {}
  }, []);

  const saveGroups = (newGroups: typeof groups) => {
      setGroups(newGroups);
      localStorage.setItem('vikdash_custom_groups', JSON.stringify(newGroups));
  };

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
                message: isAuthError ? 'Session Expired. Please Re-connect Now.' : (data.error || 'Connection failed') 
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
    { label: 'Settings', href: '/schedule/settings', icon: <Settings2 size={14} /> },
  ];

  const settingsTabs = [
    { id: 'platforms' as const, label: 'Connected Platforms', icon: <Wifi size={14} /> },
    { id: 'groups' as const, label: 'Custom Groups', icon: <Users size={14} /> },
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

              {/* Custom Groups */}
              {activeTab === 'groups' && (
                <div style={{
                  background: 'var(--bg-card)', borderRadius: '12px',
                  border: '1px solid var(--border-default)', padding: '24px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Custom Groups</h3>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Group your social media channels by brand or client so Marko AI knows where to post.
                      </p>
                    </div>
                    <button 
                      onClick={() => setShowGroupModal(true)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '8px 14px', borderRadius: '8px', border: 'none',
                        background: '#8B5CF6', color: 'white', fontSize: '12px', cursor: 'pointer',
                      }}>
                      <Plus size={14} /> Create Group
                    </button>
                  </div>
                  
                  {groups.length === 0 ? (
                      <div style={{
                        textAlign: 'center', padding: '40px', color: 'var(--text-muted)',
                        fontSize: '13px', borderRadius: '8px', background: 'var(--bg-elevated)',
                      }}>
                        <Users size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
                        <p>No custom groups yet. Click "Create Group" to organize your channels.</p>
                      </div>
                  ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                          {groups.map(g => (
                              <div key={g.id} style={{ padding: '16px', background: 'var(--bg-elevated)', borderRadius: '10px', border: '1px solid var(--border-default)' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                      <h4 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>{g.name}</h4>
                                      <button 
                                          onClick={() => {
                                              if(confirm('Delete group?')) saveGroups(groups.filter(x => x.id !== g.id));
                                          }}
                                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                                          <Trash2 size={14} />
                                      </button>
                                  </div>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                      {g.channelIds.map(cid => {
                                          const ch = channels.find(c => c.id === cid);
                                          if (!ch) return null;
                                          return (
                                              <div key={cid} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 10px', background: 'var(--bg-main)', borderRadius: '6px', border: '1px solid var(--border-default)', fontSize: '12px' }}>
                                                  <PlatformLogo platformId={ch.platformId} size={14} />
                                                  <span style={{ color: 'var(--text-primary)' }}>{ch.accountName}</span>
                                              </div>
                                          );
                                      })}
                                      {g.channelIds.length === 0 && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No channels added.</span>}
                                  </div>
                              </div>
                          ))}
                      </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create Group Modal */}
      {showGroupModal && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)' }}>
              <div style={{ width: '400px', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-default)', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Create Custom Group</h3>
                      <button onClick={() => { setShowGroupModal(false); setNewGroupName(''); setNewGroupChannels([]); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
                  </div>
                  
                  <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>Brand / Group Name</label>
                      <input 
                          type="text" 
                          value={newGroupName} 
                          onChange={e => setNewGroupName(e.target.value)}
                          placeholder="e.g. VikDash Marketing"
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'white', fontSize: '13px', outline: 'none' }}
                      />
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>Select Channels</label>
                      <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {channels.length === 0 ? <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No channels connected yet.</div> : channels.map(ch => {
                              const isSelected = newGroupChannels.includes(ch.id);
                              return (
                                  <div 
                                      key={ch.id} 
                                      onClick={() => {
                                          setNewGroupChannels(prev => isSelected ? prev.filter(id => id !== ch.id) : [...prev, ch.id]);
                                      }}
                                      style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', background: isSelected ? 'rgba(139, 92, 246, 0.1)' : 'var(--bg-elevated)', border: `1px solid ${isSelected ? '#8B5CF6' : 'var(--border-default)'}`, borderRadius: '8px', cursor: 'pointer' }}>
                                      <PlatformLogo platformId={ch.platformId} size={16} />
                                      <span style={{ fontSize: '13px', color: 'white', flex: 1 }}>{ch.accountName}</span>
                                      <div style={{ width: '16px', height: '16px', borderRadius: '4px', border: `1px solid ${isSelected ? '#8B5CF6' : 'var(--text-muted)'}`, background: isSelected ? '#8B5CF6' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                          {isSelected && <Check size={12} color="white" />}
                                      </div>
                                  </div>
                              );
                          })}
                      </div>
                  </div>

                  <button 
                      onClick={() => {
                          if (!newGroupName.trim()) return;
                          saveGroups([...groups, { id: Date.now().toString(), name: newGroupName.trim(), channelIds: newGroupChannels }]);
                          setShowGroupModal(false);
                          setNewGroupName('');
                          setNewGroupChannels([]);
                      }}
                      disabled={!newGroupName.trim()}
                      style={{ width: '100%', padding: '10px', borderRadius: '8px', background: newGroupName.trim() ? '#8B5CF6' : 'var(--bg-elevated)', color: newGroupName.trim() ? 'white' : 'var(--text-muted)', border: 'none', cursor: newGroupName.trim() ? 'pointer' : 'not-allowed', fontWeight: 600 }}>
                      Save Group
                  </button>
              </div>
          </div>
      )}
    </div>
  );
}
