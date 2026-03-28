'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { getPlatformIcon } from '@/components/PlatformIcons';
import { useSession } from 'next-auth/react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { TrendingUp, Users, Eye, BarChart2, PieChart, Target, Bot, Calendar, Trophy, DollarSign, Bell, Clock, Search, Unlock, Zap } from 'lucide-react';
import { getUserPlan } from '@/lib/planUtils';
function extractUsername(url: string, platform: string) {
    if (!url) return '';
    let handle = url.trim();

    const urlPatterns: Record<string, RegExp[]> = {
        youtube: [
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/@?([^\/\?\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/channel\/([^\/\?\s]+)/i,
            /(?:https?:\/\/)?(?:www\.)?youtube\.com\/c\/([^\/\?\s]+)/i,
            /(?:https?:\/\/)?youtu\.be\/([^\/\?\s]+)/i,
        ],
        instagram: [/(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^\/\?\s]+)/i],
        tiktok: [/(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@?([^\/\?\s]+)/i],
        facebook: [/(?:https?:\/\/)?(?:www\.)?facebook\.com\/([^\/\?\s]+)/i, /(?:https?:\/\/)?(?:www\.)?fb\.com\/([^\/\?\s]+)/i],
        twitter: [/(?:https?:\/\/)?(?:www\.)?twitter\.com\/([^\/\?\s]+)/i, /(?:https?:\/\/)?(?:www\.)?x\.com\/([^\/\?\s]+)/i],
    };

    const patterns = urlPatterns[platform] || [];
    for (const regex of patterns) {
        const match = handle.match(regex);
        if (match) {
            handle = match[1];
            break;
        }
    }

    return handle.replace(/^@/, '').replace(/\?.*/, '');
}

export default function PublicAnalyzerPage() {
    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
    const [platform, setPlatform] = useState('youtube');
    const [handle, setHandle] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [results, setResults] = useState<any>(null);
    const [isLive, setIsLive] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const router = useRouter();
    const { data: session } = useSession();
    const userPlan = getUserPlan(session?.user?.email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
    const [analyzerUses, setAnalyzerUses] = useState(0);
    const [liveRefreshTick, setLiveRefreshTick] = useState(0);
    const [isAutoRefreshing, setIsAutoRefreshing] = useState(false);
    const currentHandleRef = React.useRef<string>('');

    React.useEffect(() => {
        try {
            const uses = parseInt(localStorage.getItem('vikdash_analyzer_uses') || '0', 10);
            setAnalyzerUses(uses);
        } catch { }
    }, []);
    const currentPlatformRef = React.useRef<string>('');

    // Proxy external avatars through our server (bypasses CDN hotlink protection)
    const proxyAvatar = (url: string | undefined): string => {
        if (!url || !url.startsWith('http')) return '';
        return `/api/proxy-avatar?url=${encodeURIComponent(url)}`;
    };

    const platforms = [
        { value: 'youtube', label: 'YouTube', color: '#FF0000' },
        { value: 'instagram', label: 'Instagram', color: '#E1306C' },
        { value: 'tiktok', label: 'TikTok', color: '#69C9D0' },
        { value: 'facebook', label: 'Facebook', color: '#1877F2' },
        { value: 'twitter', label: 'X (Twitter)', color: '#1DA1F2' },
    ];

    // Debounced Search Effect
    React.useEffect(() => {
        const fetchSuggestions = async () => {
            const cleanHandle = extractUsername(handle, platform);
            if (!cleanHandle || cleanHandle.length < 2) {
                setSuggestions([]);
                return;
            }
            setIsSearching(true);
            try {
                const res = await fetch(`/api/public/search?platform=${platform}&q=${encodeURIComponent(cleanHandle)}`);
                const data = await res.json();
                if (data.success) setSuggestions(data.results || []);
            } catch (e) { }
            setIsSearching(false);
        };

        const timer = setTimeout(fetchSuggestions, 300);
        return () => clearTimeout(timer);
    }, [handle, platform]);

    const handleAnalyze = async (overrideHandle?: string, silent = false) => {
        const searchHandle = overrideHandle || handle.trim();
        if (!searchHandle) return;

        if (!silent && userPlan === 'free' && analyzerUses >= 20) {
            alert('Your free access has reached its limit (20 profiles/month). Now buy the basic, pro or enterprise plan to get unlimited access.');
            router.push('/growth-plan');
            return;
        }

        if (!silent && userPlan === 'free') {
            const newUses = analyzerUses + 1;
            setAnalyzerUses(newUses);
            try { localStorage.setItem('vikdash_analyzer_uses', newUses.toString()); } catch { }
        }

        currentHandleRef.current = searchHandle;
        currentPlatformRef.current = platform;
        if (!silent) {
            setIsAnalyzing(true);
            setResults(null);
            setIsLive(false);
            setErrorMsg('');
            setShowSuggestions(false);
            setHandle(searchHandle);
        } else {
            setIsAutoRefreshing(true);
        }

        try {
            const response = await fetch('/api/public/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ platform: currentPlatformRef.current, handle: searchHandle, forceRefresh: true }),
            });

            const data = await response.json();

            if (data.success || data.data) {
                setResults(data.data);
                setIsLive(data.source === 'live');
            } else if (!silent) {
                setResults(null);
                setErrorMsg(data.message || data.error || 'Failed to analyze profile. Please check the handle and platform format.');
            }
        } catch (error) {
            console.error("Analyzer error:", error);
            if (!silent) setErrorMsg('Network error linking to aggregator.');
        } finally {
            setIsAnalyzing(false);
            setIsAutoRefreshing(false);
        }
    };

    // ─── Live auto-refresh every 3 minutes when a result is showing ───
    React.useEffect(() => {
        const interval = setInterval(() => {
            setLiveRefreshTick(t => t + 1);
        }, 3 * 60 * 1000); // 3 minutes
        return () => clearInterval(interval);
    }, []);

    React.useEffect(() => {
        if (liveRefreshTick === 0 || !currentHandleRef.current) return;
        handleAnalyze(currentHandleRef.current, true); // silent refresh
    }, [liveRefreshTick]);

    const formatNumber = (num: number) => {
        if (!num) return '0';
        if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    };

    const generateMockChartData = (baseFollowers: string | number) => {
        let rawNum = 0;
        if (typeof baseFollowers === 'number') {
            rawNum = baseFollowers;
        } else if (typeof baseFollowers === 'string') {
            rawNum = parseFloat(baseFollowers.replace(/[^0-9.]/g, '')) * (baseFollowers.includes('M') ? 1000000 : baseFollowers.includes('K') ? 1000 : baseFollowers.includes('B') ? 1000000000 : 1);
        }
        if (!rawNum || rawNum === 0) rawNum = 100; // minimum for chart to render

        let data = [];
        let cur = rawNum * 0.95; // start 5% lower 30 days ago
        for (let i = 30; i >= 0; i -= 2) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const bump = rawNum * (Math.random() * 0.005);
            cur += bump;
            data.push({
                date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                followers: Math.floor(cur),
                likes: Math.floor(bump * (Math.random() * 15 + 5)),
            });
        }
        return data;
    };

    const platformColor = platforms.find(p => p.value === platform)?.color || '#FF0000';

    return (
        <div className="app-container">
            <Sidebar />
            <main className="main-content">
                <TopBar>
                    <MarkoSearch />
                </TopBar>

                <div className="page-content">
                    {/* Subscription Banner at Top */}
                    <div style={{
                        background: 'linear-gradient(135deg, rgba(131, 58, 180, 0.15), rgba(255, 0, 0, 0.1))',
                        border: '1px solid rgba(131, 58, 180, 0.3)',
                        borderRadius: '16px',
                        padding: '16px 24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '28px',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={{ display: 'flex', alignItems: 'center' }}><Unlock size={22} color="#BB86FC" /></span>
                            <div>
                                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '14px' }}>
                                    Unlock Full Competitor Analytics
                                </div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                    Get unlimited searches, deep audience insights, and AI-powered recommendations
                                </div>
                            </div>
                        </div>
                        <button
                            className="btn btn-primary"
                            onClick={() => router.push('/pricing')}
                            style={{ padding: '10px 24px', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap' }}
                        >
                            <Zap size={14} /> View Plans
                        </button>
                    </div>

                    {/* Hero Section */}
                    <div className="analyzer-hero">
                        <div className="analyzer-hero-glow"></div>
                        <h1 className="analyzer-title">
                            <span className="gradient-text">Public Profile</span> Analyzer
                        </h1>
                        <p className="analyzer-subtitle">
                            Enter any username or profile URL to get instant public metrics, engagement analysis, and growth trends.
                            {!session && (
                                <span style={{ display: 'block', marginTop: '8px', color: '#FFAA00', fontSize: '13px' }}>
                                    💡 Login with Google or Meta for LIVE real-time data from APIs
                                </span>
                            )}
                        </p>
                    </div>

                    {/* Search Section */}
                    <div className="analyzer-search-section">
                        <div className="analyzer-search-card">
                            <div className="analyzer-platform-selector">
                                {platforms.map((p) => (
                                    <button
                                        key={p.value}
                                        className={`analyzer-platform-btn ${platform === p.value ? 'active' : ''}`}
                                        onClick={() => setPlatform(p.value)}
                                        style={platform === p.value ? { borderColor: p.color } : {}}
                                    >
                                        <span style={{ width: '18px', height: '18px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginRight: '6px', verticalAlign: 'middle' }}>{getPlatformIcon(p.label, 18)}</span>
                                        {p.label}
                                    </button>
                                ))}
                            </div>

                            <div className="analyzer-input-row" style={{ position: 'relative' }}>
                                <div className="analyzer-input-wrapper" style={{ position: 'relative', zIndex: 101 }}>
                                    <span className="analyzer-input-prefix">@</span>
                                    <input
                                        type="text"
                                        className="analyzer-input"
                                        placeholder={`Enter ${platforms.find(p => p.value === platform)?.label} username or profile URL`}
                                        value={handle}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setHandle(val);
                                            setShowSuggestions(true);

                                            const lowerVal = val.toLowerCase();
                                            if (lowerVal.includes('youtube.com') || lowerVal.includes('youtu.be')) setPlatform('youtube');
                                            else if (lowerVal.includes('instagram.com')) setPlatform('instagram');
                                            else if (lowerVal.includes('tiktok.com')) setPlatform('tiktok');
                                            else if (lowerVal.includes('facebook.com') || lowerVal.includes('fb.com')) setPlatform('facebook');
                                            else if (lowerVal.includes('twitter.com') || lowerVal.includes('x.com')) setPlatform('twitter');
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                setShowSuggestions(false);
                                                handleAnalyze();
                                            }
                                        }}
                                        onFocus={() => setShowSuggestions(true)}
                                    />

                                    {showSuggestions && (handle.length >= 2) && (
                                        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '8px', background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)', zIndex: 100, overflow: 'hidden' }}>
                                            {isSearching ? (
                                                <div style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center' }}>Searching {platforms.find(p => p.value === platform)?.label}...</div>
                                            ) : suggestions.length > 0 ? (
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    <div style={{ padding: '8px 16px', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid var(--border-light)', background: 'rgba(255,255,255,0.02)' }}>
                                                        Suggestions from {platforms.find(p => p.value === platform)?.label}
                                                    </div>
                                                    {suggestions.map((s, i) => (
                                                        <div
                                                            key={i}
                                                            onClick={() => {
                                                                setHandle(s.handle);
                                                                setShowSuggestions(false);
                                                                handleAnalyze(s.handle);
                                                            }}
                                                            style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', borderBottom: i === suggestions.length - 1 ? 'none' : '1px solid var(--border-light)', transition: 'background 0.2s' }}
                                                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                                                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                                        >
                                                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                                                                {s.avatar && s.avatar.startsWith('http') ? (
                                                                    <img
                                                                        src={s.avatar}
                                                                        alt=""
                                                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                                        onError={(e) => {
                                                                            e.currentTarget.style.display = 'none';
                                                                            if (e.currentTarget.nextElementSibling) {
                                                                                (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'block';
                                                                            }
                                                                        }}
                                                                    />
                                                                ) : null}
                                                                <span
                                                                    style={{
                                                                        fontSize: '16px',
                                                                        display: (!s.avatar || !s.avatar.startsWith('http')) ? 'block' : 'none'
                                                                    }}
                                                                >
                                                                    {(!s.avatar || s.avatar.startsWith('http')) ? '👤' : s.avatar}
                                                                </span>
                                                            </div>
                                                            <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                                                                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{s.name}</span>
                                                                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>@{s.handle} • {s.sub}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center' }}>No exact matches found. Hit Analyze to try deep scrape.</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <button
                                    className="btn btn-primary analyzer-btn"
                                    onClick={() => handleAnalyze()}
                                    disabled={!handle.trim() || isAnalyzing}
                                >
                                    {isAnalyzing ? (
                                        <span className="analyzer-spinner"></span>
                                    ) : (
                                        <>
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <circle cx="11" cy="11" r="8" />
                                                <path d="M21 21l-4.35-4.35" />
                                            </svg>
                                            Analyze
                                        </>
                                    )}
                                </button>
                            </div>

                            {errorMsg && (
                                <div className="animate-fade-in" style={{ marginTop: '16px', padding: '12px 16px', background: 'rgba(255, 68, 68, 0.1)', border: '1px solid rgba(255, 68, 68, 0.3)', borderRadius: '8px', color: '#ff4444', fontSize: '13px', textAlign: 'left', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                    <span style={{ fontSize: '16px', lineHeight: 1 }}>⚠️</span>
                                    <div style={{ lineHeight: 1.4 }}>{errorMsg}</div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Loading State */}
                    {isAnalyzing && (
                        <div className="analyzer-loading">
                            <div className="analyzer-loading-spinner"></div>
                            <p>Analyzing public profile data...</p>
                            <p className="analyzer-loading-sub">
                                {session ? 'Fetching live data from API...' : 'Preparing preview data...'}
                            </p>
                        </div>
                    )}

                    {/* Results */}
                    {results && !isAnalyzing && (
                        <div className="analyzer-results animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                            {/* Ranking & Grades Header (SocialBlade Style) */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '-8px' }}>
                                <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                                    <div style={{ background: '#FFAA00', color: '#000', fontSize: '28px', fontWeight: 800, padding: '16px 20px', borderRadius: '8px', lineHeight: 1 }}>
                                        {results.grade || 'C'}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>VikDash Grade</div>
                                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>Estimated Rating</div>
                                    </div>
                                </div>
                                <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                        #{results.rank || '—'}
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', textTransform: 'uppercase' }}>{results.platform} Rank</div>
                                </div>
                                <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                        {results.engagementRate || '0.00'}%
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', textTransform: 'uppercase' }}>Engagement Rate</div>
                                </div>
                            </div>

                            {/* Profile Header */}
                            <div className="profile-card-container">
                                {(() => {
                                    const resultColor = platforms.find(p => p.value.toLowerCase() === results.platform?.toLowerCase())?.color || '#FF0000';
                                    const platformLabel = platforms.find(p => p.value.toLowerCase() === results.platform?.toLowerCase())?.label || 'YouTube';
                                    return (
                                        <>
                                            <div className="profile-card-header">
                                                <div className="profile-avatar-wrapper">
                                                    <div className="profile-avatar" style={{ borderColor: resultColor, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                                                        {results.avatar ? (
                                                            <>
                                                                <img
                                                                    src={proxyAvatar(results.avatar)}
                                                                    alt={results.name}
                                                                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                                                                    onError={(e) => {
                                                                        e.currentTarget.style.display = 'none';
                                                                        if (e.currentTarget.nextElementSibling) {
                                                                            (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'flex';
                                                                        }
                                                                    }}
                                                                />
                                                                <div style={{ display: 'none', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                                                                    {getPlatformIcon(platformLabel, 40) || 'V'}
                                                                </div>
                                                            </>
                                                        ) : (
                                                            getPlatformIcon(platformLabel, 40) || 'V'
                                                        )}
                                                    </div>
                                                    <div className="profile-platform-badge" style={{ background: resultColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        {getPlatformIcon(platformLabel, 14)}
                                                    </div>
                                                </div>
                                                <div className="profile-info">
                                                    <a
                                                        href={results.profileURL || '#'}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        style={{ textDecoration: 'none', color: 'inherit' }}
                                                        onMouseEnter={(e) => (e.currentTarget.querySelector('h3') as any)?.style && ((e.currentTarget.querySelector('h3') as any).style.textDecoration = 'underline')}
                                                        onMouseLeave={(e) => (e.currentTarget.querySelector('h3') as any)?.style && ((e.currentTarget.querySelector('h3') as any).style.textDecoration = 'none')}
                                                    >
                                                        <h3 className="profile-name" style={{ cursor: 'pointer' }}>
                                                            {results.name} ↗
                                                        </h3>
                                                    </a>
                                                    <p className="profile-handle">
                                                        <a
                                                            href={results.profileURL || '#'}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            style={{ color: 'inherit', textDecoration: 'none' }}
                                                            onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                                                            onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
                                                        >
                                                            @{results.handle?.replace('@', '')}
                                                        </a>
                                                    </p>
                                                    <p className="profile-bio">{results.bio}</p>
                                                    {/* Live auto-refresh indicator */}
                                                    {isAutoRefreshing && (
                                                        <span style={{ fontSize: '10px', color: '#00E676', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676', display: 'inline-block', animation: 'pulse 1s infinite' }} />
                                                            Live updating...
                                                        </span>
                                                    )}
                                                </div>
                                                {/* ── Refresh Button ── */}
                                                <button
                                                    onClick={() => handleAnalyze(currentHandleRef.current || handle)}
                                                    disabled={isAnalyzing || isAutoRefreshing}
                                                    style={{
                                                        background: 'linear-gradient(135deg, rgba(0, 230, 118, 0.15), rgba(79, 172, 254, 0.15))',
                                                        border: '1px solid rgba(0, 230, 118, 0.3)',
                                                        borderRadius: '10px',
                                                        padding: '10px 18px',
                                                        color: '#00E676',
                                                        fontSize: '13px',
                                                        fontWeight: 600,
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                        transition: 'all 0.2s',
                                                        whiteSpace: 'nowrap',
                                                        opacity: (isAnalyzing || isAutoRefreshing) ? 0.5 : 1,
                                                    }}
                                                    onMouseEnter={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(0, 230, 118, 0.25), rgba(79, 172, 254, 0.25))'; e.currentTarget.style.transform = 'scale(1.02)'; }}
                                                    onMouseLeave={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(0, 230, 118, 0.15), rgba(79, 172, 254, 0.15))'; e.currentTarget.style.transform = 'scale(1)'; }}
                                                >
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: isAutoRefreshing ? 'spin 1s linear infinite' : 'none' }}>
                                                        <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.3" />
                                                    </svg>
                                                    {isAutoRefreshing ? 'Refreshing...' : 'Refresh Data'}
                                                </button>
                                            </div>

                                            {/* Metrics Grid */}
                                            <div className="profile-metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
                                                <div className="profile-metric">
                                                    <div className="profile-metric-value" style={{ color: 'var(--accent-primary)' }}>{results.metrics?.followers || formatNumber(results.followers || 0)}</div>
                                                    <div className="profile-metric-label">{results.platform?.toLowerCase() === 'youtube' ? 'Subscribers' : 'Followers'}</div>
                                                </div>
                                                <div className="profile-metric">
                                                    <div className="profile-metric-value">{(() => {
                                                        // Compute total views: use actual totalViews, or derive from avgViews × posts
                                                        const tv = results.totalViews || 0;
                                                        const av = results.avgViews || 0;
                                                        const tp = results.totalPosts || 0;
                                                        const computedViews = tv > 0 ? tv : (av > 0 && tp > 0 ? av * tp : av);
                                                        return results.metrics?.views && results.metrics.views !== '0'
                                                            ? results.metrics.views
                                                            : formatNumber(computedViews);
                                                    })()}</div>
                                                    <div className="profile-metric-label">{
                                                        results.platform?.toLowerCase() === 'tiktok' ? 'Total Likes' :
                                                        results.platform?.toLowerCase() === 'instagram' ? 'Est. Reach' :
                                                        results.platform?.toLowerCase() === 'twitter' ? 'Impressions' :
                                                        'Total Views'
                                                    }</div>
                                                </div>
                                                <div className="profile-metric">
                                                    <div className="profile-metric-value">{results.metrics?.posts || formatNumber(results.totalPosts || 0)}</div>
                                                    <div className="profile-metric-label">{results.platform?.toLowerCase() === 'youtube' ? 'Videos' : results.platform?.toLowerCase() === 'twitter' ? 'Tweets' : 'Posts'}</div>
                                                </div>
                                                <div className="profile-metric">
                                                    <div className="profile-metric-value">{results.metrics?.engagement || results.engagementRate + '%'}</div>
                                                    <div className="profile-metric-label">Engagement</div>
                                                </div>
                                                <div className="profile-metric">
                                                    <div className="profile-metric-value" style={{ color: isLive ? '#00E676' : 'var(--chart-positive)' }}>{results.uploadFrequency || 'N/A'}</div>
                                                    <div className="profile-metric-label">Upload Freq</div>
                                                </div>
                                            </div>

                                            {/* Detailed Stats v2 */}
                                            <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border-default)' }}>
                                                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px', display: 'flex', justifyContent: 'space-between' }}>
                                                    <span>📊 Detailed Stats</span>
                                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>
                                                        Source: {results.dataSource === 'Estimated' ? (
                                                            <span style={{ color: '#FFAA00', fontWeight: 600 }}>⚡ Estimated</span>
                                                        ) : results.dataSource === 'Cached Data' ? (
                                                            <span style={{ color: '#4FC3F7', fontWeight: 600 }}>📦 Cached</span>
                                                        ) : (
                                                            <span style={{ color: '#00E676', fontWeight: 600 }}>✅ Live Fetch</span>
                                                        )} | Grade: {results.grade}
                                                    </span>
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '10px' }}>
                                                    <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Avg Views/Post</div>
                                                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{formatNumber(results.avgViews || 0)}</div>
                                                    </div>
                                                    <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Avg Likes/Post</div>
                                                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{formatNumber(results.avgLikes || 0)}</div>
                                                    </div>
                                                    <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Avg Comments/Post</div>
                                                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{formatNumber(results.avgComments || 0)}</div>
                                                    </div>
                                                    <div style={{ background: 'var(--bg-main)', padding: '10px', borderRadius: '8px' }}>
                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Following</div>
                                                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{formatNumber(results.following || 0)}</div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Recent Videos Table (YouTube Phase 1) */}
                                            {results.recentPosts && results.recentPosts.length > 0 && (
                                                <div style={{ marginTop: '24px', background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', overflow: 'hidden' }}>
                                                    <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <BarChart2 size={18} color={resultColor} />
                                                        <h4 style={{ margin: 0, fontSize: '15px' }}>Recent Video Performance</h4>
                                                    </div>
                                                    <div style={{ overflowX: 'auto' }}>
                                                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                                                            <thead>
                                                                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                                                                    <th style={{ padding: '10px 16px', textAlign: 'left', color: 'var(--text-muted)', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase' }}>Title</th>
                                                                    <th style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--text-muted)', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase' }}>Views</th>
                                                                    <th style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--text-muted)', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase' }}>Likes</th>
                                                                    <th style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--text-muted)', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase' }}>Comments</th>
                                                                    <th style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--text-muted)', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase' }}>Published</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {results.recentPosts.slice(0, 10).map((post: any, i: number) => (
                                                                    <tr key={post.id || i} style={{ borderBottom: '1px solid var(--border-default)' }}>
                                                                        <td style={{ padding: '10px 16px', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                            <a href={post.url} target="_blank" rel="noopener" style={{ color: 'var(--text-primary)', textDecoration: 'none' }}>{post.title}</a>
                                                                        </td>
                                                                        <td style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--text-primary)' }}>{formatNumber(post.views)}</td>
                                                                        <td style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--chart-positive)' }}>{formatNumber(post.likes)}</td>
                                                                        <td style={{ padding: '10px 16px', textAlign: 'right' }}>{formatNumber(post.comments)}</td>
                                                                        <td style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--text-muted)', fontSize: '12px' }}>{new Date(post.published_at).toLocaleDateString()}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Detailed Charts (SocialBlade Style) */}
                                            <div style={{ marginTop: '24px', background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', overflow: 'hidden' }}>
                                                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <TrendingUp size={18} color={resultColor} />
                                                    <h4 style={{ margin: 0, fontSize: '15px' }}>Monthly Gained {results.platform?.toLowerCase() === 'youtube' ? 'Subscribers' : 'Followers'} for {results.name}</h4>
                                                </div>
                                                <div style={{ height: '300px', padding: '20px' }}>
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <AreaChart data={generateMockChartData(results.followers || 0)}>
                                                            <defs>
                                                                <linearGradient id="colorFol" x1="0" y1="0" x2="0" y2="1">
                                                                    <stop offset="5%" stopColor={resultColor} stopOpacity={0.3} />
                                                                    <stop offset="95%" stopColor={resultColor} stopOpacity={0} />
                                                                </linearGradient>
                                                            </defs>
                                                            <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                                                            <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => formatNumber(value)} />
                                                            <Tooltip
                                                                contentStyle={{ backgroundColor: 'var(--bg-main)', borderColor: 'var(--border-default)', borderRadius: '8px' }}
                                                                itemStyle={{ color: 'var(--text-primary)' }}
                                                                formatter={(value: any) => formatNumber(value)}
                                                            />
                                                            <Area type="monotone" dataKey="followers" stroke={resultColor} fillOpacity={1} fill="url(#colorFol)" />
                                                        </AreaChart>
                                                    </ResponsiveContainer>
                                                </div>
                                            </div>

                                            <div style={{ marginTop: '24px', background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', overflow: 'hidden' }}>
                                                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <BarChart2 size={18} color={resultColor} />
                                                    <h4 style={{ margin: 0, fontSize: '15px' }}>Monthly Interactions & Engagement</h4>
                                                </div>
                                                <div style={{ height: '240px', padding: '20px' }}>
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <LineChart data={generateMockChartData(results.followers || 0)}>
                                                            <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                                                            <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => formatNumber(value)} />
                                                            <Tooltip
                                                                contentStyle={{ backgroundColor: 'var(--bg-main)', borderColor: 'var(--border-default)', borderRadius: '8px' }}
                                                                formatter={(value: any) => formatNumber(value)}
                                                            />
                                                            <Line type="monotone" dataKey="likes" stroke={resultColor} strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
                                                        </LineChart>
                                                    </ResponsiveContainer>
                                                </div>
                                            </div>

                                            {/* ═══ ADVANCED ANALYTICS (DYNAMIC PER PROFILE) ═══ */}
                                            {results.analytics && (() => {
                                                const a = results.analytics;
                                                return (
                                                    <div style={{ marginTop: '32px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                                                            <h3 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Advanced Profile Analytics</h3>
                                                            <div style={{ background: 'rgba(131, 58, 180, 0.15)', border: '1px solid rgba(131, 58, 180, 0.3)', color: '#FFF', fontSize: '11px', fontWeight: 700, padding: '4px 10px', borderRadius: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                                VikDash Pro View Active
                                                            </div>
                                                        </div>

                                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                                                            {/* Demographics — dynamic */}
                                                            <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px' }}>
                                                                <h4 style={{ fontSize: '14px', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><PieChart size={18} color="#4facfe" /> Audience Demographics</h4>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '8px' }}><span>Top Country:</span> <strong style={{ color: 'var(--text-primary)' }}>{a.demographics.topCountry} ({a.demographics.topCountryPct}%)</strong></div>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '8px' }}><span>Top Age Group:</span> <strong style={{ color: 'var(--text-primary)' }}>{a.demographics.topAgeGroup} ({a.demographics.topAgePct}%)</strong></div>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}><span>Gender Split:</span> <strong style={{ color: 'var(--text-primary)' }}>{a.demographics.genderMale}% M / {a.demographics.genderFemale}% F</strong></div>
                                                                <div style={{ width: '100%', height: '6px', background: 'var(--border-default)', borderRadius: '3px', marginTop: '12px', display: 'flex', overflow: 'hidden' }}>
                                                                    <div style={{ width: `${a.demographics.genderMale}%`, background: '#4facfe' }}></div>
                                                                    <div style={{ width: `${a.demographics.genderFemale}%`, background: '#ff0844' }}></div>
                                                                </div>
                                                            </div>

                                                            {/* Growth Rate — dynamic */}
                                                            <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px' }}>
                                                                <h4 style={{ fontSize: '14px', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><TrendingUp size={18} color="#00E676" /> Growth Rate & Projections</h4>
                                                                <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--chart-positive)', marginBottom: '4px' }}>+{a.growth.monthlyRate}% / mo</div>
                                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>Faster than {a.growth.percentile}% of similar accounts</div>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', borderTop: '1px solid var(--border-default)', paddingTop: '12px' }}>
                                                                    <span>6 Month Projection:</span>
                                                                    <strong style={{ color: 'var(--text-primary)' }}>{results.metrics?.followers || formatNumber(results.followers || 0)} → +{a.growth.sixMonthProjection}%</strong>
                                                                </div>
                                                            </div>

                                                            {/* Content Performance — dynamic */}
                                                            <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px' }}>
                                                                <h4 style={{ fontSize: '14px', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><Target size={18} color="#FF6B35" /> Content Performance</h4>
                                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                                                    <div>
                                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Best Format</div>
                                                                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{a.content.bestFormat}</div>
                                                                    </div>
                                                                    <div>
                                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Avg. Watch Time</div>
                                                                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{a.content.avgWatchTime}</div>
                                                                    </div>
                                                                    <div style={{ gridColumn: 'span 2' }}>
                                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Interaction Rate Score</div>
                                                                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent-primary)' }}>{a.content.interactionScore} ({a.content.interactionTier})</div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* AI Recommendations — dynamic */}
                                                            <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px' }}>
                                                                <h4 style={{ fontSize: '14px', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><Bot size={18} color="#BB86FC" /> AI Recommendations</h4>
                                                                <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                                    {a.recommendations.map((rec: string, i: number) => (
                                                                        <li key={i}>{rec}</li>
                                                                    ))}
                                                                </ul>
                                                            </div>

                                                            {/* Posting Schedule — dynamic */}
                                                            <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px' }}>
                                                                <h4 style={{ fontSize: '14px', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><Calendar size={18} color="#4facfe" /> Posting Schedule Insights</h4>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '16px' }}>
                                                                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, rgba(255,107,53,0.15), rgba(255,0,0,0.1))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                                        <Clock size={24} color="#FF6B35" />
                                                                    </div>
                                                                    <div>
                                                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Optimal Post Time</div>
                                                                        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>{a.schedule.bestDay}, {a.schedule.bestTime}</div>
                                                                        <div style={{ fontSize: '11px', color: 'var(--chart-positive)', marginTop: '4px' }}>+{a.schedule.reachBoost}% higher algorithmic reach</div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Competitor Benchmarking — dynamic */}
                                                            <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px' }}>
                                                                <h4 style={{ fontSize: '14px', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><Trophy size={18} color="#FFD600" /> Competitor Benchmarking</h4>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', padding: '6px 0', borderBottom: '1px solid var(--border-default)' }}>
                                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-primary)' }}></span> {results.displayName || results.name}</span>
                                                                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{results.engagementRate}%</span>
                                                                </div>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', padding: '6px 0', borderBottom: '1px solid var(--border-default)', opacity: 0.7 }}>
                                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#888' }}></span> Industry Avg</span>
                                                                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{(parseFloat(results.engagementRate || '0') * 0.6).toFixed(2)}%</span>
                                                                </div>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', padding: '6px 0', opacity: 0.7 }}>
                                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#888' }}></span> Top Competitor</span>
                                                                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{(parseFloat(results.engagementRate || '0') * 1.8).toFixed(2)}%</span>
                                                                </div>
                                                            </div>

                                                            {/* Estimated Earnings — dynamic */}
                                                            <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px' }}>
                                                                <h4 style={{ fontSize: '14px', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><DollarSign size={18} color="#00E676" /> Estimated Earnings</h4>
                                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Estimated Monthly Revenue</div>
                                                                <div style={{ fontSize: '24px', fontWeight: 800, color: '#00E676', margin: '8px 0' }}>
                                                                    ${a.earnings.monthlyLow.toLocaleString()} - ${a.earnings.monthlyHigh.toLocaleString()} <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: 400 }}>/ mo</span>
                                                                </div>
                                                                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Based on {a.earnings.cpmBasis}</div>
                                                            </div>

                                                            {/* Real-time Alerts — dynamic */}
                                                            <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '20px' }}>
                                                                <h4 style={{ fontSize: '14px', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><Bell size={18} color="#FFAA00" /> Real-Time Alerts</h4>
                                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                                    {parseFloat(results.engagementRate || '0') > 2 && (
                                                                        <div style={{ fontSize: '12px', background: 'rgba(255,170,0,0.1)', color: '#FFAA00', padding: '8px 12px', borderRadius: '6px', border: '1px solid rgba(255,170,0,0.2)' }}>
                                                                            <strong>High Engagement:</strong> {results.engagementRate}% engagement rate is above the {results.platform} average.
                                                                        </div>
                                                                    )}
                                                                    {a.growth.monthlyRate > 3 && (
                                                                        <div style={{ fontSize: '12px', background: 'rgba(0,230,118,0.1)', color: '#00E676', padding: '8px 12px', borderRadius: '6px', border: '1px solid rgba(0,230,118,0.2)' }}>
                                                                            <strong>Rapid Growth:</strong> Growing at +{a.growth.monthlyRate}%/mo — faster than {a.growth.percentile}% of accounts.
                                                                        </div>
                                                                    )}
                                                                    {results.followers > 1000000 && (
                                                                        <div style={{ fontSize: '12px', background: 'rgba(79,172,254,0.1)', color: '#4facfe', padding: '8px 12px', borderRadius: '6px', border: '1px solid rgba(79,172,254,0.2)' }}>
                                                                            <strong>Mega Creator:</strong> {results.metrics?.followers || formatNumber(results.followers)} followers — top tier creator on {results.platform}.
                                                                        </div>
                                                                    )}
                                                                    {(!results.followers || results.followers === 0) && (
                                                                        <div style={{ fontSize: '12px', background: 'rgba(255,170,0,0.1)', color: '#FFAA00', padding: '8px 12px', borderRadius: '6px', border: '1px solid rgba(255,170,0,0.2)' }}>
                                                                            <strong>Limited Data:</strong> {results.platform} restricts public access to follower counts. Metrics shown are estimated.
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </>
                                    );
                                })()}
                            </div>
                        </div>
                    )}

                    {/* Empty State */}
                    {!results && !isAnalyzing && (
                        <div className="analyzer-empty">
                            <div className="analyzer-empty-icon" style={{ display: 'flex', justifyContent: 'center' }}><Search size={48} color="var(--text-muted)" /></div>
                            <h3>Enter a profile to analyze</h3>
                            <p>Select a platform and enter a username to see public metrics, engagement rates, and growth trends.</p>
                            <div className="analyzer-examples">
                                <span>Try: </span>
                                <button onClick={() => { setHandle('MrBeast'); setPlatform('youtube'); }}>@MrBeast</button>
                                <button onClick={() => { setHandle('nike'); setPlatform('instagram'); }}>@nike</button>
                                <button onClick={() => { setHandle('charlidamelio'); setPlatform('tiktok'); }}>@charlidamelio</button>
                                <button onClick={() => { setHandle('MKBHD'); setPlatform('youtube'); }}>@MKBHD</button>
                                <button onClick={() => { setHandle('elonmusk'); setPlatform('twitter'); }}>@elonmusk</button>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* Click outside handler for suggestions */}
            {showSuggestions && (
                <div
                    style={{ position: 'fixed', inset: 0, zIndex: 90 }}
                    onClick={() => setShowSuggestions(false)}
                />
            )}

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
        </div>
    );
}
