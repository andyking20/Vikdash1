'use client';

// ============================================================
// VikDash Scheduling — Main Calendar Page
// Social Media Scheduling Dashboard
// © VikDash. All rights reserved.
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import CalendarView from '@/components/scheduling/CalendarView';
import ChannelSidebar from '@/components/scheduling/ChannelSidebar';
import { Calendar, BarChart3, Settings2, Plug, PenSquare } from 'lucide-react';
import type { CalendarViewType, CalendarEvent, Channel, PlatformId } from '@/types/scheduling';

export default function SchedulePage() {
  const router = useRouter();
  const [view, setView] = useState<CalendarViewType>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [channels, setChannels] = useState<Channel[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  // Fetch channels
  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch('/api/scheduling/channels');
      if (res.ok) {
        const data = await res.json();
        setChannels(data.channels || []);
      }
    } catch (e) {
      console.error('Failed to fetch channels:', e);
    }
  }, []);

  // Fetch calendar events
  const fetchEvents = useCallback(async () => {
    try {
      const from = new Date(currentDate);
      const to = new Date(currentDate);

      if (view === 'day') {
        from.setHours(0, 0, 0, 0);
        to.setHours(23, 59, 59, 999);
      } else if (view === 'week') {
        const day = from.getDay();
        from.setDate(from.getDate() - (day === 0 ? 6 : day - 1));
        from.setHours(0, 0, 0, 0);
        to.setDate(from.getDate() + 6);
        to.setHours(23, 59, 59, 999);
      } else {
        from.setDate(1);
        from.setHours(0, 0, 0, 0);
        to.setMonth(to.getMonth() + 1, 0);
        to.setHours(23, 59, 59, 999);
      }

      const res = await fetch(`/api/scheduling/calendar?from=${from.toISOString()}&to=${to.toISOString()}`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
        setStats(data.stats || null);
      }
    } catch (e) {
      console.error('Failed to fetch events:', e);
    }
  }, [currentDate, view]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchChannels(), fetchEvents()]).finally(() => setLoading(false));
  }, [fetchChannels, fetchEvents]);

  const handleAddChannel = async (platformId: PlatformId, name: string, handle: string) => {
    try {
      const res = await fetch('/api/scheduling/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platformId, accountName: name, accountHandle: handle }),
      });
      if (res.ok) {
        fetchChannels();
      }
    } catch (e) {
      console.error('Failed to add channel:', e);
    }
  };

  const handleRemoveChannel = async (id: string) => {
    try {
      await fetch(`/api/scheduling/channels?id=${id}`, { method: 'DELETE' });
      fetchChannels();
    } catch (e) {
      console.error('Failed to remove channel:', e);
    }
  };

  const handleToggleChannel = (id: string) => {
    setSelectedChannelIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleEventClick = (event: CalendarEvent) => {
    router.push(`/schedule/create?edit=${event.postId}`);
  };

  const handleSlotClick = (date: Date, hour: number) => {
    const scheduledAt = new Date(date);
    scheduledAt.setHours(hour, 0, 0, 0);
    router.push(`/schedule/create?scheduledAt=${scheduledAt.toISOString()}`);
  };

  const handleCreatePost = () => {
    router.push('/schedule/create');
  };

  // Sub-navigation tabs
  const subTabs = [
    { label: 'Calendar', href: '/schedule', icon: <Calendar size={14} /> },
    { label: 'Create Post', href: '/schedule/create', icon: <PenSquare size={14} /> },
    { label: 'Analytics', href: '/schedule/analytics', icon: <BarChart3 size={14} /> },
    { label: 'Plugs', href: '/schedule/plugs', icon: <Plug size={14} /> },
    { label: 'Settings', href: '/schedule/settings', icon: <Settings2 size={14} /> },
  ];

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <TopBar />
        <div className="page-content" style={{ padding: '0', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 56px)' }}>
          {/* Sub-navigation */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '8px 16px',
            borderBottom: '1px solid var(--border-default)',
            background: 'var(--bg-main)',
            overflowX: 'auto',
            flexShrink: 0,
          }}>
            {subTabs.map(tab => (
              <button
                key={tab.href}
                onClick={() => router.push(tab.href)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  background: tab.href === '/schedule' ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
                  color: tab.href === '/schedule' ? '#A78BFA' : 'var(--text-muted)',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s',
                }}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}

            {/* Stats badges */}
            {stats && (
              <div style={{ display: 'flex', gap: '12px', marginLeft: 'auto', fontSize: '11px', color: 'var(--text-muted)' }}>
                <span>📊 {stats.totalPosts || 0} posts</span>
                <span>📅 {stats.scheduledPosts || 0} scheduled</span>
                <span>✅ {stats.publishedPosts || 0} published</span>
              </div>
            )}
          </div>

          {/* Main Content Area */}
          <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
            {/* Mobile channel toggle */}
            <button
              onClick={() => setShowMobileSidebar(!showMobileSidebar)}
              style={{
                display: 'none',
                position: 'fixed',
                bottom: '20px',
                right: '20px',
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: '#8B5CF6',
                color: 'white',
                border: 'none',
                cursor: 'pointer',
                zIndex: 100,
                boxShadow: '0 4px 20px rgba(139, 92, 246, 0.4)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              className="schedule-mobile-fab"
            >
              <Calendar size={20} />
            </button>

            {/* Channel Sidebar - hidden on mobile by default */}
            <div className="schedule-channel-sidebar" style={{
              display: showMobileSidebar ? 'block' : undefined,
            }}>
              <ChannelSidebar
                channels={channels}
                onAddChannel={handleAddChannel}
                onRemoveChannel={handleRemoveChannel}
                onCreatePost={handleCreatePost}
                selectedChannelIds={selectedChannelIds}
                onToggleChannel={handleToggleChannel}
              />
            </div>

            {/* Calendar */}
            <div style={{ flex: 1, padding: '16px', overflow: 'auto' }}>
              {loading ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: 'var(--text-muted)',
                  fontSize: '14px',
                }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    border: '2px solid var(--border-default)',
                    borderTopColor: '#8B5CF6',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                  }} />
                </div>
              ) : (
                <CalendarView
                  events={events}
                  view={view}
                  currentDate={currentDate}
                  onDateChange={setCurrentDate}
                  onViewChange={setView}
                  onEventClick={handleEventClick}
                  onSlotClick={handleSlotClick}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
