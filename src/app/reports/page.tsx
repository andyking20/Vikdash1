'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { useRouter } from 'next/navigation';
import { getUserPlan, PlanTier } from '@/lib/planUtils';
import {
    Youtube, Instagram, Music, Twitter, Facebook, BarChart3,
    Download as DownloadIcon, Bot, LineChart, FileText,
    Lock, CheckCircle2, XCircle, Clock, AlertCircle, FileSpreadsheet,
    Zap, RefreshCcw, Archive, Shield, Layers, LayoutTemplate, Activity, Plus
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════
interface GeneratedReport {
    id: string;
    title: string;
    platform: string;
    handle: string;
    dateFrom: string;
    dateTo: string;
    generatedAt: string;
    status: 'ready' | 'generating' | 'error';
    fileId?: string;
    downloadUrl?: string;
    data: any;
    errorMsg?: string;
}

interface AutomatedReport {
    id: string;
    title: string;
    platform: string;
    handle: string;
    frequency: 'daily' | 'weekly' | 'monthly';
    nextRun: string;
    active: boolean;
}

// Plan limits (Enforced)
const PLAN_LIMITS: Record<string, { maxReports: number; label: string }> = {
    free: { maxReports: 0, label: 'Free' },
    starter: { maxReports: 30, label: 'Starter' },
    basic: { maxReports: 30, label: 'Basic' },
    pro: { maxReports: 100, label: 'Pro' },
    max: { maxReports: 999999, label: 'Enterprise' },
};

const PLATFORMS = [
    { id: 'youtube', label: 'YouTube', icon: <Youtube size={16} />, iconLg: <Youtube size={22} />, color: '#FF0000' },
    { id: 'instagram', label: 'Instagram', icon: <Instagram size={16} />, iconLg: <Instagram size={22} />, color: '#E1306C' },
    { id: 'tiktok', label: 'TikTok', icon: <Music size={16} />, iconLg: <Music size={22} />, color: '#25F4EE' },
    { id: 'twitter', label: 'Twitter / X', icon: <Twitter size={16} />, iconLg: <Twitter size={22} />, color: '#1DA1F2' },
    { id: 'facebook', label: 'Facebook', icon: <Facebook size={16} />, iconLg: <Facebook size={22} />, color: '#1877F2' },
];

function fmtShort(n: number) {
    if (!n) return '0';
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return n.toLocaleString();
}

// ═══════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════

import { getOrCreateVikDashId } from '@/lib/vikdashId';

// Get download count for current month (keyed per user)
function getMonthlyDownloads(email: string): number {
    const month = new Date().toISOString().slice(0, 7); // YYYY-MM
    const key = `vikdash_dl_${email}_${month}`;
    if (typeof window === 'undefined') return 0;
    return parseInt(localStorage.getItem(key) || '0');
}

function incrementMonthlyDownloads(email: string): number {
    const month = new Date().toISOString().slice(0, 7);
    const key = `vikdash_dl_${email}_${month}`;
    const current = parseInt(localStorage.getItem(key) || '0') + 1;
    localStorage.setItem(key, String(current));
    return current;
}

export default function ReportsPage() {
    const { data: session } = useSession();
    const router = useRouter();
    const [isMarkoModalOpen, setisMarkoModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('my-reports');
    const userKey = session?.user?.email || 'guest';
    const userId = userKey !== 'guest' ? getOrCreateVikDashId(userKey) : '';
    let userPlan: PlanTier = getUserPlan(session?.user?.email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);

    // Developer unlock for local testing
    if (process.env.NODE_ENV === 'development' && userId === 'WD-MM6BW84S-4TFH') {
        userPlan = 'max';
    }

    const limits = PLAN_LIMITS[userPlan];
    const storageKey = `vikdash_reports_v3_${userKey}`;

    const [reports, setReports] = useState<GeneratedReport[]>([]);
    const [automatedReports, setAutomatedReports] = useState<AutomatedReport[]>([]);
    const [monthlyDLCount, setMonthlyDLCount] = useState(0);

    // Load persisted reports + monthly download count
    useEffect(() => {
        try {
            const saved = localStorage.getItem(storageKey);
            if (saved) setReports(JSON.parse(saved).filter((r: GeneratedReport) => r.status !== 'generating'));
            setMonthlyDLCount(getMonthlyDownloads(userKey));
        } catch { }
    }, [storageKey, userKey]);

    useEffect(() => {
        try {
            const toSave = reports.filter(r => r.status !== 'generating');
            if (toSave.length > 0) localStorage.setItem(storageKey, JSON.stringify(toSave));
            else localStorage.removeItem(storageKey);
        } catch { }
    }, [reports, storageKey]);

    // Create modal state
    const [showCreate, setShowCreate] = useState(false);
    const [createPlatform, setCreatePlatform] = useState('youtube');
    const [createHandle, setCreateHandle] = useState('');
    const [createTitle, setCreateTitle] = useState('');
    const [createDateFrom, setCreateDateFrom] = useState(() => {
        const d = new Date(); d.setMonth(d.getMonth() - 2);
        return d.toISOString().split('T')[0];
    });
    const [createDateTo, setCreateDateTo] = useState(() => new Date().toISOString().split('T')[0]);
    const [createFormat, setCreateFormat] = useState<'csv' | 'xls'>('csv');
    const [isGenerating, setIsGenerating] = useState(false);

    // Download format modal
    const [downloadReport, setDownloadReport] = useState<GeneratedReport | null>(null);
    const [isDownloading, setIsDownloading] = useState(false);

    // Upgrade modal
    const [showUpgradeModal, setShowUpgradeModal] = useState(false);

    // Auto report modal
    const [showAutoCreate, setShowAutoCreate] = useState(false);
    const [autoPlatform, setAutoPlatform] = useState('youtube');
    const [autoHandle, setAutoHandle] = useState('');
    const [autoTitle, setAutoTitle] = useState('');
    const [autoFreq, setAutoFreq] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

    const totalDownloads = monthlyDLCount;
    const canGenerate = totalDownloads < limits.maxReports;

    // ── Generate Report: fetch live → server builds file → returns download URL ──
    const handleGenerate = async () => {
        if (!createHandle.trim() || isGenerating) return;
        if (!canGenerate) { setShowUpgradeModal(true); setShowCreate(false); return; }

        setIsGenerating(true);
        const reportId = `rpt_${Date.now()}`;
        const platObj = PLATFORMS.find(p => p.id === createPlatform) || PLATFORMS[0];
        const title = createTitle || `${platObj.label} Report — @${createHandle}`;

        const placeholder: GeneratedReport = {
            id: reportId, title, platform: createPlatform, handle: createHandle,
            dateFrom: createDateFrom, dateTo: createDateTo,
            generatedAt: new Date().toISOString(), status: 'generating', data: null,
        };
        setReports(prev => [placeholder, ...prev]);
        setShowCreate(false);

        try {
            const res = await fetch('/api/reports/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    platform: createPlatform, handle: createHandle,
                    dateFrom: createDateFrom, dateTo: createDateTo,
                    reportTitle: title, format: createFormat,
                    userId: userKey,
                }),
            });
            const json = await res.json();

            if (!res.ok || !json.success) {
                setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'error', errorMsg: json.error || 'Failed' } : r));
            } else {
                setReports(prev => prev.map(r => r.id === reportId ? {
                    ...r, status: 'ready', data: json.report,
                    fileId: json.fileId, downloadUrl: json.downloadUrl,
                } : r));
            }
        } catch (err: any) {
            setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'error', errorMsg: err.message } : r));
        }

        setIsGenerating(false);
        setCreateHandle('');
        setCreateTitle('');
    };

    // ── Download: fetch live data → server builds file → reliable Blob download ──
    // ENFORCED: Each download counts against the monthly limit
    const handleDownload = async (report: GeneratedReport, format: 'csv' | 'xls') => {
        // ── LIMIT CHECK: block if over limit ──
        if (!canGenerate) {
            setDownloadReport(null);
            setShowUpgradeModal(true);
            return;
        }

        setIsDownloading(true);

        try {
            // Generate the file on server (live fetch + build CSV/XLS)
            const genRes = await fetch('/api/reports/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    platform: report.platform, handle: report.handle,
                    dateFrom: report.dateFrom, dateTo: report.dateTo,
                    reportTitle: report.title, format,
                    userId: userKey,
                }),
            });
            const genJson = await genRes.json();

            if (!genRes.ok || !genJson.success) {
                alert(`Failed to generate report: ${genJson.error}`);
                setIsDownloading(false);
                return;
            }

            // Update report data with latest metrics
            setReports(prev => prev.map(r => r.id === report.id ? { ...r, data: genJson.report } : r));

            // Fetch the actual bytes of the generated file
            const fileRes = await fetch(genJson.downloadUrl);
            if (!fileRes.ok) {
                alert('Failed to download file from server');
                setIsDownloading(false);
                return;
            }

            const rawBuffer = await fileRes.arrayBuffer();

            // Validate that we didn't accidentally get an HTML error page or JSON encoded error
            const contentType = fileRes.headers.get('content-type') || '';
            if (contentType.includes('text/html') || contentType.includes('application/json')) {
                const textStr = new TextDecoder().decode(rawBuffer);
                if (textStr.includes('<html') || textStr.includes('{"error"')) {
                    console.error("Server returned an error page instead of a file:", textStr);
                    alert("Download failed: Server returned an invalid file format or error page.");
                    setIsDownloading(false);
                    return;
                }
            }

            // Strictly enforce the correct MIME type on Blob construction
            const mimeType = format === 'xls'
                ? 'application/vnd.ms-excel'
                : 'text/csv;charset=utf-8;';

            const blob = new Blob([rawBuffer], { type: mimeType });

            // Ensure filename is solid
            const serverFilename = fileRes.headers.get('x-original-filename') || genJson.filename;
            const filename = serverFilename || `${report.platform}_${report.handle}_report.${format}`;

            // Create object URL and dynamically click
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename); // Permanent bulletproof solution for enforcing filename
            document.body.appendChild(link);
            link.click();

            // Clean up reliably
            setTimeout(() => {
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
            }, 5000);

            // ── COUNT THIS DOWNLOAD ──
            const newCount = incrementMonthlyDownloads(userKey);
            setMonthlyDLCount(newCount);

        } catch (err: any) {
            alert(`Download error: ${err.message}`);
        }

        setIsDownloading(false);
        setDownloadReport(null);
    };

    // ── Retry failed report ──
    const handleRetry = async (report: GeneratedReport) => {
        setReports(prev => prev.map(r => r.id === report.id ? { ...r, status: 'generating', errorMsg: undefined } : r));
        try {
            const res = await fetch('/api/reports/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    platform: report.platform, handle: report.handle,
                    dateFrom: report.dateFrom, dateTo: report.dateTo,
                    reportTitle: report.title, format: 'csv', userId: userKey,
                }),
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                setReports(prev => prev.map(r => r.id === report.id ? { ...r, status: 'error', errorMsg: json.error } : r));
            } else {
                setReports(prev => prev.map(r => r.id === report.id ? {
                    ...r, status: 'ready', data: json.report,
                    fileId: json.fileId, downloadUrl: json.downloadUrl,
                    generatedAt: new Date().toISOString(),
                } : r));
            }
        } catch (err: any) {
            setReports(prev => prev.map(r => r.id === report.id ? { ...r, status: 'error', errorMsg: err.message } : r));
        }
    };

    const handleDelete = (id: string) => setReports(prev => prev.filter(r => r.id !== id));

    const handleCreateAuto = () => {
        if (!autoHandle.trim()) return;
        const next = new Date();
        if (autoFreq === 'daily') next.setDate(next.getDate() + 1);
        else if (autoFreq === 'weekly') next.setDate(next.getDate() + 7);
        else next.setMonth(next.getMonth() + 1);
        setAutomatedReports(prev => [{ id: `auto_${Date.now()}`, title: autoTitle || `${PLATFORMS.find(p => p.id === autoPlatform)?.label} — @${autoHandle}`, platform: autoPlatform, handle: autoHandle, frequency: autoFreq, nextRun: next.toISOString().split('T')[0], active: true }, ...prev]);
        setShowAutoCreate(false); setAutoHandle(''); setAutoTitle('');
    };

    const tabs = [
        { id: 'my-reports', label: 'My Reports', count: reports.length },
        { id: 'automated', label: 'Automated Reports', count: automatedReports.length },
        { id: 'templates', label: 'Team Templates', count: 0 },
        { id: 'archived', label: 'Archived', count: 0 },
    ];

    const pi = (id: string) => PLATFORMS.find(p => p.id === id) || PLATFORMS[0];

    // Styles
    const MODAL: React.CSSProperties = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(6px)' };
    const PANEL: React.CSSProperties = { background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '20px', padding: '32px', maxWidth: '520px', width: '94%', boxShadow: '0 32px 80px rgba(0,0,0,0.7)', animation: 'fadeIn 0.2s ease' };
    const INPUT: React.CSSProperties = { width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: '13px', outline: 'none' };
    const LABEL: React.CSSProperties = { fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' };
    const BTN_P: React.CSSProperties = { padding: '12px 24px', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #FF0000, #e00)', color: 'white', fontWeight: 700, fontSize: '14px', cursor: 'pointer' };
    const BTN_S: React.CSSProperties = { padding: '10px 20px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 };

    return (
        <div className="app-container">
            <Sidebar />
            <main className="main-content">
                <TopBar><MarkoSearch /></TopBar>

                <div className="page-content">
                    {userPlan === 'free' ? (
                        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}><BarChart3 size={56} color="var(--accent-primary)" /></div>
                            <h1 style={{ fontSize: '32px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '16px' }}>Unlock Advanced Reports</h1>
                            <p style={{ fontSize: '16px', color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto 40px', lineHeight: '1.6' }}>
                                Generate, download, and automate custom marketing reports across all platforms. Get deeper insights to grow your audience and revenue.
                                <br /><br />
                                <strong style={{ color: 'var(--text-primary)' }}>What you get with Basic, Pro, or Enterprise:</strong>
                            </p>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', maxWidth: '800px', margin: '0 auto 40px' }}>
                                {[
                                    { img: '/icons/download-cloud-3d.png', title: 'Download Offline', desc: 'Export customized marketing reports offline securely in CSV, Excel, and presentations.' },
                                    { img: '/icons/robot-automation-3d.png', title: 'Automated Reports', desc: 'Schedule reports to generate and deliver daily, weekly, or monthly without manual tracking.' },
                                    { img: '/icons/analytics-dashboard-3d.png', title: 'Advanced Analytics', desc: 'Unlock deep 365-day backdated historical data and AI-powered predictive forecasting.' },
                                    { img: '/icons/document-template-3d.png', title: 'Team Templates', desc: 'Save custom report layouts as reusable templates across your entire workspace.' }
                                ].map((feature, i) => (
                                    <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '24px', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                                        <div className="icon-container" style={{ width: '80px', height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                                            <img src={feature.img} alt={feature.title} className="card-icon" style={{ width: '72px', height: '72px', objectFit: 'contain' }} />
                                        </div>
                                        <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 10px', color: 'var(--text-primary)' }}>{feature.title}</h3>
                                        <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0, lineHeight: '1.5' }}>{feature.desc}</p>
                                    </div>
                                ))}
                            </div>

                            <button onClick={() => window.location.href = '/growth-plan'} style={{ padding: '16px 36px', fontSize: '16px', fontWeight: 700, borderRadius: '12px', background: 'linear-gradient(135deg, #FF0000, #FF6B35)', color: 'white', border: 'none', cursor: 'pointer', boxShadow: '0 8px 24px rgba(255,0,0,0.3)', transition: 'transform 0.2s' }}
                                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                                onMouseLeave={e => e.currentTarget.style.transform = 'none'}
                            >
                                Upgrade Plan to Access
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <h1 className="page-title">Reports</h1>
                                    <p className="page-subtitle">Generate & download analytics reports for any platform. Data is fetched live each time.</p>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px', display: 'flex', gap: '16px' }}>
                                        <span>Plan: <b style={{ color: '#FFD600' }}>{limits.label}</b></span>
                                        <span>Downloads: <b style={{ color: canGenerate ? '#00E676' : '#FF5252' }}>{totalDownloads}/{limits.maxReports === 999999 ? '∞' : limits.maxReports}</b> this month</span>
                                        <span>User ID: <b style={{ color: '#448AFF' }}>{userId}</b></span>
                                    </div>
                                </div>
                                <button onClick={() => router.push('/marko')} style={{ ...BTN_P, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Bot size={18} />Create Report with Marko
                                </button>
                            </div>

                            <div className="tabs">
                                {tabs.map(tab => (
                                    <button key={tab.id} className={`tab ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)}>
                                        {tab.label}<span className="tab-count">{tab.count}</span>
                                    </button>
                                ))}
                            </div>

                            {/* ═══ MY REPORTS ═══ */}
                            {activeTab === 'my-reports' && (
                                <div>
                                    {reports.length === 0 ? (
                                        <div className="card"><div className="empty-state">
                                            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}><BarChart3 size={42} color="var(--text-muted)" /></div>
                                            <h3 className="empty-state-title">No reports yet</h3>
                                            <p className="empty-state-text">Create a report to fetch live analytics. Files are downloaded directly to your computer.</p>
                                            <button onClick={() => setShowCreate(true)} className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Plus size={14} /> Create Your First Report</button>
                                        </div></div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            {reports.map(r => {
                                                const p = pi(r.platform);
                                                return (
                                                    <div key={r.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '14px', padding: '18px 22px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                                                        <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${p.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: p.color, flexShrink: 0 }}>{p.iconLg}</div>
                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                            <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</div>
                                                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
                                                                <span style={{ color: p.color, fontWeight: 600 }}>{p.label}</span> · @{r.handle} · {r.dateFrom} → {r.dateTo}
                                                            </div>
                                                        </div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                                                            {r.status === 'generating' && <span style={{ fontSize: '12px', color: '#FFD600', fontWeight: 600, padding: '4px 12px', borderRadius: '20px', background: 'rgba(255,214,0,0.1)', border: '1px solid rgba(255,214,0,0.2)' }}>⏳ Fetching...</span>}
                                                            {r.status === 'error' && (
                                                                <>
                                                                    <span style={{ fontSize: '12px', color: '#FF5252', fontWeight: 600, padding: '4px 12px', borderRadius: '20px', background: 'rgba(255,82,82,0.1)', border: '1px solid rgba(255,82,82,0.2)' }} title={r.errorMsg}>❌ Error</span>
                                                                    <button onClick={() => handleRetry(r)} style={{ padding: '5px 12px', borderRadius: '8px', background: 'rgba(255,214,0,0.1)', color: '#FFD600', border: '1px solid rgba(255,214,0,0.2)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>🔄 Retry</button>
                                                                </>
                                                            )}
                                                            {r.status === 'ready' && (
                                                                <>
                                                                    <div style={{ display: 'flex', gap: '6px', marginRight: '8px' }}>
                                                                        <span style={{ fontSize: '11px', color: '#00E676', fontWeight: 600, padding: '3px 8px', borderRadius: '6px', background: 'rgba(0,230,118,0.08)', border: '1px solid rgba(0,230,118,0.15)' }}>{fmtShort(r.data?.metrics?.followers || 0)} {r.data?.metrics?.followersLabel || 'followers'}</span>
                                                                        {r.data?.metrics?.grade && <span style={{ fontSize: '11px', color: '#FFD600', fontWeight: 600, padding: '3px 8px', borderRadius: '6px', background: 'rgba(255,214,0,0.08)', border: '1px solid rgba(255,214,0,0.15)' }}>Grade {r.data.metrics.grade}</span>}
                                                                    </div>
                                                                    <button
                                                                        onClick={() => setDownloadReport(r)}
                                                                        style={{ padding: '6px 14px', borderRadius: '8px', background: `${p.color}18`, color: p.color, border: `1px solid ${p.color}30`, fontSize: '12px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '6px' }}
                                                                    >
                                                                        <DownloadIcon size={14} /> Download
                                                                    </button>
                                                                </>
                                                            )}
                                                            <button onClick={() => handleDelete(r.id)} style={{ padding: '6px 10px', borderRadius: '8px', background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-default)', fontSize: '12px', cursor: 'pointer' }}>✕</button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                            <div style={{ textAlign: 'center', padding: '16px' }}>
                                                <button onClick={() => router.push('/marko')} style={{ ...BTN_S, fontSize: '13px' }}>+ Create Another Report</button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ═══ AUTOMATED ═══ */}
                            {/* ═══ AUTOMATED ═══ */}
                            {activeTab === 'automated' && (
                                <div style={{ position: 'relative' }}>
                                    <div style={{ padding: '24px', background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-default)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                                            <div>
                                                <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 4px 0' }}>Automated Reports</h2>
                                                <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>Get regular analytics sent directly to you.</p>
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button onClick={() => setShowAutoCreate(true)} style={{ ...BTN_P, padding: '8px 16px', fontSize: '12px' }}>+ New Automation</button>
                                            </div>
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                                            {automatedReports.length === 0 ? (
                                                <div className="empty-state" style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-default)' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}><Bot size={42} color="var(--text-muted)" /></div>
                                                    <h3 style={{ margin: '0 0 8px', color: 'var(--text-primary)' }}>Autopilot disabled</h3>
                                                    <p style={{ color: 'var(--text-muted)', fontSize: '14px', maxWidth: '300px', margin: '0 auto 20px' }}>Setup an automated report and Marko will email it to you regularly.</p>
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                                    {automatedReports.map(auto => {
                                                        const p = pi(auto.platform);
                                                        return (
                                                            <div key={auto.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '14px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                                                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: `${p.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: p.color }}>{p.iconLg}</div>
                                                                    <div>
                                                                        <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>{auto.title}</div>
                                                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>Every {auto.frequency} • Next run: {new Date(auto.nextRun).toLocaleDateString()}</div>
                                                                    </div>
                                                                </div>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                    <span style={{ fontSize: '10px', fontWeight: 700, padding: '4px 10px', borderRadius: '20px', background: auto.active ? 'rgba(0,230,118,0.1)' : 'rgba(255,255,255,0.05)', color: auto.active ? '#00E676' : '#888' }}>
                                                                        {auto.active ? '● ACTIVE' : 'PAUSED'}
                                                                    </span>
                                                                    <button onClick={() => setAutomatedReports(prev => prev.filter(a => a.id !== auto.id))} style={{ padding: '6px 12px', borderRadius: '8px', background: 'rgba(255,0,0,0.05)', color: '#FF5252', border: '1px solid rgba(255,0,0,0.1)', cursor: 'pointer', fontSize: '12px' }}>Delete</button>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ═══ TEMPLATES ═══ */}
                            {activeTab === 'templates' && (
                                <div style={{ position: 'relative' }}>
                                    <div className="card">
                                        <div className="empty-state">
                                            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}><LayoutTemplate size={42} color="var(--text-muted)" /></div>
                                            <h3 className="empty-state-title">Team Templates</h3>
                                            <p className="empty-state-text">Save report configs as reusable templates.</p>
                                            <button className="btn btn-secondary" disabled style={{ opacity: 0.5 }}>Coming Soon</button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'archived' && (
                                <div className="card"><div className="empty-state"><div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}><Archive size={42} color="var(--text-muted)" /></div><h3 className="empty-state-title">Archived Reports</h3><p className="empty-state-text">Archived reports appear here.</p></div></div>
                            )}
                        </>
                    )}
                </div>
            </main>

            {/* ═══ CREATE REPORT MODAL ═══ */}
            {showCreate && (
                <div style={MODAL} onClick={() => !isGenerating && setShowCreate(false)}>
                    <div style={PANEL} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><Bot size={24} /> Create Report with Marko</h2>
                            <button onClick={() => setShowCreate(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '18px' }}>✕</button>
                        </div>

                        <div style={{ marginBottom: '18px' }}>
                            <label style={LABEL}>Platform</label>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {PLATFORMS.map(p => (
                                    <button key={p.id} onClick={() => setCreatePlatform(p.id)} style={{ padding: '8px 14px', borderRadius: '10px', border: `1px solid ${createPlatform === p.id ? p.color : 'var(--border-default)'}`, background: createPlatform === p.id ? `${p.color}18` : 'var(--bg-elevated)', color: createPlatform === p.id ? p.color : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        {p.icon} {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div style={{ marginBottom: '18px' }}>
                            <label style={LABEL}>Username / Handle</label>
                            <input value={createHandle} onChange={e => setCreateHandle(e.target.value)} placeholder="e.g. MrBeast or https://youtube.com/@MrBeast" style={INPUT} />
                        </div>

                        <div style={{ marginBottom: '18px' }}>
                            <label style={LABEL}>Report Title (optional)</label>
                            <input value={createTitle} onChange={e => setCreateTitle(e.target.value)} placeholder="Auto-generated if empty" style={INPUT} />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '18px' }}>
                            <div><label style={LABEL}>From</label><input type="date" value={createDateFrom} onChange={e => setCreateDateFrom(e.target.value)} style={INPUT} /></div>
                            <div><label style={LABEL}>To</label><input type="date" value={createDateTo} onChange={e => setCreateDateTo(e.target.value)} style={INPUT} /></div>
                        </div>

                        <div style={{ marginBottom: '22px' }}>
                            <label style={LABEL}>File Format</label>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button onClick={() => setCreateFormat('csv')} style={{ flex: 1, padding: '10px 16px', borderRadius: '10px', border: `1px solid ${createFormat === 'csv' ? '#00E676' : 'var(--border-default)'}`, background: createFormat === 'csv' ? 'rgba(0,230,118,0.08)' : 'var(--bg-elevated)', color: createFormat === 'csv' ? '#00E676' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                    <FileSpreadsheet size={16} /> CSV
                                </button>
                                <button onClick={() => setCreateFormat('xls')} style={{ flex: 1, padding: '10px 16px', borderRadius: '10px', border: `1px solid ${createFormat === 'xls' ? '#00E676' : 'var(--border-default)'}`, background: createFormat === 'xls' ? 'rgba(0,230,118,0.08)' : 'var(--bg-elevated)', color: createFormat === 'xls' ? '#00E676' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                    <FileText size={16} /> Excel (XLS)
                                </button>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button onClick={() => setShowCreate(false)} disabled={isGenerating} style={{ ...BTN_S, flex: 1, opacity: isGenerating ? 0.5 : 1 }}>Cancel</button>
                            <button onClick={handleGenerate} disabled={!createHandle.trim() || isGenerating} style={{ ...BTN_P, flex: 2, opacity: !createHandle.trim() || isGenerating ? 0.5 : 1, cursor: !createHandle.trim() || isGenerating ? 'not-allowed' : 'pointer' }}>
                                {isGenerating ? '⏳ Fetching Live Data...' : '🚀 Generate Report'}
                            </button>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '14px', textAlign: 'center' }}>
                            <span style={{ color: '#FFD600' }}>Plan: {limits.label} · {totalDownloads}/{limits.maxReports === 999999 ? '∞' : limits.maxReports} downloads this month</span>
                        </div>
                    </div>
                </div>
            )}

            {/* ═══ DOWNLOAD FORMAT MODAL ═══ */}
            {downloadReport && (
                <div style={MODAL} onClick={() => !isDownloading && setDownloadReport(null)}>
                    <div style={{ ...PANEL, maxWidth: '420px' }} onClick={e => e.stopPropagation()}>
                        <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '8px' }}><DownloadIcon size={20} /> Download Report</h2>
                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 16px 0' }}>{downloadReport.title}</p>

                        {downloadReport.data && (
                            <div style={{ background: 'var(--bg-elevated)', borderRadius: '12px', padding: '14px', marginBottom: '20px', border: '1px solid var(--border-default)' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', fontSize: '12px' }}>
                                    <div><span style={{ color: 'var(--text-muted)' }}>{downloadReport.data.metrics?.followersLabel || 'Followers'}</span><br /><span style={{ fontWeight: 700, color: '#00E676' }}>{fmtShort(downloadReport.data.metrics?.followers || 0)}</span></div>
                                    <div><span style={{ color: 'var(--text-muted)' }}>Grade</span><br /><span style={{ fontWeight: 700, color: '#FFD600', fontSize: '16px' }}>{downloadReport.data.metrics?.grade || 'N/A'}</span></div>
                                    <div><span style={{ color: 'var(--text-muted)' }}>Rank</span><br /><span style={{ fontWeight: 700, color: '#448AFF' }}>{downloadReport.data.metrics?.rank || 'N/A'}</span></div>
                                </div>
                            </div>
                        )}

                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '0 0 12px 0' }}>
                            {isDownloading ? '⏳ Fetching fresh data and building file...' : 'Choose format — data will be fetched live from the platform:'}
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <button onClick={() => handleDownload(downloadReport, 'csv')} disabled={isDownloading}
                                style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '14px 18px', borderRadius: '12px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', cursor: isDownloading ? 'not-allowed' : 'pointer', fontSize: '14px', fontWeight: 600, opacity: isDownloading ? 0.5 : 1, textAlign: 'left' as const }}>
                                <FileSpreadsheet size={24} color="var(--accent-primary)" />
                                <div><div>CSV File</div><div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>Opens in Excel, Google Sheets, Numbers</div></div>
                            </button>
                            <button onClick={() => handleDownload(downloadReport, 'xls')} disabled={isDownloading}
                                style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '14px 18px', borderRadius: '12px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', cursor: isDownloading ? 'not-allowed' : 'pointer', fontSize: '14px', fontWeight: 600, opacity: isDownloading ? 0.5 : 1, textAlign: 'left' as const }}>
                                <FileText size={24} color="#00E676" />
                                <div><div>Excel File (XLS)</div><div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>Styled table for Microsoft Excel</div></div>
                            </button>
                        </div>
                        <button onClick={() => setDownloadReport(null)} disabled={isDownloading} style={{ ...BTN_S, width: '100%', marginTop: '14px', opacity: isDownloading ? 0.5 : 1 }}>Cancel</button>
                    </div>
                </div>
            )}

            {/* ═══ AUTO REPORT MODAL ═══ */}
            {showAutoCreate && (
                <div style={MODAL} onClick={() => setShowAutoCreate(false)}>
                    <div style={PANEL} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><Clock size={20} /> New Automation</h2>
                            <button onClick={() => setShowAutoCreate(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '18px' }}>✕</button>
                        </div>
                        <div style={{ marginBottom: '16px' }}><label style={LABEL}>Platform</label><div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>{PLATFORMS.map(p => (<button key={p.id} onClick={() => setAutoPlatform(p.id)} style={{ padding: '7px 12px', borderRadius: '10px', border: `1px solid ${autoPlatform === p.id ? p.color : 'var(--border-default)'}`, background: autoPlatform === p.id ? `${p.color}18` : 'var(--bg-elevated)', color: autoPlatform === p.id ? p.color : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}>{p.icon} {p.label}</button>))}</div></div>
                        <div style={{ marginBottom: '16px' }}><label style={LABEL}>Username</label><input value={autoHandle} onChange={e => setAutoHandle(e.target.value)} placeholder="e.g. MrBeast" style={INPUT} /></div>
                        <div style={{ marginBottom: '16px' }}><label style={LABEL}>Title (optional)</label><input value={autoTitle} onChange={e => setAutoTitle(e.target.value)} placeholder="Auto-generated" style={INPUT} /></div>
                        <div style={{ marginBottom: '22px' }}><label style={LABEL}>Frequency</label><div style={{ display: 'flex', gap: '8px' }}>{(['daily', 'weekly', 'monthly'] as const).map(f => (<button key={f} onClick={() => setAutoFreq(f)} style={{ flex: 1, padding: '10px', borderRadius: '10px', border: `1px solid ${autoFreq === f ? '#FF0000' : 'var(--border-default)'}`, background: autoFreq === f ? 'rgba(255,0,0,0.08)' : 'var(--bg-elevated)', color: autoFreq === f ? '#FF0000' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600, fontSize: '13px', textTransform: 'capitalize' }}>{f}</button>))}</div></div>
                        <div style={{ display: 'flex', gap: '10px' }}><button onClick={() => setShowAutoCreate(false)} style={{ ...BTN_S, flex: 1 }}>Cancel</button><button onClick={handleCreateAuto} disabled={!autoHandle.trim()} style={{ ...BTN_P, flex: 2, opacity: !autoHandle.trim() ? 0.5 : 1 }}>Create</button></div>
                    </div>
                </div>
            )}

            {/* ═══ UPGRADE MODAL ═══ */}
            {showUpgradeModal && (
                <div style={MODAL} onClick={() => setShowUpgradeModal(false)}>
                    <div style={{ ...PANEL, maxWidth: '440px', textAlign: 'center' as const }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}><Lock size={56} color="var(--text-muted)" /></div>
                        <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px 0' }}>Report Limit Reached</h2>
                        <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: '0 0 24px 0' }}>
                            You reached your limit of <b style={{ color: '#FF5252' }}>{limits.maxReports}</b> downloads on the <b style={{ color: '#FFD600' }}>{limits.label}</b> plan. Review plan features to download CSVs, Excel files, and presentations.
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left' as const, marginBottom: '24px' }}>
                            <div style={{ padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(255,214,0,0.2)', background: 'rgba(255,214,0,0.04)' }}><div style={{ fontWeight: 700, color: '#FFD600' }}>Basic — $49/mo</div><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>30 reports · 30-day range · CSV/Excel</div></div>
                            <div style={{ padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(255,0,0,0.3)', background: 'rgba(255,0,0,0.04)' }}><div style={{ fontWeight: 700, color: '#FF0000' }}>Pro — $200/mo ⭐</div><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>100 reports · 2-year range · PPT/CSV/Excel</div></div>
                            <div style={{ padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(0,230,118,0.2)', background: 'rgba(0,230,118,0.04)' }}><div style={{ fontWeight: 700, color: '#00E676' }}>Enterprise — Custom</div><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Unlimited · 3-year range · Custom retention</div></div>
                        </div>
                        <a href="/pricing" style={{ ...BTN_P, display: 'block', textDecoration: 'none', textAlign: 'center' as const }}>View Plans & Upgrade</a>
                        <button onClick={() => setShowUpgradeModal(false)} style={{ ...BTN_S, width: '100%', marginTop: '10px' }}>Maybe Later</button>
                    </div>
                </div>
            )}

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setisMarkoModalOpen(false)} />
        </div >
    );
}
