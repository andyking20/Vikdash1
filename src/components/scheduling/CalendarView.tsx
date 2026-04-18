'use client';

// ============================================================
// VikDash Scheduling — Calendar View Component
// Day / Week / Month calendar with post cards
// © VikDash. All rights reserved.
// ============================================================

import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { CalendarViewType, CalendarEvent, PlatformId } from '@/types/scheduling';
import { PLATFORM_CONFIGS } from '@/types/scheduling';

interface CalendarViewProps {
  events: CalendarEvent[];
  view: CalendarViewType;
  currentDate: Date;
  onDateChange: (date: Date) => void;
  onViewChange: (view: CalendarViewType) => void;
  onEventClick: (event: CalendarEvent) => void;
  onSlotClick: (date: Date, hour: number) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getWeekDates(date: Date): Date[] {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return Array.from({ length: 7 }, (_, i) => {
    const dd = new Date(monday);
    dd.setDate(monday.getDate() + i);
    return dd;
  });
}

function getMonthDates(date: Date): Date[] {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

  const dates: Date[] = [];
  for (let i = -startDay; i <= lastDay.getDate() + (6 - (lastDay.getDay() === 0 ? 6 : lastDay.getDay() - 1)); i++) {
    const d = new Date(year, month, i + 1);
    dates.push(d);
  }
  return dates;
}

function getWeekNumber(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
}

function formatTime(hour: number): string {
  if (hour === 0) return '12:00 AM';
  if (hour < 12) return `${hour}:00 AM`;
  if (hour === 12) return '12:00 PM';
  return `${hour - 12}:00 PM`;
}

function getPlatformColor(platformId: PlatformId): string {
  return PLATFORM_CONFIGS[platformId]?.color || '#666';
}

function getPlatformIconPath(platformId: PlatformId): string {
  return PLATFORM_CONFIGS[platformId]?.icon || '/icons/platforms/instagram.svg';
}

const statusColors: Record<string, string> = {
  draft: '#71717A',
  scheduled: '#3B82F6',
  publishing: '#F59E0B',
  published: '#22C55E',
  failed: '#EF4444',
  repeated: '#8B5CF6',
};

// ── Mini Post Card on Calendar ──
function EventCard({ event, compact, onClick }: { event: CalendarEvent; compact?: boolean; onClick: () => void }) {
  const mainPlatform = event.platforms[0];
  const color = mainPlatform ? getPlatformColor(mainPlatform) : '#666';
  const statusColor = statusColors[event.status] || '#71717A';

  return (
    <div
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        padding: compact ? '4px' : '6px 8px',
        borderRadius: '6px',
        background: `${color}15`,
        border: `1px solid ${color}`,
        cursor: 'pointer',
        fontSize: compact ? '11px' : '13px',
        color: 'var(--text-primary)',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
        transition: 'all 0.15s ease',
        marginBottom: '2px',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = `${color}25`;
        e.currentTarget.style.transform = 'scale(1.01)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = `${color}15`;
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      <div style={{ 
        width: '8px', 
        height: '8px', 
        borderRadius: '50%', 
        background: statusColor, 
        flexShrink: 0,
        boxShadow: event.status === 'scheduled' || event.status === 'publishing' ? `0 0 8px ${statusColor}` : 'none',
        animation: event.status === 'publishing' ? 'pulse 1.5s infinite' : 'none'
      }} />
      <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
        {event.platforms.map((p, i) => (
          <img key={`${p}-${i}`} src={getPlatformIconPath(p)} alt="" width={compact ? 12 : 14} height={compact ? 12 : 14} style={{ borderRadius: '2px', flexShrink: 0 }} />
        ))}
      </div>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', marginLeft: '4px', fontWeight: 500 }}>
        {event.preview?.slice(0, compact ? 15 : 25) || event.title.slice(0, compact ? 15 : 25)}
      </span>
      <style>{`
        @keyframes pulse {
          0% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.2); }
          100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

export default function CalendarView({
  events, view, currentDate, onDateChange, onViewChange, onEventClick, onSlotClick,
}: CalendarViewProps) {
  const weekDates = useMemo(() => getWeekDates(currentDate), [currentDate]);
  const monthDates = useMemo(() => getMonthDates(currentDate), [currentDate]);
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Auto-scroll to current time on mount or view change
  React.useEffect(() => {
    if (containerRef.current && (view === 'week' || view === 'day')) {
        const now = new Date();
        const hour = now.getHours();
        const scrollPos = (hour * 48) - 150; // Each row is 48px
        containerRef.current.scrollTop = Math.max(0, scrollPos);
    }
  }, [view, currentDate]);

  const navigate = (dir: number) => {
    const d = new Date(currentDate);
    if (view === 'day') d.setDate(d.getDate() + dir);
    else if (view === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setMonth(d.getMonth() + dir);
    onDateChange(d);
  };

  // Use local date strings for comparison to avoid UTC timezone shift
  const toLocalDateStr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  const getEventsForDateHour = (date: Date, hour: number) => {
    const dateStr = toLocalDateStr(date);
    return events.filter(e => {
      const eventDate = new Date(e.start);
      return toLocalDateStr(eventDate) === dateStr && eventDate.getHours() === hour;
    });
  };

  const getEventsForDate = (date: Date) => {
    const dateStr = toLocalDateStr(date);
    return events.filter(e => toLocalDateStr(new Date(e.start)) === dateStr);
  };

  const formatDateRange = () => {
    if (view === 'day') {
      return currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    }
    if (view === 'week') {
      const start = weekDates[0];
      const end = weekDates[6];
      return `Week ${getWeekNumber(currentDate)} > ${start.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}`;
    }
    return currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* Calendar Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 0',
        marginBottom: '8px',
        flexWrap: 'wrap',
        gap: '8px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px' }}>
            <ChevronLeft size={20} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', minWidth: '160px' }}>
              {formatDateRange()}
            </span>
            <input 
              type="date" 
              value={isNaN(currentDate.getTime()) ? '' : currentDate.toISOString().split('T')[0]} 
              onChange={(e) => {
                if (e.target.value) {
                  const [y, m, d] = e.target.value.split('-');
                  onDateChange(new Date(parseInt(y), parseInt(m) - 1, parseInt(d)));
                }
              }} 
              style={{
                padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: '12px', outline: 'none', cursor: 'pointer'
              }}
            />
          </div>
          <button onClick={() => navigate(1)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px' }}>
            <ChevronRight size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '2px', background: 'var(--bg-elevated)', borderRadius: '8px', padding: '2px' }}>
          {(['day', 'week', 'month'] as CalendarViewType[]).map(v => (
            <button
              key={v}
              onClick={() => onViewChange(v)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: view === v ? 'var(--bg-card)' : 'transparent',
                color: view === v ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
                textTransform: 'capitalize',
                transition: 'all 0.15s',
              }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Body */}
      <div 
        ref={containerRef}
        style={{
          flex: 1,
          overflow: 'auto',
          borderRadius: '12px',
          border: '1px solid rgba(255, 255, 255, 0.25)',
          background: 'var(--bg-card)',
          '--border-default': 'rgba(255, 255, 255, 0.15)',
        } as React.CSSProperties}>
        {/* ── Week / Day View ── */}
        {(view === 'week' || view === 'day') && (
          <div style={{ minWidth: view === 'week' ? '700px' : 'auto' }}>
            {/* Day Headers */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: view === 'week' ? '70px repeat(7, 1fr)' : '70px 1fr',
              borderBottom: '1px solid var(--border-default)',
              position: 'sticky',
              top: 0,
              background: 'var(--bg-card)',
              zIndex: 10,
            }}>
              <div style={{ padding: '8px', borderRight: '1px solid var(--border-default)' }} />
              {(view === 'week' ? weekDates : [currentDate]).map((date, i) => {
                const isToday = date.toDateString() === new Date().toDateString();
                return (
                  <div key={i} style={{
                    padding: '10px 8px',
                    textAlign: 'center',
                    borderRight: i < (view === 'week' ? 6 : 0) ? '1px solid var(--border-default)' : 'none',
                    background: isToday ? 'rgba(139, 92, 246, 0.08)' : 'transparent',
                  }}>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      {view === 'week' ? DAYS_SHORT[i] : DAYS[date.getDay() === 0 ? 6 : date.getDay() - 1]}
                    </div>
                    <div style={{
                      fontSize: '18px',
                      fontWeight: 600,
                      color: isToday ? '#8B5CF6' : 'var(--text-primary)',
                      marginTop: '2px',
                    }}>
                      {date.getDate()}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Time Grid */}
            {HOURS.map(hour => (
              <div
                key={hour}
                style={{
                  display: 'grid',
                  gridTemplateColumns: view === 'week' ? '70px repeat(7, 1fr)' : '70px 1fr',
                  minHeight: '48px',
                  borderBottom: '1px solid var(--border-default)',
                }}
              >
                <div style={{
                  padding: '6px 10px',
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  borderRight: '1px solid var(--border-default)',
                  textAlign: 'right',
                }}>
                  {formatTime(hour)}
                </div>
                {(view === 'week' ? weekDates : [currentDate]).map((date, dayIdx) => {
                  const dayEvents = getEventsForDateHour(date, hour);
                  return (
                    <div
                      key={dayIdx}
                      onClick={() => onSlotClick(date, hour)}
                      style={{
                        padding: '2px 4px',
                        borderRight: dayIdx < (view === 'week' ? 6 : 0) ? '1px solid var(--border-default)' : 'none',
                        cursor: 'pointer',
                        transition: 'background 0.15s',
                        minHeight: '48px',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(139, 92, 246, 0.05)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      {dayEvents.map(event => (
                        <EventCard
                          key={event.id}
                          event={event}
                          compact={view === 'week'}
                          onClick={() => onEventClick(event)}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* ── Month View ── */}
        {view === 'month' && (
          <div>
            {/* Day Headers */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              borderBottom: '1px solid var(--border-default)',
              position: 'sticky',
              top: 0,
              background: 'var(--bg-card)',
              zIndex: 10,
            }}>
              {DAYS_SHORT.map(day => (
                <div key={day} style={{
                  padding: '12px 10px',
                  textAlign: 'center',
                  fontSize: '13px',
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  fontWeight: 600,
                }}>
                  {day}
                </div>
              ))}
            </div>

            {/* Date Cells */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
              {monthDates.map((date, i) => {
                const isCurrentMonth = date.getMonth() === currentDate.getMonth();
                const isToday = date.toDateString() === new Date().toDateString();
                const dayEvents = getEventsForDate(date);

                return (
                  <div
                    key={i}
                    onClick={() => onSlotClick(date, 9)}
                    style={{
                      minHeight: '80px',
                      padding: '4px',
                      borderRight: (i + 1) % 7 !== 0 ? '1px solid var(--border-default)' : 'none',
                      borderBottom: '1px solid var(--border-default)',
                      opacity: isCurrentMonth ? 1 : 0.3,
                      cursor: 'pointer',
                      background: isToday ? 'rgba(139, 92, 246, 0.05)' : 'transparent',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={(e) => { if (isCurrentMonth) e.currentTarget.style.background = 'rgba(139, 92, 246, 0.08)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = isToday ? 'rgba(139, 92, 246, 0.05)' : 'transparent'; }}
                  >
                    <div style={{
                      fontSize: '14px',
                      fontWeight: isToday ? 700 : 400,
                      color: isToday ? '#8B5CF6' : 'var(--text-secondary)',
                      marginBottom: '4px',
                    }}>
                      {date.getDate()}
                    </div>
                    {dayEvents.slice(0, 3).map(event => (
                      <EventCard
                        key={event.id}
                        event={event}
                        compact
                        onClick={() => onEventClick(event)}
                      />
                    ))}
                    {dayEvents.length > 3 && (
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', padding: '2px 4px' }}>
                        +{dayEvents.length - 3} more
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
