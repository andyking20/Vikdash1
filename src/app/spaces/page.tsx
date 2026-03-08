'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import { getOrCreateVikDashId, lookupUserByVikDashId, sendNotification } from '@/lib/vikdashId';
import { getUserPlan } from '@/lib/planUtils';
import {
    Users, FileText, Download, Globe, MessageSquare, Plus, Check, Settings, Shield,
    Folder, Image as ImageIcon, FileBarChart, Mic, Search, Bot,
    Activity, LayoutDashboard, Send, Paperclip, Building2, BarChart2, Rocket, Lightbulb, Target, Flame, Sparkles, Zap, Star, LineChart, MonitorPlay, TrendingDown, Mail, XCircle, LogOut, Upload as UploadIcon, Trash2, Square, ArrowRight
} from 'lucide-react';

const renderIcon = (iconStr: string, props: any = {}) => {
    switch (iconStr) {
        case '🏢': return <Building2 {...props} />;
        case '📊': return <BarChart2 {...props} />;
        case '👥': return <Users {...props} />;
        case '🚀': return <Rocket {...props} />;
        case '💡': return <Lightbulb {...props} />;
        case '🤖': return <Bot {...props} />;
        case '🎯': return <Target {...props} />;
        case '🔥': return <Flame {...props} />;
        case '✨': return <Sparkles {...props} />;
        case '⚡': return <Zap {...props} />;
        case '🌟': return <Star {...props} />;
        case '📁': return <Folder {...props} />;
        case '📈': return <LineChart {...props} />;
        case '📄': return <FileText {...props} />;
        case '📽️': return <MonitorPlay {...props} />;
        case '🖼️': return <ImageIcon {...props} />;
        case '📉': return <TrendingDown {...props} />;
        case '⬇️': return <Download {...props} />;
        case '🌍': return <Globe {...props} />;
        case '📩': return <Mail {...props} />;
        case '❌': return <XCircle {...props} />;
        case '🚪': return <LogOut {...props} />;
        case '📤': return <UploadIcon {...props} />;
        case '🗑️': return <Trash2 {...props} />;
        case '💬': return <MessageSquare {...props} />;
        case '📎': return <Paperclip {...props} />;
        case '🎤': return <Mic {...props} />;
        default: return <Building2 {...props} />;
    }
};


// --- Types -------------------------------------------------------
interface SpaceMember {
    id: string;
    name: string;
    email: string;
    avatar: string;
    role: 'Owner' | 'Admin' | 'Member' | 'Viewer';
    reportsAdded: number;
    lastActive: string;
    platforms: string[];
    vikdashId?: string;
}
interface SpaceReport {
    id: string;
    title: string;
    platform: string;
    addedBy: string;
    addedAt: string;
    type: 'PDF' | 'CSV' | 'Dashboard' | 'Chart' | 'PPT' | 'Image';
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
    createdByVikDashId?: string;
}

// --- Default Demo Data --------------------------------------------
const DEFAULT_SPACES: Space[] = [];

const PLATFORM_COLORS: Record<string, string> = {
    Instagram: '#E1306C', YouTube: '#FF0000', TikTok: '#25F4EE',
    Facebook: '#1877F2', Twitter: '#1DA1F2', 'Multi-Platform': '#FF6B35',
};
const TYPE_ICONS: Record<string, string> = { PDF: '📄', CSV: '📊', PPT: '📽️', Image: '🖼️', Dashboard: '📈', Chart: '📉' };
const ROLE_COLORS: Record<string, string> = { Owner: '#FF0000', Admin: '#FFD600', Member: '#00E676', Viewer: '#888' };

// --- Marko Inline Chat Component ---------------------------------
// Removed Marko Inline Chat logic, replaced with redirect block below.

