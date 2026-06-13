'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { getPlatformIcon } from '@/components/PlatformIcons';
import { useSession, signIn } from 'next-auth/react';
import { getUserPlan } from '@/lib/planUtils';
import {
    Users, UserCheck, Image, Heart, MapPin, Share2,
    MessageSquare, Eye, Play, LineChart, Trophy, Target,
    FileText, Search, Unlock, Save, RefreshCw, Loader2, Rocket
} from 'lucide-react';

// --- Plan Limits ---
const PLAN_LIMITS: Record<string, number> = { free: 1, starter: 2, basic: 2, pro: 5, max: 999999, enterprise: 999999 };

// --- Multi-account storage helpers ---
type SavedAccount = { username: string; data: any; lastFetched: string };

function loadPlatformAccounts(platform: string): SavedAccount[] {
    try {
        const raw = localStorage.getItem(`vikdash_accounts_${platform}`);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
}

function savePlatformAccounts(platform: string, accounts: SavedAccount[]) {
    localStorage.setItem(`vikdash_accounts_${platform}`, JSON.stringify(accounts));
}

// --- Platform config ---
const SOCIAL_PLATFORMS = [
    { id: 'instagram', name: 'Instagram', gradient: 'linear-gradient(135deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)', placeholder: '@username', metrics: ['Followers', 'Following', 'Posts', 'Avg Likes', 'Engagement', 'Grade', 'Rank'] },
    { id: 'facebook', name: 'Facebook', gradient: 'linear-gradient(135deg, #1877F2, #0D47A1)', placeholder: '@pagename or URL', metrics: ['Followers', 'Following', 'Total Likes', 'Posts', 'Engagement', 'Grade', 'Rank'] },
    { id: 'twitter', name: 'Twitter / X', gradient: 'linear-gradient(135deg, #1DA1F2, #0D8BD9)', placeholder: '@username', metrics: ['Followers', 'Following', 'Tweets', 'Avg Likes', 'Engagement', 'Grade', 'Rank'] },
    { id: 'tiktok', name: 'TikTok', gradient: 'linear-gradient(135deg, #25F4EE, #FE2C55)', placeholder: '@username', metrics: ['Followers', 'Following', 'Total Likes', 'Videos', 'Engagement', 'Grade', 'Rank'] },
];

export default function InsightsPage() {
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [activeSource, setActiveSource] = useState<string | null>(null);
    const [liveData, setLiveData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();
    const { data: session } = useSession();

    // Multi-account state: { instagram: [{username, data, lastFetched}, ...], facebook: [...] }
    const [platformAccounts, setPlatformAccounts] = useState<Record<string, SavedAccount[]>>({});
    const [activeAccountIdx, setActiveAccountIdx] = useState<Record<string, number>>({});
    const [addingAccount, setAddingAccount] = useState<string | null>(null);
    const [newUsername, setNewUsername] = useState('');
    const [fetchingPlatform, setFetchingPlatform] = useState<string | null>(null);
    const [refreshingAccount, setRefreshingAccount] = useState<string | null>(null); // 'platform-idx'

    const userPlan = getUserPlan(session?.user?.email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
    const accountLimit = PLAN_LIMITS[userPlan] || 2;
    const [autoRefreshTick, setAutoRefreshTick] = useState(0); // incremented every 5 min
    const [liveRefreshing, setLiveRefreshing] = useState(false); // silent background refresh indicator

    // --- Helper: proxy external avatar URLs through our server ---
    const proxyAvatar = (url: string | undefined): string => {
        if (!url || !url.startsWith('http')) return '';
        // Already proxied or local
        if (url.startsWith('/')) return url;
        return `/api/proxy-avatar?url=${encodeURIComponent(url)}`;
    };

    // --- Build profile URL for clickable links ---
    const getProfileUrl = (platformId: string, username: string, data: any): string => {
        const handle = (data?.handle || username).replace(/^@/, '');
        const rawUrl = data?.profileURL || data?.profile_url || '';
        if (rawUrl && rawUrl.startsWith('http')) return rawUrl;
        const map: Record<string, string> = {
            instagram: `https://instagram.com/${handle}`,
            facebook: `https://facebook.com/${handle}`,
            twitter: `https://twitter.com/${handle}`,
            tiktok: `https://tiktok.com/@${handle}`,
            youtube: `https://youtube.com/@${handle}`,
        };
        return map[platformId] || `https://${platformId}.com/${handle}`;
    };

    // --- Fetch Google live data ---
    useEffect(() => {
        async function fetchLiveData() {
            if (!session) return;
            setIsLoading(true);
            setError(null);
            try {
                const res = await fetch('/api/integrations/live');
                if (res.ok) {
                    const data = await res.json();
                    setLiveData(data);
                    if (data.google?.youtube && !activeSource) setActiveSource('youtube');
                } else {
                    setError('Failed to fetch live data. Please try reconnecting your account.');
                }
            } catch (e) {
                setError('Network error fetching live data.');
            } finally {
                setIsLoading(false);
            }
        }
        fetchLiveData();
    }, [session]);

    // Handle redirecting back from TikTok OAuth callback
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        const tiktokConnected = params.get('tiktok_connected');
        const tiktokToken = params.get('tiktok_token');

        if (tiktokConnected === 'true' && tiktokToken) {
            setIsLoading(true);
            fetch('/api/tiktok', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ accessToken: tiktokToken })
            })
            .then(res => res.json())
            .then(resData => {
                if (resData.success && resData.userInfo) {
                    const userInfo = resData.userInfo;
                    const videos = resData.videos || [];
                    const username = userInfo.display_name.toLowerCase().replace(/\s+/g, '') || 'sandbox_creator';
                    const mockData = {
                        platform: 'TikTok',
                        handle: `@${username}`,
                        displayName: userInfo.display_name,
                        avatar: userInfo.avatar_url,
                        bio: 'TikTok Developer Sandbox Mock Profile',
                        verified: true,
                        profileURL: `https://tiktok.com/@${username}`,
                        followers: userInfo.follower_count,
                        following: userInfo.following_count,
                        totalViews: userInfo.likes_count,
                        totalPosts: userInfo.video_count,
                        engagementRate: '5.20',
                        grade: 'A',
                        rank: 1250,
                        recentPosts: videos.map((v: any) => ({
                            id: v.id,
                            title: v.title,
                            views: v.view_count,
                            likes: v.like_count,
                            comments: Math.round(v.view_count * 0.01),
                            publishedAt: new Date().toISOString()
                        }))
                    };

                    const newAcc = {
                        username,
                        data: mockData,
                        lastFetched: new Date().toISOString()
                    };

                    // Save account to localStorage
                    const currentAccounts = loadPlatformAccounts('tiktok');
                    let updated = [...currentAccounts];
                    // Check if duplicate
                    const existingIdx = currentAccounts.findIndex(a => a.username.toLowerCase() === username.toLowerCase());
                    if (existingIdx === -1) {
                        updated.push(newAcc);
                        setActiveAccountIdx(prev => ({ ...prev, tiktok: currentAccounts.length }));
                    } else {
                        updated[existingIdx] = newAcc;
                        setActiveAccountIdx(prev => ({ ...prev, tiktok: existingIdx }));
                    }
                    savePlatformAccounts('tiktok', updated);
                    setPlatformAccounts(prev => ({ ...prev, tiktok: updated }));
                    setActiveSource('tiktok');
                }
            })
            .catch(e => {
                console.error('Error fetching TikTok profile:', e);
            })
            .finally(() => {
                setIsLoading(false);
                // Clean search params
                const cleanUrl = window.location.pathname;
                router.replace(cleanUrl);
            });
        }
    }, [router]);

    // --- Load saved accounts & auto-refresh data on mount ---
    useEffect(() => {
        // First: clean up any stale cached data with broken avatar URLs (HTML entities)
        const platforms = [...SOCIAL_PLATFORMS.map(p => p.id), 'youtube'];
        platforms.forEach(platform => {
            try {
                const raw = localStorage.getItem(`vikdash_accounts_${platform}`);
                if (!raw) return;
                const accounts: SavedAccount[] = JSON.parse(raw);
                const cleaned = accounts.map(acc => {
                    // Fix any avatar URL containing HTML entities
                    if (acc.data?.avatar && acc.data.avatar.includes('&amp;')) {
                        return { ...acc, data: { ...acc.data, avatar: acc.data.avatar.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"') } };
                    }
                    return acc;
                });
                localStorage.setItem(`vikdash_accounts_${platform}`, JSON.stringify(cleaned));
            } catch { }
        });

        const allAccounts: Record<string, SavedAccount[]> = {};
        // Load social platform accounts
        SOCIAL_PLATFORMS.forEach(p => {
            const accounts = loadPlatformAccounts(p.id);
            if (accounts.length > 0) allAccounts[p.id] = accounts;
        });
        // Also load YouTube accounts
        const ytAccounts = loadPlatformAccounts('youtube');
        if (ytAccounts.length > 0) allAccounts['youtube'] = ytAccounts;

        setPlatformAccounts(allAccounts);

        // Auto-refresh each saved account's data (staggered)
        Object.entries(allAccounts).forEach(([platform, accounts], pi) => {
            accounts.forEach((acc, idx) => {
                setTimeout(() => {
                    refreshAccountData(platform, acc.username, idx);
                }, (pi * accounts.length + idx) * 1500);
            });
        });
    }, []);

    // --- Live Auto-Refresh: silently refresh active account every 5 minutes ---
    useEffect(() => {
        const interval = setInterval(() => {
            setAutoRefreshTick(t => t + 1);
        }, 5 * 60 * 1000); // 5 minutes
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (autoRefreshTick === 0) return; // skip on mount
        // Refresh ALL accounts for ALL platforms silently
        setLiveRefreshing(true);
        const entries = Object.entries(platformAccounts);
        let pending = entries.reduce((sum, [, accs]) => sum + accs.length, 0);
        if (pending === 0) { setLiveRefreshing(false); return; }
        entries.forEach(([platform, accounts]) => {
            accounts.forEach((acc, idx) => {
                refreshAccountData(platform, acc.username, idx).finally(() => {
                    pending--;
                    if (pending === 0) setLiveRefreshing(false);
                });
            });
        });
    }, [autoRefreshTick]);

    // --- Refresh a single account's data via public analyzer ---
    const refreshAccountData = async (platform: string, username: string, idx: number, _unused?: any) => {
        const refreshKey = `${platform}-${idx}`;
        setRefreshingAccount(refreshKey);
        try {
            const res = await fetch('/api/public/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ platform, handle: username }),
            });
            const data = await res.json();
            if (data.success || data.data) {
                const newData = data.data || data;
                // Always use functional update to get latest state
                setPlatformAccounts(prev => {
                    const accs = [...(prev[platform] || [])];
                    if (accs[idx]) {
                        accs[idx] = { ...accs[idx], data: newData, lastFetched: new Date().toISOString() };
                    } else {
                        // Account may not exist in state yet (race condition on mount)
                        // Re-load from localStorage and update
                        const stored = loadPlatformAccounts(platform);
                        if (stored[idx]) {
                            stored[idx] = { ...stored[idx], data: newData, lastFetched: new Date().toISOString() };
                            savePlatformAccounts(platform, stored);
                            return { ...prev, [platform]: stored };
                        }
                    }
                    savePlatformAccounts(platform, accs);
                    return { ...prev, [platform]: accs };
                });
            }
        } catch { /* silent refresh failure */ }
        setRefreshingAccount(null);
    };

    // --- Add a new account ---
    const addAccount = async (platform: string) => {
        if (!newUsername.trim()) return;
        const username = newUsername.trim().replace(/^@/, '');
        const currentAccounts = platformAccounts[platform] || [];

        // Check limit
        if (currentAccounts.length >= accountLimit) {
            alert(`Your ${userPlan} plan allows up to ${accountLimit} accounts per platform. Upgrade to add more!`);
            return;
        }

        // Check duplicate
        if (currentAccounts.some(a => a.username.toLowerCase() === username.toLowerCase())) {
            alert('This account is already added!');
            return;
        }

        setFetchingPlatform(platform);
        try {
            const res = await fetch('/api/public/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ platform, handle: username }),
            });
            const data = await res.json();
            if (data.success || data.data) {
                const newAcc: SavedAccount = { username, data: data.data || data, lastFetched: new Date().toISOString() };
                setPlatformAccounts(prev => {
                    const accs = [...(prev[platform] || []), newAcc];
                    savePlatformAccounts(platform, accs);
                    return { ...prev, [platform]: accs };
                });
                setActiveAccountIdx(prev => ({ ...prev, [platform]: currentAccounts.length }));
                setNewUsername('');
                setAddingAccount(null);
            } else {
                alert(`Could not find ${platform} profile for "${username}". Try the full URL or exact username.`);
            }
        } catch {
            alert(`Network error fetching ${platform} data.`);
        } finally {
            setFetchingPlatform(null);
        }
    };

    // --- Remove an account ---
    const removeAccount = (platform: string, idx: number) => {
        setPlatformAccounts(prev => {
            const accs = [...(prev[platform] || [])];
            accs.splice(idx, 1);
            savePlatformAccounts(platform, accs);
            if (accs.length === 0) {
                const next = { ...prev };
                delete next[platform];
                return next;
            }
            return { ...prev, [platform]: accs };
        });
        setActiveAccountIdx(prev => {
            const current = prev[platform] || 0;
            return { ...prev, [platform]: Math.max(0, current >= idx ? current - 1 : current) };
        });
    };

    // --- Sources config ---
    const isGoogleConnected = !!liveData?.providers?.google;
    const googleSources = [
        { id: 'youtube', name: 'YouTube', icon: '??', available: !!liveData?.google?.youtube || (platformAccounts['youtube']?.length || 0) > 0 },
    ];

    const socialSources = SOCIAL_PLATFORMS.map(p => ({
        ...p,
        available: (platformAccounts[p.id]?.length || 0) > 0,
    }));

    // -------------------------------------------
    // --- RENDER: Social Platform (generic) ---
    // -------------------------------------------
    const renderSocialPlatform = (platformId: string) => {
        const config = SOCIAL_PLATFORMS.find(p => p.id === platformId)!;
        const accounts = platformAccounts[platformId] || [];
        const activeIdx = activeAccountIdx[platformId] || 0;
        const activeAccount = accounts[activeIdx];

        // Platform accent color (subtle, not overwhelming)
        const accentMap: Record<string, string> = {
            instagram: '#E1306C', facebook: '#1877F2', twitter: '#1DA1F2', tiktok: '#FF0050',
        };
        const accent = accentMap[platformId] || '#888';

        return (
            <div className="animate-fade-in">
                {/* ── Header ── */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: `${accent}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {getPlatformIcon(config.name, 22)}
                        </div>
                        <div>
                            <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.3px' }}>{config.name} Insights</h1>
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 400 }}>Real-time analytics dashboard</span>
                        </div>
                        {accounts.length > 0 && (
                            <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.5px', background: 'rgba(52, 211, 153, 0.1)', color: '#34D399', border: '1px solid rgba(52, 211, 153, 0.2)', textTransform: 'uppercase' }}>Live</span>
                        )}
                    </div>
                    {liveRefreshing && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> Syncing
                        </span>
                    )}
                </div>

                {/* ── Account Tabs ── */}
                {accounts.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '28px', flexWrap: 'wrap' }}>
                        {accounts.map((acc, i) => (
                            <button
                                key={i}
                                onClick={() => setActiveAccountIdx(prev => ({ ...prev, [platformId]: i }))}
                                style={{
                                    padding: '7px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 500,
                                    background: i === activeIdx ? 'var(--bg-elevated)' : 'transparent',
                                    color: i === activeIdx ? 'var(--text-primary)' : 'var(--text-muted)',
                                    border: i === activeIdx ? '1px solid var(--border-hover)' : '1px solid transparent',
                                    cursor: 'pointer', transition: 'all 0.15s ease', display: 'flex', alignItems: 'center', gap: '6px',
                                }}
                            >
                                @{acc.username}
                                <span
                                    onClick={(e) => { e.stopPropagation(); removeAccount(platformId, i); }}
                                    title="Remove account"
                                    style={{ marginLeft: '2px', fontSize: '10px', opacity: 0.4, cursor: 'pointer', lineHeight: 1 }}
                                >✕</span>
                            </button>
                        ))}
                        <div style={{ width: '1px', height: '20px', background: 'var(--border-default)', margin: '0 4px' }} />
                        {accounts.length < accountLimit ? (
                            <button
                                onClick={() => { setAddingAccount(platformId); setNewUsername(''); }}
                                style={{
                                    padding: '7px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 500,
                                    background: 'transparent', color: 'var(--text-muted)',
                                    border: '1px dashed var(--border-default)', cursor: 'pointer', transition: 'all 0.15s',
                                }}
                            >
                                + Add
                            </button>
                        ) : userPlan !== 'pro' ? (
                            <button
                                onClick={() => router.push('/pricing')}
                                style={{
                                    padding: '7px 14px', borderRadius: '8px', fontSize: '11px', fontWeight: 600,
                                    background: 'var(--bg-elevated)', color: 'var(--text-secondary)',
                                    border: '1px solid var(--border-default)', cursor: 'pointer',
                                }}
                            >
                                Upgrade →
                            </button>
                        ) : null}
                        <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'var(--text-muted)' }}>
                            {accounts.length}/{accountLimit}
                        </span>
                    </div>
                )}

                {/* ── Add Account Inline Form ── */}
                {addingAccount === platformId && (
                    <div style={{ padding: '16px 20px', borderRadius: '12px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', marginBottom: '28px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                        <input
                            type="text"
                            placeholder={config.placeholder}
                            value={newUsername}
                            onChange={(e) => setNewUsername(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && addAccount(platformId)}
                            autoFocus
                            style={{ flex: 1, padding: '10px 14px', borderRadius: '8px', fontSize: '14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', outline: 'none' }}
                        />
                        <button
                            onClick={() => addAccount(platformId)}
                            disabled={!newUsername.trim() || fetchingPlatform === platformId}
                            style={{ padding: '10px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, background: newUsername.trim() ? 'var(--bg-elevated)' : 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', cursor: newUsername.trim() ? 'pointer' : 'not-allowed', opacity: newUsername.trim() ? 1 : 0.4, whiteSpace: 'nowrap' }}
                        >
                            {fetchingPlatform === platformId ? 'Fetching...' : 'Fetch'}
                        </button>
                        <button
                            onClick={() => setAddingAccount(null)}
                            style={{ padding: '10px 14px', borderRadius: '8px', fontSize: '13px', background: 'none', color: 'var(--text-muted)', border: '1px solid var(--border-default)', cursor: 'pointer' }}
                        >Cancel</button>
                    </div>
                )}

                {/* ── Active Account Data ── */}
                {activeAccount ? (
                    <div>
                        {/* Profile Card — Clean, premium */}
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: '20px', padding: '24px 28px',
                            background: 'var(--bg-card)', borderRadius: '16px',
                            border: '1px solid var(--border-default)', marginBottom: '20px',
                        }}>
                            {/* Avatar with subtle platform accent ring */}
                            {(() => {
                                const avatarSrc = proxyAvatar(activeAccount.data?.avatar);
                                const ringStyle = { width: '68px', height: '68px', borderRadius: '50%', padding: '3px', background: `linear-gradient(135deg, ${accent}40, ${accent}10)`, flexShrink: 0 as const, display: 'flex' as const, alignItems: 'center' as const, justifyContent: 'center' as const };
                                if (avatarSrc) {
                                    return (
                                        <div style={ringStyle}>
                                            <img
                                                src={avatarSrc}
                                                alt={activeAccount.username}
                                                referrerPolicy="no-referrer"
                                                onError={(e: any) => { e.target.style.display = 'none'; if (e.target.nextElementSibling) e.target.nextElementSibling.style.display = 'flex'; }}
                                                style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                                            />
                                            <div style={{ display: 'none', width: '100%', height: '100%', borderRadius: '50%', background: 'var(--bg-elevated)', alignItems: 'center', justifyContent: 'center' }}>
                                                {getPlatformIcon(config.name, 28)}
                                            </div>
                                        </div>
                                    );
                                }
                                return (
                                    <div style={ringStyle}>
                                        <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {getPlatformIcon(config.name, 28)}
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Name / Handle / Bio */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <a
                                    href={getProfileUrl(platformId, activeAccount.username, activeAccount.data)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', textDecoration: 'none', display: 'block', letterSpacing: '-0.2px' }}
                                    onMouseEnter={(e: any) => e.currentTarget.style.opacity = '0.8'}
                                    onMouseLeave={(e: any) => e.currentTarget.style.opacity = '1'}
                                >
                                    {activeAccount.data?.displayName || activeAccount.data?.name || activeAccount.username}
                                </a>
                                <a
                                    href={getProfileUrl(platformId, activeAccount.username, activeAccount.data)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ color: 'var(--text-muted)', fontSize: '13px', textDecoration: 'none', fontWeight: 400 }}
                                    onMouseEnter={(e: any) => e.currentTarget.style.color = 'var(--text-secondary)'}
                                    onMouseLeave={(e: any) => e.currentTarget.style.color = 'var(--text-muted)'}
                                >
                                    {activeAccount.data?.handle || `@${activeAccount.username}`}
                                </a>
                                {activeAccount.data?.bio && (
                                    <div style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '6px', maxWidth: '480px', lineHeight: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {activeAccount.data.bio}
                                    </div>
                                )}
                            </div>

                            {/* Refresh — subtle, minimal */}
                            {(() => {
                                const isRefreshing = refreshingAccount === (platformId + '-' + activeIdx);
                                return (
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                                            {new Date(activeAccount.lastFetched).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                        <button
                                            onClick={() => refreshAccountData(platformId, activeAccount.username, activeIdx)}
                                            disabled={isRefreshing}
                                            style={{
                                                padding: '6px 14px', borderRadius: '8px', fontSize: '11px', fontWeight: 500,
                                                background: 'var(--bg-elevated)',
                                                color: isRefreshing ? 'var(--text-muted)' : 'var(--text-secondary)',
                                                border: '1px solid var(--border-default)',
                                                cursor: isRefreshing ? 'wait' : 'pointer',
                                                transition: 'all 0.15s',
                                                display: 'flex', alignItems: 'center', gap: '5px',
                                            }}
                                        >
                                            <RefreshCw size={11} style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }} />
                                            {isRefreshing ? 'Syncing...' : 'Refresh'}
                                        </button>
                                    </div>
                                );
                            })()}
                        </div>

                        {/* ── Primary Metrics — Premium Stat Cards ── */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '12px' }}>
                            {platformId === 'instagram' && (<>
                                <PremiumStat label="Followers" value={formatNum(activeAccount.data?.followers || 0)} icon={<Users size={18} />} accent={accent} />
                                <PremiumStat label="Following" value={formatNum(activeAccount.data?.following || 0)} icon={<UserCheck size={18} />} />
                                <PremiumStat label="Posts" value={formatNum(activeAccount.data?.totalPosts || 0)} icon={<Image size={18} />} />
                                <PremiumStat label="Avg Likes" value={formatNum(activeAccount.data?.avgLikes || 0)} icon={<Heart size={18} />} />
                            </>)}
                            {platformId === 'facebook' && (<>
                                <PremiumStat label="Followers" value={formatNum(activeAccount.data?.followers || 0)} icon={<Users size={18} />} accent={accent} />
                                <PremiumStat label="Following" value={formatNum(activeAccount.data?.following || 0)} icon={<UserCheck size={18} />} />
                                <PremiumStat label="Page Likes" value={formatNum(activeAccount.data?.totalViews || 0)} icon={<Heart size={18} />} />
                                <PremiumStat label="Posts" value={formatNum(activeAccount.data?.totalPosts || 0)} icon={<FileText size={18} />} />
                            </>)}
                            {platformId === 'twitter' && (<>
                                <PremiumStat label="Followers" value={formatNum(activeAccount.data?.followers || 0)} icon={<Users size={18} />} accent={accent} />
                                <PremiumStat label="Following" value={formatNum(activeAccount.data?.following || 0)} icon={<UserCheck size={18} />} />
                                <PremiumStat label="Tweets" value={formatNum(activeAccount.data?.totalPosts || 0)} icon={<MessageSquare size={18} />} />
                                <PremiumStat label="Avg Likes" value={formatNum(activeAccount.data?.avgLikes || 0)} icon={<Heart size={18} />} />
                            </>)}
                            {platformId === 'tiktok' && (<>
                                <PremiumStat label="Followers" value={formatNum(activeAccount.data?.followers || 0)} icon={<Users size={18} />} accent={accent} />
                                <PremiumStat label="Following" value={formatNum(activeAccount.data?.following || 0)} icon={<UserCheck size={18} />} />
                                <PremiumStat label="Total Likes" value={formatNum(activeAccount.data?.totalViews || 0)} icon={<Heart size={18} />} />
                                <PremiumStat label="Videos" value={formatNum(activeAccount.data?.totalPosts || 0)} icon={<Play size={18} />} />
                            </>)}
                        </div>

                        {/* ── Secondary Row — Engagement / Grade / Rank ── */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
                            <PremiumStat label="Engagement Rate" value={`${activeAccount.data?.engagementRate || 0}%`} icon={<LineChart size={18} />} accent="#A78BFA" />
                            <div style={{
                                padding: '20px 24px', borderRadius: '14px',
                                background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                                display: 'flex', alignItems: 'center', gap: '16px',
                            }}>
                                <div style={{
                                    width: '48px', height: '48px', borderRadius: '12px',
                                    background: `linear-gradient(135deg, #F59E0B20, #F59E0B08)`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '22px', fontWeight: 800, color: '#F59E0B',
                                }}>
                                    {activeAccount.data?.grade || '—'}
                                </div>
                                <div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Grade</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>VikDash Rating</div>
                                </div>
                            </div>
                            <PremiumStat label="Global Rank" value={`#${formatNum(activeAccount.data?.rank || 0)}`} icon={<Target size={18} />} />
                        </div>
                    </div>
                ) : (
                    /* ── No Accounts — Empty State ── */
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
                        <div style={{
                            width: '100px', height: '100px', borderRadius: '24px',
                            background: `linear-gradient(135deg, ${accent}18, ${accent}06)`,
                            border: `1px solid ${accent}20`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            marginBottom: '28px',
                        }}>
                            {getPlatformIcon(config.name, 44)}
                        </div>
                        <h2 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)', letterSpacing: '-0.3px' }}>
                            Connect {config.name}
                        </h2>
                        <p style={{ color: 'var(--text-muted)', marginBottom: '32px', maxWidth: '400px', lineHeight: 1.7, fontSize: '14px' }}>
                            Enter a username to get real-time analytics, engagement metrics, and performance insights.
                        </p>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px', width: '100%', maxWidth: '440px', justifyContent: 'center' }}>
                            <input
                                type="text"
                                placeholder={config.placeholder}
                                value={newUsername}
                                onChange={(e) => setNewUsername(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') { setAddingAccount(platformId); addAccount(platformId); } }}
                                style={{ flex: 1, padding: '13px 16px', borderRadius: '10px', fontSize: '14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', outline: 'none' }}
                            />
                            <button
                                onClick={() => { setAddingAccount(platformId); addAccount(platformId); }}
                                disabled={!newUsername.trim() || fetchingPlatform === platformId}
                                style={{
                                    padding: '13px 28px', borderRadius: '10px', fontSize: '14px', fontWeight: 600,
                                    background: newUsername.trim() ? 'var(--bg-elevated)' : 'var(--bg-card)',
                                    color: 'var(--text-primary)', border: '1px solid var(--border-default)',
                                    cursor: newUsername.trim() ? 'pointer' : 'not-allowed',
                                    opacity: newUsername.trim() ? 1 : 0.4, whiteSpace: 'nowrap',
                                }}
                            >
                                {fetchingPlatform === platformId ? 'Fetching...' : 'Connect'}
                            </button>
                        </div>

                        <div style={{ display: 'flex', gap: '24px', fontSize: '12px', color: 'var(--text-muted)' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Unlock size={12} /> No login</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Save size={12} /> Auto-saved</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><RefreshCw size={12} /> Live refresh</span>
                        </div>

                        <div style={{ marginTop: '24px', padding: '10px 18px', borderRadius: '8px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', fontSize: '11px', color: 'var(--text-muted)' }}>
                            {userPlan} plan · {accountLimit} accounts per platform
                            {userPlan !== 'pro' && <span onClick={() => router.push('/pricing')} style={{ color: 'var(--text-secondary)', cursor: 'pointer', marginLeft: '6px' }}>Upgrade →</span>}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    // -------------------------------------------
    // --- RENDER: YouTube (Multi-Account + Google OAuth) ---
    // -------------------------------------------
    const [liveSubCount, setLiveSubCount] = useState<number | null>(null);
    const [subCountUpdating, setSubCountUpdating] = useState(false);

    // Live subscriber counter — polls every 30 seconds for the active YouTube account
    useEffect(() => {
        if (activeSource !== 'youtube') return;
        const ytAccounts = platformAccounts['youtube'] || [];
        const activeYtIdx = activeAccountIdx['youtube'] || 0;
        const activeYt = ytAccounts[activeYtIdx];
        if (!activeYt?.data) return;

        const initialSubs = parseInt(activeYt.data.followers || activeYt.data.subscribers || '0');
        setLiveSubCount(initialSubs);

        const interval = setInterval(async () => {
            setSubCountUpdating(true);
            try {
                await refreshAccountData('youtube', activeYt.username, activeYtIdx);
                const updated = loadPlatformAccounts('youtube');
                const freshAcc = updated[activeYtIdx];
                if (freshAcc?.data) {
                    const freshSubs = parseInt(freshAcc.data.followers || freshAcc.data.subscribers || '0');
                    if (freshSubs > 0) setLiveSubCount(freshSubs);
                }
            } catch { }
            setSubCountUpdating(false);
        }, 30000);

        return () => clearInterval(interval);
    }, [activeSource, activeAccountIdx['youtube'], platformAccounts['youtube']?.length]);

    // Helper to render YouTube data for a given account
    const renderYouTubeData = (data: any) => {
        const d = data || {};
        const subscribers = parseInt(d.followers || d.subscribers || '0');
        const totalViews = parseInt(d.totalViews || d.views || d.totalPosts || '0');
        const totalVideos = parseInt(d.videos || d.totalPosts || '0');
        const displayName = d.displayName || d.channelName || d.name || 'Channel';
        const avatar = d.avatar || d.thumbnail || '';
        const handle = d.handle || '';
        const bio = d.bio || d.description || '';
        const engagement = d.engagementRate || '0.00';
        const grade = d.grade || 'N/A';
        const rank = d.rank || 0;
        const recentPosts = d.recentPosts || d.recentVideos || [];

        // Computed metrics
        const avgViewsPerVideo = totalVideos > 0 ? Math.round(totalViews / totalVideos) : 0;
        const viewsToSubsRatio = totalViews > 0 && subscribers > 0 ? Math.min(100, Math.round((totalViews / subscribers) * 10) / 10) : 0;

        // Display subscriber count (prefer live count)
        const displaySubs = liveSubCount !== null && liveSubCount > 0 ? liveSubCount : subscribers;

        return (
            <>
                {/* Primary KPIs */}
                <div className="kpi-grid" style={{ marginBottom: '20px' }}>
                    {/* LIVE Subscriber Counter */}
                    <div style={{ padding: '20px', borderRadius: '16px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', position: 'relative', overflow: 'hidden' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
                            <span style={{ fontSize: '16px' }}>🔴</span>
                            <span style={{ fontSize: '11px', fontWeight: 600, color: '#FF0000', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Live Subscribers</span>
                            {subCountUpdating && <span style={{ fontSize: '10px', color: '#FFAA00', marginLeft: 'auto' }}>✕</span>}
                        </div>
                        <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Inter', monospace", letterSpacing: '-1px' }}>
                            {displaySubs > 0 ? formatNum(displaySubs) : '0'}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px' }}>
                            <span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: 600, background: 'rgba(255,0,0,0.1)', color: '#FF4444' }}>
                                🔴 Live Count
                            </span>
                        </div>
                        <div style={{ position: 'absolute', top: '20px', right: '20px', width: '8px', height: '8px', borderRadius: '50%', background: '#FF0000', animation: 'pulse 2s infinite' }} />
                    </div>

                    <StatCard label="Total Views" value={formatNum(totalViews)} icon={<Eye size={22} color="#FF6B35" />} trend="Lifetime" />
                    <StatCard label="Videos" value={formatNum(totalVideos)} icon={<Play size={22} color="#1E88E5" />} trend="All Time" />
                    <StatCard label="Avg Views/Video" value={formatNum(avgViewsPerVideo)} icon={<LineChart size={22} color="#00E676" />} trend="Calculated" />
                </div>

                {/* Secondary Metrics */}
                <div className="kpi-grid" style={{ marginBottom: '28px' }}>
                    <StatCard label="Engagement" value={`${engagement}%`} icon={<LineChart size={22} color="#FFD600" />} trend="Calculated" />
                    <StatCard label="Views/Subs" value={`${viewsToSubsRatio}x`} icon={<Target size={22} color="#E91E63" />} trend="Ratio" />
                    <StatCard label="Grade" value={grade} icon={<Trophy size={22} color="#00BCD4" />} trend="VikDash Rating" />
                    <StatCard label="Rank" value={rank ? `#${formatNum(rank)}` : 'N/A'} icon={<div style={{ transform: 'rotate(180deg)' }}><Target size={22} color="#FF0000" /></div>} trend="Global" />
                </div>

                {/* Recent Videos Table */}
                {recentPosts.length > 0 && (
                    <div className="card">
                        <div className="card-header"><h2 className="card-title">📺 Recent Videos</h2></div>
                        <table className="data-table">
                            <thead>
                                <tr><th>Video</th><th>Views</th><th>Likes</th><th>Comments</th><th>Published</th></tr>
                            </thead>
                            <tbody>
                                {recentPosts.map((vid: any, i: number) => (
                                    <tr key={i}>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                {vid.thumbnail && <img src={vid.thumbnail} alt="" referrerPolicy="no-referrer" style={{ width: '80px', height: '45px', borderRadius: '6px', objectFit: 'cover' }} />}
                                                <span style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{vid.title || vid.caption || 'Untitled'}</span>
                                            </div>
                                        </td>
                                        <td>{formatNum(vid.views || vid.viewCount || 0)}</td>
                                        <td>{formatNum(vid.likes || vid.likeCount || 0)}</td>
                                        <td>{formatNum(vid.comments || vid.commentCount || 0)}</td>
                                        <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{vid.publishedAt ? new Date(vid.publishedAt).toLocaleDateString() : vid.date || ''}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </>
        );
    };

    const renderYouTube = () => {
        const ytAccounts = platformAccounts['youtube'] || [];
        const activeYtIdx = activeAccountIdx['youtube'] || 0;
        const activeYt = ytAccounts[activeYtIdx];
        const ytConfig = { gradient: 'linear-gradient(135deg, #FF0000, #CC0000)', placeholder: 'YouTube channel URL or @handle' };

        // Also check Google OAuth YouTube data
        const oauthYt = liveData?.google?.youtube;
        const hasOAuthYt = oauthYt && !oauthYt.error;

        return (
            <div className="animate-fade-in">
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                    <span style={{ display: 'flex', alignItems: 'center' }}>{getPlatformIcon('YouTube', 26)}</span>
                    <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)' }}>YouTube Insights</h1>
                    {(ytAccounts.length > 0 || hasOAuthYt) && <span className="nav-badge new" style={{ fontSize: '10px' }}>LIVE</span>}
                </div>
                <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '13px' }}>
                    {hasOAuthYt ? `Connected via Google — ${liveData?.google?.userInfo?.email}` : 'Add YouTube channels to track analytics'}
                </p>

                {/* Account Tabs */}
                {(ytAccounts.length > 0 || hasOAuthYt) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
                        {/* Google OAuth connected channel */}
                        {hasOAuthYt && (
                            <button
                                onClick={() => setActiveAccountIdx(prev => ({ ...prev, youtube: -1 }))}
                                style={{
                                    padding: '8px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 600,
                                    background: activeYtIdx === -1 ? ytConfig.gradient : 'var(--bg-elevated)',
                                    color: activeYtIdx === -1 ? 'white' : 'var(--text-secondary)',
                                    border: activeYtIdx === -1 ? 'none' : '1px solid var(--border-default)',
                                    cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '6px',
                                }}
                            >
                                📺 {oauthYt.channelName || 'My Channel'}
                            </button>
                        )}
                        {/* Added accounts */}
                        {ytAccounts.map((acc, i) => (
                            <button
                                key={i}
                                onClick={() => setActiveAccountIdx(prev => ({ ...prev, youtube: i }))}
                                style={{
                                    padding: '8px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 600,
                                    background: i === activeYtIdx ? ytConfig.gradient : 'var(--bg-elevated)',
                                    color: i === activeYtIdx ? 'white' : 'var(--text-secondary)',
                                    border: i === activeYtIdx ? 'none' : '1px solid var(--border-default)',
                                    cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '6px',
                                }}
                            >
                                @{acc.username}
                                <span
                                    onClick={(e) => { e.stopPropagation(); removeAccount('youtube', i); }}
                                    title="Remove account"
                                    style={{ marginLeft: '4px', fontSize: '10px', opacity: 0.6, cursor: 'pointer', lineHeight: 1 }}
                                >✕</span>
                            </button>
                        ))}
                        {ytAccounts.length < accountLimit ? (
                            <button
                                onClick={() => { setAddingAccount('youtube'); setNewUsername(''); }}
                                style={{
                                    padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: 600,
                                    background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)',
                                    border: '1px dashed var(--border-default)', cursor: 'pointer',
                                }}
                            >
                                + Add Account
                            </button>
                        ) : userPlan !== 'pro' ? (
                            <button
                                onClick={() => router.push('/pricing')}
                                style={{
                                    padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                                    background: 'linear-gradient(135deg, #FF6B00, #FF3D00)',
                                    color: 'white', border: 'none', cursor: 'pointer',
                                    boxShadow: '0 2px 8px rgba(255,107,0,0.3)',
                                }}
                            >
                                🚀 Upgrade to Pro
                            </button>
                        ) : null}
                        <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'var(--text-muted)' }}>
                            {ytAccounts.length}/{accountLimit} ({userPlan} plan)
                        </span>
                    </div>
                )}

                {/* Add Account Inline Form */}
                {addingAccount === 'youtube' && (
                    <div style={{ padding: '16px 20px', borderRadius: '12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', marginBottom: '24px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                        <input
                            type="text"
                            placeholder={ytConfig.placeholder}
                            value={newUsername}
                            onChange={(e) => setNewUsername(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && addAccount('youtube')}
                            autoFocus
                            style={{ flex: 1, padding: '10px 14px', borderRadius: '8px', fontSize: '14px', background: 'var(--bg-primary)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', outline: 'none' }}
                        />
                        <button
                            onClick={() => addAccount('youtube')}
                            disabled={!newUsername.trim() || fetchingPlatform === 'youtube'}
                            style={{ padding: '10px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, background: newUsername.trim() ? ytConfig.gradient : 'rgba(255,255,255,0.06)', color: 'white', border: 'none', cursor: newUsername.trim() ? 'pointer' : 'not-allowed', opacity: newUsername.trim() ? 1 : 0.5, whiteSpace: 'nowrap' }}
                        >
                            {fetchingPlatform === 'youtube' ? '⏳ Fetching...' : '🔍 Fetch'}
                        </button>
                        <button
                            onClick={() => setAddingAccount(null)}
                            style={{ padding: '10px 14px', borderRadius: '8px', fontSize: '13px', background: 'none', color: 'var(--text-muted)', border: '1px solid var(--border-default)', cursor: 'pointer' }}
                        >Cancel</button>
                    </div>
                )}

                {/* Show active account data OR OAuth data OR empty state */}
                {activeYtIdx === -1 && hasOAuthYt ? (
                    /* Google OAuth connected channel data */
                    (() => {
                        const subscribers = parseInt(oauthYt.subscribers || '0');
                        const totalViews = parseInt(oauthYt.views || '0');
                        const totalVideos = parseInt(oauthYt.videos || '0');
                        const channelName = oauthYt.channelName || 'Your Channel';
                        const thumbnail = oauthYt.thumbnail || '';
                        const customUrl = oauthYt.customUrl || oauthYt.channelId || '';
                        const description = oauthYt.description || '';
                        const country = oauthYt.country || 'N/A';
                        const publishedAt = oauthYt.publishedAt || '';

                        return (
                            <>
                                {/* Channel Info Card */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px', background: 'var(--bg-elevated)', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '28px' }}>
                                    {thumbnail && <img src={thumbnail} alt={channelName} referrerPolicy="no-referrer" style={{ width: '72px', height: '72px', borderRadius: '50%', border: '3px solid #FF0000' }} />}
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>{channelName}</div>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>@{customUrl}</div>
                                        {description && <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px', maxWidth: '500px' }}>{description.substring(0, 150)}{description.length > 150 ? '...' : ''}</div>}
                                    </div>
                                    <div style={{ textAlign: 'right', fontSize: '11px', color: 'var(--text-muted)' }}>
                                        {country !== 'N/A' && <div>🌍 {country}</div>}
                                        {publishedAt && <div>Since {new Date(publishedAt).getFullYear()}</div>}
                                    </div>
                                </div>
                                {renderYouTubeData({ followers: subscribers, totalViews, videos: totalVideos, displayName: channelName, avatar: thumbnail, handle: `@${customUrl}`, bio: description, engagementRate: '0.00', grade: 'N/A', rank: 0, recentPosts: oauthYt.recentVideos || [] })}
                            </>
                        );
                    })()
                ) : activeYt ? (
                    /* Added account data */
                    <>
                        {/* Profile Card */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px', background: 'var(--bg-elevated)', borderRadius: '16px', border: '1px solid var(--border-default)', marginBottom: '28px' }}>
                            {(() => {
                                const avatar = activeYt.data?.avatar || activeYt.data?.thumbnail;
                                if (avatar) {
                                    return <img src={avatar} alt="" referrerPolicy="no-referrer" onError={(e: any) => { e.target.style.display = 'none'; }} style={{ width: '72px', height: '72px', borderRadius: '50%', border: '3px solid #FF0000', flexShrink: 0 }} />;
                                }
                                return (
                                    <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: ytConfig.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0 }}>
                                        {getPlatformIcon('YouTube', 32)}
                                    </div>
                                );
                            })()}
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>{activeYt.data?.displayName || activeYt.data?.name || activeYt.username}</div>
                                <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{activeYt.data?.handle || `@${activeYt.username}`}</div>
                                {activeYt.data?.bio && <div style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px', maxWidth: '500px' }}>{activeYt.data.bio.substring(0, 150)}{activeYt.data.bio.length > 150 ? '...' : ''}</div>}
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                                    Last refreshed<br />{activeYt.lastFetched ? new Date(activeYt.lastFetched).toLocaleString() : 'never'}
                                </div>
                                <button
                                    onClick={() => refreshAccountData('youtube', activeYt.username, activeYtIdx)}
                                    disabled={refreshingAccount === `youtube-${activeYtIdx}`}
                                    style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 600, background: 'rgba(255,0,0,0.1)', color: '#FF4444', border: '1px solid rgba(255,0,0,0.2)', cursor: 'pointer' }}
                                >
                                    {refreshingAccount === `youtube-${activeYtIdx}` ? '⏳ Refreshing...' : '🔄 Refresh'}
                                </button>
                            </div>
                        </div>
                        {activeYt.data && renderYouTubeData(activeYt.data)}
                    </>
                ) : (
                    /* Empty state — prompt to add account */
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', textAlign: 'center' }}>
                        <div style={{ width: '120px', height: '120px', borderRadius: '30px', background: ytConfig.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '28px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', animation: 'float 3s ease-in-out infinite' }}>
                            {getPlatformIcon('YouTube', 52)}
                        </div>
                        <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '10px', color: 'var(--text-primary)' }}>
                            Add your YouTube channel
                        </h2>
                        <p style={{ color: 'var(--text-muted)', marginBottom: '28px', maxWidth: '440px', lineHeight: 1.7, fontSize: '14px' }}>
                            Paste any YouTube channel URL or @handle to see real-time subscribers, views, videos, and more.
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px', width: '100%', maxWidth: '480px', justifyContent: 'center' }}>
                            <input
                                type="text"
                                placeholder={ytConfig.placeholder}
                                value={newUsername}
                                onChange={(e) => setNewUsername(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') { setAddingAccount('youtube'); addAccount('youtube'); } }}
                                style={{ flex: 1, padding: '14px 16px', borderRadius: '12px', fontSize: '15px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', outline: 'none' }}
                            />
                            <button
                                onClick={() => { setAddingAccount('youtube'); addAccount('youtube'); }}
                                disabled={!newUsername.trim() || fetchingPlatform === 'youtube'}
                                style={{
                                    padding: '14px 28px', borderRadius: '12px', fontSize: '14px', fontWeight: 600,
                                    background: newUsername.trim() ? ytConfig.gradient : 'rgba(255,255,255,0.06)',
                                    color: 'white', border: 'none', cursor: newUsername.trim() ? 'pointer' : 'not-allowed',
                                    opacity: newUsername.trim() ? 1 : 0.5, whiteSpace: 'nowrap',
                                }}
                            >
                                {fetchingPlatform === 'youtube' ? '⏳ Fetching...' : '🔗 Connect'}
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: '20px', fontSize: '12px', color: 'var(--text-muted)' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Unlock size={13} /> No login needed</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Save size={13} /> Auto-saved</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><RefreshCw size={13} /> Live refresh</span>
                        </div>
                        <div style={{ marginTop: '20px', padding: '12px 20px', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-default)', fontSize: '12px', color: 'var(--text-muted)' }}>
                            Your <strong>{userPlan}</strong> plan allows up to <strong>{accountLimit}</strong> accounts per platform.
                            {userPlan !== 'pro' && <span onClick={() => router.push('/pricing')} style={{ color: 'var(--accent-primary)', cursor: 'pointer' }}> Upgrade ?</span>}
                        </div>
                    </div>
                )}
            </div>
        );
    };


    // --- Helper: Not Connected (Google OAuth required) ---
    const renderNotConnected = (name: string, provider: string) => (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '55vh', textAlign: 'center' }}>
            <div style={{ width: '120px', height: '120px', borderRadius: '30px', background: provider === 'google' ? 'linear-gradient(135deg, #FF0000, #CC0000)' : 'linear-gradient(135deg, #1877F2, #0D47A1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '28px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', animation: 'float 3s ease-in-out infinite' }}>
                {getPlatformIcon(name, 52)}
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '10px', color: 'var(--text-primary)' }}>Connect Google to view {name}</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '32px', maxWidth: '440px', lineHeight: 1.7, fontSize: '14px' }}>
                Sign in with your Google account to automatically connect and view live {name} analytics.
            </p>
            <button
                onClick={() => signIn('google', { callbackUrl: '/insights' })}
                style={{ padding: '14px 36px', borderRadius: '12px', fontSize: '15px', fontWeight: 600, background: 'linear-gradient(135deg, #FF0000, #CC0000)', color: 'white', border: 'none', cursor: 'pointer', boxShadow: '0 8px 30px rgba(0,0,0,0.25)' }}
            >⚡ Connect with Google</button>
            <div style={{ marginTop: '24px', display: 'flex', gap: '24px', fontSize: '12px', color: 'var(--text-muted)' }}>
                <span>📡 Secure OAuth</span><span>⚡ Instant Setup</span><span>📡 Real-time Data</span>
            </div>
        </div>
    );

    // --- Helper: API Error ---
    const renderAPIError = (name: string, errorMsg: string) => (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '40vh', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
            <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-primary)' }}>{name} — API Notice</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '16px', maxWidth: '500px' }}>{errorMsg}</p>
            <div style={{ background: 'var(--bg-elevated)', padding: '16px 20px', borderRadius: '12px', border: '1px solid rgba(255,170,0,0.3)', maxWidth: '500px', textAlign: 'left', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                <strong style={{ color: '#FFAA00' }}>?? To fix this:</strong><br />
                • Enable the API in your GCP developer console<br />
                • Ensure the correct OAuth scopes are granted<br />
                • Re-login to VikDash to refresh your access token
            </div>
        </div>
    );

    // -------------------------------------------
    // --- RENDER: Content Router ---
    // -------------------------------------------
    const renderContent = () => {
        if (isLoading) return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' }}>
                <div style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginBottom: '16px' }}></div>
                <p style={{ color: 'var(--text-muted)' }}>Loading live analytics data...</p>
            </div>
        );

        switch (activeSource) {
            case 'youtube': return renderYouTube();
            case 'instagram': return renderSocialPlatform('instagram');
            case 'facebook': return renderSocialPlatform('facebook');
            case 'twitter': return renderSocialPlatform('twitter');
            case 'tiktok': return renderSocialPlatform('tiktok');
            default: return (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center' }}>
                    <div style={{ width: '160px', height: '160px', background: 'linear-gradient(135deg, rgba(66, 133, 244, 0.1), rgba(131, 58, 180, 0.1))', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
                        <div style={{ fontSize: '50px' }}>⚠️</div>
                    </div>
                    <h2 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                        Let&apos;s get your insights started
                    </h2>
                    <p style={{ color: 'var(--text-muted)', maxWidth: '480px', lineHeight: 1.7, fontSize: '14px' }}>
                        Select a platform from the sidebar to view your analytics. Connect your Google account for YouTube, or add your social media usernames for Instagram, Facebook, Twitter, and TikTok.
                    </p>
                </div>
            );
        }
    };

    // -------------------------------------------
    // --- MAIN LAYOUT ---
    // -------------------------------------------
    return (
        <div className="app-container">
            <Sidebar />
            <main className="main-content">
                <TopBar>
                    <MarkoSearch />
                </TopBar>

                <div className="page-content insights-layout">
                    {/* Left Panel - Source Selection */}
                    <div className="insights-sidebar">
                        {/* Google Connection */}
                        <div style={{ padding: '0 16px 16px', borderBottom: '1px solid var(--border-default)' }}>
                            <div style={{ marginBottom: '12px' }}>
                                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                                    Google Account
                                </div>
                                {isGoogleConnected ? (
                                    <div>
                                        <div style={{ fontSize: '12px', color: '#00E676', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676', animation: 'pulse 2s infinite' }}></span>
                                            Connected: {liveData?.google?.userInfo?.email || 'Google Account'}
                                        </div>
                                        <button
                                            onClick={() => signIn('google', { callbackUrl: '/insights' })}
                                            style={{ fontSize: '10px', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', textDecoration: 'underline' }}
                                        >Switch Google Account</button>
                                    </div>
                                ) : (
                                    <button
                                        className="btn btn-primary"
                                        style={{ width: '100%', fontSize: '11px', padding: '8px 12px' }}
                                        onClick={() => signIn('google', { callbackUrl: '/insights' })}
                                    >⚡ Connect Google</button>
                                )}
                            </div>
                        </div>

                        {/* Google Sources */}
                        <div style={{ padding: '16px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                                Google
                            </div>
                            {googleSources.map((source) => (
                                <div
                                    key={source.id}
                                    className={`nav-link ${activeSource === source.id ? 'active' : ''}`}
                                    onClick={() => setActiveSource(source.id)}
                                    style={{ marginBottom: '4px', opacity: source.available || isGoogleConnected || source.id === 'youtube' ? 1 : 0.4 }}
                                >
                                    <span style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{getPlatformIcon(source.name, 20)}</span>
                                    <span className="nav-link-text">{source.name}</span>
                                    {source.id === 'youtube' && (platformAccounts['youtube']?.length || 0) > 0 && (
                                        <>
                                            <span style={{ marginLeft: 'auto', fontSize: '10px', color: 'var(--text-muted)', marginRight: '6px' }}>{platformAccounts['youtube']?.length || 0}</span>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676', flexShrink: 0 }}></span>
                                        </>
                                    )}
                                    {source.id !== 'youtube' && source.available && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676', marginLeft: 'auto', flexShrink: 0 }}></span>}
                                </div>
                            ))}
                        </div>

                        {/* Social Platforms */}
                        <div style={{ padding: '0 16px 16px' }}>
                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                                Social
                            </div>
                            {socialSources.map((source) => (
                                <div
                                    key={source.id}
                                    className={`nav-link ${activeSource === source.id ? 'active' : ''}`}
                                    onClick={() => setActiveSource(source.id)}
                                    style={{ marginBottom: '4px', opacity: source.available ? 1 : 0.7 }}
                                >
                                    <span style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{getPlatformIcon(source.name, 20)}</span>
                                    <span className="nav-link-text">{source.name}</span>
                                    {source.available ? (
                                        <>
                                            <span style={{ marginLeft: 'auto', fontSize: '10px', color: 'var(--text-muted)', marginRight: '6px' }}>{platformAccounts[source.id]?.length || 0}</span>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00E676', flexShrink: 0 }}></span>
                                        </>
                                    ) : (
                                        <span style={{ marginLeft: 'auto', fontSize: '9px', padding: '2px 6px', borderRadius: '4px', background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)', fontWeight: 600 }}>ADD</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right Panel */}
                    <div className="insights-main">
                        {renderContent()}
                    </div>
                </div>
            </main>
            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setisMarkoModalOpen(false)} />
        </div>
    );
}

// --- Premium Stat Card (Stripe/Linear-inspired) ---
function PremiumStat({ label, value, icon, accent }: { label: string; value: string; icon: React.ReactNode; accent?: string }) {
    const iconColor = accent || 'var(--text-muted)';
    const iconBg = accent ? `${accent}12` : 'var(--bg-elevated)';
    return (
        <div style={{
            padding: '20px 24px', borderRadius: '14px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            transition: 'border-color 0.2s ease',
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: iconColor }}>
                    {icon}
                </div>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px', lineHeight: 1 }}>{value}</div>
        </div>
    );
}

// --- Utility Components ---
function StatCard({ label, value, icon, trend }: { label: string; value: string; icon: React.ReactNode | string; trend: string }) {
    return (
        <div className="kpi-card" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
            <div className="kpi-header">
                <span className="kpi-icon" style={{ display: 'flex', alignItems: 'center' }}>{icon}</span>
            </div>
            <div className="kpi-value">{value}</div>
            <div className="kpi-label">{label}</div>
            <div className="kpi-trend positive" style={{ fontSize: '11px', marginTop: '6px' }}>{trend}</div>
        </div>
    );
}

function formatNum(val: string | number): string {
    const num = typeof val === 'string' ? parseInt(val.replace(/,/g, ''), 10) : val;
    if (isNaN(num)) return String(val);
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
}
