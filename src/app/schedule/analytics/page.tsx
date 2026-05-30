'use client';

// ============================================================
// VikDash Scheduling — Analytics Page
// Post performance & channel insights
// © VikDash. All rights reserved.
// ============================================================

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import {
  Calendar, PenSquare, BarChart3, Settings2,
  TrendingUp, Eye, Heart, MessageCircle, Share2, MousePointer2, Users
} from 'lucide-react';
import { PLATFORM_CONFIGS } from '@/types/scheduling';

export default function AnalyticsPage() {
  const router = useRouter();
  const [period, setPeriod] = useState('week');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/scheduling/analytics?period=${period}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [period]);

  const subTabs = [
    { label: 'Calendar', href: '/schedule', icon: <Calendar size={14} /> },
    { label: 'Create Post', href: '/schedule/create', icon: <PenSquare size={14} /> },
    { label: 'Analytics', href: '/schedule/analytics', icon: <BarChart3 size={14} /> },
    { label: 'Settings', href: '/schedule/settings', icon: <Settings2 size={14} /> },
  ];

  const kpiCards = data ? [
    { label: 'Total Followers', value: data.overview?.totalFollowers || 0, icon: <Users size={18} />, color: '#10B981' },
    { label: 'Total Posts', value: data.overview?.totalPosts || 0, icon: <PenSquare size={18} />, color: '#8B5CF6' },
    { label: 'Impressions', value: data.overview?.totalImpressions || 0, icon: <Eye size={18} />, color: '#3B82F6' },
    { label: 'Total Likes', value: data.overview?.totalLikes || 0, icon: <Heart size={18} />, color: '#EF4444' },
    { label: 'Comments', value: data.overview?.totalComments || 0, icon: <MessageCircle size={18} />, color: '#22C55E' },
    { label: 'Avg Engagement', value: `${data.overview?.avgEngagementRate || 0}%`, icon: <TrendingUp size={18} />, color: '#EC4899' },
  ] : [];

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <TopBar />
        <div className="page-content" style={{ display: 'flex', flexDirection: 'column' }}>
          {/* Sub-navigation */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '4px',
            padding: '8px 0', marginBottom: '16px',
            borderBottom: '1px solid var(--border-default)',
            overflowX: 'auto',
          }}>
            {subTabs.map(tab => (
              <button key={tab.href} onClick={() => router.push(tab.href)} style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '8px 14px', borderRadius: '8px', border: 'none',
                background: tab.href === '/schedule/analytics' ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
                color: tab.href === '/schedule/analytics' ? '#A78BFA' : 'var(--text-muted)',
                fontSize: '12px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
              }}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* Page Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>Analytics</h1>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Track your social media performance</p>
            </div>
            <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-card)', borderRadius: '8px', padding: '3px' }}>
              {['day', 'week', 'month'].map(p => (
                <button key={p} onClick={() => setPeriod(p)} style={{
                  padding: '6px 14px', borderRadius: '6px', border: 'none',
                  background: period === p ? '#8B5CF6' : 'transparent',
                  color: period === p ? 'white' : 'var(--text-muted)',
                  fontSize: '12px', fontWeight: 500, cursor: 'pointer', textTransform: 'capitalize',
                }}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* API Metrics Connection Note */}
          <div style={{
            background: 'rgba(59, 130, 246, 0.08)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            borderRadius: '10px',
            padding: '12px 16px',
            marginBottom: '24px',
            fontSize: '12px',
            color: '#93C5FD',
            lineHeight: '1.5',
          }}>
            <strong>📊 Real-Time Channel Analytics Guide:</strong>
            <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
              <li><strong>YouTube, Facebook Pages, Instagram Business</strong>: Real-time follower and page metrics are fully supported and synced directly via API endpoints when authenticated.</li>
              <li><strong>TikTok, LinkedIn, Threads</strong>: API scopes are limited by these platforms to content publishing only. Real-time followers/likes cannot be fetched via third-party developer accounts without custom enterprise approvals. Metrics displayed represent performance of posts scheduled through this dashboard.</li>
            </ul>
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
              <div style={{
                width: '32px', height: '32px', border: '2px solid var(--border-default)',
                borderTopColor: '#8B5CF6', borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
              }} />
            </div>
          ) : (
            <>
              {/* KPI Cards */}
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '12px', marginBottom: '24px',
              }}>
                {kpiCards.map((kpi, i) => (
                  <div key={i} style={{
                    background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                    borderRadius: '12px', padding: '16px',
                    transition: 'all 0.2s',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '8px',
                        background: `${kpi.color}15`, display: 'flex', alignItems: 'center',
                        justifyContent: 'center', color: kpi.color,
                      }}>
                        {kpi.icon}
                      </div>
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {typeof kpi.value === 'number' ? kpi.value.toLocaleString() : kpi.value}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {kpi.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Chart Area */}
              <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                borderRadius: '12px', padding: '20px', marginBottom: '24px',
              }}>
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
                  Performance Over Time
                </h3>
                {/* Simple bar chart */}
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '200px', paddingTop: '20px' }}>
                  {(data?.chartData || []).map((item: any, i: number) => {
                    const maxVal = Math.max(...(data?.chartData || []).map((d: any) => d.impressions || 0), 1);
                    const height = ((item.impressions || 0) / maxVal) * 180;
                    return (
                      <div key={i} style={{
                        flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
                      }}>
                        <div style={{
                          width: '100%', maxWidth: '40px', height: `${Math.max(height, 4)}px`,
                          background: 'linear-gradient(180deg, #8B5CF6 0%, #6D28D9 100%)',
                          borderRadius: '4px 4px 0 0', transition: 'height 0.3s',
                          minHeight: '4px',
                        }} />
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {new Date(item.date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div style={{ textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)', marginTop: '8px' }}>
                  Impressions by day
                </div>
              </div>

              {/* Channel Breakdown */}
              <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                borderRadius: '12px', padding: '20px', marginBottom: '24px',
              }}>
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
                  Channel Performance
                </h3>
                {(data?.channelBreakdown || []).length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No channel data yet. Connect channels and publish posts to see analytics.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {(data?.channelBreakdown || []).map((ch: any, i: number) => {
                      const cfg = PLATFORM_CONFIGS[ch.platform as keyof typeof PLATFORM_CONFIGS];
                      
                      const formatCompact = (num: number) => {
                        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
                        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
                        return num.toLocaleString();
                      };

                      const isConnected = ch.connectionStatus === 'connected';

                      return (
                        <div key={i} style={{
                          display: 'flex', alignItems: 'center', gap: '16px',
                          padding: '14px 18px', borderRadius: '10px', background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-default)',
                          flexWrap: 'wrap',
                          opacity: isConnected ? 1 : 0.75,
                        }}>
                          <img src={cfg?.icon || '/icons/platforms/instagram.svg'} alt={cfg?.name || ''} width={28} height={28} style={{ borderRadius: '6px', flexShrink: 0 }} />
                          <div style={{ flex: '1 1 200px', minWidth: '180px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{ch.channelName}</span>
                              <span style={{
                                fontSize: '9px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase',
                                background: isConnected ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                                color: isConnected ? '#4ADE80' : '#F87171',
                              }}>
                                {isConnected ? 'API Connected' : 'Not Connected'}
                              </span>
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', gap: '8px', marginTop: '3px' }}>
                              <span>{cfg?.name || ch.platform}</span>
                              <span>•</span>
                              <span>{isConnected ? `${formatCompact(ch.posts || 0)} posts` : 'Not configured'}</span>
                            </div>
                          </div>
                          
                          <div style={{ textAlign: 'right', minWidth: '80px' }}>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: isConnected ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                              {isConnected ? formatCompact(ch.followers || 0) : '—'}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>followers</div>
                          </div>
                          <div style={{ textAlign: 'right', minWidth: '80px' }}>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: isConnected ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                              {isConnected ? formatCompact(ch.likes || 0) : '—'}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>likes</div>
                          </div>
                          <div style={{ textAlign: 'right', minWidth: '80px' }}>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: isConnected ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                              {isConnected ? formatCompact(ch.impressions || 0) : '—'}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>impressions</div>
                          </div>
                          <div style={{ textAlign: 'right', minWidth: '80px' }}>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: isConnected ? '#22C55E' : 'var(--text-muted)' }}>
                              {isConnected ? `${ch.avgEngagementRate?.toFixed(1) || 0}%` : '—'}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>engagement</div>
                          </div>
                          
                          {!isConnected && (
                            <button onClick={() => router.push('/schedule/settings')} style={{
                              padding: '6px 14px', background: 'rgba(139, 92, 246, 0.15)', border: '1px solid rgba(139, 92, 246, 0.25)',
                              color: '#A78BFA', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
                              marginLeft: 'auto', transition: 'all 0.2s',
                            }} onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(139, 92, 246, 0.25)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(139, 92, 246, 0.15)'}>
                              Connect
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Best Posting Times */}
              <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                borderRadius: '12px', padding: '20px',
              }}>
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>
                  🕐 Best Posting Times
                </h3>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {(data?.bestPostingTimes || []).map((time: string, i: number) => (
                    <div key={i} style={{
                      padding: '8px 16px', borderRadius: '8px', background: 'rgba(139, 92, 246, 0.1)',
                      border: '1px solid rgba(139, 92, 246, 0.2)', color: '#A78BFA', fontSize: '13px', fontWeight: 500,
                    }}>
                      {time}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
