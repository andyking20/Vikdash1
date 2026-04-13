'use client';

// ============================================================
// VikDash Scheduling — Plugs (Automation) Page
// Internal and Global automations
// © VikDash. All rights reserved.
// ============================================================

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import {
  Calendar, PenSquare, BarChart3, Plug, Settings2,
  Zap, Globe, Plus, ToggleLeft, ToggleRight, Trash2, X, Check
} from 'lucide-react';

const TRIGGER_OPTIONS = [
  { value: 'on_publish', label: 'When post is published' },
  { value: 'on_milestone', label: 'When milestone is reached' },
  { value: 'on_engagement', label: 'When engagement threshold hit' },
  { value: 'on_schedule', label: 'When post is scheduled' },
  { value: 'on_mention', label: 'When mentioned' },
  { value: 'time_based', label: 'At specific time' },
];

const ACTION_OPTIONS = [
  { value: 'auto_like', label: 'Auto-like' },
  { value: 'auto_comment', label: 'Auto-comment' },
  { value: 'auto_repost', label: 'Auto-repost' },
  { value: 'cross_post', label: 'Cross-post to another channel' },
  { value: 'send_notification', label: 'Send notification' },
  { value: 'webhook_call', label: 'Call webhook' },
];

interface PlugItem {
  id: string;
  name: string;
  type: 'internal' | 'global';
  trigger: string;
  action: string;
  isActive: boolean;
  executionCount: number;
}

