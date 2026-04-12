'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import UpgradePopup from '@/components/UpgradePopup';
import { useAuth } from '@/components/AuthProvider';
import { useSession, signIn } from 'next-auth/react';

import { getOrCreateVikDashId } from '@/lib/vikdashId';
import { getUserPlan } from '@/lib/planUtils';
import { User, CreditCard, Settings, Sliders } from 'lucide-react';

export default function SettingsPage() {
    const router = useRouter();
    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
    const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
    const [showBillingHistory, setShowBillingHistory] = useState(false);
    const [activeTab, setActiveTab] = useState('profile');
    const { user, isAuthenticated } = useAuth();
    const { data: session } = useSession();

    // Check if real OAuth accounts are connected
    const sessionAny = session as any;
    const isGoogleConnected = sessionAny?.provider === 'google';
    const isMetaConnected = sessionAny?.provider === 'facebook';

    const [profileData, setProfileData] = useState(() => {
        let saved;
        try {
            const raw = localStorage.getItem('vikdash_user_profile');
            if (raw) saved = JSON.parse(raw);
        } catch (e) { }
        return {
            name: saved?.name || (isAuthenticated && user ? user.name : 'VikDash User'),
            email: saved?.email || (isAuthenticated && user ? user.email : 'user@vikdash.io'),
            company: saved?.company || 'VikDash Inc.',
            role: saved?.role || 'Marketing Manager',
            timezone: saved?.timezone || 'Asia/Kolkata (IST)',
            avatar: saved?.avatar || '',
        };
    });

    const [saved, setSaved] = useState(false);
    const [billingHistory, setBillingHistory] = useState<any[]>([]);
    const [currentPlanDetails, setCurrentPlanDetails] = useState({ name: 'Basic Plan', cost: '$29', date: '', nextDate: '', amountNum: 29 });
    const [notifPreferences, setNotifPreferences] = useState({
        theme: 'dark',
        email: true,
        site: true,
        sound: false,
    });

    const userEmail = session?.user?.email || profileData.email;
    const userId = userEmail ? getOrCreateVikDashId(userEmail) : '';

    React.useEffect(() => {
        if (userId) {
            try {
                const savedPrefs = localStorage.getItem(`vikdash_prefs_${userId}`);
                if (savedPrefs) setNotifPreferences(JSON.parse(savedPrefs));
            } catch (e) { }
        }
    }, [userId]);

    const handlePrefChange = (key: string, value: any) => {
        const newPrefs = { ...notifPreferences, [key]: value };
        setNotifPreferences(newPrefs);
        try {
            localStorage.setItem(`vikdash_prefs_${userId}`, JSON.stringify(newPrefs));
            if (key === 'theme') {
                if (value === 'light') {
                    document.body.classList.add('light-theme');
                } else {
                    document.body.classList.remove('light-theme');
                }
            }
        } catch (e) { }
    };

    const handleSave = () => {
        try {
            localStorage.setItem('vikdash_user_profile', JSON.stringify({
                name: profileData.name,
                email: profileData.email,
                company: profileData.company,
                role: profileData.role,
                timezone: profileData.timezone,
                avatar: profileData.avatar
            }));
            window.dispatchEvent(new Event('profile_updated'));
        } catch (e) { }
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setProfileData({ ...profileData, avatar: reader.result as string });
            };
            reader.readAsDataURL(file);
        }
    };

    React.useEffect(() => {
        const planRaw = getUserPlan(userEmail, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
        localStorage.setItem('vikdash_plan', planRaw);

        const planMap: Record<string, { name: string, cost: string, amount: number }> = {
            'free': { name: 'Free Plan', cost: '$0', amount: 0 },
            'basic': { name: 'Basic Plan', cost: '$29', amount: 29 },
            'pro': { name: 'Pro Plan', cost: '$49', amount: 49 },
            'max': { name: 'Enterprise Plan', cost: '$99', amount: 99 },
        };
        const activePlan = planMap[planRaw] || planMap['free'];

        let existingHistory = [];
        try {
            const histRaw = localStorage.getItem(`vikdash_billing_${userId}`);
            if (histRaw) existingHistory = JSON.parse(histRaw);
        } catch (e) { }

        if (existingHistory.length === 0 && planRaw !== 'free') {
            // Generate a synthetic backend log for current active plan
            const d = new Date();
            d.setDate(d.getDate() - 5); // Bought 5 days ago
            existingHistory.push({
                id: `INV-${Math.floor(Math.random() * 900000) + 100000}`,
                date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                timestamp: d.getTime(),
                desc: `${activePlan.name} - Monthly`,
                amount: activePlan.cost,
                amountNum: activePlan.amount,
                status: 'Paid',
                planId: planRaw
            });
            localStorage.setItem(`vikdash_billing_${userId}`, JSON.stringify(existingHistory));
        }

        const latestInvoice = existingHistory.length > 0 ? existingHistory[0] : null;
        const lastDate = latestInvoice ? new Date(latestInvoice.timestamp) : new Date();
        const nextDate = new Date(lastDate);
        nextDate.setDate(nextDate.getDate() + 30); // Next billing strictly offset +30 days

        setCurrentPlanDetails({
            name: activePlan.name,
            cost: activePlan.cost,
            amountNum: activePlan.amount,
            date: latestInvoice ? latestInvoice.date : 'N/A',
            nextDate: activePlan.name === 'Free Plan' ? 'N/A' : nextDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        });

        setBillingHistory(existingHistory);
    }, [userId]);

    const handleDownloadInvoice = (inv: any) => {
        if (inv.planId === 'free' || !inv.amountNum) {
            alert("Invoices are not generated for Free Plans.");
            return;
        }
        const invoiceHTML = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Invoice ${inv.id}</title>
                <style>
                    body { font-family: 'Inter', sans-serif; color: #111; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.6; }
                    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #EEE; padding-bottom: 20px; margin-bottom: 40px; }
                    .brand { font-size: 24px; font-weight: 800; color: #FF0000; letter-spacing:-1px; }
                    .invoice-details { text-align: right; }
                    table { width: 100%; border-collapse: collapse; margin-top: 40px; }
                    th, td { padding: 16px; text-align: left; border-bottom: 1px solid #EEE; }
                    th { font-weight: 600; color: #555; text-transform: uppercase; font-size: 11px; letter-spacing: 1px; }
                    .total { font-size: 20px; font-weight: 700; text-align: right; margin-top: 24px; }
                    .legal { margin-top: 60px; font-size: 10px; color: #777; border-top: 1px solid #EEE; padding-top: 20px; }
                </style>
            </head>
            <body onload="window.print()">
                <div class="header">
                    <div>
                        <div class="brand">VikDash (WeDash Marketing)</div>
                        <div style="margin-top:20px;">
                            <strong>Billed To:</strong><br/>
                            ${profileData.name}<br/>
                            ${profileData.email}<br/>
                            User ID: ${userId}
                        </div>
                    </div>
                    <div class="invoice-details">
                        <div style="font-size: 28px; font-weight: 300; margin-bottom: 10px;">INVOICE</div>
                        <strong>Invoice Number:</strong> ${inv.id}<br/>
                        <strong>Date:</strong> ${inv.date}<br/>
                        <strong>Status:</strong> ${inv.status}
                    </div>
                </div>
                
                <table>
                    <thead>
                        <tr>
                            <th>Description</th>
                            <th style="text-align: right;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>
                                <div style="font-weight: 600;">${inv.desc}</div>
                                <div style="font-size: 13px; color: #555;">Monthly subscription access to VikDash analytics and integrations.</div>
                            </td>
                            <td style="text-align: right; font-weight: 600;">${inv.amount}</td>
                        </tr>
                    </tbody>
                </table>
                
                <div class="total">Total Paid: ${inv.amount}</div>
                <div style="text-align: right; font-size: 12px; color: #555; margin-top: 4px;">* Note: Amount was paid in full via connected payment method on the invoice date.</div>
                
                <div class="legal">
                    <strong>Terms & Conditions</strong><br/>
                    All sales are final under the VikDash Subscription Agreement. By maintaining an active subscription, the user agrees to our Privacy Policy and Terms of Service. Thank you for your business.
                </div>
            </body>
            </html>
        `;
        const blob = new Blob([invoiceHTML], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    };

    const tabs = [
        { id: 'profile', label: 'Profile', icon: <User size={18} /> },
        { id: 'subscription', label: 'Subscription', icon: <CreditCard size={18} /> },
        { id: 'platform', label: 'Platform', icon: <Settings size={18} /> },
        { id: 'notifications', label: 'Personalization', icon: <Sliders size={18} /> },
    ];

    return (
        <div className="app-container">
            <Sidebar />

            <main className="main-content">
                <TopBar>
                    <MarkoSearch />
                </TopBar>

                <div className="page-content">
                    <div className="page-header">
                        <h1 className="page-title">Settings</h1>
                        <p className="page-subtitle">Manage your account, subscription, and platform settings.</p>
                    </div>

                    {/* Settings Layout */}
                    <div className="settings-layout">
                        {/* Sidebar Tabs */}
                        <div className="settings-sidebar">
                            {tabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    className="settings-sidebar-btn"
                                    onClick={() => setActiveTab(tab.id)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        padding: '11px 14px',
                                        background: activeTab === tab.id ? 'var(--bg-elevated)' : 'transparent',
                                        border: activeTab === tab.id ? '1px solid var(--border-default)' : '1px solid transparent',
                                        borderRadius: '10px',
                                        color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                                        fontSize: '14px',
                                        fontWeight: activeTab === tab.id ? 600 : 400,
                                        cursor: 'pointer',
                                        transition: 'all 0.15s',
                                        marginBottom: '4px',
                                    }}
                                    onMouseEnter={(e) => {
                                        if (activeTab !== tab.id) e.currentTarget.style.background = 'var(--bg-elevated)';
                                    }}
                                    onMouseLeave={(e) => {
                                        if (activeTab !== tab.id) e.currentTarget.style.background = 'transparent';
                                    }}
                                >
                                    <span style={{ fontSize: '16px' }}>{tab.icon}</span>
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Content Area */}
                        <div className="settings-main">
                            {/* Profile Tab */}
                            {activeTab === 'profile' && (
                                <div className="card" style={{ animation: 'fadeIn 0.3s ease' }}>
                                    <div className="card-header">
                                        <h2 className="card-title">Profile Information</h2>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '28px', padding: '0 4px' }}>
                                        <div style={{
                                            width: '72px', height: '72px', borderRadius: '50%',
                                            background: 'linear-gradient(135deg, #FF0000, #FF4444)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontSize: '28px', fontWeight: 700, color: 'white',
                                            overflow: 'hidden'
                                        }}>
                                            {profileData.avatar ? <img src={profileData.avatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="DP" /> : profileData.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '18px', color: 'var(--text-primary)', marginBottom: '4px' }}>
                                                {profileData.name}
                                            </div>
                                            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                                                {profileData.role} at {profileData.company}
                                            </div>
                                            <input type="file" accept="image/*" id="avatarUpload" style={{ display: 'none' }} onChange={handleAvatarChange} />
                                            <button className="btn btn-secondary" style={{ marginTop: '8px', padding: '6px 14px', fontSize: '12px' }} onClick={() => document.getElementById('avatarUpload')?.click()}>
                                                Change Avatar
                                            </button>
                                        </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                                        <div className="form-group">
                                            <label>User ID</label>
                                            <input className="form-input" value={userId} readOnly style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }} />
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Unique identifier for your VikDash account.</div>
                                        </div>
                                        <div className="form-group" style={{ gridColumn: '1 / -1', height: '1px', background: 'var(--border-default)', margin: '10px 0' }}></div>

                                        <div className="form-group">
                                            <label>Full Name</label>
                                            <input className="form-input" value={profileData.name} onChange={(e) => setProfileData({ ...profileData, name: e.target.value })} />
                                        </div>
                                        <div className="form-group">
                                            <label>Email</label>
                                            <input className="form-input" value={profileData.email} onChange={(e) => setProfileData({ ...profileData, email: e.target.value })} />
                                        </div>
                                        <div className="form-group">
                                            <label>Company</label>
                                            <input className="form-input" value={profileData.company} onChange={(e) => setProfileData({ ...profileData, company: e.target.value })} />
                                        </div>
                                        <div className="form-group">
                                            <label>Role</label>
                                            <input className="form-input" value={profileData.role} onChange={(e) => setProfileData({ ...profileData, role: e.target.value })} />
                                        </div>
                                        <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                                            <label>Timezone</label>
                                            <select className="form-input" value={profileData.timezone} onChange={(e) => setProfileData({ ...profileData, timezone: e.target.value })}>
                                                <option>Asia/Kolkata (IST)</option>
                                                <option>America/New_York (EST)</option>
                                                <option>America/Los_Angeles (PST)</option>
                                                <option>America/Chicago (CST)</option>
                                                <option>America/Denver (MST)</option>
                                                <option>America/Phoenix</option>
                                                <option>America/Anchorage (AKST)</option>
                                                <option>Pacific/Honolulu (HST)</option>
                                                <option>America/Toronto</option>
                                                <option>America/Vancouver</option>
                                                <option>America/Mexico_City</option>
                                                <option>America/Sao_Paulo (BRT)</option>
                                                <option>America/Argentina/Buenos_Aires</option>
                                                <option>Europe/London (GMT)</option>
                                                <option>Europe/Paris (CET)</option>
                                                <option>Europe/Berlin (CET)</option>
                                                <option>Europe/Rome (CET)</option>
                                                <option>Europe/Madrid (CET)</option>
                                                <option>Europe/Moscow (MSK)</option>
                                                <option>Europe/Istanbul (TRT)</option>
                                                <option>Europe/Kiev</option>
                                                <option>Africa/Cairo</option>
                                                <option>Africa/Johannesburg</option>
                                                <option>Asia/Dubai (GST)</option>
                                                <option>Asia/Riyadh (AST)</option>
                                                <option>Asia/Singapore (SGT)</option>
                                                <option>Asia/Tokyo (JST)</option>
                                                <option>Asia/Shanghai (CST)</option>
                                                <option>Asia/Seoul (KST)</option>
                                                <option>Asia/Jakarta (WIB)</option>
                                                <option>Asia/Bangkok</option>
                                                <option>Asia/Manila</option>
                                                <option>Australia/Sydney (AEST)</option>
                                                <option>Australia/Melbourne (AEST)</option>
                                                <option>Australia/Brisbane (AEST)</option>
                                                <option>Australia/Adelaide (ACST)</option>
                                                <option>Australia/Perth (AWST)</option>
                                                <option>Pacific/Auckland (NZST)</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div style={{ marginTop: '24px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                                        <button className="btn btn-primary" onClick={handleSave}>Save Changes</button>
                                        {saved && (
                                            <span style={{ color: 'var(--chart-positive)', fontSize: '13px', animation: 'fadeIn 0.3s' }}>
                                                ? Changes saved successfully
                                            </span>
                                        )}
                                        <div style={{ marginLeft: 'auto' }}>
                                            <button className="btn btn-secondary" style={{ color: '#FF5252', borderColor: '#FF5252' }} onClick={() => { localStorage.clear(); window.location.href = '/login'; }}>Sign Out</button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Subscription Tab */}
                            {activeTab === 'subscription' && (
                                <div style={{ animation: 'fadeIn 0.3s ease' }}>
                                    <div className="card" style={{ marginBottom: '20px' }}>
                                        <div className="card-header"><h2 className="card-title">Current Plan</h2></div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0' }}>
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                                                    <span style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>{currentPlanDetails.name}</span>
                                                    <span style={{ padding: '3px 10px', background: 'rgba(0,230,118,0.15)', color: 'var(--chart-positive)', borderRadius: '6px', fontSize: '11px', fontWeight: 600 }}>Active</span>
                                                </div>
                                                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Billed monthly · Next billing: {currentPlanDetails.nextDate}</div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--text-primary)' }}>{currentPlanDetails.cost}<span style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: 400 }}>/mo</span></div>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: '12px' }}>
                                        <button className="btn btn-primary" onClick={() => router.push('/growth-plan')}>Upgrade Plan</button>
                                        <button className="btn btn-secondary" onClick={() => setShowBillingHistory(true)}>View Billing History</button>
                                    </div>
                                </div>
                            )}

                            {/* Platform Tab */}
                            {activeTab === 'platform' && (
                                <div style={{ animation: 'fadeIn 0.3s ease' }}>
                                    <div className="card" style={{ marginBottom: '20px' }}>
                                        <div className="card-header"><h2 className="card-title">Connected Platforms</h2></div>
                                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                                            Connect your accounts to automatically pull analytics, ad spend, and engagement metrics into VikDash.
                                            Once logged in, your accounts are automatically linked securely.
                                        </p>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative' }}>
                                            {/* Free Tier Lock Overlay */}
                                            {currentPlanDetails.name === 'Free Plan' && (
                                                <div style={{
                                                    position: 'absolute', inset: 0, zIndex: 10, backdropFilter: 'blur(3px)', background: 'rgba(10, 10, 10, 0.4)',
                                                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', textAlign: 'center', borderRadius: '16px'
                                                }}>
                                                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚙️</div>
                                                    <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>Unlock Platform Integrations</h3>
                                                    <p style={{ fontSize: '14px', color: 'var(--text-muted)', maxWidth: '400px', marginBottom: '20px' }}>
                                                        Connect multiple ad networks, social accounts, and data sources. Upgrade to Basic, Pro, or Enterprise to access live platform integration.
                                                    </p>
                                                    <button onClick={() => router.push('/pricing')} style={{ padding: '12px 24px', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #FF0000, #e00)', color: 'white', fontWeight: 700, fontSize: '14px', cursor: 'pointer' }}>View Upgrade Plans</button>
                                                </div>
                                            )}

                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', filter: currentPlanDetails.name === 'Free Plan' ? 'blur(2px) grayscale(100%)' : 'none', opacity: currentPlanDetails.name === 'Free Plan' ? 0.6 : 1, pointerEvents: currentPlanDetails.name === 'Free Plan' ? 'none' : 'auto' }}>
                                                {/* Google Ecosystem */}
                                                <div style={{ border: '1px solid var(--border-default)', borderRadius: '12px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-elevated)' }}>
                                                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                                        <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                            <svg width="24" height="24" viewBox="0 0 48 48">
                                                                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                                                                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                                                                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                                                                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                                                            </svg>
                                                        </div>
                                                        <div>
                                                            <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>Google Ecosystem</h3>
                                                            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Automates YouTube Analytics & Google Ads Reporting.</p>
                                                        </div>
                                                    </div>

                                                    {user?.identities?.includes('google') ? (
                                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', background: 'rgba(0, 230, 118, 0.15)', color: 'var(--chart-positive)', borderRadius: '20px', fontSize: '12px', fontWeight: 600 }}>
                                                                ✅ Connected via Google
                                                            </span>
                                                            <div style={{ display: 'flex', gap: '4px' }}>
                                                                <span style={{ fontSize: '10px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>YouTube: Active</span>
                                                                <span style={{ fontSize: '10px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>Google Ads: Active</span>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px', background: '#3b82f6' }} onClick={() => signIn('google')}>Connect Google</button>
                                                    )}
                                                </div>

                                                {/* Meta Ecosystem */}
                                                <div style={{ border: '1px solid var(--border-default)', borderRadius: '12px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-elevated)' }}>
                                                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                                        <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#1877F2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                            <svg width="24" height="24" viewBox="0 0 24 24">
                                                                <path fill="#ffffff" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                                                            </svg>
                                                        </div>
                                                        <div>
                                                            <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>Meta Ecosystem</h3>
                                                            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Automates Facebook, Instagram & Meta Ads Reporting.</p>
                                                        </div>
                                                    </div>

                                                    {user?.identities?.includes('meta') ? (
                                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', background: 'rgba(0, 230, 118, 0.15)', color: 'var(--chart-positive)', borderRadius: '20px', fontSize: '12px', fontWeight: 600 }}>
                                                                ✅ Connected via Meta
                                                            </span>
                                                            <div style={{ display: 'flex', gap: '4px' }}>
                                                                <span style={{ fontSize: '10px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>Meta Ads: Active</span>
                                                                <span style={{ fontSize: '10px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>Instagram: Active</span>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px', background: '#3b82f6' }} onClick={() => signIn('facebook')}>Connect Meta</button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Social Media Scheduling Connections - HIDDEN FOR NOW */}
                                    {false && (
                                    <div className="card" style={{ marginBottom: '20px' }}>
                                        <div className="card-header"><h2 className="card-title">Social Media Scheduling</h2></div>
                                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                                            Connect your social profiles here specifically for the automated content publishing calendar. 
                                            These require advanced Post permissions separately from read-only Analytics.
                                        </p>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                            
                                            {/* YouTube Scheduling */}
                                            <div style={{ border: '1px solid var(--border-default)', borderRadius: '12px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-elevated)' }}>
                                                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                                    <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#FF0000', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                        <svg width="24" height="24" viewBox="0 0 24 24">
                                                            <path fill="#ffffff" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                                                        </svg>
                                                    </div>
                                                    <div>
                                                        <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>YouTube Channel</h3>
                                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Schedule and publish YouTube Shorts and Videos automatically.</p>
                                                    </div>
                                                </div>
                                                <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px', background: '#FF0000' }} onClick={() => window.location.href='/api/scheduling/oauth/youtube'}>Connect YouTube</button>
                                            </div>

                                            {/* Instagram/Threads Scheduling */}
                                            <div style={{ border: '1px solid var(--border-default)', borderRadius: '12px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-elevated)' }}>
                                                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                                    <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                        <svg width="24" height="24" viewBox="0 0 24 24">
                                                            <path fill="#ffffff" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
                                                        </svg>
                                                    </div>
                                                    <div>
                                                        <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>Meta (Instagram & Facebook)</h3>
                                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Schedule Reels, carousels, and grid posts directly to your pages.</p>
                                                    </div>
                                                </div>
                                                <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px', background: 'linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)', border: 'none' }} onClick={() => window.location.href='/api/scheduling/oauth/meta'}>Connect Meta Apps</button>
                                            </div>

                                            {/* TikTok Scheduling */}
                                            <div style={{ border: '1px solid var(--border-default)', borderRadius: '12px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-elevated)' }}>
                                                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                                    <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#000000', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                        <svg width="24" height="24" viewBox="0 0 24 24">
                                                            <path fill="#ffffff" d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 15.68l.01.2a6.33 6.33 0 0 0 6.27 6.11A6.33 6.33 0 0 0 15.7 17.5V8.65a8.21 8.21 0 0 0 5.3 1.95V7.07a5.1 5.1 0 0 1-1.41-.38z"/>
                                                        </svg>
                                                    </div>
                                                    <div>
                                                        <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>TikTok Profile</h3>
                                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Publish video campaigns directly using TikTok's Content Posting API.</p>
                                                    </div>
                                                </div>
                                                <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px', background: '#000000', border: '1px solid #333' }} onClick={() => window.location.href='/api/scheduling/oauth/tiktok'}>Connect TikTok</button>
                                            </div>

                                            {/* Twitter/X Scheduling */}
                                            <div style={{ border: '1px solid var(--border-default)', borderRadius: '12px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-elevated)' }}>
                                                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                                    <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#1da1f2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                        <svg width="24" height="24" viewBox="0 0 24 24">
                                                            <path fill="#ffffff" d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                                                        </svg>
                                                    </div>
                                                    <div>
                                                        <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>X (Twitter)</h3>
                                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Automate tweets and threads to build your social presence.</p>
                                                    </div>
                                                </div>
                                                <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px', background: '#1da1f2', border: 'none' }} onClick={() => window.location.href='/api/scheduling/oauth/twitter'}>Connect X</button>
                                            </div>

                                        </div>
                                    </div>
                                    )}
                                </div>
                            )}

                            {/* Notifications / Personalization Tab */}
                            {activeTab === 'notifications' && (
                                <div style={{ animation: 'fadeIn 0.3s ease' }}>

                                    {/* Personalization Section */}
                                    <div className="card" style={{ marginBottom: '20px' }}>
                                        <div className="card-header"><h2 className="card-title">UI Theme Preferences</h2></div>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                                                Personalize your dashboard appearance. Settings are saved individually per user account on this device.
                                            </p>
                                            <div style={{ display: 'flex', gap: '16px' }}>
                                                <button
                                                    onClick={() => handlePrefChange('theme', 'dark')}
                                                    style={{
                                                        display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, border: '1px solid',
                                                        background: notifPreferences.theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'transparent',
                                                        borderColor: notifPreferences.theme === 'dark' ? 'white' : 'var(--border-default)',
                                                        color: notifPreferences.theme === 'dark' ? 'white' : 'var(--text-primary)'
                                                    }}>
                                                    <span style={{ fontSize: '18px' }}>🌙</span> Dark Mode
                                                </button>
                                                <button
                                                    onClick={() => handlePrefChange('theme', 'light')}
                                                    style={{
                                                        display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, border: '1px solid',
                                                        background: notifPreferences.theme === 'light' ? 'rgba(255,255,255,0.1)' : 'transparent',
                                                        borderColor: notifPreferences.theme === 'light' ? 'white' : 'var(--border-default)',
                                                        color: notifPreferences.theme === 'light' ? 'white' : 'var(--text-primary)'
                                                    }}>
                                                    <span style={{ fontSize: '18px' }}>☀️</span> Light Mode
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Notifications Section */}
                                    <div className="card">
                                        <div className="card-header"><h2 className="card-title">Alerts & Notifications</h2></div>
                                        {[
                                            { id: 'email', label: 'Email Communication', desc: 'Receive important updates and weekly reports logically', checked: notifPreferences.email },
                                            { id: 'site', label: 'Site Notifications', desc: 'Show toast alerts and popups during live activity', checked: notifPreferences.site },
                                            { id: 'sound', label: 'Sound Notifications', desc: 'Play brief audio when Marko AI finishes tasks', checked: notifPreferences.sound },
                                        ].map((item, i) => (
                                            <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: i < 2 ? '1px solid var(--border-default)' : 'none' }}>
                                                <div>
                                                    <div style={{ fontWeight: 500, fontSize: '14px', color: 'var(--text-primary)', marginBottom: '2px' }}>{item.label}</div>
                                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.desc}</div>
                                                </div>
                                                <label style={{ position: 'relative', width: '44px', height: '24px', cursor: 'pointer' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={item.checked}
                                                        onChange={(e) => handlePrefChange(item.id, e.target.checked)}
                                                        style={{ opacity: 0, width: 0, height: 0 }}
                                                    />
                                                    <span style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: item.checked ? 'var(--accent-primary)' : 'var(--bg-elevated)', borderRadius: '12px', transition: 'background 0.2s' }}>
                                                        <span style={{ position: 'absolute', width: '18px', height: '18px', borderRadius: '50%', background: 'white', top: '3px', left: item.checked ? '23px' : '3px', transition: 'left 0.2s' }} />
                                                    </span>
                                                </label>
                                            </div>
                                        ))}
                                    </div>

                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
            <UpgradePopup isOpen={isUpgradeOpen} onClose={() => setIsUpgradeOpen(false)} currentPlan={user?.plan || 'pro'} />

            {/* Billing History Modal */}
            {showBillingHistory && (
                <div className="modal-overlay active" onClick={() => setShowBillingHistory(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
                        <div className="modal-header">
                            <div className="modal-title">Billing History</div>
                            <button className="modal-close" onClick={() => setShowBillingHistory(false)}>?</button>
                        </div>
                        <div className="modal-body">
                            <table className="data-table">
                                <thead>
                                    <tr><th>Date</th><th>Description</th><th>Amount</th><th>Status</th><th>Invoice</th></tr>
                                </thead>
                                <tbody>
                                    {billingHistory.length === 0 ? (
                                        <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No billing history found.</td></tr>
                                    ) : billingHistory.map((inv, i) => (
                                        <tr key={i}>
                                            <td>{inv.date}</td>
                                            <td>{inv.desc}</td>
                                            <td style={{ fontWeight: 600 }}>{inv.amount}</td>
                                            <td>
                                                <span style={{ padding: '2px 8px', background: 'rgba(0,230,118,0.15)', color: 'var(--chart-positive)', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>
                                                    {inv.status}
                                                </span>
                                            </td>
                                            <td>
                                                {inv.planId !== 'free' && inv.amountNum > 0 ? (
                                                    <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => handleDownloadInvoice(inv)}>Download</button>
                                                ) : (
                                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>N/A</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
