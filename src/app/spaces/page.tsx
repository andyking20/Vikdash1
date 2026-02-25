'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { getOrCreateWeDashId, lookupUserByWeDashId, sendNotification } from '@/lib/wedashId';

// ─── Types ───────────────────────────────────────────────────────
interface SpaceMember {
    id: string;
    name: string;
    email: string;
    avatar: string;
    role: 'Owner' | 'Admin' | 'Member' | 'Viewer';
    reportsAdded: number;
    lastActive: string;
    platforms: string[];
}
interface SpaceReport {
    id: string;
    title: string;
    platform: string;
    addedBy: string;
    addedAt: string;
    type: 'PDF' | 'CSV' | 'Dashboard' | 'Chart';
    size: string;
    downloads: number;
}
interface SpaceActivity {
    id: string;
    user: string;
    action: string;
    target: string;
    time: string;
    icon: string;
}
interface Space {
    id: string;
    name: string;
    description: string;
    members: SpaceMember[];
    reports: SpaceReport[];
    activity: SpaceActivity[];
    icon: string;
    color: string;
    createdAt: string;
    createdBy: string;
}

// ─── Default Demo Data ────────────────────────────────────────────
const DEFAULT_SPACES: Space[] = [
    {
        id: 'marketing',
        name: 'Marketing Team',
        description: 'Central hub for all marketing campaigns, reports, and analytics',
        icon: '🎯',
        color: '#FF0000',
        createdAt: '2026-01-15',
        createdBy: 'You',
        members: [
            { id: 'm1', name: 'You', email: 'you@brand.com', avatar: 'Y', role: 'Owner', reportsAdded: 5, lastActive: '2 min ago', platforms: ['Instagram', 'YouTube', 'TikTok'] },
            { id: 'm2', name: 'Priya Sharma', email: 'priya@brand.com', avatar: 'P', role: 'Admin', reportsAdded: 4, lastActive: '1 hr ago', platforms: ['Facebook', 'Instagram'] },
            { id: 'm3', name: 'Alex Chen', email: 'alex@brand.com', avatar: 'A', role: 'Member', reportsAdded: 2, lastActive: '3 hr ago', platforms: ['YouTube', 'TikTok'] },
            { id: 'm4', name: 'Sarah K.', email: 'sarah@brand.com', avatar: 'S', role: 'Viewer', reportsAdded: 1, lastActive: 'Yesterday', platforms: ['Instagram'] },
        ],
        reports: [
            { id: 'r1', title: 'Q1 Instagram Campaign Report', platform: 'Instagram', addedBy: 'You', addedAt: '2026-02-20', type: 'PDF', size: '2.4 MB', downloads: 8 },
            { id: 'r2', title: 'YouTube Channel Performance Feb', platform: 'YouTube', addedBy: 'Alex Chen', addedAt: '2026-02-18', type: 'Dashboard', size: '1.1 MB', downloads: 5 },
            { id: 'r3', title: 'TikTok Engagement Analysis', platform: 'TikTok', addedBy: 'Alex Chen', addedAt: '2026-02-15', type: 'CSV', size: '0.8 MB', downloads: 3 },
            { id: 'r4', title: 'Facebook Ad ROAS Breakdown', platform: 'Facebook', addedBy: 'Priya Sharma', addedAt: '2026-02-12', type: 'Chart', size: '1.6 MB', downloads: 11 },
            { id: 'r5', title: 'Competitor Benchmarking Report', platform: 'Multi-Platform', addedBy: 'Priya Sharma', addedAt: '2026-02-10', type: 'PDF', size: '4.2 MB', downloads: 14 },
        ],
        activity: [
            { id: 'a1', user: 'You', action: 'uploaded', target: 'Q1 Instagram Campaign Report', time: '2 min ago', icon: '📤' },
            { id: 'a2', user: 'Priya Sharma', action: 'commented on', target: 'Facebook Ad ROAS Breakdown', time: '1 hr ago', icon: '💬' },
            { id: 'a3', user: 'Alex Chen', action: 'downloaded', target: 'TikTok Engagement Analysis', time: '3 hr ago', icon: '📥' },
            { id: 'a4', user: 'Sarah K.', action: 'viewed', target: 'Q1 Instagram Campaign Report', time: 'Yesterday', icon: '👁️' },
            { id: 'a5', user: 'Priya Sharma', action: 'uploaded', target: 'Competitor Benchmarking Report', time: '3 days ago', icon: '📤' },
        ],
    },
    {
        id: 'sales',
        name: 'Sales Dashboard',
        description: 'Revenue tracking, conversion analytics, and pipeline reports',
        icon: '💰',
        color: '#00E676',
        createdAt: '2026-01-20',
        createdBy: 'You',
        members: [
            { id: 's1', name: 'You', email: 'you@brand.com', avatar: 'Y', role: 'Owner', reportsAdded: 3, lastActive: 'Just now', platforms: ['YouTube', 'Instagram'] },
            { id: 's2', name: 'Raj Patel', email: 'raj@brand.com', avatar: 'R', role: 'Admin', reportsAdded: 3, lastActive: '30 min ago', platforms: ['Facebook'] },
            { id: 's3', name: 'Emma Wilson', email: 'emma@brand.com', avatar: 'E', role: 'Member', reportsAdded: 2, lastActive: '2 hr ago', platforms: ['TikTok', 'YouTube'] },
        ],
        reports: [
            { id: 'sr1', title: 'Monthly Revenue Report Feb 2026', platform: 'Multi-Platform', addedBy: 'Raj Patel', addedAt: '2026-02-22', type: 'PDF', size: '3.1 MB', downloads: 9 },
            { id: 'sr2', title: 'Conversion Funnel Q1 Analysis', platform: 'Facebook', addedBy: 'Emma Wilson', addedAt: '2026-02-19', type: 'Chart', size: '1.8 MB', downloads: 6 },
            { id: 'sr3', title: 'YouTube Ad Conversion Tracking', platform: 'YouTube', addedBy: 'You', addedAt: '2026-02-16', type: 'Dashboard', size: '2.2 MB', downloads: 4 },
        ],
        activity: [
            { id: 'sa1', user: 'Raj Patel', action: 'uploaded', target: 'Monthly Revenue Report Feb 2026', time: '30 min ago', icon: '📤' },
            { id: 'sa2', user: 'Emma Wilson', action: 'downloaded', target: 'Conversion Funnel Q1 Analysis', time: '2 hr ago', icon: '📥' },
            { id: 'sa3', user: 'You', action: 'uploaded', target: 'YouTube Ad Conversion Tracking', time: 'Yesterday', icon: '📤' },
        ],
    },
    {
        id: 'social',
        name: 'Social Media',
        description: 'Instagram, TikTok, and YouTube performance tracking',
        icon: '📱',
        color: '#833AB4',
        createdAt: '2026-02-01',
        createdBy: 'You',
        members: [
            { id: 'sm1', name: 'You', email: 'you@brand.com', avatar: 'Y', role: 'Owner', reportsAdded: 4, lastActive: 'Now', platforms: ['Instagram', 'TikTok', 'YouTube'] },
            { id: 'sm2', name: 'Mia Lee', email: 'mia@brand.com', avatar: 'M', role: 'Member', reportsAdded: 2, lastActive: '4 hr ago', platforms: ['Instagram', 'TikTok'] },
        ],
        reports: [
            { id: 'smr1', title: 'Social Media Growth Summary', platform: 'Multi-Platform', addedBy: 'You', addedAt: '2026-02-24', type: 'Dashboard', size: '2.9 MB', downloads: 7 },
            { id: 'smr2', title: 'TikTok Viral Content Analysis', platform: 'TikTok', addedBy: 'Mia Lee', addedAt: '2026-02-21', type: 'PDF', size: '1.4 MB', downloads: 5 },
        ],
        activity: [
            { id: 'sma1', user: 'You', action: 'uploaded', target: 'Social Media Growth Summary', time: 'Yesterday', icon: '📤' },
            { id: 'sma2', user: 'Mia Lee', action: 'viewed', target: 'TikTok Viral Content Analysis', time: '4 hr ago', icon: '👁️' },
        ],
    },
];

