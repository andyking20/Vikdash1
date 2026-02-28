'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { getOrCreateVikDashId, getNotifications, markNotificationsRead, acceptInvite, type VikDashNotification } from '@/lib/vikdashId';

interface TopBarProps {
    children?: React.ReactNode;
}

const TopBar: React.FC<TopBarProps> = ({ children }) => {
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isSupportOpen, setIsSupportOpen] = useState(false);
    const [isNotifOpen, setIsNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState<VikDashNotification[]>([]);
    const [credits, setCredits] = useState(0);
    const [supportMessage, setSupportMessage] = useState('');
    const [supportMessages, setSupportMessages] = useState<{ from: string; text: string }[]>([
        { from: 'marko', text: 'Hi there! 👋 I\'m Marko, your VikDash AI assistant. How can I help you today?' },
    ]);
    const [vikdashId, setWedashId] = useState('');
    const createRef = useRef<HTMLDivElement>(null);
    const profileRef = useRef<HTMLDivElement>(null);
    const notifRef = useRef<HTMLDivElement>(null);
    const router = useRouter();
    const { user, isAuthenticated, logout } = useAuth();
    const [localProfile, setLocalProfile] = useState<{ name?: string, email?: string, avatar?: string } | null>(null);

    useEffect(() => {
        const loadProf = () => {
            try {
                const stored = localStorage.getItem('vikdash_user_profile');
                if (stored) setLocalProfile(JSON.parse(stored));
            } catch (e) { }
        };
        loadProf();
        window.addEventListener('profile_updated', loadProf);
        return () => window.removeEventListener('profile_updated', loadProf);
    }, []);

    const displayAvatarUrl = localProfile?.avatar || null;
    const displayName = localProfile?.name || (isAuthenticated && user ? user.name : 'VikDash User');
    const displayEmail = localProfile?.email || (isAuthenticated && user ? user.email : 'user@vikdash.io');
    const displayLetter = displayName ? displayName.charAt(0).toUpperCase() : 'V';

    // Generate/load VikDash ID on mount
    useEffect(() => {
        if (isAuthenticated && user?.email) {
            const id = getOrCreateVikDashId(user.email);
            setWedashId(id);
            // Poll notifications every 5 seconds
            const load = () => { getNotifications(id).then(setNotifications).catch(() => { }); };
            load();
            const t = setInterval(load, 5000);

            // Fetch actual user credits statically
            fetch('/api/referrals/my-stats').then(r => r.json()).then(d => {
                if (d && typeof d.credits === 'number') setCredits(d.credits);
            }).catch(() => { });

            return () => clearInterval(t);
        }
    }, [isAuthenticated, user?.email]);

    const unreadCount = notifications.filter(n => !n.read).length;

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (createRef.current && !createRef.current.contains(e.target as Node)) setIsCreateOpen(false);
            if (profileRef.current && !profileRef.current.contains(e.target as Node)) setIsProfileOpen(false);
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) setIsNotifOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const createIcons: Record<string, React.ReactNode> = {
        'New Report': <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="7" height="18" rx="1.5" fill="#FF4444" /><rect x="14" y="8" width="7" height="13" rx="1.5" fill="#FF7777" /><rect x="14" y="3" width="7" height="3" rx="1" fill="#FF9999" /></svg>,
        'New Space': <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="8" height="8" rx="2" fill="#FF4444" /><rect x="13" y="3" width="8" height="8" rx="2" fill="#FF7777" /><rect x="3" y="13" width="8" height="8" rx="2" fill="#FF7777" /><rect x="13" y="13" width="8" height="8" rx="2" fill="#FF4444" /></svg>,
        'New Dashboard': <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 20V10" stroke="#FF4444" strokeWidth="3" strokeLinecap="round" /><path d="M9 20V4" stroke="#FF7777" strokeWidth="3" strokeLinecap="round" /><path d="M14 20V14" stroke="#FF4444" strokeWidth="3" strokeLinecap="round" /><path d="M19 20V8" stroke="#FF7777" strokeWidth="3" strokeLinecap="round" /></svg>,
        'Connect Source': <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="7" cy="12" r="3" stroke="#FF4444" strokeWidth="2" /><circle cx="17" cy="12" r="3" stroke="#FF4444" strokeWidth="2" /><path d="M10 12H14" stroke="#FF7777" strokeWidth="2" strokeLinecap="round" /></svg>,
    };
    const createItems = [
        { label: 'New Report', href: '/reports' },
        { label: 'New Space', href: '/spaces' },
        { label: 'New Dashboard', href: '/overview' },
        { label: 'Connect Source', href: '/sources' },
    ];

    const handleSendSupport = () => {
        if (!supportMessage.trim()) return;
        const msg = supportMessage.trim();
        setSupportMessages(prev => [...prev, { from: 'user', text: msg }]);
        setSupportMessage('');

        // Simulate Marko AI response
        setTimeout(() => {
            const responses = [
                'That\'s a great question! Let me look into that for you. Our team typically responds within 2 hours during business hours.',
                'I understand your concern. You can find detailed guides in our Knowledge Base at Help > Documentation. Would you like me to direct you there?',
                'Thanks for reaching out! I\'ve noted your request. In the meantime, you can check out our FAQ section which covers most common questions.',
                'I\'m here to help! Could you provide a bit more detail so I can assist you better?',
            ];
            setSupportMessages(prev => [...prev, {
                from: 'marko',
                text: responses[Math.floor(Math.random() * responses.length)]
            }]);
        }, 1200);
    };

    const handleSignOut = () => {
        setIsProfileOpen(false);
        logout();
        router.push('/login');
    };

    return (
        <>
            <header className="top-bar">
                {children}

                <div className="top-bar-actions" style={{ marginLeft: 'auto' }}>
                    <div className="credits-badge">
                        <CoinIcon />
                        <span>${credits} Credits</span>
                    </div>

                    {/* Create Dropdown */}
                    <div ref={createRef} style={{ position: 'relative' }}>
                        <button
                            className="top-bar-btn primary"
                            onClick={() => setIsCreateOpen(!isCreateOpen)}
                        >
                            <PlusIcon />
                            Create
                        </button>

                        {isCreateOpen && (
                            <div style={{
                                position: 'absolute',
                                top: 'calc(100% + 8px)',
                                right: 0,
                                width: '220px',
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border-default)',
                                borderRadius: '12px',
                                padding: '8px',
                                zIndex: 100,
                                boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
                                animation: 'fadeIn 0.2s ease',
                            }}>
                                {createItems.map((item) => (
                                    <button
                                        key={item.label}
                                        onClick={() => {
                                            setIsCreateOpen(false);
                                            router.push(item.href);
                                        }}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '10px',
                                            width: '100%',
                                            padding: '10px 12px',
                                            background: 'transparent',
                                            border: 'none',
                                            borderRadius: '8px',
                                            color: 'var(--text-primary)',
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                            transition: 'background 0.15s',
                                        }}
                                        onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-elevated)')}
                                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                                    >
                                        <span style={{ fontSize: '16px' }}>{createIcons[item.label]}</span>
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Notification Bell */}
                    <div ref={notifRef} style={{ position: 'relative' }}>
                        <button
                            className="top-bar-btn"
                            style={{ padding: '8px', position: 'relative' }}
                            onClick={() => {
                                setIsNotifOpen(o => !o);
                                if (!isNotifOpen && vikdashId) {
                                    markNotificationsRead(vikdashId).then(() => getNotifications(vikdashId).then(setNotifications));
                                }
                            }}
                        >
                            <NotificationIcon />
                            {unreadCount > 0 && (
                                <span style={{ position: 'absolute', top: '4px', right: '4px', width: '16px', height: '16px', borderRadius: '50%', background: '#FF0000', color: 'white', fontSize: '9px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 2px var(--bg-main)' }}>{unreadCount}</span>
                            )}
                        </button>
                        {isNotifOpen && (
                            <div style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, width: '340px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '14px', zIndex: 200, boxShadow: '0 16px 48px rgba(0,0,0,0.5)', overflow: 'hidden', animation: 'fadeIn 0.2s ease' }}>
                                <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>🔔 Notifications</span>
                                    {notifications.length > 0 && <button onClick={() => { if (vikdashId) { markNotificationsRead(vikdashId).then(() => getNotifications(vikdashId).then(setNotifications)); } }} style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>Mark all read</button>}
                                </div>
                                <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
                                    {notifications.length === 0 ? (
                                        <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>No notifications yet.<br /><span style={{ fontSize: '11px' }}>Space invitations will appear here.</span></div>
                                    ) : notifications.map(n => (
                                        <div key={n.id} style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-default)', background: n.read ? 'transparent' : 'rgba(255,0,0,0.04)', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                                            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,0,0,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0 }}>{n.type === 'space_invite' ? '🏠' : '📊'}</div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{n.title}</div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{n.body}</div>
                                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{new Date(n.createdAt).toLocaleString()}</div>

                                                {n.type === 'space_invite' && !n.read && (
                                                    <button onClick={async (e) => {
                                                        e.stopPropagation();
                                                        if (vikdashId) {
                                                            await acceptInvite(n.id, vikdashId, {
                                                                id: `m-${Date.now()}`,
                                                                name: displayEmail.split('@')[0],
                                                                email: displayEmail,
                                                                avatar: displayLetter,
                                                                role: 'Member',
                                                                reportsAdded: 0,
                                                                lastActive: 'Just now',
                                                                platforms: [],
                                                                vikdashId: vikdashId
                                                            });
                                                            getNotifications(vikdashId).then(setNotifications);
                                                            router.push('/spaces');
                                                            setIsNotifOpen(false);
                                                        }
                                                    }} style={{ marginTop: '8px', padding: '6px 12px', background: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
                                                        Accept Invite
                                                    </button>
                                                )}
                                            </div>
                                            {!n.read && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#FF0000', flexShrink: 0, marginTop: '4px' }} />}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Profile Avatar & Dropdown */}
                    <div ref={profileRef} style={{ position: 'relative' }}>
                        <div
                            className="user-avatar"
                            onClick={() => setIsProfileOpen(!isProfileOpen)}
                            style={{ cursor: 'pointer', overflow: 'hidden' }}
                        >
                            {displayAvatarUrl ? <img src={displayAvatarUrl} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} alt="DP" /> : displayLetter}
                        </div>

                        {isProfileOpen && (
                            <div style={{
                                position: 'absolute',
                                top: 'calc(100% + 8px)',
                                right: 0,
                                width: '280px',
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border-default)',
                                borderRadius: '14px',
                                padding: '0',
                                zIndex: 200,
                                boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
                                animation: 'fadeIn 0.2s ease',
                                overflow: 'hidden',
                            }}>
                                {/* User Info Header */}
                                <div style={{
                                    padding: '16px 18px',
                                    borderBottom: '1px solid var(--border-default)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                }}>
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '50%',
                                        background: 'linear-gradient(135deg, #FF0000, #FF4444)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontWeight: 700,
                                        fontSize: '16px',
                                        color: 'white',
                                        flexShrink: 0,
                                        overflow: 'hidden'
                                    }}>
                                        {displayAvatarUrl ? <img src={displayAvatarUrl} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} alt="DP" /> : displayLetter}
                                    </div>
                                    <div style={{ overflow: 'hidden' }}>
                                        <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>
                                            {displayName}
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {displayEmail}
                                        </div>
                                        {vikdashId && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                                                <span style={{ fontSize: '11px', background: 'rgba(255,0,0,0.12)', color: '#FF0000', padding: '2px 8px', borderRadius: '99px', fontWeight: 700, letterSpacing: '0.5px' }}>{vikdashId}</span>
                                                <button onClick={() => navigator.clipboard.writeText(vikdashId)} style={{ fontSize: '10px', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>Copy</button>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Menu Items */}
                                <div style={{ padding: '6px 8px' }}>
                                    <ProfileMenuItem icon="👤" label="Profile" onClick={() => { setIsProfileOpen(false); router.push('/settings'); }} hasArrow />
                                    <ProfileMenuItem icon="⚙️" label="Settings" onClick={() => { setIsProfileOpen(false); router.push('/settings'); }} hasArrow />
                                </div>



                                <div style={{ borderTop: '1px solid var(--border-default)', padding: '6px 8px' }}>
                                    <ProfileMenuItem icon="💬" label="Contact Support" onClick={() => { setIsProfileOpen(false); setIsSupportOpen(true); }} />
                                </div>

                                <div style={{ borderTop: '1px solid var(--border-default)', padding: '6px 8px' }}>
                                    <ProfileMenuItem icon="🚪" label="Sign out" onClick={handleSignOut} danger />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Contact Support - Marko AI Chat Popup */}
            {isSupportOpen && (
                <div style={{
                    position: 'fixed',
                    bottom: '24px',
                    right: '24px',
                    width: '380px',
                    height: '520px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '16px',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
                    zIndex: 1000,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    animation: 'fadeIn 0.3s ease',
                }}>
                    {/* Chat Header */}
                    <div style={{
                        padding: '16px 18px',
                        background: 'linear-gradient(135deg, rgba(255,0,0,0.15), rgba(255,68,68,0.08))',
                        borderBottom: '1px solid var(--border-default)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '10px',
                                background: 'linear-gradient(135deg, #FF0000, #FF4444)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '18px',
                            }}>
                                🤖
                            </div>
                            <div>
                                <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>Marko Support</div>
                                <div style={{ fontSize: '11px', color: 'var(--chart-positive)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--chart-positive)', display: 'inline-block' }}></span>
                                    Online
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsSupportOpen(false)}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--text-muted)',
                                cursor: 'pointer',
                                fontSize: '18px',
                                padding: '4px',
                            }}
                        >
                            ✕
                        </button>
                    </div>

                    {/* Chat Messages */}
                    <div style={{
                        flex: 1,
                        overflowY: 'auto',
                        padding: '16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                    }}>
                        {supportMessages.map((msg, i) => (
                            <div key={i} style={{
                                display: 'flex',
                                justifyContent: msg.from === 'user' ? 'flex-end' : 'flex-start',
                            }}>
                                <div style={{
                                    maxWidth: '80%',
                                    padding: '10px 14px',
                                    borderRadius: msg.from === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                                    background: msg.from === 'user'
                                        ? 'linear-gradient(135deg, #FF0000, #FF4444)'
                                        : 'var(--bg-elevated)',
                                    color: msg.from === 'user' ? 'white' : 'var(--text-primary)',
                                    fontSize: '13px',
                                    lineHeight: 1.5,
                                }}>
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Chat Input */}
                    <div style={{
                        padding: '12px 16px',
                        borderTop: '1px solid var(--border-default)',
                        display: 'flex',
                        gap: '8px',
                    }}>
                        <input
                            type="text"
                            placeholder="Type your message..."
                            value={supportMessage}
                            onChange={(e) => setSupportMessage(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendSupport()}
                            style={{
                                flex: 1,
                                padding: '10px 14px',
                                background: 'var(--bg-elevated)',
                                border: '1px solid var(--border-default)',
                                borderRadius: '10px',
                                color: 'var(--text-primary)',
                                fontSize: '13px',
                                outline: 'none',
                            }}
                        />
                        <button
                            onClick={handleSendSupport}
                            style={{
                                padding: '10px 16px',
                                background: 'linear-gradient(135deg, #FF0000, #FF4444)',
                                border: 'none',
                                borderRadius: '10px',
                                color: 'white',
                                cursor: 'pointer',
                                fontSize: '14px',
                            }}
                        >
                            ➤
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

// Profile Menu Item Component
const ProfileMenuItem = ({ icon, label, onClick, hasArrow, danger }: {
    icon: string;
    label: string;
    onClick: () => void;
    hasArrow?: boolean;
    danger?: boolean;
}) => (
    <button
        onClick={onClick}
        style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            width: '100%',
            padding: '9px 10px',
            background: 'transparent',
            border: 'none',
            borderRadius: '8px',
            color: danger ? '#FF5252' : 'var(--text-primary)',
            fontSize: '13px',
            transition: 'background 0.15s',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-elevated)')}
        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
    >
        <span style={{ fontSize: '15px', width: '20px', textAlign: 'center' }}>{icon}</span>
        <span style={{ flex: 1, textAlign: 'left' }}>{label}</span>
        {hasArrow && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>›</span>}
    </button>
);

const CoinIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
        <path d="M12 6V18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M15 9.5C15 8.11929 13.6569 7 12 7C10.3431 7 9 8.11929 9 9.5C9 10.8807 10.3431 12 12 12C13.6569 12 15 13.1193 15 14.5C15 15.8807 13.6569 17 12 17C10.3431 17 9 15.8807 9 14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

const PlusIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 5V19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

const HelpIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
        <path d="M9.09 9C9.3251 8.33167 9.78915 7.76811 10.4 7.40913C11.0108 7.05016 11.7289 6.91894 12.4272 7.03871C13.1255 7.15849 13.7588 7.52152 14.2151 8.06353C14.6713 8.60553 14.9211 9.29152 14.92 10C14.92 12 11.92 13 11.92 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="17" r="1" fill="currentColor" />
    </svg>
);

const NotificationIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 8C18 6.4087 17.3679 4.88258 16.2426 3.75736C15.1174 2.63214 13.5913 2 12 2C10.4087 2 8.88258 2.63214 7.75736 3.75736C6.63214 4.88258 6 6.4087 6 8C6 15 3 17 3 17H21C21 17 18 15 18 8Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13.73 21C13.5542 21.3031 13.3019 21.5547 12.9982 21.7295C12.6946 21.9044 12.3504 21.9965 12 21.9965C11.6496 21.9965 11.3054 21.9044 11.0018 21.7295C10.6982 21.5547 10.4458 21.3031 10.27 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export default TopBar;
