'use client';

// ============================================================
// VikDash Scheduling — Main Calendar Page
// Social Media Scheduling Dashboard
// © VikDash. All rights reserved.
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import CalendarView from '@/components/scheduling/CalendarView';
import ChannelSidebar from '@/components/scheduling/ChannelSidebar';
import { Calendar, BarChart3, Settings2, PenSquare, Sparkles, Lock } from 'lucide-react';
import { getUserPlan, canUseScheduler } from '@/lib/planUtils';
import type { CalendarViewType, CalendarEvent, Channel, PlatformId } from '@/types/scheduling';

export default function SchedulePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const userPlan = getUserPlan(session?.user?.email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
  const hasSchedulerAccess = canUseScheduler(userPlan);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);
  const [view, setView] = useState<CalendarViewType>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [channels, setChannels] = useState<Channel[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [loadingPost, setLoadingPost] = useState(false);

  // Fetch channels
  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch('/api/scheduling/channels');
      if (res.ok) {
        const data = await res.json();
        // Removed restrictive filter that might hide TikTok or newer platforms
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

  // --- STRICT BUILDER HEARTBEAT ---
  useEffect(() => {
    // Only heartbeat if we have channels connected
    if (channels.length === 0) return;

    const interval = setInterval(() => {
      console.log('[Heartbeat] Strict Builder Pulse...');
      fetch('/api/scheduling/cron').catch(() => {});
    }, 20000); // Pulse every 20s

    return () => clearInterval(interval);
  }, [channels]);
  // ---------------------------------

  const handleAddChannel = async (platformId: PlatformId, name: string, handle: string) => {
    if (!hasSchedulerAccess) {
      setShowSubscribeModal(true);
      return;
    }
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

  const handleEventClick = async (event: CalendarEvent) => {
    setSelectedEvent(event);
    setShowDetailModal(true);
    setLoadingPost(true);
    try {
      const res = await fetch(`/api/scheduling/posts?id=${event.postId}`);
      if (res.ok) {
        const data = await res.json();
        const post = (data.posts || []).find((p: any) => p.id === event.postId);
        setSelectedPost(post);
      }
    } catch (e) {
      console.error('Failed to fetch post details:', e);
    } finally {
      setLoadingPost(false);
    }
  };

  const handleSlotClick = (date: Date, hour: number) => {
    if (!hasSchedulerAccess) {
      setShowSubscribeModal(true);
      return;
    }
    const scheduledAt = new Date(date);
    scheduledAt.setHours(hour, 0, 0, 0);
    router.push(`/schedule/create?scheduledAt=${scheduledAt.toISOString()}`);
  };

  const handleCreatePost = () => {
    if (!hasSchedulerAccess) {
      setShowSubscribeModal(true);
      return;
    }
    router.push('/schedule/create');
  };

  // Sub-navigation tabs (Plugs removed)
  const subTabs = [
    { label: 'Calendar', href: '/schedule', icon: <Calendar size={14} /> },
    { label: 'Create Post', href: '/schedule/create', icon: <PenSquare size={14} /> },
    { label: 'Analytics', href: '/schedule/analytics', icon: <BarChart3 size={14} /> },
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

            {/* Channel Sidebar */}
            <div className="schedule-channel-sidebar" style={{ display: showMobileSidebar ? 'block' : undefined }}>
              <ChannelSidebar
                channels={channels}
                onAddChannel={handleAddChannel}
                onRemoveChannel={handleRemoveChannel}
                onCreatePost={handleCreatePost}
                selectedChannelIds={selectedChannelIds}
                onToggleChannel={handleToggleChannel}
                onAddPlatformClick={() => {
                  if (!hasSchedulerAccess) {
                    setShowSubscribeModal(true);
                    return false;
                  }
                }}
              />
            </div>

            {/* Calendar */}
            <div style={{ flex: 1, padding: '16px', overflow: 'auto' }}>
              {loading ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '14px' }}>
                  <div style={{ width: '32px', height: '32px', border: '2px solid var(--border-default)', borderTopColor: '#8B5CF6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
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

          {/* Post Detail Modal */}
          {showDetailModal && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)' }}>
              <div style={{ width: '500px', maxWidth: '90%', background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-default)', overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
                {/* Modal Header */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-elevated)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ 
                                width: '10px', height: '10px', borderRadius: '50%', 
                                background: selectedPost?.status === 'published' ? '#22C55E' : selectedPost?.status === 'failed' ? '#EF4444' : '#3B82F6',
                                boxShadow: `0 0 10px ${selectedPost?.status === 'published' ? '#22C55E50' : '#3B82F650'}`
                            }} />
                            <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Post Detail</h3>
                            {selectedPost?.status === 'publishing' && (
                                <span style={{ fontSize: '10px', background: '#F59E0B', color: '#000', padding: '2px 6px', borderRadius: '4px', fontWeight: 700, marginLeft: '8px', animation: 'pulse 1s infinite' }}>LIVE NOW</span>
                            )}
                        </div>
                        <button onClick={() => { setShowDetailModal(false); setSelectedPost(null); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '24px' }}>&times;</button>
                    </div>
                
                {/* Modal Content */}
                <div style={{ padding: '20px', maxHeight: '70vh', overflowY: 'auto' }}>
                    {loadingPost ? (
                        <div style={{ textAlign: 'center', padding: '40px' }}><div style={{ width: '24px', height: '24px', border: '2px solid #333', borderTopColor: '#8B5CF6', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto' }} /></div>
                    ) : selectedPost ? (
                        <div>
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>CONTENT</div>
                                <p style={{ fontSize: '14px', lineHeight: 1.5, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>{selectedPost.content?.text || '(Empty text)'}</p>
                                {selectedPost.content?.media?.length > 0 && (
                                    <div style={{ marginTop: '12px', borderRadius: '8px', overflow: 'hidden' }}>
                                        {selectedPost.content.media[0].type === 'video' ? (
                                            <video src={selectedPost.content.media[0].url} controls style={{ width: '100%', maxHeight: '200px', background: '#000' }} />
                                        ) : (
                                            <img src={selectedPost.content.media[0].url} style={{ width: '100%', maxHeight: '200px', objectFit: 'cover' }} alt="" />
                                        )}
                                    </div>
                                )}
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>POSTING HISTORY</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <div style={{ display: 'flex', gap: '12px' }}>
                                        <div style={{ position: 'relative', width: '2px', background: 'var(--border-default)', margin: '4px 6px' }}>
                                            <div style={{ position: 'absolute', top: 0, left: '-4px', width: '10px', height: '10px', borderRadius: '50%', background: '#8B5CF6', border: '2px solid var(--bg-card)' }} />
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '13px', fontWeight: 600 }}>Created</div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{selectedPost.createdAt ? new Date(selectedPost.createdAt).toLocaleString() : 'N/A'}</div>
                                        </div>
                                    </div>
                                    {selectedPost.scheduledAt && (
                                        <div style={{ display: 'flex', gap: '12px' }}>
                                            <div style={{ position: 'relative', width: '2px', background: 'var(--border-default)', margin: '4px 6px' }}>
                                                 <div style={{ position: 'absolute', top: 0, left: '-4px', width: '10px', height: '10px', borderRadius: '50%', background: '#3B82F6', border: '2px solid var(--bg-card)' }} />
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '13px', fontWeight: 600 }}>Scheduled for</div>
                                                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{selectedPost.scheduledAt ? new Date(selectedPost.scheduledAt).toLocaleString() : 'N/A'}</div>
                                            </div>
                                        </div>
                                    )}
                                    {selectedPost.publishedAt && (
                                        <div style={{ display: 'flex', gap: '12px' }}>
                                            <div style={{ position: 'relative', width: '2px', background: '#22C55E', margin: '4px 6px' }}>
                                                 <div style={{ position: 'absolute', top: 0, left: '-4px', width: '10px', height: '10px', borderRadius: '50%', background: '#22C55E', border: '2px solid var(--bg-card)' }} />
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '13px', fontWeight: 600, color: '#22C55E' }}>Went Live at</div>
                                                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{new Date(selectedPost.publishedAt).toLocaleString()}</div>
                                            </div>
                                        </div>
                                    )}
                                    {selectedPost.channelIds && selectedPost.channelIds.length > 0 && (
                                        <div style={{ display: 'flex', gap: '12px' }}>
                                            <div style={{ position: 'relative', width: '2px', background: 'var(--border-default)', margin: '4px 6px' }}>
                                                 <div style={{ position: 'absolute', top: 0, left: '-4px', width: '10px', height: '10px', borderRadius: '50%', background: '#F59E0B', border: '2px solid var(--bg-card)' }} />
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: '13px', fontWeight: 600 }}>Destination Channels</div>
                                                <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                                                    {channels.filter(c => selectedPost.channelIds.includes(c.id)).map(ch => {
                                                        const reason = (selectedPost as any).failedReason || (selectedPost as any).errorMessage;
                                                        let channelSuccess = selectedPost.status === 'published';
                                                        try {
                                                          if (reason && reason.startsWith('[')) {
                                                            const reports = JSON.parse(reason);
                                                            const rep = reports.find((r: any) => r.channelId === ch.id);
                                                            if (rep) channelSuccess = rep.success;
                                                          }
                                                        } catch(e) {}

                                                        return (
                                                            <div key={ch.id} style={{ 
                                                                 padding: '10px 14px', 
                                                                 background: 'var(--bg-elevated)', 
                                                                 border: '1px solid var(--border-default)', 
                                                                 borderRadius: '10px', 
                                                                 fontSize: '13px', 
                                                                 fontWeight: 500, 
                                                                 color: 'var(--text-primary)', 
                                                                 display: 'flex', 
                                                                 alignItems: 'center', 
                                                                 justifyContent: 'space-between',
                                                                 width: '100%',
                                                                 gap: '12px'
                                                             }}>
                                                                 <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                     <img src={`/icons/platforms/${ch.platformId}.svg`} width={18} height={18} alt="" />
                                                                     <span>{ch.accountName}</span>
                                                                 </div>
                                                                 
                                                                 {(() => {
                                                                     // Try to find URL for THIS specific channel in the report
                                                                     let reports = [];
                                                                     try {
                                                                       const reason = (selectedPost as any).failedReason || (selectedPost as any).errorMessage;
                                                                       if (reason && reason.startsWith('[')) reports = JSON.parse(reason);
                                                                     } catch(e) {}
                                                                     const myReport = reports.find((r: any) => r.channelId === ch.id);
                                                                     
                                                                     let finalUrl = myReport?.postUrl;
                                                                     
                                                                     // Fallbacks if API didn't return a direct permalink but it succeeded
                                                                     if (!finalUrl && myReport?.success && myReport?.postId) {
                                                                         if (ch.platformId === 'facebook') finalUrl = `https://facebook.com/${myReport.postId}`;
                                                                         if (ch.platformId === 'youtube') finalUrl = `https://youtube.com/watch?v=${myReport.postId}`;
                                                                         if (ch.platformId === 'tiktok') finalUrl = `https://tiktok.com/@${ch.accountHandle.replace('@', '')}/video/${myReport.postId}`;
                                                                     }

                                                                     if (finalUrl) {
                                                                       return (
                                                                         <a 
                                                                           href={finalUrl} 
                                                                           target="_blank" 
                                                                           rel="noopener noreferrer" 
                                                                           style={{ 
                                                                             fontSize: '11px', 
                                                                             background: '#8B5CF6', 
                                                                             color: 'white', 
                                                                             padding: '6px 12px', 
                                                                             borderRadius: '6px', 
                                                                             textDecoration: 'none',
                                                                             fontWeight: 600,
                                                                             display: 'inline-flex',
                                                                             alignItems: 'center',
                                                                             justifyContent: 'center',
                                                                             gap: '4px',
                                                                             minWidth: '90px',
                                                                             boxShadow: '0 2px 8px rgba(139, 92, 246, 0.3)'
                                                                           }}
                                                                         >
                                                                           SEE POST <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                                                                         </a>
                                                                       );
                                                                     }
                                                                     if (selectedPost?.status === 'publishing') {
                                                                         return (
                                                                             <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#F59E0B', fontSize: '11px', fontWeight: 600 }}>
                                                                                 <div style={{ width: '12px', height: '12px', border: '2px solid #F59E0B', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                                                                                 PUBLISHING...
                                                                             </div>
                                                                         );
                                                                     }

                                                                     return (selectedPost.status === 'published' || selectedPost.status === 'failed') && (
                                                                         <div style={{ padding: '4px', background: channelSuccess ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', borderRadius: '50%' }}>
                                                                             <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: channelSuccess ? '#22C55E' : '#EF4444' }} />
                                                                         </div>
                                                                     );
                                                                 })()}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {(() => {
                                        let reports = [];
                                        try {
                                          const reason = (selectedPost as any).failedReason || (selectedPost as any).errorMessage;
                                          if (reason && reason.startsWith('[')) {
                                            reports = JSON.parse(reason);
                                          }
                                        } catch(e) {}
                                        
                                        if (reports.length > 0) {
                                            return (
                                                <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
                                                    <div style={{ position: 'relative', width: '2px', background: 'var(--border-default)', margin: '4px 6px' }}>
                                                         <div style={{ position: 'absolute', top: 0, left: '-4px', width: '10px', height: '10px', borderRadius: '50%', background: '#8B5CF6', border: '2px solid var(--bg-card)' }} />
                                                    </div>
                                                    <div style={{ flex: 1 }}>
                                                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>Publishing Report</div>
                                                        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                            {reports.map((r: any, idx: number) => {
                                                                 const ch = channels.find(c => c.id === r.channelId);
                                                                 
                                                                 // Suggestion engine
                                                                 let suggestion = "";
                                                                 const msg = (r.message || "").toLowerCase();
                                                                 if (msg.includes("token") || msg.includes("reconnect") || msg.includes("expire") || msg.includes("permission")) {
                                                                   suggestion = "Solution: Go to Settings/Plugs and Reconnect this account. Your access token has likely expired.";
                                                                 } else if (msg.includes("limit") || msg.includes("rate")) {
                                                                   suggestion = "Solution: Platform rate limit hit. Try rescheduling this for 15 minutes later.";
                                                                 } else if (msg.includes("media") || msg.includes("format") || msg.includes("size")) {
                                                                   suggestion = "Solution: Check file format. Try using a standard MP4 for video or JPG for images.";
                                                                 } else if (msg.includes("duplicate")) {
                                                                   suggestion = "Solution: This exact content was recently posted. Try changing the caption slightly.";
                                                                 }

                                                                 return (
                                                                     <div key={idx} style={{ padding: '8px', background: r.success ? 'rgba(34, 197, 94, 0.05)' : 'rgba(239, 68, 68, 0.05)', border: `1px solid ${r.success ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`, borderRadius: '6px', fontSize: '11px' }}>
                                                                         <div style={{ fontWeight: 600, color: r.success ? '#22C55E' : '#EF4444', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                             <img src={`/icons/platforms/${ch?.platformId || (r.platform && r.platform.toLowerCase()) || 'instagram'}.svg`} width={10} height={10} style={{ opacity: 0.8 }} alt="" onError={(e) => e.currentTarget.style.display = 'none'} />
                                                                             {ch?.accountName || r.platform || 'Unknown'} - {r.success ? 'Success' : 'Failed'}
                                                                         </div>
                                                                         <div style={{ color: 'var(--text-secondary)' }}>{r.message || (r.success ? 'Successfully published to platform.' : 'Unknown error')}</div>
                                                                         
                                                                         {suggestion && (
                                                                           <div style={{ marginTop: '6px', padding: '4px 6px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', color: '#8B5CF6', fontWeight: 600, borderLeft: '2px solid #8B5CF6' }}>
                                                                             {suggestion}
                                                                           </div>
                                                                         )}

                                                                         {r.postUrl && <a href={r.postUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#3B82F6', marginTop: '4px', display: 'inline-block' }}>View Live Post ↗</a>}
                                                                     </div>
                                                                 );
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        }

                                        // Fallback legacy display
                                        if (selectedPost.status === 'published') {
                                           return (
                                                <div style={{ display: 'flex', gap: '12px' }}>
                                                    <div style={{ position: 'relative', width: '2px', background: '#22C55E', margin: '4px 6px' }}>
                                                         <div style={{ position: 'absolute', top: 0, left: '-4px', width: '10px', height: '10px', borderRadius: '50%', background: '#22C55E', border: '2px solid var(--bg-card)' }} />
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#22C55E' }}>Published Successfully</div>
                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>The post was delivered to all selected platforms.</div>
                                                    </div>
                                                </div>
                                           );
                                        }

                                        if (selectedPost.status === 'failed') {
                                           return (
                                                <div style={{ display: 'flex', gap: '12px' }}>
                                                    <div style={{ position: 'relative', width: '2px', background: '#EF4444', margin: '4px 6px' }}>
                                                         <div style={{ position: 'absolute', top: 0, left: '-4px', width: '10px', height: '10px', borderRadius: '50%', background: '#EF4444', border: '2px solid var(--bg-card)' }} />
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#EF4444' }}>Publishing Failed</div>
                                                        <div style={{ fontSize: '11px', color: '#EF4444' }}>{(selectedPost as any).failedReason || (selectedPost as any).errorMessage || 'Unknown error occurred.'}</div>
                                                    </div>
                                                </div>
                                           );
                                        }

                                        return null;
                                    })()}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Could not load post details.</div>
                    )}
                </div>

                {/* Modal Footer */}
                <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-default)', display: 'flex', gap: '10px', justifyContent: 'space-between', background: 'var(--bg-elevated)' }}>
                    <div>
                        {selectedPost && selectedPost.status !== 'published' && selectedPost.status !== 'publishing' && (
                            <button 
                                onClick={async () => {
                                    if (!confirm('Are you sure you want to delete this scheduled post? This action cannot be undone.')) return;
                                    try {
                                        const res = await fetch(`/api/scheduling/posts?id=${selectedPost.id}`, { method: 'DELETE' });
                                        if (res.ok) {
                                            setShowDetailModal(false);
                                            setSelectedPost(null);
                                            fetchEvents();
                                        } else {
                                            const err = await res.json().catch(() => ({}));
                                            alert(err.error || 'Failed to delete post');
                                        }
                                    } catch {
                                        alert('Failed to delete post. Please try again.');
                                    }
                                }} 
                                style={{ 
                                    padding: '8px 16px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.3)', 
                                    background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', fontSize: '13px', fontWeight: 600, 
                                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                                    transition: 'all 0.2s',
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'; e.currentTarget.style.borderColor = '#EF4444'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'; e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)'; }}
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                                Delete Post
                            </button>
                        )}
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button onClick={() => { setShowDetailModal(false); setSelectedPost(null); }} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-secondary)', fontSize: '13px', cursor: 'pointer' }}>Close</button>
                        {selectedPost?.status !== 'published' && (
                            <button onClick={() => router.push(`/schedule/create?edit=${selectedEvent?.postId}`)} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#8B5CF6', color: 'white', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>Edit Post</button>
                        )}
                    </div>
                </div>
              </div>
            </div>
          )}

          {/* Free User Subscribe Modal */}
          {showSubscribeModal && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)' }} onClick={() => setShowSubscribeModal(false)}>
              <div onClick={e => e.stopPropagation()} style={{ width: '440px', maxWidth: '92%', background: 'var(--bg-card)', borderRadius: '24px', border: '1px solid rgba(139, 92, 246, 0.3)', padding: '40px 32px', textAlign: 'center', boxShadow: '0 30px 80px rgba(139, 92, 246, 0.2)' }}>
                <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 8px 30px rgba(139, 92, 246, 0.4)' }}>
                  <Sparkles size={32} color="white" />
                </div>
                <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>Unlock AI-Powered Scheduling</h2>
                <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '24px', maxWidth: '340px', margin: '0 auto 24px' }}>
                  Schedule posts across Instagram, Facebook, YouTube, TikTok & more — all powered by our AI Marko Co-Pilot. Start at just <strong style={{ color: '#8B5CF6' }}>$20/month</strong>.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <button onClick={() => router.push('/growth-plan')} style={{ padding: '14px 24px', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #8B5CF6, #7C3AED)', color: 'white', fontWeight: 700, fontSize: '15px', cursor: 'pointer', boxShadow: '0 4px 20px rgba(139, 92, 246, 0.4)' }}>🚀 View Plans & Subscribe</button>
                  <button onClick={() => setShowSubscribeModal(false)} style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-muted)', fontSize: '13px', cursor: 'pointer' }}>Maybe Later</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