const PLATFORM_COLORS: Record<string, string> = {
    Instagram: '#E1306C', YouTube: '#FF0000', TikTok: '#25F4EE',
    Facebook: '#1877F2', Twitter: '#1DA1F2', 'Multi-Platform': '#FF6B35',
};
const TYPE_ICONS: Record<string, string> = { PDF: '📄', CSV: '📊', Dashboard: '🖥️', Chart: '📈' };
const ROLE_COLORS: Record<string, string> = { Owner: '#FF0000', Admin: '#FFD600', Member: '#00E676', Viewer: '#888' };

// ─── Marko Inline Chat Component ─────────────────────────────────
function MarkoSpaceChat({ space }: { space: Space }) {
    const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
    const [input, setInput] = useState('');
    const [typing, setTyping] = useState(false);
    const [open, setOpen] = useState(true);
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

    const sendMessage = (text: string) => {
        const q = text || input.trim();
        if (!q) return;
        const userMsg = { role: 'user', content: q };
        setMessages(p => [...p, userMsg]);
        setInput('');
        setTyping(true);

        // Save to Marko memory in localStorage
        try {
            const mem = JSON.parse(localStorage.getItem('marko_memory') || '[]');
            mem.push({ q, space: space.name, t: new Date().toISOString() });
            localStorage.setItem('marko_memory', JSON.stringify(mem.slice(-100)));
        } catch { }

        setTimeout(() => {
            const reply = generateSpaceAI(q, space);
            setMessages(p => [...p, { role: 'assistant', content: reply }]);
            setTyping(false);
        }, 1200);
    };

    const generateSpaceAI = (q: string, s: Space): string => {
        const ql = q.toLowerCase();
        const totalDownloads = s.reports.reduce((a, r) => a + r.downloads, 0);
        const topReport = [...s.reports].sort((a, b) => b.downloads - a.downloads)[0];
        const topMember = [...s.members].sort((a, b) => b.reportsAdded - a.reportsAdded)[0];

        if (ql.includes('member') || ql.includes('team') || ql.includes('who')) {
            return `👥 **${s.name} Team Overview**\n\n${s.members.map(m => `• **${m.name}** (${m.role}) — ${m.reportsAdded} reports, active ${m.lastActive}`).join('\n')}\n\n**Top Contributor:** ${topMember.name} with ${topMember.reportsAdded} reports uploaded.\n\n_Platforms covered: ${[...new Set(s.members.flatMap(m => m.platforms))].join(', ')}_`;
        }
        if (ql.includes('report') || ql.includes('download')) {
            return `📊 **${s.name} Reports Summary**\n\nTotal Reports: **${s.reports.length}**\nTotal Downloads: **${totalDownloads}**\n\n**Most Downloaded:** "${topReport?.title}" — ${topReport?.downloads} downloads\n\n${s.reports.map(r => `• ${TYPE_ICONS[r.type]} ${r.title} (${r.downloads} downloads)`).join('\n')}\n\n_All reports are sourced from your connected analytics platforms._`;
        }
        if (ql.includes('activity') || ql.includes('recent') || ql.includes('latest')) {
            return `⚡ **Recent Activity in ${s.name}**\n\n${s.activity.map(a => `${a.icon} **${a.user}** ${a.action} "${a.target}" — ${a.time}`).join('\n')}\n\n**Insight:** Activity is highest from ${s.members[0]?.name}. Consider scheduling a weekly sync to align on reports.`;
        }
        if (ql.includes('platform') || ql.includes('instagram') || ql.includes('youtube') || ql.includes('tiktok')) {
            const platforms = [...new Set(s.reports.map(r => r.platform))];
            return `📱 **Platform Coverage in ${s.name}**\n\nPlatforms tracked: **${platforms.join(', ')}**\n\nTop platform by reports: **${s.reports[0]?.platform}**\n\n**Recommendation:** Based on the activity in this space, I suggest focusing your next report on engagement benchmarking across all platforms.`;
        }
        return `🤖 **Marko analyzing ${s.name}...**\n\n• Members: **${s.members.length}** across ${[...new Set(s.members.flatMap(m => m.platforms))].length} platforms\n• Reports: **${s.reports.length}** total, **${totalDownloads}** downloads\n• Most active: **${topMember.name}**\n• Top report: **"${topReport?.title}"** (${topReport?.downloads} downloads)\n\nAsk me about team members, reports, activity, or platform performance in this space!`;
    };

    const prompts = ['Who are the most active members?', 'Show report download stats', 'What happened recently?', 'Which platforms are covered?'];

    return (
        <div style={{ background: 'rgba(255,0,0,0.04)', border: '1px solid rgba(255,0,0,0.15)', borderRadius: '16px', marginBottom: '28px', overflow: 'hidden' }}>
            <div
                onClick={() => setOpen(o => !o)}
                style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 20px', cursor: 'pointer', borderBottom: open ? '1px solid rgba(255,0,0,0.12)' : 'none' }}
            >
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg,#FF0000,#FF6B35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: 700, color: 'white', boxShadow: '0 0 12px rgba(255,0,0,0.4)', flexShrink: 0 }}>M</div>
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>Marko AI <span style={{ fontSize: '10px', background: 'rgba(255,0,0,0.15)', color: '#FF0000', padding: '2px 7px', borderRadius: '99px', marginLeft: '6px', fontWeight: 600 }}>Space Analyst</span></div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Ask about members, reports, activity & platform performance</div>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'none' }}>▼</div>
            </div>

            {open && (
                <div>
                    <div style={{ maxHeight: '280px', overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {messages.length === 0 && (
                            <div style={{ textAlign: 'center', padding: '8px 0' }}>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>Ask Marko anything about this space →</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
                                    {prompts.map((p, i) => (
                                        <button key={i} onClick={() => sendMessage(p)}
                                            style={{ padding: '6px 12px', borderRadius: '99px', border: '1px solid rgba(255,0,0,0.2)', background: 'rgba(255,0,0,0.06)', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer' }}>
                                            {p}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                        {messages.map((m, i) => (
                            <div key={i} style={{ display: 'flex', gap: '10px', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                                {m.role === 'assistant' && <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'linear-gradient(135deg,#FF0000,#FF6B35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: 'white', flexShrink: 0, marginTop: '2px' }}>M</div>}
                                <div style={{ maxWidth: '78%', padding: '10px 14px', borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px', background: m.role === 'user' ? 'rgba(255,0,0,0.12)' : 'var(--bg-elevated)', border: `1px solid ${m.role === 'user' ? 'rgba(255,0,0,0.2)' : 'var(--border-default)'}`, fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
                                    {m.content}
                                </div>
                            </div>
                        ))}
                        {typing && (
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'linear-gradient(135deg,#FF0000,#FF6B35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: 'white', flexShrink: 0 }}>M</div>
                                <div style={{ padding: '10px 14px', borderRadius: '14px 14px 14px 4px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', gap: '4px', alignItems: 'center' }}>
                                    {[0, 1, 2].map(d => <div key={d} style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#FF0000', animation: `pulse ${0.6 + d * 0.15}s ease-in-out infinite` }} />)}
                                </div>
                            </div>
                        )}
                        <div ref={endRef} />
                    </div>
                    <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-default)', display: 'flex', gap: '8px' }}>
                        <input
                            value={input} onChange={e => setInput(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') sendMessage(''); }}
                            placeholder="Ask Marko about this space..."
                            style={{ flex: 1, padding: '9px 14px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '13px', outline: 'none' }}
                        />
                        <button onClick={() => sendMessage('')} disabled={!input.trim()}
                            style={{ padding: '9px 16px', borderRadius: '10px', background: input.trim() ? '#FF0000' : 'var(--bg-elevated)', color: 'white', border: 'none', cursor: input.trim() ? 'pointer' : 'not-allowed', fontSize: '14px', transition: 'background 0.2s' }}>
                            ↑
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Space Detail View ────────────────────────────────────────────
function SpaceDetail({ space, onBack, onUpdate, userPlan, currentUserWeDashId, currentUserName }: {
    space: Space; onBack: () => void; onUpdate: (s: Space) => void;
    userPlan: 'basic' | 'pro'; currentUserWeDashId: string; currentUserName: string;
}) {
    const [tab, setTab] = useState<'overview' | 'members' | 'reports' | 'activity'>('overview');
    const [showSettings, setShowSettings] = useState(false);
    const [showInvite, setShowInvite] = useState(false);
    const [showUpload, setShowUpload] = useState(false);

    // Invite state
    const [inviteId, setInviteId] = useState('');
    const [inviteRole, setInviteRole] = useState<'Member' | 'Viewer'>('Member');
    const [inviteMsg, setInviteMsg] = useState('');

    // Upload state
    const [uploadTitle, setUploadTitle] = useState('');
    const [uploadPlatform, setUploadPlatform] = useState('Instagram');
    const [uploadType, setUploadType] = useState<'PDF' | 'CSV' | 'Dashboard' | 'Chart'>('PDF');
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const fileRef = React.useRef<HTMLInputElement>(null);

    const PLAN_LIMIT = userPlan === 'pro' ? 6 : 3;
    const canInvite = space.members.length < PLAN_LIMIT;
    const currentUserRole = space.members.find(m => m.name === currentUserName)?.role || 'Viewer';
    const isAdmin = currentUserRole === 'Owner' || currentUserRole === 'Admin';

    const totalDownloads = space.reports.reduce((a, r) => a + r.downloads, 0);
    const platforms = [...new Set(space.members.flatMap(m => m.platforms))];
    const topMember = [...space.members].sort((a, b) => b.reportsAdded - a.reportsAdded)[0];

    const kpis = [
        { label: 'Members', value: space.members.length, icon: '👥', color: '#1E88E5' },
        { label: 'Total Reports', value: space.reports.length, icon: '📊', color: '#FF6B35' },
        { label: 'Total Downloads', value: totalDownloads, icon: '📥', color: '#00E676' },
        { label: 'Platforms', value: platforms.length, icon: '🌐', color: '#833AB4' },
    ];

    const handleInvite = () => {
        if (!inviteId.trim()) { setInviteMsg('Please enter a WeDash ID.'); return; }
        if (!canInvite) { setInviteMsg(`Plan limit reached (${PLAN_LIMIT} members on ${userPlan} plan). Upgrade to Pro for more.`); return; }
        const found = lookupUserByWeDashId(inviteId.trim());
        // Add member optimistically (in real app, wait for acceptance)
        const newMember: SpaceMember = {
            id: `m-${Date.now()}`, name: found?.name || inviteId.trim(), email: found?.email || '',
            avatar: (found?.name || inviteId.trim())[0]?.toUpperCase() || '?', role: inviteRole,
            reportsAdded: 0, lastActive: 'Invited', platforms: [],
        };
        const updated = { ...space, members: [...space.members, newMember], activity: [{ id: `a-${Date.now()}`, user: currentUserName, action: 'invited', target: newMember.name, time: 'Just now', icon: '✉️' }, ...space.activity] };
        onUpdate(updated);
        // Send notification to invitee
        sendNotification({ type: 'space_invite', title: `You've been invited to "${space.name}"`, body: `${currentUserName} (${currentUserWeDashId}) invited you as ${inviteRole}`, spaceName: space.name, spaceId: space.id, fromName: currentUserName, fromWeDashId: currentUserWeDashId, toWeDashId: inviteId.trim().toUpperCase() });
        setInviteMsg(`✅ Invitation sent to ${inviteId.trim()}! They will see it in their notification bell.`);
        setInviteId('');
        setTimeout(() => { setInviteMsg(''); setShowInvite(false); }, 2500);
    };

    const handleRemoveMember = (memberId: string) => {
        const m = space.members.find(m => m.id === memberId);
        if (!m || m.role === 'Owner') return;
        onUpdate({ ...space, members: space.members.filter(m => m.id !== memberId), activity: [{ id: `a-${Date.now()}`, user: currentUserName, action: 'removed', target: m.name, time: 'Just now', icon: '🚫' }, ...space.activity] });
    };

    const handleUpload = () => {
        if (!uploadTitle.trim()) return;
        const newReport: SpaceReport = {
            id: `r-${Date.now()}`, title: uploadTitle, platform: uploadPlatform,
            addedBy: currentUserName, addedAt: new Date().toISOString().split('T')[0],
            type: uploadType, size: uploadFile ? `${(uploadFile.size / 1048576).toFixed(1)} MB` : '0.1 MB', downloads: 0,
        };
        onUpdate({ ...space, reports: [newReport, ...space.reports], activity: [{ id: `a-${Date.now()}`, user: currentUserName, action: 'uploaded', target: uploadTitle, time: 'Just now', icon: '📤' }, ...space.activity] });
        setUploadTitle(''); setUploadFile(null); setShowUpload(false);
    };

    const MODAL_STYLE: React.CSSProperties = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' };
    const PANEL: React.CSSProperties = { background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '18px', padding: '28px', maxWidth: '480px', width: '92%', boxShadow: '0 24px 64px rgba(0,0,0,0.6)', animation: 'fadeIn 0.2s ease' };

    return (
        <div>
            {/* Back button + Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '28px' }}>
                <button onClick={onBack} style={{ padding: '8px 14px', borderRadius: '10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    ← Back
                </button>
                <div style={{ width: '52px', height: '52px', background: `${space.color}20`, borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', border: `1.5px solid ${space.color}40` }}>
                    {space.icon}
                </div>
                <div style={{ flex: 1 }}>
                    <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{space.name}</h1>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>{space.description} · Created {space.createdAt} by {space.createdBy}
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: '10px', padding: '1px 8px', borderRadius: '99px', background: userPlan === 'pro' ? 'rgba(255,214,0,0.12)' : 'rgba(255,0,0,0.08)', color: userPlan === 'pro' ? '#FFD600' : '#FF0000', fontSize: '10px', fontWeight: 700 }}>
                            {userPlan.toUpperCase()} · {space.members.length}/{PLAN_LIMIT} members
                        </span>
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    {isAdmin && <button onClick={() => setShowInvite(true)} style={{ padding: '8px 16px', borderRadius: '10px', background: space.color, color: 'white', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>+ Invite</button>}
                    {isAdmin && <button onClick={() => setShowSettings(true)} style={{ padding: '8px 16px', borderRadius: '10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px' }}>⚙ Settings</button>}
                </div>
            </div>


            {/* Marko AI Chat */}
            <MarkoSpaceChat space={space} />

            {/* KPI Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
                {kpis.map(k => (
                    <div key={k.label} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${k.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>{k.icon}</div>
                        <div>
                            <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{k.value}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>{k.label}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Platform coverage bar */}
            <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', padding: '18px 22px', marginBottom: '28px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Platforms Covered:</span>
                {platforms.map(p => (
                    <span key={p} style={{ padding: '4px 12px', borderRadius: '99px', background: `${PLATFORM_COLORS[p] || '#888'}18`, color: PLATFORM_COLORS[p] || '#888', border: `1px solid ${PLATFORM_COLORS[p] || '#888'}30`, fontSize: '12px', fontWeight: 600 }}>{p}</span>
                ))}
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: 'auto' }}>Top contributor: <b style={{ color: 'var(--text-primary)' }}>{topMember?.name}</b> — {topMember?.reportsAdded} reports</span>
            </div>

            {/* Tab Nav */}
            <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '4px', width: 'fit-content' }}>
                {(['overview', 'members', 'reports', 'activity'] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)}
                        style={{ padding: '7px 18px', borderRadius: '9px', border: 'none', background: tab === t ? space.color : 'transparent', color: tab === t ? 'white' : 'var(--text-muted)', fontSize: '13px', fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.2s' }}>
                        {t === 'overview' ? '📋 Overview' : t === 'members' ? '👥 Members' : t === 'reports' ? '📊 Reports' : '⚡ Activity'}
                    </button>
                ))}
            </div>

            {/* Tab: Overview */}
            {tab === 'overview' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
                    {/* Reports table */}
                    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', overflow: 'hidden' }}>
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>📊 Recent Reports</span>
                            <button onClick={() => setShowUpload(true)} style={{ padding: '5px 12px', borderRadius: '8px', background: `${space.color}18`, color: space.color, border: `1px solid ${space.color}30`, fontSize: '12px', cursor: 'pointer', fontWeight: 600 }}>+ Upload Report</button>
                        </div>
                        {space.reports.slice(0, 4).map(r => (
                            <div key={r.id} style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: `${PLATFORM_COLORS[r.platform] || '#888'}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>{TYPE_ICONS[r.type]}</div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.title}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.addedBy} · {r.addedAt} · {r.size}</div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                                    <span style={{ padding: '2px 8px', borderRadius: '99px', background: `${PLATFORM_COLORS[r.platform] || '#888'}18`, color: PLATFORM_COLORS[r.platform] || '#888', fontSize: '11px', fontWeight: 600 }}>{r.platform}</span>
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>📥 {r.downloads}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Activity feed */}
                    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', overflow: 'hidden' }}>
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)' }}>
                            <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>⚡ Live Activity</span>
                        </div>
                        {space.activity.map(a => (
                            <div key={a.id} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                                <div style={{ fontSize: '18px', marginTop: '1px' }}>{a.icon}</div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                                        <b style={{ color: 'var(--text-primary)' }}>{a.user}</b> {a.action} <i>"{a.target}"</i>
                                    </div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{a.time}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Tab: Members */}
            {tab === 'members' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
                    {space.members.map(m => (
                        <div key={m.id} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: `${space.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', fontWeight: 700, color: space.color, flexShrink: 0 }}>{m.avatar}</div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>{m.name}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{m.email}</div>
                                </div>
                                <span style={{ padding: '3px 10px', borderRadius: '99px', background: `${ROLE_COLORS[m.role]}18`, color: ROLE_COLORS[m.role], border: `1px solid ${ROLE_COLORS[m.role]}30`, fontSize: '11px', fontWeight: 700 }}>{m.role}</span>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div style={{ background: 'var(--bg-main)', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>{m.reportsAdded}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Reports Added</div>
                                </div>
                                <div style={{ background: 'var(--bg-main)', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 600, color: '#00E676' }}>{m.lastActive}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Last Active</div>
                                </div>
                            </div>
                            <div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>Platforms</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                                    {m.platforms.map(p => <span key={p} style={{ padding: '2px 8px', borderRadius: '99px', background: `${PLATFORM_COLORS[p] || '#888'}18`, color: PLATFORM_COLORS[p] || '#888', fontSize: '11px', fontWeight: 600 }}>{p}</span>)}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Add member card */}
                    <div style={{ border: '2px dashed var(--border-default)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', minHeight: '160px' }}>
                        <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', color: 'var(--text-muted)' }}>+</div>
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Invite Member</div>
                    </div>
                </div>
            )}

            {/* Tab: Reports */}
            {tab === 'reports' && (
                <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', overflow: 'hidden' }}>
                    <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>All Reports ({space.reports.length})</span>
                        <button onClick={() => setShowUpload(true)} style={{ padding: '7px 16px', borderRadius: '9px', background: space.color, color: 'white', border: 'none', fontSize: '12px', cursor: 'pointer', fontWeight: 600 }}>+ Upload Report</button>
                    </div>
                    {/* Header row */}
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 80px', gap: '12px', padding: '10px 24px', background: 'var(--bg-main)' }}>
                        {['Report Name', 'Platform', 'Added By', 'Date', 'Downloads'].map(h => (
                            <span key={h} style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</span>
                        ))}
                    </div>
                    {space.reports.map((r, i) => (
                        <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 80px', gap: '12px', padding: '16px 24px', borderBottom: i < space.reports.length - 1 ? '1px solid var(--border-default)' : 'none', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ fontSize: '18px' }}>{TYPE_ICONS[r.type]}</span>
                                <div>
                                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{r.title}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.type} · {r.size}</div>
                                </div>
                            </div>
                            <span style={{ padding: '3px 10px', borderRadius: '99px', background: `${PLATFORM_COLORS[r.platform] || '#888'}18`, color: PLATFORM_COLORS[r.platform] || '#888', fontSize: '11px', fontWeight: 600, width: 'fit-content' }}>{r.platform}</span>
                            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{r.addedBy}</span>
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{r.addedAt}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{r.downloads}</span>
                                <button style={{ padding: '4px 8px', borderRadius: '7px', background: `${space.color}18`, color: space.color, border: `1px solid ${space.color}30`, fontSize: '11px', cursor: 'pointer' }}>↓</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Tab: Activity */}
            {tab === 'activity' && (
                <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', overflow: 'hidden' }}>
                    <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-default)' }}>
                        <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>⚡ Space Activity Feed</span>
                    </div>
                    {space.activity.map((a, i) => (
                        <div key={a.id} style={{ padding: '16px 24px', borderBottom: i < space.activity.length - 1 ? '1px solid var(--border-default)' : 'none', display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'var(--bg-main)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>{a.icon}</div>
                            <div style={{ flex: 1 }}>
                                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                    <b style={{ color: 'var(--text-primary)' }}>{a.user}</b> {a.action} <i>"{a.target}"</i>
                                </span>
                            </div>
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{a.time}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* == INVITE MODAL == */}
            {showInvite && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }} onClick={() => setShowInvite(false)}>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '18px', padding: '28px', maxWidth: '460px', width: '92%', boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <div>
                                <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Invite to {space.name}</h3>
                                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '4px 0 0' }}>{space.members.length}/{PLAN_LIMIT} members used</p>
                            </div>
                            <button onClick={() => setShowInvite(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '20px' }}>x</button>
                        </div>
                        {!canInvite ? (
                            <div style={{ padding: '20px', background: 'rgba(255,0,0,0.06)', borderRadius: '12px', textAlign: 'center' }}>
                                <div style={{ fontSize: '14px', fontWeight: 700, color: '#FF0000', marginBottom: '6px' }}>Member Limit Reached ({PLAN_LIMIT} max on {userPlan} plan)</div>
                                <button style={{ marginTop: '10px', padding: '8px 20px', borderRadius: '9px', background: '#FFD600', color: '#000', border: 'none', fontWeight: 700, cursor: 'pointer' }}>Upgrade to Pro</button>
                            </div>
                        ) : (
                            <>
                                <div style={{ marginBottom: '14px' }}>
                                    <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>WeDash ID</label>
                                    <input value={inviteId} onChange={e => setInviteId(e.target.value.toUpperCase())} placeholder="WD-XXXX" onKeyDown={e => e.key === 'Enter' && handleInvite()}
                                        style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1.5px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: '16px', outline: 'none', boxSizing: 'border-box', fontFamily: 'monospace', letterSpacing: '2px' }} />
                                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '6px 0 0' }}>Find WeDash ID in top-right profile dropdown.</p>
                                </div>
                                <div style={{ marginBottom: '18px' }}>
                                    <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>Role</label>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        {(['Member', 'Viewer'] as const).map(r => (
                                            <button key={r} onClick={() => setInviteRole(r)}
                                                style={{ flex: 1, padding: '9px', borderRadius: '9px', border: `1.5px solid ${inviteRole === r ? space.color : 'var(--border-default)'}`, background: inviteRole === r ? `${space.color}15` : 'var(--bg-elevated)', color: inviteRole === r ? space.color : 'var(--text-muted)', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}>{r}</button>
                                        ))}
                                    </div>
                                </div>
                                {inviteMsg && <div style={{ padding: '10px 14px', borderRadius: '9px', background: inviteMsg.startsWith('OK') ? 'rgba(0,230,118,0.1)' : 'rgba(255,0,0,0.08)', color: inviteMsg.startsWith('OK') ? '#00E676' : '#FF5252', fontSize: '13px', marginBottom: '14px' }}>{inviteMsg}</div>}
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button onClick={() => setShowInvite(false)} style={{ flex: 1, padding: '11px', borderRadius: '10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                                    <button onClick={handleInvite} disabled={!inviteId.trim()} style={{ flex: 2, padding: '11px', borderRadius: '10px', background: inviteId.trim() ? space.color : 'var(--bg-elevated)', color: inviteId.trim() ? 'white' : 'var(--text-muted)', border: 'none', cursor: inviteId.trim() ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: '14px' }}>Send Invitation</button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* == SETTINGS MODAL == */}
            {showSettings && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }} onClick={() => setShowSettings(false)}>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '18px', padding: '28px', maxWidth: '520px', width: '92%', boxShadow: '0 24px 64px rgba(0,0,0,0.6)', maxHeight: '80vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Space Settings</h3>
                            <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '20px' }}>x</button>
                        </div>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Manage Members</div>
                        {space.members.map(m => (
                            <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px', background: 'var(--bg-elevated)', marginBottom: '8px', border: '1px solid var(--border-default)' }}>
                                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: `${space.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: space.color, fontSize: '17px', flexShrink: 0 }}>{m.avatar}</div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{m.name}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{m.role} - {m.reportsAdded} reports</div>
                                </div>
                                <span style={{ padding: '2px 9px', borderRadius: '99px', background: `${ROLE_COLORS[m.role]}18`, color: ROLE_COLORS[m.role], fontSize: '11px', fontWeight: 700 }}>{m.role}</span>
                                {m.role !== 'Owner' && (
                                    <button onClick={() => handleRemoveMember(m.id)} style={{ padding: '5px 11px', borderRadius: '7px', background: 'rgba(255,0,0,0.08)', color: '#FF5252', border: '1px solid rgba(255,0,0,0.15)', fontSize: '12px', cursor: 'pointer', fontWeight: 600 }}>Remove</button>
                                )}
                            </div>
                        ))}
                        <div style={{ marginTop: '20px', padding: '14px', background: 'rgba(255,0,0,0.04)', borderRadius: '12px', border: '1px solid rgba(255,0,0,0.1)' }}>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                <b>{userPlan === 'pro' ? 'Pro Plan' : 'Basic Plan'}</b> - {space.members.length}/{PLAN_LIMIT} member slots used
                                {userPlan === 'basic' && <span style={{ display: 'block', color: '#FFD600', marginTop: '4px', fontSize: '12px' }}>Upgrade to Pro for 6 members per space</span>}
                            </div>
                        </div>
                        <button onClick={() => setShowSettings(false)} style={{ marginTop: '16px', width: '100%', padding: '11px', borderRadius: '11px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Close</button>
                    </div>
                </div>
            )}

            {/* == UPLOAD MODAL == */}
            {showUpload && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }} onClick={() => setShowUpload(false)}>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '18px', padding: '28px', maxWidth: '460px', width: '92%', boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Upload Report</h3>
                            <button onClick={() => setShowUpload(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '20px' }}>x</button>
                        </div>
                        <div style={{ marginBottom: '14px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Report Title *</label>
                            <input value={uploadTitle} onChange={e => setUploadTitle(e.target.value)} placeholder="e.g. Q2 Instagram Campaign"
                                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: `1.5px solid ${uploadTitle ? space.color : 'var(--border-default)'}`, background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                            <div>
                                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Platform</label>
                                <select value={uploadPlatform} onChange={e => setUploadPlatform(e.target.value)}
                                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: '13px', outline: 'none' }}>
                                    {['Instagram', 'YouTube', 'TikTok', 'Facebook', 'Twitter', 'Multi-Platform'].map(p => <option key={p}>{p}</option>)}
                                </select>
                            </div>
                            <div>
                                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>File Type</label>
                                <select value={uploadType} onChange={e => setUploadType(e.target.value as 'PDF' | 'CSV' | 'Dashboard' | 'Chart')}
                                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: '13px', outline: 'none' }}>
                                    {['PDF', 'CSV', 'Dashboard', 'Chart'].map(t => <option key={t}>{t}</option>)}
                                </select>
                            </div>
                        </div>
                        <div style={{ marginBottom: '20px' }}>
                            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>File (optional)</label>
                            <input ref={fileRef} type="file" accept=".pdf,.csv,.xlsx,.png,.jpg,.pptx" onChange={e => setUploadFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
                            <div onClick={() => fileRef.current?.click()}
                                style={{ border: `2px dashed ${uploadFile ? '#00E676' : 'var(--border-default)'}`, borderRadius: '12px', padding: '22px', textAlign: 'center', cursor: 'pointer', background: uploadFile ? 'rgba(0,230,118,0.04)' : 'transparent', transition: 'all 0.2s' }}>
                                {uploadFile ? (
                                    <><div style={{ fontSize: '13px', fontWeight: 600, color: '#00E676' }}>{uploadFile.name}</div><div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{(uploadFile.size / 1048576).toFixed(2)} MB</div></>
                                ) : (
                                    <><div style={{ fontSize: '26px', marginBottom: '8px' }}>📂</div><div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Click to browse · PDF CSV Excel PNG PPTX</div></>
                                )}
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button onClick={() => { setShowUpload(false); setUploadTitle(''); setUploadFile(null); }} style={{ flex: 1, padding: '11px', borderRadius: '10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                            <button onClick={handleUpload} disabled={!uploadTitle.trim()} style={{ flex: 2, padding: '11px', borderRadius: '10px', background: uploadTitle.trim() ? space.color : 'var(--bg-elevated)', color: uploadTitle.trim() ? 'white' : 'var(--text-muted)', border: 'none', cursor: uploadTitle.trim() ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: '14px' }}>Upload Report</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}


// ─── Main Page ────────────────────────────────────────────────────
export default function SpacesPage() {
    const { data: session } = useSession();
    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newSpaceName, setNewSpaceName] = useState('');
    const [newSpaceDesc, setNewSpaceDesc] = useState('');

    // WeDash ID for current user
    const [myWeDashId, setMyWeDashId] = useState('');
    useEffect(() => {
        if (session?.user?.email) setMyWeDashId(getOrCreateWeDashId(session.user.email));
    }, [session?.user?.email]);

    // Plan detection (in production read from DB/subscription)
    const userPlan: 'basic' | 'pro' = 'basic'; // change to 'pro' for pro users
    const [newSpaceIcon, setNewSpaceIcon] = useState('🎯');
    const [newSpaceColor, setNewSpaceColor] = useState('#FF0000');
    const [activeSpaceId, setActiveSpaceId] = useState<string | null>(null);

    const userKey = session?.user?.email || 'guest';
    const storageKey = `vikdash_spaces_${userKey}`;

    const [spaces, setSpaces] = useState<Space[]>(() => {
        try {
            const saved = localStorage.getItem(storageKey);
            return saved ? JSON.parse(saved) : DEFAULT_SPACES;
        } catch { return DEFAULT_SPACES; }
    });

    // Save on change
    useEffect(() => {
        try { localStorage.setItem(storageKey, JSON.stringify(spaces)); } catch { }
    }, [spaces, storageKey]);

    const handleCreateSpace = () => {
        if (!newSpaceName.trim()) return;
        const ns: Space = {
            id: `space-${Date.now()}`,
            name: newSpaceName,
            description: newSpaceDesc || 'A new collaborative workspace',
            icon: newSpaceIcon,
            color: newSpaceColor,
            createdAt: new Date().toISOString().split('T')[0],
            createdBy: session?.user?.name || 'You',
            members: [{ id: 'me', name: session?.user?.name || 'You', email: session?.user?.email || '', avatar: (session?.user?.name?.[0] || 'Y'), role: 'Owner', reportsAdded: 0, lastActive: 'Just now', platforms: [] }],
            reports: [],
            activity: [],
        };
        const updated = [...spaces, ns];
        setSpaces(updated);
        setNewSpaceName(''); setNewSpaceDesc(''); setNewSpaceIcon('🎯'); setNewSpaceColor('#FF0000');
        setIsCreateModalOpen(false);
        setActiveSpaceId(ns.id);
    };

    const iconOptions = ['🎯', '💰', '📱', '🚀', '💡', '📊', '🎨', '⚡', '🔥', '🌟', '📣', '🧠', '🏆', '⭐', '🛒'];
    const colorOptions = ['#FF0000', '#00E676', '#833AB4', '#FF6B35', '#1E88E5', '#FFD600', '#00BCD4', '#E91E63', '#FF9800', '#4CAF50'];

    const activeSpace = spaces.find(s => s.id === activeSpaceId);

    return (
        <div className="app-container">
            <Sidebar />
            <main className="main-content">
                <TopBar><MarkoSearch onOpenModal={() => setIsMarkoModalOpen(true)} /></TopBar>
                <div className="page-content">
                    {activeSpace ? (
                        <SpaceDetail
                            space={activeSpace}
                            onBack={() => setActiveSpaceId(null)}
                            onUpdate={updated => setSpaces(spaces.map(s => s.id === updated.id ? updated : s))}
                            userPlan={userPlan}
                            currentUserWeDashId={myWeDashId}
                            currentUserName={session?.user?.name || 'You'}
                        />
                    ) : (
                        <>
                            {/* Page Header */}
                            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }}>
                                <div>
                                    <h1 className="page-title">Spaces</h1>
                                    <p className="page-subtitle">Collaborative workspaces — {spaces.length} active · Saved to your account ({session?.user?.name || 'Guest'})</p>
                                </div>
                                <button className="btn btn-primary" onClick={() => setIsCreateModalOpen(true)}>+ Create Space</button>
                            </div>

                            {/* Spaces Grid */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
                                {spaces.map(space => {
                                    const totalDl = space.reports.reduce((a, r) => a + r.downloads, 0);
                                    return (
                                        <div key={space.id} onClick={() => setActiveSpaceId(space.id)}
                                            className="card" style={{ cursor: 'pointer', padding: '0', overflow: 'hidden', border: `1px solid ${space.color}25`, transition: 'all 0.2s' }}
                                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = `${space.color}60`; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
                                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = `${space.color}25`; (e.currentTarget as HTMLElement).style.transform = 'none'; }}
                                        >
                                            {/* Color accent bar */}
                                            <div style={{ height: '4px', background: `linear-gradient(90deg, ${space.color}, ${space.color}88)` }} />
                                            <div style={{ padding: '20px' }}>
                                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '16px' }}>
                                                    <div style={{ width: '52px', height: '52px', background: `${space.color}18`, borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', flexShrink: 0, border: `1px solid ${space.color}25` }}>{space.icon}</div>
                                                    <div style={{ flex: 1 }}>
                                                        <h3 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px' }}>{space.name}</h3>
                                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>{space.description}</p>
                                                    </div>
                                                </div>
                                                {/* Stats row */}
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px' }}>
                                                    {[{ label: 'Members', value: space.members.length, icon: '👥' }, { label: 'Reports', value: space.reports.length, icon: '📊' }, { label: 'Downloads', value: totalDl, icon: '📥' }].map(s => (
                                                        <div key={s.label} style={{ background: 'var(--bg-main)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                                                            <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>{s.value}</div>
                                                            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{s.icon} {s.label}</div>
                                                        </div>
                                                    ))}
                                                </div>
                                                {/* Platform tags */}
                                                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                                                    {[...new Set(space.members.flatMap(m => m.platforms))].slice(0, 3).map(p => (
                                                        <span key={p} style={{ padding: '2px 8px', borderRadius: '99px', background: `${PLATFORM_COLORS[p] || '#888'}15`, color: PLATFORM_COLORS[p] || '#888', fontSize: '10px', fontWeight: 600 }}>{p}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}

                                {/* Create card */}
                                <div onClick={() => setIsCreateModalOpen(true)} className="card"
                                    style={{ cursor: 'pointer', border: '2px dashed var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '200px' }}>
                                    <div style={{ textAlign: 'center' }}>
                                        <div style={{ width: '52px', height: '52px', background: 'var(--bg-elevated)', borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', margin: '0 auto 10px', color: 'var(--text-muted)' }}>+</div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)' }}>Create new space</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Saved to your account</div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </main>

            {/* Create Space Modal */}
            {isCreateModalOpen && (
                <div className="modal-overlay active" onClick={() => setIsCreateModalOpen(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
                        <div className="modal-header">
                            <div className="modal-title">Create New Space</div>
                            <button className="modal-close" onClick={() => setIsCreateModalOpen(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Space Name</label>
                                <input type="text" className="form-input" placeholder="e.g. Q2 Campaign Tracker" value={newSpaceName} onChange={e => setNewSpaceName(e.target.value)} autoFocus />
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <input type="text" className="form-input" placeholder="What is this space for?" value={newSpaceDesc} onChange={e => setNewSpaceDesc(e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label>Icon</label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {iconOptions.map(icon => (
                                        <button key={icon} type="button" onClick={() => setNewSpaceIcon(icon)}
                                            style={{ width: '40px', height: '40px', borderRadius: '9px', border: newSpaceIcon === icon ? '2px solid var(--accent-primary)' : '1px solid var(--border-default)', background: newSpaceIcon === icon ? 'rgba(255,0,0,0.1)' : 'var(--bg-elevated)', fontSize: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {icon}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Color</label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {colorOptions.map(color => (
                                        <button key={color} type="button" onClick={() => setNewSpaceColor(color)}
                                            style={{ width: '32px', height: '32px', borderRadius: '50%', border: newSpaceColor === color ? '3px solid white' : '2px solid transparent', background: color, cursor: 'pointer', boxShadow: newSpaceColor === color ? `0 0 0 2px ${color}` : 'none' }} />
                                    ))}
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsCreateModalOpen(false)}>Cancel</button>
                                <button className="btn btn-primary" style={{ flex: 1, background: newSpaceColor }} onClick={handleCreateSpace} disabled={!newSpaceName.trim()}>Create Space</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
        </div>
    );
}