export default function PlugsPage() {
  const router = useRouter();
  const [plugs, setPlugs] = useState<PlugItem[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newPlug, setNewPlug] = useState({
    name: '', type: 'internal' as const,
    trigger: 'on_publish', action: 'auto_like',
  });

  const subTabs = [
    { label: 'Calendar', href: '/schedule', icon: <Calendar size={14} /> },
    { label: 'Create Post', href: '/schedule/create', icon: <PenSquare size={14} /> },
    { label: 'Analytics', href: '/schedule/analytics', icon: <BarChart3 size={14} /> },
    { label: 'Plugs', href: '/schedule/plugs', icon: <Plug size={14} /> },
    { label: 'Settings', href: '/schedule/settings', icon: <Settings2 size={14} /> },
  ];

  const handleCreate = async () => {
    if (!newPlug.name) return;
    try {
      const res = await fetch('/api/scheduling/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: { text: `[PLUG] ${newPlug.name}`, media: [], hashtags: [], mentions: [] },
          channelIds: [],
          status: 'draft',
          tags: ['plug'],
        }),
      });
      // For now add locally
      setPlugs(prev => [...prev, {
        id: Date.now().toString(),
        name: newPlug.name,
        type: newPlug.type,
        trigger: newPlug.trigger,
        action: newPlug.action,
        isActive: true,
        executionCount: 0,
      }]);
      setShowCreate(false);
      setNewPlug({ name: '', type: 'internal', trigger: 'on_publish', action: 'auto_like' });
    } catch (e) {
      console.error('Failed to create plug:', e);
    }
  };

  const togglePlug = (id: string) => {
    setPlugs(prev => prev.map(p => p.id === id ? { ...p, isActive: !p.isActive } : p));
  };

  const deletePlug = (id: string) => {
    setPlugs(prev => prev.filter(p => p.id !== id));
  };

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
                background: tab.href === '/schedule/plugs' ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
                color: tab.href === '/schedule/plugs' ? '#A78BFA' : 'var(--text-muted)',
                fontSize: '12px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
              }}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>Plugs</h1>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Automate your social media workflow with plugs</p>
            </div>
            <button onClick={() => setShowCreate(true)} style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '10px 18px', borderRadius: '8px', border: 'none',
              background: '#8B5CF6', color: 'white', fontSize: '13px', fontWeight: 600,
              cursor: 'pointer',
            }}>
              <Plus size={16} /> Create Plug
            </button>
          </div>

          {/* Plug Type Sections */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
            <div style={{
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: '12px', padding: '20px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Zap size={18} style={{ color: '#F59E0B' }} />
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>Internal Plugs</h3>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Auto-actions within VikDash. Auto-like, auto-comment, or auto-repost when certain conditions are met.
              </p>
            </div>
            <div style={{
              background: 'var(--bg-card)', border: '1px solid var(--border-default)',
              borderRadius: '12px', padding: '20px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Globe size={18} style={{ color: '#3B82F6' }} />
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>Global Plugs</h3>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Cross-platform automation rules. Trigger actions across channels when events happen.
              </p>
            </div>
          </div>

          {/* Plugs List */}
          {plugs.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '60px 20px',
              background: 'var(--bg-card)', borderRadius: '12px',
              border: '1px solid var(--border-default)',
            }}>
              <Plug size={40} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: '12px' }} />
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '8px' }}>No plugs yet</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                Create your first plug to automate your social media workflow
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {plugs.map(plug => (
                <div key={plug.id} style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '14px 16px', borderRadius: '10px',
                  background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '8px',
                    background: plug.type === 'internal' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: plug.type === 'internal' ? '#F59E0B' : '#3B82F6',
                  }}>
                    {plug.type === 'internal' ? <Zap size={16} /> : <Globe size={16} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>{plug.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {TRIGGER_OPTIONS.find(t => t.value === plug.trigger)?.label} → {ACTION_OPTIONS.find(a => a.value === plug.action)?.label}
                    </div>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {plug.executionCount} runs
                  </span>
                  <button onClick={() => togglePlug(plug.id)} style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: plug.isActive ? '#22C55E' : 'var(--text-muted)',
                  }}>
                    {plug.isActive ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                  </button>
                  <button onClick={() => deletePlug(plug.id)} style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--text-muted)',
                  }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Create Plug Modal */}
          {showCreate && (
            <div onClick={() => setShowCreate(false)} style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
              zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
            }}>
              <div onClick={(e) => e.stopPropagation()} style={{
                width: '100%', maxWidth: '440px', background: 'var(--bg-card)',
                borderRadius: '16px', border: '1px solid var(--border-default)',
                boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
              }}>
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '20px 24px', borderBottom: '1px solid var(--border-default)',
                }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Create Plug</h3>
                  <button onClick={() => setShowCreate(false)} style={{
                    background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                  }}>
                    <X size={20} />
                  </button>
                </div>
                <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Plug Name *
                    </label>
                    <input
                      type="text"
                      value={newPlug.name}
                      onChange={(e) => setNewPlug({ ...newPlug, name: e.target.value })}
                      placeholder="My Automation"
                      style={{
                        width: '100%', padding: '10px 14px', borderRadius: '8px',
                        border: '1px solid var(--border-default)', background: 'var(--bg-main)',
                        color: 'var(--text-primary)', fontSize: '13px', outline: 'none',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Type
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {(['internal', 'global'] as const).map(type => (
                        <button key={type} onClick={() => setNewPlug({ ...newPlug, type })} style={{
                          flex: 1, padding: '8px', borderRadius: '8px',
                          border: `1px solid ${newPlug.type === type ? '#8B5CF6' : 'var(--border-default)'}`,
                          background: newPlug.type === type ? 'rgba(139, 92, 246, 0.1)' : 'transparent',
                          color: newPlug.type === type ? '#A78BFA' : 'var(--text-muted)',
                          fontSize: '12px', cursor: 'pointer', textTransform: 'capitalize',
                        }}>
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      When (Trigger)
                    </label>
                    <select
                      value={newPlug.trigger}
                      onChange={(e) => setNewPlug({ ...newPlug, trigger: e.target.value })}
                      style={{
                        width: '100%', padding: '10px', borderRadius: '8px',
                        border: '1px solid var(--border-default)', background: 'var(--bg-main)',
                        color: 'var(--text-primary)', fontSize: '12px', outline: 'none',
                      }}
                    >
                      {TRIGGER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Then (Action)
                    </label>
                    <select
                      value={newPlug.action}
                      onChange={(e) => setNewPlug({ ...newPlug, action: e.target.value })}
                      style={{
                        width: '100%', padding: '10px', borderRadius: '8px',
                        border: '1px solid var(--border-default)', background: 'var(--bg-main)',
                        color: 'var(--text-primary)', fontSize: '12px', outline: 'none',
                      }}
                    >
                      {ACTION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <button onClick={handleCreate} disabled={!newPlug.name} style={{
                    padding: '12px', borderRadius: '8px', border: 'none',
                    background: newPlug.name ? '#8B5CF6' : '#555',
                    color: 'white', fontSize: '13px', fontWeight: 600,
                    cursor: newPlug.name ? 'pointer' : 'not-allowed',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                  }}>
                    <Check size={14} /> Create Plug
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