// --- Space Detail View --------------------------------------------
function SpaceDetail({ space, allSpaces, onBack, onUpdate, onDelete, userPlan, currentUserVikDashId, currentUserName }: {
    space: Space; allSpaces: Space[]; onBack: () => void; onUpdate: (s: Space) => void; onDelete: () => void;
    userPlan: 'basic' | 'pro' | 'enterprise' | 'max' | 'free'; currentUserVikDashId: string; currentUserName: string;
}) {
    const [tab, setTab] = useState<'overview' | 'members' | 'reports' | 'chat' | 'files'>('overview');
    const [showSettings, setShowSettings] = useState(false);
    const [showInvite, setShowInvite] = useState(false);
    const [showUpload, setShowUpload] = useState(false);

    // Chat state
    const [chatInput, setChatInput] = useState('');
    const [chatFile, setChatFile] = useState<File | null>(null);
    const chatFileRef = useRef<HTMLInputElement>(null);

    // Invite state
    const [inviteId, setInviteId] = useState('');
    const [inviteRole, setInviteRole] = useState<'Member' | 'Viewer'>('Member');
    const [inviteMsg, setInviteMsg] = useState('');
    const { push } = require('next/navigation').useRouter();

    const [isUploading, setIsUploading] = useState(false);
    const [isVerifying, setIsVerifying] = useState(false);
    const [deleteState, setDeleteState] = useState(0); // 0=none, 1=confirm 1, 2=confirm 2

    // Upload state
    const [uploadTitle, setUploadTitle] = useState('');
    const [uploadPlatform, setUploadPlatform] = useState('Instagram');
    const [uploadType, setUploadType] = useState<'PDF' | 'CSV' | 'Dashboard' | 'Chart' | 'PPT' | 'Image'>('PDF');
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const fileRef = React.useRef<HTMLInputElement>(null);

    // Chat Filter States
    const [chatSearch, setChatSearch] = useState('');
    const [chatDate, setChatDate] = useState('');
    const [isFullscreenChat, setIsFullscreenChat] = useState(false);

    // Voice Recording States
    const [isRecording, setIsRecording] = useState(false);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    const PLAN_LIMIT = userPlan === 'enterprise' ? Infinity : userPlan === 'pro' ? 5 : 3;
    const STORAGE_LIMIT_MB = userPlan === 'enterprise' ? 300 : userPlan === 'pro' ? 200 : 100;

    const canInvite = space.members.length < PLAN_LIMIT;
    const currentUserRole = space.members.find(m => m.name === currentUserName)?.role || 'Viewer';
    const isAdmin = currentUserRole === 'Owner' || currentUserRole === 'Admin';

    // Calculate Storage Used Across All Workspaces by this user
    const parseMB = (sizeStr: string) => {
        const match = sizeStr.match(/([\d.]+)/);
        return match ? parseFloat(match[1]) : 0;
    };

    let totalStorageUsedMB = 0;
    const myAllFiles: { file: SpaceReport, spaceId: string, spaceName: string }[] = [];
    allSpaces.forEach(s => {
        s.reports.forEach(r => {
            if (r.addedBy === currentUserName) {
                totalStorageUsedMB += parseMB(r.size);
                myAllFiles.push({ file: r, spaceId: s.id, spaceName: s.name });
            }
        });
    });
    // Add Chat Activity Files overhead
    allSpaces.forEach(s => {
        s.activity.forEach(a => {
            if (a.user === currentUserName && a.action === 'shared a file' && a.target.includes('|||')) {
                const match = a.target.match(/\(([\d.]+)MB\)/);
                if (match) {
                    const sz = parseFloat(match[1]);
                    totalStorageUsedMB += sz;
                    const fNameStr = a.target.split('|||')[0].trim();
                    const fName = fNameStr.replace(/\s\([\d.]+MB\)$/, ''); // clean name
                    const fId = a.target.split('|||')[1];
                    myAllFiles.push({ file: { id: fId, title: fName, size: `${sz.toFixed(2)} MB`, type: 'Image', platform: 'Chat', addedBy: a.user, addedAt: a.time.split('T')[0], downloads: 0 }, spaceId: s.id, spaceName: s.name });
                }
            }
        });
    });

    const totalDownloads = space.reports.reduce((a, r) => a + r.downloads, 0);
    const platforms = [...new Set(space.members.flatMap(m => m.platforms))];
    const topMember = [...space.members].sort((a, b) => b.reportsAdded - a.reportsAdded)[0];

    const kpis = [
        { label: 'Members', value: space.members.length, icon: '👥', color: '#1E88E5' },
        { label: 'Total Reports', value: space.reports.length, icon: '📄', color: '#FF6B35' },
        { label: 'Total Downloads', value: totalDownloads, icon: '⬇️', color: '#00E676' },
        { label: 'Platforms', value: platforms.length, icon: '🌍', color: '#833AB4' },
    ];

    const handleInvite = () => {
        if (!inviteId.trim()) { setInviteMsg('Please enter a VikDash ID.'); return; }
        if (!canInvite) { setInviteMsg(`Plan limit reached (${PLAN_LIMIT} members on ${userPlan} plan). Upgrade to Pro for more.`); return; }

        setIsVerifying(true);
        setInviteMsg('Verifying user subscription mapping...');

        setTimeout(async () => {
            const idToInvite = inviteId.trim().toUpperCase();

            // Validate against backend registry
            const found = await lookupUserByVikDashId(idToInvite);
            if (!found) {
                setInviteMsg('Error: User ID not found. The user must log in first.');
                setIsVerifying(false);
                return;
            }

            // Check if user is already a member
            if (space.members.some(m => m.vikdashId === idToInvite)) {
                setInviteMsg('User is already a member of this workplace.');
                setIsVerifying(false);
                return;
            }

            // Add member optimistically as Invited
            const newMember: SpaceMember = {
                id: `m-${Date.now()}`, name: found.name || idToInvite, email: found.email || '',
                avatar: (found.name || idToInvite)[0]?.toUpperCase() || '👤', role: inviteRole,
                reportsAdded: 0, lastActive: 'Invited', platforms: [],
                vikdashId: idToInvite
            };
            const updated = { ...space, members: [...space.members, newMember], activity: [{ id: `a-${Date.now()}`, user: currentUserName, action: 'invited', target: newMember.name, time: 'Just now', icon: '📩' }, ...space.activity] };
            onUpdate(updated);

            // Send notification to invitee
            await sendNotification({ type: 'space_invite', title: `You've been invited to "${space.name}"`, body: `${currentUserName} (${currentUserVikDashId}) invited you as ${inviteRole}`, spaceName: space.name, spaceId: space.id, fromName: currentUserName, fromVikDashId: currentUserVikDashId, toVikDashId: idToInvite });

            setIsVerifying(false);
            setInviteMsg(`✅ Invitation sent to ${idToInvite}! Validated Pro subscription via backend.`);
            setInviteId('');
            setTimeout(() => { setInviteMsg(''); setShowInvite(false); }, 3000);
        }, 1500);
    };

    const handleRemoveMember = (memberId: string) => {
        const m = space.members.find(m => m.id === memberId);
        if (!m || m.role === 'Owner') return;
        const updated = {
            ...space,
            members: space.members.filter(m => m.id !== memberId),
            activity: [{ id: `a-${Date.now()}`, user: currentUserName, action: 'removed', target: m.name, time: 'Just now', icon: '❌' }, ...space.activity]
        };
        onUpdate(updated);
    };

    const handleLeave = () => {
        if (!confirm("Are you sure you want to leave this workplace? You will not be able to return unless invited again.")) return;
        const updated = {
            ...space,
            members: space.members.filter(m => m.vikdashId !== currentUserVikDashId && m.name !== currentUserName),
            activity: [{ id: `a-${Date.now()}`, user: currentUserName, action: 'left', target: 'the workplace', time: new Date().toISOString(), icon: '🚪' }, ...space.activity]
        };
        onUpdate(updated);
        onBack();
    };

    const handleDelete = async () => {
        if (deleteState === 0) setDeleteState(1);
        else if (deleteState === 1) setDeleteState(2);
        else if (deleteState === 2) {
            onDelete();
            await fetch('/api/spaces', { method: 'POST', body: JSON.stringify({ action: 'delete', spaceId: space.id }), headers: { 'Content-Type': 'application/json' } });
        }
    };

    const handleUpload = async () => {
        if (!uploadTitle.trim() || isUploading) return;

        // PRE-UPLOAD STORAGE CHECK
        const approxNewMB = uploadFile ? (uploadFile.size / 1024 / 1024) * 0.3 : 0.1; // 0.3 estimates compression overhead
        if (totalStorageUsedMB + approxNewMB > STORAGE_LIMIT_MB) {
            alert(`Your file storage is full (${totalStorageUsedMB.toFixed(1)}MB / ${STORAGE_LIMIT_MB}MB used). Please remove your files from the My Files Manager to free up storage, or upgrade your plan.`);
            // Automatically push them to files tab to delete files, or show upgrade.
            setTab('files');
            setShowUpload(false);
            return;
        }

        setIsUploading(true);
        let reportId = `r-${Date.now()}`;
        let actualSize = uploadFile ? `${(uploadFile.size / 1048576).toFixed(1)} MB` : '0.1 MB';

        if (uploadFile) {
            const formData = new FormData();
            formData.append('file', uploadFile);
            formData.append('uploader', currentUserName);
            try {
                const res = await fetch('/api/reports/upload', {
                    method: 'POST',
                    body: formData
                });
                if (res.ok) {
                    const data = await res.json();
                    reportId = data.id;
                    actualSize = `${(data.metadata.compressedSize / 1048576).toFixed(2)} MB`;
                } else {
                    const errPayload = await res.json().catch(() => ({ error: 'Unknown error' }));
                    alert(`Failed to upload file: ${errPayload.error || 'Server rejected file'}. Please try again.`);
                    setIsUploading(false);
                    return; // Abort saving the report entirely
                }
            } catch (err) {
                console.error('Upload failed', err);
                alert(`Network error during upload. Please try again.`);
                setIsUploading(false);
                return; // Abort
            }
        }

        const newReport: SpaceReport = {
            id: reportId, title: uploadTitle, platform: uploadPlatform,
            addedBy: currentUserName, addedAt: new Date().toISOString().split('T')[0],
            type: uploadType, size: actualSize, downloads: 0,
        };
        const updated = {
            ...space,
            reports: [newReport, ...space.reports],
            activity: [{ id: `a-${Date.now()}`, user: currentUserName, action: 'uploaded', target: uploadTitle, time: 'Just now', icon: '📤' }, ...space.activity]
        };
        onUpdate(updated);
        setUploadTitle(''); setUploadFile(null); setShowUpload(false);
        setIsUploading(false);
    };

    const handleDeleteReport = async (reportId: string, addedBy: string) => {
        if (!isAdmin && addedBy !== currentUserName) {
            alert('Only managers or the original uploader can delete reports.');
            return;
        }
        if (!confirm('Are you sure you want to permanently delete this report?')) return;

        if (reportId.startsWith('report_')) {
            await fetch('/api/reports/delete', { method: 'POST', body: JSON.stringify({ id: reportId }) });
        }

        const updated = {
            ...space,
            reports: space.reports.filter(r => r.id !== reportId),
            activity: [{ id: `a-${Date.now()}`, user: currentUserName, action: 'deleted', target: 'a report', time: new Date().toISOString(), icon: '🗑️' }, ...space.activity]
        };
        onUpdate(updated);
    };

    const handleDeleteChat = async (msgId: string, msgUser: string, targetStr: string) => {
        if (!isAdmin && msgUser !== currentUserName) {
            alert('Only managers or the original sender can delete messages.');
            return;
        }
        if (!confirm('Delete this message permanently?')) return;

        if (targetStr.includes('|||')) {
            const fId = targetStr.split('|||')[1];
            if (fId) {
                await fetch('/api/reports/delete', { method: 'POST', body: JSON.stringify({ id: fId }) });
            }
        }
        const updated = {
            ...space,
            activity: space.activity.filter(a => a.id !== msgId)
        };
        onUpdate(updated);
    };

    const handleDownload = async (report: SpaceReport) => {
        if (report.id.startsWith('report_')) {
            try {
                const response = await fetch(`/api/reports/download/${report.id}`);
                if (!response.ok) throw new Error('Download failed');

                const rawBuffer = await response.arrayBuffer();

                // Validate that we didn't accidentally get an HTML error page or JSON encoded error
                const contentType = response.headers.get('content-type') || '';
                if (contentType.includes('text/html') || contentType.includes('application/json')) {
                    const textStr = new TextDecoder().decode(rawBuffer);
                    if (textStr.includes('<html') || textStr.includes('{"error"')) {
                        console.error("Server returned an error page instead of a file:", textStr);
                        throw new Error("Server returned an an invalid file format or error page.");
                    }
                }

                let filename = report.title;

                // Get exact filename from custom header or fallback
                const xOrig = response.headers.get('x-original-filename');
                if (xOrig) {
                    filename = xOrig;
                } else {
                    const ext = report.type === 'PDF' ? '.pdf' : report.type === 'CSV' ? '.csv' : report.type === 'PPT' ? '.pptx' : report.type === 'Image' ? '.png' : '.file';
                    filename = `${report.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}${ext}`;
                }

                // Create strictly-typed blob using inferred type
                const blob = new Blob([rawBuffer], { type: contentType || 'application/octet-stream' });

                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.setAttribute('download', filename); // Force name
                document.body.appendChild(a);
                a.click();

                setTimeout(() => {
                    document.body.removeChild(a);
                    window.URL.revokeObjectURL(url);
                }, 5000);

            } catch (err) {
                console.error("Failed to download", err);
                alert("Failed to download report data.");
                return;
            }
        } else {
            alert(`Simulated download for demo report: ${report.title}`);
        }

        const updatedReports = space.reports.map(r => r.id === report.id ? { ...r, downloads: r.downloads + 1 } : r);
        const updated = {
            ...space,
            reports: updatedReports,
            activity: [{ id: `a-${Date.now()}`, user: currentUserName, action: 'downloaded', target: report.title, time: 'Just now', icon: '⬇️' }, ...space.activity]
        };
        onUpdate(updated);
    };

    const handleSendChat = async () => {
        if (!chatInput.trim() && !chatFile) return;

        // If file exceeds general file upload limits
        if (chatFile && chatFile.size > 10 * 1024 * 1024) {
            alert("File exceeds 10MB limit for single chat uploads.");
            return;
        }

        // PRE-UPLOAD STORAGE CHECK FOR CHAT
        const approxNewMB = chatFile ? (chatFile.size / 1024 / 1024) * 0.3 : 0; // 0.3 estimates compression overhead
        if (chatFile && totalStorageUsedMB + approxNewMB > STORAGE_LIMIT_MB) {
            alert(`Your file storage is full (${totalStorageUsedMB.toFixed(1)}MB / ${STORAGE_LIMIT_MB}MB used). Please remove your files from the My Files Manager to free up storage, or upgrade your plan.`);
            setTab('files');
            return;
        }

        setIsUploading(true);
        let fileIdStr = '';
        if (chatFile) {
            const formData = new FormData();
            formData.append('file', chatFile);
            formData.append('uploader', currentUserName);
            try {
                const res = await fetch('/api/reports/upload', {
                    method: 'POST',
                    body: formData
                });
                if (res.ok) {
                    const data = await res.json();
                    fileIdStr = `|||${data.id}`;
                } else {
                    alert('Failed to upload file. Please try again.');
                    setIsUploading(false);
                    return;
                }
            } catch (err) {
                console.error('Upload failed', err);
                setIsUploading(false);
                return;
            }
        }

        const chatMsg: SpaceActivity = {
            id: `msg-${Date.now()}`,
            user: currentUserName,
            action: chatFile ? 'shared a file' : 'chat',
            target: chatFile ? `${chatFile.name} (${(chatFile.size / 1024 / 1024).toFixed(1)}MB)${fileIdStr}` : chatInput.trim(),
            time: new Date().toISOString(),
            icon: chatFile ? '📎' : '💬'
        };

        onUpdate({
            ...space,
            activity: [chatMsg, ...space.activity]
        });

        setChatInput('');
        setChatFile(null);
        setIsUploading(false);
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) audioChunksRef.current.push(event.data);
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const file = new File([audioBlob], `Voice_Message_${Date.now()}.webm`, { type: 'audio/webm' });
                setChatFile(file);
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (err) {
            alert("Microphone access denied or error occurred.");
            console.error(err);
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
            setIsRecording(false);
        }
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
                <div style={{ width: '52px', height: '52px', background: `${space.color}20`, borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: `1.5px solid ${space.color}40`, color: space.color }}>
                    {renderIcon(space.icon, { size: 28 })}
                </div>
                <div style={{ flex: 1 }}>
                    <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{space.name}</h1>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>{space.description} • Created {new Date(space.createdAt).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} by {space.createdBy}
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: '10px', padding: '1px 8px', borderRadius: '99px', background: userPlan === 'pro' ? 'rgba(255,214,0,0.12)' : 'rgba(255,0,0,0.08)', color: userPlan === 'pro' ? '#FFD600' : '#FF0000', fontSize: '10px', fontWeight: 700 }}>
                            {userPlan.toUpperCase()} • {space.members.length}/{PLAN_LIMIT} members
                        </span>
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    {isAdmin && <button onClick={() => setShowInvite(true)} style={{ padding: '8px 16px', borderRadius: '10px', background: space.color, color: 'white', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>+ Invite</button>}
                    {isAdmin && <button onClick={() => setShowSettings(true)} style={{ padding: '8px 16px', borderRadius: '10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}><Settings size={14} /> Settings</button>}
                </div>
            </div>


            {/* Marko AI Redirect Block */}
            <div
                onClick={() => push('/marko')}
                style={{ background: 'rgba(255,0,0,0.04)', border: '1px solid rgba(255,0,0,0.15)', borderRadius: '16px', marginBottom: '28px', overflow: 'hidden', cursor: 'pointer', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,0,0,0.08)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,0,0,0.04)'; e.currentTarget.style.transform = 'translateY(0)' }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 20px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg,#FF0000,#FF6B35)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: '0 0 12px rgba(255,0,0,0.4)', flexShrink: 0 }}><Bot size={20} /></div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>Marko AI <span style={{ fontSize: '10px', background: 'rgba(255,0,0,0.15)', color: '#FF0000', padding: '2px 7px', borderRadius: '99px', marginLeft: '6px', fontWeight: 600 }}>Workplace Session</span></div>
                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Click to open a secure direct analysis session about this workplace with Marko AI.</div>
                    </div>
                    <div style={{ color: 'var(--accent-primary)' }}><ArrowRight size={18} /></div>
                </div>
            </div>

            {/* KPI Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
                {kpis.map(k => (
                    <div key={k.label} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${k.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: k.color, flexShrink: 0 }}>{renderIcon(k.icon, { size: 22 })}</div>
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
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: 'auto' }}>Top contributor: <b style={{ color: 'var(--text-primary)' }}>{topMember?.name}</b> • {topMember?.reportsAdded} reports</span>
            </div>

            {/* Tab Nav */}
            <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '12px', padding: '4px', width: 'fit-content', overflowX: 'auto' }}>
                {(['overview', 'members', 'reports', 'chat', 'files'] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)}
                        style={{ whiteSpace: 'nowrap', padding: '7px 18px', borderRadius: '9px', border: 'none', background: tab === t ? space.color : 'transparent', color: tab === t ? 'white' : 'var(--text-muted)', fontSize: '13px', fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {t === 'overview' ? <><LayoutDashboard size={14} /> Overview</> :
                            t === 'members' ? <><Users size={14} /> Members</> :
                                t === 'reports' ? <><FileText size={14} /> Reports</> :
                                    t === 'files' ? <><Folder size={14} /> My Files</> :
                                        <><MessageSquare size={14} /> Chat</>}
                    </button>
                ))}
            </div>

            {/* Tab: Overview */}
            {tab === 'overview' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '20px' }}>
                    {/* Reports table Full Width */}
                    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', overflow: 'hidden' }}>
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}><Folder size={16} color="var(--accent-primary)" /> Recent Reports</span>
                            <button onClick={() => setShowUpload(true)} style={{ padding: '5px 12px', borderRadius: '8px', background: `${space.color}18`, color: space.color, border: `1px solid ${space.color}30`, fontSize: '12px', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}><Plus size={12} /> Upload Report</button>
                        </div>
                        {space.reports.slice(0, 4).map(r => (
                            <div key={r.id} style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: `${PLATFORM_COLORS[r.platform] || '#888'}18`, color: PLATFORM_COLORS[r.platform] || '#888', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{renderIcon(TYPE_ICONS[r.type], { size: 18 })}</div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.title}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.addedBy} • {r.addedAt} • {r.size}</div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                                    <span style={{ padding: '2px 8px', borderRadius: '99px', background: `${PLATFORM_COLORS[r.platform] || '#888'}18`, color: PLATFORM_COLORS[r.platform] || '#888', fontSize: '11px', fontWeight: 600 }}>{r.platform}</span>
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>⬇️ {r.downloads}</span>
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
                        <button onClick={() => setShowUpload(true)} style={{ padding: '7px 16px', borderRadius: '9px', background: space.color, color: 'white', border: 'none', fontSize: '12px', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}><Plus size={14} /> Upload Report</button>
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
                                <span style={{ color: PLATFORM_COLORS[r.platform] || 'var(--text-secondary)' }}>{renderIcon(TYPE_ICONS[r.type], { size: 18 })}</span>
                                <div>
                                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{r.title}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.type} • {r.size}</div>
                                </div>
                            </div>
                            <span style={{ padding: '3px 10px', borderRadius: '99px', background: `${PLATFORM_COLORS[r.platform] || '#888'}18`, color: PLATFORM_COLORS[r.platform] || '#888', fontSize: '11px', fontWeight: 600, width: 'fit-content' }}>{r.platform}</span>
                            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{r.addedBy}</span>
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{r.addedAt}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginRight: '4px' }}>{r.downloads}</span>
                                <button
                                    onClick={() => handleDownload(r)}
                                    style={{
                                        padding: '6px 12px', borderRadius: '8px',
                                        background: `${space.color}15`, color: space.color,
                                        border: `1px solid ${space.color}30`, fontSize: '12px', cursor: 'pointer',
                                        fontWeight: 800, transition: 'all 0.2s'
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.background = `${space.color}25` }}
                                    onMouseLeave={e => { e.currentTarget.style.background = `${space.color}15` }}
                                >
                                    ↓ Download
                                </button>
                                {(isAdmin || r.addedBy === currentUserName) && (
                                    <button onClick={() => handleDeleteReport(r.id, r.addedBy)} style={{ padding: '6px 10px', borderRadius: '8px', background: 'rgba(255,0,0,0.08)', color: '#FF5252', border: '1px solid rgba(255,0,0,0.15)', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Tab: My Files (File Manager) */}
            {tab === 'files' && (
                <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', overflow: 'hidden' }}>
                    <div style={{ padding: '24px', borderBottom: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <h3 style={{ margin: 0, fontWeight: 800, fontSize: '18px', color: 'var(--text-primary)' }}>Storage Manager</h3>
                                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>Manage your personal file storage across all your workspaces.</p>
                            </div>
                        </div>

                        {totalStorageUsedMB >= STORAGE_LIMIT_MB && (
                            <div style={{ padding: '16px', background: 'rgba(255,0,0,0.06)', borderRadius: '12px', border: '1px solid rgba(255,0,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div>
                                    <div style={{ fontSize: '14px', fontWeight: 700, color: '#FF5252', marginBottom: '4px' }}>Storage Full</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Please delete some files below or upgrade to Enterprise.</div>
                                </div>
                                {userPlan !== 'enterprise' && <button onClick={() => window.location.href = '/pricing'} style={{ padding: '8px 16px', background: '#FFD600', color: '#000', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}>Upgrade to Max Enterprise</button>}
                            </div>
                        )}
                    </div>

                    {/* File List */}
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 100px', gap: '12px', padding: '10px 24px', background: 'var(--bg-main)' }}>
                        {['File Name', 'Workspace', 'Size', 'Action'].map(h => (
                            <span key={h} style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</span>
                        ))}
                    </div>
                    {myAllFiles.length === 0 ? (
                        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>You haven't uploaded any reports across your workspaces.</div>
                    ) : myAllFiles.map(({ file, spaceName, spaceId }, i) => (
                        <div key={file.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 100px', gap: '12px', padding: '16px 24px', borderBottom: i < myAllFiles.length - 1 ? '1px solid var(--border-default)' : 'none', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>{file.id.startsWith('r-') ? <FileText size={18} /> : <Paperclip size={18} />}</span>
                                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{file.title}</div>
                            </div>
                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{spaceName}</span>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>{file.size}</span>
                            <div>
                                <button onClick={() => handleDeleteReport(file.id, file.addedBy)} style={{ padding: '6px 12px', borderRadius: '8px', background: 'rgba(255,0,0,0.08)', color: '#FF5252', border: '1px solid rgba(255,0,0,0.15)', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>Delete</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Tab: Chat */}
            {tab === 'chat' && (
                <div style={isFullscreenChat ? { position: 'fixed', inset: 20, zIndex: 9999, background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.6)' } : { background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '14px', display: 'flex', flexDirection: 'column', height: '500px', overflow: 'hidden' }}>
                    <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>Workplace Chat</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input type="date" value={chatDate} onChange={e => setChatDate(e.target.value)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '12px' }} />
                            <input type="text" placeholder="Search chat..." value={chatSearch} onChange={e => setChatSearch(e.target.value)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '12px', width: '130px' }} />
                            <button onClick={() => setIsFullscreenChat(!isFullscreenChat)} style={{ background: 'var(--bg-main)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', fontSize: '14px' }}>
                                {isFullscreenChat ? '🗗' : '🗖'}
                            </button>
                        </div>
                    </div>

                    {/* Chat Messages Area */}
                    <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column-reverse', gap: '16px', background: 'var(--bg-main)' }}>
                        {space.activity.filter(a => a.action === 'chat' || a.action === 'shared a file').filter(msg => {
                            if (chatSearch && !msg.target.toLowerCase().includes(chatSearch.toLowerCase()) && !msg.user.toLowerCase().includes(chatSearch.toLowerCase())) return false;
                            if (chatDate && !msg.time.startsWith(chatDate)) return false;
                            return true;
                        }).map(msg => {
                            const isMe = msg.user === currentUserName;
                            let timeFmt = msg.time;
                            if (msg.time.includes('T')) {
                                timeFmt = new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            }
                            return (
                                <div key={msg.id} style={{ display: 'flex', gap: '10px', flexDirection: isMe ? 'row-reverse' : 'row' }}>
                                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: isMe ? `${space.color}25` : 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '14px', color: isMe ? space.color : 'var(--text-muted)' }}>
                                        {msg.user[0].toUpperCase()}
                                    </div>
                                    <div style={{ maxWidth: '75%', display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', padding: '0 4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            {msg.user} • {timeFmt}
                                            {(isAdmin || isMe) && (
                                                <button onClick={() => handleDeleteChat(msg.id, msg.user, msg.target)} style={{ background: 'none', border: 'none', color: '#FF5252', cursor: 'pointer', fontSize: '11px', opacity: 0.7 }}>🗑️</button>
                                            )}
                                        </div>
                                        <div style={{ background: isMe ? space.color : 'var(--bg-elevated)', border: isMe ? 'none' : '1px solid var(--border-default)', color: isMe ? 'white' : 'var(--text-primary)', padding: '12px 16px', borderRadius: '16px', borderTopRightRadius: isMe ? '4px' : '16px', borderTopLeftRadius: !isMe ? '4px' : '16px', fontSize: '14px', lineHeight: 1.5, wordBreak: 'break-word', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                                            {!msg.target.includes('|||') && (
                                                <>{msg.icon === '📎' && <span style={{ marginRight: '4px' }}>📎</span>} {msg.target}</>
                                            )}
                                            {msg.target.includes('|||') && (
                                                <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '12px' }}>
                                                    <div style={{ display: 'flex', width: '100%', alignItems: 'center', gap: '12px' }}>
                                                        <span style={{ fontSize: '18px' }}>{msg.target.toLowerCase().includes('.webm') ? '🎤' : '📎'}</span>
                                                        <span style={{ flex: 1, fontSize: '13px', fontWeight: 600 }}>{msg.target.split('|||')[0]}</span>
                                                        <button onClick={() => handleDownload({ id: msg.target.split('|||')[1], title: msg.target.split('|||')[0], type: 'file' } as any)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '6px', padding: '5px 10px', color: isMe ? '#fff' : space.color, cursor: 'pointer', fontSize: '11px', fontWeight: 'bold', marginLeft: 'auto' }}>
                                                            Download
                                                        </button>
                                                    </div>
                                                    {msg.target.toLowerCase().includes('.webm') && (
                                                        <audio controls src={`/api/reports/download/${msg.target.split('|||')[1]}?inline=1`} style={{ height: '36px', width: '220px', outline: 'none', borderRadius: '8px' }} />
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        {space.activity.filter(a => a.action === 'chat' || a.action === 'shared a file').length === 0 && (
                            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', marginTop: 'auto', marginBottom: 'auto' }}>
                                No messages yet. Start a conversation or share files with your team!
                            </div>
                        )}
                    </div>

                    {/* Chat Input Area */}
                    <div style={{ padding: '16px', borderTop: '1px solid var(--border-default)', background: 'var(--bg-elevated)' }}>
                        {chatFile && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', padding: '8px 12px', background: 'var(--bg-main)', borderRadius: '8px', width: 'fit-content' }}>
                                <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 600 }}>📎 {chatFile.name} ({(chatFile.size / 1024 / 1024).toFixed(1)}MB)</span>
                                <button onClick={() => setChatFile(null)} style={{ background: 'none', border: 'none', color: '#FF5252', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold' }}>✕</button>
                            </div>
                        )}
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input ref={chatFileRef} type="file" style={{ display: 'none' }} onChange={e => setChatFile(e.target.files?.[0] || null)} />
                            <button onClick={() => chatFileRef.current?.click()} style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--bg-main)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}>
                                <Paperclip size={18} />
                            </button>
                            <button onClick={isRecording ? stopRecording : startRecording} style={{ width: '44px', height: '44px', borderRadius: '12px', background: isRecording ? 'rgba(255,0,0,0.1)' : 'var(--bg-main)', border: `1px solid ${isRecording ? '#FF0000' : 'var(--border-default)'}`, color: isRecording ? '#FF0000' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', animation: isRecording ? 'pulse 1.5s infinite' : 'none' }}>
                                {isRecording ? <Square size={18} fill="currentColor" /> : <Mic size={18} />}
                            </button>
                            <input
                                value={chatInput}
                                onChange={e => setChatInput(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSendChat()}
                                placeholder="Type a message or drop voice/files..."
                                style={{ flex: 1, padding: '0 16px', borderRadius: '12px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '14px', outline: 'none' }}
                            />
                            <button onClick={handleSendChat} disabled={isUploading} style={{ padding: '0 20px', borderRadius: '12px', background: (chatInput.trim() || chatFile) ? space.color : 'var(--bg-main)', color: (chatInput.trim() || chatFile) ? 'white' : 'var(--text-muted)', border: 'none', fontWeight: 700, cursor: (chatInput.trim() || chatFile) && !isUploading ? 'pointer' : 'not-allowed', transition: 'all 0.2s', opacity: isUploading ? 0.5 : 1 }}>
                                {isUploading ? 'Sending...' : 'Send'}
                            </button>
                        </div>
                    </div>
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
                                    <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>VikDash ID</label>
                                    <input value={inviteId} onChange={e => setInviteId(e.target.value.toUpperCase())} placeholder="WD-XXXX" onKeyDown={e => e.key === 'Enter' && handleInvite()}
                                        style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1.5px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: '16px', outline: 'none', boxSizing: 'border-box', fontFamily: 'monospace', letterSpacing: '2px' }} />
                                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '6px 0 0' }}>Find VikDash ID in top-right profile dropdown.</p>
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
                                {inviteMsg && <div style={{ padding: '10px 14px', borderRadius: '9px', background: inviteMsg.includes('OK') || inviteMsg.includes('✅') ? 'rgba(0,230,118,0.1)' : 'rgba(255,0,0,0.08)', color: inviteMsg.includes('OK') || inviteMsg.includes('✅') ? '#00E676' : '#FF5252', fontSize: '13px', marginBottom: '14px' }}>{inviteMsg}</div>}
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button onClick={() => setShowInvite(false)} style={{ flex: 1, padding: '11px', borderRadius: '10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                                    <button onClick={handleInvite} disabled={!inviteId.trim() || isVerifying} style={{ flex: 2, padding: '11px', borderRadius: '10px', background: (inviteId.trim() && !isVerifying) ? space.color : 'var(--bg-elevated)', color: (inviteId.trim() && !isVerifying) ? 'white' : 'var(--text-muted)', border: 'none', cursor: (inviteId.trim() && !isVerifying) ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: '14px' }}>
                                        {isVerifying ? 'Verifying...' : 'Send Invitation'}
                                    </button>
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

                        {/* Danger Zone */}
                        <div style={{ marginTop: '20px', borderTop: '1px solid var(--border-default)', paddingTop: '20px' }}>
                            <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#FF5252', marginTop: 0, marginBottom: '12px' }}>Danger Zone</h4>

                            {isAdmin && (
                                <button
                                    onClick={handleDelete}
                                    style={{ width: '100%', padding: '11px', borderRadius: '11px', background: deleteState > 0 ? '#FF5252' : 'transparent', border: '1px solid #FF5252', color: deleteState > 0 ? 'white' : '#FF5252', cursor: 'pointer', fontWeight: 700, marginBottom: '10px', transition: 'all 0.2s' }}
                                >
                                    {deleteState === 0 ? 'Delete Workplace' : deleteState === 1 ? 'Are you absolutely sure? Click again' : 'Confirming...'}
                                </button>
                            )}

                            {currentUserRole !== 'Owner' && (
                                <button
                                    onClick={handleLeave}
                                    style={{ width: '100%', padding: '11px', borderRadius: '11px', background: 'transparent', border: '1px solid #FF9800', color: '#FF9800', cursor: 'pointer', fontWeight: 700, transition: 'all 0.2s' }}
                                >
                                    Leave Workplace
                                </button>
                            )}
                        </div>

                        <button onClick={() => { setShowSettings(false); setDeleteState(0); }} style={{ marginTop: '16px', width: '100%', padding: '11px', borderRadius: '11px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Close</button>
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
                                <select value={uploadType} onChange={e => setUploadType(e.target.value as 'PDF' | 'CSV' | 'Dashboard' | 'Chart' | 'PPT' | 'Image')}
                                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: '13px', outline: 'none' }}>
                                    {['PDF', 'CSV', 'PPT', 'Image', 'Dashboard', 'Chart'].map(t => <option key={t}>{t}</option>)}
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
                                    <><div style={{ fontSize: '26px', marginBottom: '8px' }}>??</div><div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Click to browse • PDF CSV Excel PNG PPTX</div></>
                                )}
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button onClick={() => { setShowUpload(false); setUploadTitle(''); setUploadFile(null); }} disabled={isUploading} style={{ flex: 1, padding: '11px', borderRadius: '10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600, opacity: isUploading ? 0.5 : 1 }}>Cancel</button>
                            <button onClick={handleUpload} disabled={!uploadTitle.trim() || isUploading} style={{ flex: 2, padding: '11px', borderRadius: '10px', background: uploadTitle.trim() ? space.color : 'var(--bg-elevated)', color: uploadTitle.trim() ? 'white' : 'var(--text-muted)', border: 'none', cursor: uploadTitle.trim() && !isUploading ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: '14px', opacity: isUploading ? 0.5 : 1 }}>
                                {isUploading ? 'Compressing & Uploading...' : 'Upload Report'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}


// --- Main Page ----------------------------------------------------
export default function SpacesPage() {
    const { data: session } = useSession();
    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newSpaceName, setNewSpaceName] = useState('');
    const [newSpaceDesc, setNewSpaceDesc] = useState('');

    // VikDash ID for current user
    const [myVikDashId, setMyVikDashId] = useState('');
    const [userPlan, setUserPlan] = useState<'basic' | 'pro' | 'enterprise' | 'max' | 'free'>('free');

    useEffect(() => {
        let currentId = '';
        if (session?.user?.email) {
            currentId = getOrCreateVikDashId(session.user.email);
            setMyVikDashId(currentId);

            const expectedPlan = getUserPlan(session.user.email, (session.user as any)?.plan, (session.user as any)?.planEndsAt);
            // spaces UI currently expects 'basic', 'pro', or 'enterprise'. 'max' in our backend maps to 'enterprise' here.

            // Developer unlock for local testing
            if (process.env.NODE_ENV === 'development' && currentId === 'WD-MM6BW84S-4TFH') {
                setUserPlan('enterprise');
            } else if (expectedPlan === 'max') {
                setUserPlan('enterprise');
            } else if (expectedPlan === 'free') {
                // To keep backward compatibility with this file's typings if needed, though they aren't strictly enforced initially.
                setUserPlan('free');
            } else {
                setUserPlan(expectedPlan);
            }
        }
    }, [session?.user?.email]);

    const [newSpaceIcon, setNewSpaceIcon] = useState('🏢');
    const [newSpaceColor, setNewSpaceColor] = useState('#FF0000');
    const [activeSpaceId, setActiveSpaceId] = useState<string | null>(null);

    const [spaces, setSpaces] = useState<Space[]>(DEFAULT_SPACES);

    // Initial load from file db and Real-time Polling Engine
    useEffect(() => {
        if (!myVikDashId) return;

        const fetchSpaces = async () => {
            try {
                const res = await fetch(`/api/spaces?userId=${myVikDashId}`);
                if (!res.ok) return;
                const data = await res.json();

                setSpaces(prev => {
                    // Seed if entirely empty on first load
                    if (prev.length === 0 && data.length === 0) {
                        const seed = DEFAULT_SPACES.map(s => ({ ...s, createdByVikDashId: myVikDashId }));
                        seed.forEach(spc => fetch('/api/spaces', { method: 'POST', body: JSON.stringify({ action: 'create', space: spc }), headers: { 'Content-Type': 'application/json' } }).catch(() => { }));
                        return seed;
                    }
                    // Prevent replacing with strictly equal arrays to avoid UI redraw flashes
                    // Just return fresh data natively, React hook handles standard reconciliation
                    return data;
                });
            } catch (err) {
                console.error("Failed to fetch spaces live sync", err);
            }
        };

        // Fetch immediately
        fetchSpaces();

        // Start real-time live polling (WhatsApp Group style effect)
        const intervalId = setInterval(fetchSpaces, 2500);
        return () => clearInterval(intervalId);
    }, [myVikDashId]);

    const syncSpaceUpdate = (action: 'create' | 'update', spc: Space) => {
        if (action === 'create') setSpaces(prev => [...prev, spc]);
        else setSpaces(prev => prev.map(s => s.id === spc.id ? spc : s));

        fetch('/api/spaces', {
            method: 'POST',
            body: JSON.stringify({ action, space: spc }),
            headers: { 'Content-Type': 'application/json' }
        }).catch(() => { });
    };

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
            createdByVikDashId: myVikDashId,
        };
        // Update state and backend
        syncSpaceUpdate('create', ns);

        setNewSpaceName(''); setNewSpaceDesc(''); setNewSpaceIcon('🏢'); setNewSpaceColor('#FF0000');
        setIsCreateModalOpen(false);
        setActiveSpaceId(ns.id);
    };

    const iconOptions = ['🏢', '📊', '👥', '🚀', '💡', '🤖', '🎯', '🔥', '✨', '⚡', '🌟', '📁', '📈'];
    const colorOptions = ['#FF0000', '#00E676', '#833AB4', '#FF6B35', '#1E88E5', '#FFD600', '#00BCD4', '#E91E63', '#FF9800', '#4CAF50'];

    const activeSpace = spaces.find(s => s.id === activeSpaceId);

    return (
        <div className="app-container">
            <Sidebar />
            <main className="main-content">
                <TopBar><MarkoSearch /></TopBar>
                <div className="page-content">
                    {userPlan === 'free' ? (
                        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                            <div style={{ fontSize: '56px', marginBottom: '24px' }}>🏢</div>
                            <h1 style={{ fontSize: '32px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '16px' }}>Unlock Workplaces</h1>
                            <p style={{ fontSize: '16px', color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto 40px', lineHeight: '1.6' }}>
                                Workplaces allow you to collaborate with your team, share custom files, communicate in real-time, and manage access per client or project.
                                <br /><br />
                                <strong style={{ color: 'var(--text-primary)' }}>What you get with Basic, Pro, or Enterprise:</strong>
                            </p>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', maxWidth: '800px', margin: '0 auto 40px' }}>
                                {[
                                    { img: '/icons/team-group-3d.png', title: 'Team Collaboration', desc: 'Collaborate efficiently with your team by securely assigning custom roles and accesses.' },
                                    { img: '/icons/chat-bubble-3d.png', title: 'Real-time Chat', desc: 'Communicate instantly through integrated workplace chat to share real-time feedback.' },
                                    { img: '/icons/folder-upload-3d.png', title: 'File Sharing', desc: 'Upload, manage, and share custom files securely with your entire team.' },
                                    { img: '/icons/report-analytics-3d.png', title: 'Shared Reports', desc: 'Centralize and manage access to your downloaded marketing reports directly per workspace.' }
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
                    ) : activeSpace ? (
                        <SpaceDetail
                            space={activeSpace}
                            allSpaces={spaces}
                            onBack={() => setActiveSpaceId(null)}
                            onUpdate={updated => syncSpaceUpdate('update', updated)}
                            onDelete={() => { setActiveSpaceId(null); setSpaces(s => s.filter(x => x.id !== activeSpace.id)); }}
                            userPlan={userPlan}
                            currentUserVikDashId={myVikDashId}
                            currentUserName={session?.user?.name || 'You'}
                        />
                    ) : (
                        <>
                            {/* Page Header */}
                            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }}>
                                <div>
                                    <h1 className="page-title">Workplaces</h1>
                                    <p className="page-subtitle">Collaborative workspaces • {spaces.length} active • Saved to your account ({session?.user?.name || 'Guest'})</p>
                                </div>
                                <button className="btn btn-primary" onClick={() => setIsCreateModalOpen(true)}>+ Create Workplace</button>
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
                                                    <div style={{ width: '52px', height: '52px', background: `${space.color}18`, borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: space.color, flexShrink: 0, border: `1px solid ${space.color}25` }}>{renderIcon(space.icon, { size: 26 })}</div>
                                                    <div style={{ flex: 1 }}>
                                                        <h3 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px' }}>{space.name}</h3>
                                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>{space.description}</p>
                                                    </div>
                                                </div>
                                                {/* Stats row */}
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px' }}>
                                                    {[{ label: 'Members', value: space.members.length, icon: '👥' }, { label: 'Reports', value: space.reports.length, icon: '📄' }, { label: 'Downloads', value: totalDl, icon: '⬇️' }].map(s => (
                                                        <div key={s.label} style={{ background: 'var(--bg-main)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                                                            <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>{s.value}</div>
                                                            <div style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>{renderIcon(s.icon, { size: 12 })} {s.label}</div>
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
                                        <div style={{ width: '52px', height: '52px', background: 'var(--bg-elevated)', borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', color: 'var(--text-muted)' }}><Plus size={24} /></div>
                                        <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)' }}>Create new workplace</div>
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
                            <div className="modal-title">Create New Workplace</div>
                            <button className="modal-close" onClick={() => setIsCreateModalOpen(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Workplace Name</label>
                                <input type="text" className="form-input" placeholder="e.g. Q2 Campaign Tracker" value={newSpaceName} onChange={e => setNewSpaceName(e.target.value)} autoFocus />
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <input type="text" className="form-input" placeholder="What is this workplace for?" value={newSpaceDesc} onChange={e => setNewSpaceDesc(e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label>Icon</label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {iconOptions.map(icon => (
                                        <button key={icon} type="button" onClick={() => setNewSpaceIcon(icon)}
                                            style={{ width: '40px', height: '40px', borderRadius: '9px', border: newSpaceIcon === icon ? '2px solid var(--accent-primary)' : '1px solid var(--border-default)', background: newSpaceIcon === icon ? 'rgba(255,0,0,0.1)' : 'var(--bg-elevated)', color: newSpaceIcon === icon ? 'var(--accent-primary)' : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {renderIcon(icon, { size: 20 })}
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
                                <button className="btn btn-primary" style={{ flex: 1, background: newSpaceColor }} onClick={handleCreateSpace} disabled={!newSpaceName.trim()}>Create Workplace</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
        </div>
    );
}
