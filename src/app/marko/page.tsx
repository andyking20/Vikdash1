'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import { getUserPlan } from '@/lib/planUtils';
import { Mic, FileUp, Globe, Brain, BarChart3, TrendingUp, Search, Target, Sparkles, MessageSquare, Image, AppWindow, FolderOpen, FileText, CalendarClock, Upload } from 'lucide-react';

// ═══════════════════════════════════════════════════════════════
// MARKO AI — Full Page Chat Interface (ChatGPT Style)
// With Grok-style Voice UI, File Upload, Real LLM
// ═══════════════════════════════════════════════════════════════

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    attachments?: { name: string; size: string; type: string }[];
    source?: string;
    webSearchUsed?: boolean;
    hasDownloadableData?: boolean;
}

interface ChatSession {
    id: string;
    title: string;
    messages: Message[];
    createdAt: Date;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_MEDIA_SIZE = 200 * 1024 * 1024; // 200MB for scheduling media

export default function MarkoPage() {
    const { data: session } = useSession();
    const userPlan = getUserPlan(session?.user?.email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [attachedFile, setAttachedFile] = useState<File | null>(null);
    const [fileContent, setFileContent] = useState('');
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [activeSessionId, setActiveSessionId] = useState<string>('');
    const [showSessions, setShowSessions] = useState(false);
    const [markoUses, setMarkoUses] = useState(0);

    useEffect(() => {
        try {
            const uses = localStorage.getItem('vikdash_marko_free_uses');
            if (uses) setMarkoUses(parseInt(uses, 10));
        } catch { }
    }, []);

    // ── Sidebar Tabs ──
    const [sidebarTab, setSidebarTab] = useState<'chats' | 'search' | 'images' | 'apps' | 'projects'>('chats');
    const [searchQuery, setSearchQuery] = useState('');
    const [appMode, setAppMode] = useState<string | null>(null); // Selected social platform
    const [projects, setProjects] = useState<{ id: string; name: string; description: string; chatIds: string[]; createdAt: Date }[]>([]);
    const [showNewProject, setShowNewProject] = useState(false);
    const [newProjectName, setNewProjectName] = useState('');
    const [newProjectDesc, setNewProjectDesc] = useState('');

    // ── Scheduling State ──
    const [schedulingMedia, setSchedulingMedia] = useState<{url: string; type: string; name: string}[]>([]);
    const [isUploadingMedia, setIsUploadingMedia] = useState(false);
    const [scheduleSuccess, setScheduleSuccess] = useState<string | null>(null);

    // ── Voice State ──
    const [isListening, setIsListening] = useState(false);
    const [voiceTime, setVoiceTime] = useState(0);
    const [voiceText, setVoiceText] = useState('');
    const [waveformLevels, setWaveformLevels] = useState<number[]>(new Array(24).fill(0));

    const inputRef = useRef<HTMLTextAreaElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const recognitionRef = useRef<any>(null);
    const voiceTimerRef = useRef<any>(null);
    const waveformIntervalRef = useRef<any>(null);
    const analyserRef = useRef<any>(null);
    const audioContextRef = useRef<any>(null);
    const mediaStreamRef = useRef<any>(null);
    const mediaInputRef = useRef<HTMLInputElement>(null);

    const userId = session?.user?.email || 'guest';

    // Auto-scroll
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    // Load sessions and projects
    useEffect(() => {
        try {
            const saved = localStorage.getItem(`marko_sessions_${userId}`);
            if (saved) {
                const parsed = JSON.parse(saved);
                setSessions(parsed.map((s: any) => ({
                    ...s, createdAt: new Date(s.createdAt),
                    messages: s.messages.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) })),
                })));
            }
            const savedProjects = localStorage.getItem(`marko_projects_${userId}`);
            if (savedProjects) {
                setProjects(JSON.parse(savedProjects).map((p: any) => ({ ...p, createdAt: new Date(p.createdAt) })));
            }
        } catch { }
    }, [userId]);

    // Save sessions
    useEffect(() => {
        if (sessions.length > 0) {
            localStorage.setItem(`marko_sessions_${userId}`, JSON.stringify(sessions.slice(-30)));
        }
    }, [sessions, userId]);

    // Cleanup voice on unmount
    useEffect(() => {
        return () => {
            clearInterval(voiceTimerRef.current);
            clearInterval(waveformIntervalRef.current);
            recognitionRef.current?.stop();
            audioContextRef.current?.close();
            mediaStreamRef.current?.getTracks().forEach((t: any) => t.stop());
        };
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setInput(e.target.value);
        e.target.style.height = 'auto';
        e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
    };

    // ══════════════════════════════════════════
    // VOICE — Grok-style with timer + waveform
    // ══════════════════════════════════════════
    const startVoice = useCallback(async () => {
        const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SR) { alert('Voice not supported. Use Chrome or Edge.'); return; }

        // Start speech recognition
        const recognition = new SR();
        recognition.lang = 'en-US';
        recognition.interimResults = true;
        recognition.continuous = true;
        recognitionRef.current = recognition;

        recognition.onresult = (e: any) => {
            const transcript = Array.from(e.results).map((r: any) => r[0].transcript).join('');
            setVoiceText(transcript);
        };
        recognition.onerror = () => cancelVoice();
        recognition.onend = () => {
            // If still listening, it ended unexpectedly — don't auto-cancel
        };
        recognition.start();

        // Start timer
        setVoiceTime(0);
        setIsListening(true);
        setVoiceText('');
        voiceTimerRef.current = setInterval(() => setVoiceTime(prev => prev + 1), 1000);

        // Start audio analyser for waveform
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;
            const audioCtx = new AudioContext();
            audioContextRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);
            analyserRef.current = analyser;

            waveformIntervalRef.current = setInterval(() => {
                const dataArray = new Uint8Array(analyser.frequencyBinCount);
                analyser.getByteFrequencyData(dataArray);
                const levels = Array.from(dataArray).slice(0, 24).map(v => v / 255);
                setWaveformLevels(levels);
            }, 80);
        } catch {
            // Microphone access denied — still keep speech recognition
            waveformIntervalRef.current = setInterval(() => {
                setWaveformLevels(prev => prev.map(() => Math.random() * 0.3 + 0.05));
            }, 100);
        }
    }, []);

    const confirmVoice = useCallback(() => {
        if (voiceText.trim()) {
            setInput(voiceText.trim());
        }
        stopVoiceRecording();
    }, [voiceText]);

    const cancelVoice = useCallback(() => {
        setVoiceText('');
        stopVoiceRecording();
    }, []);

    const stopVoiceRecording = () => {
        recognitionRef.current?.stop();
        clearInterval(voiceTimerRef.current);
        clearInterval(waveformIntervalRef.current);
        audioContextRef.current?.close().catch(() => { });
        mediaStreamRef.current?.getTracks().forEach((t: any) => t.stop());
        setIsListening(false);
        setVoiceTime(0);
        setWaveformLevels(new Array(24).fill(0));
    };

    const formatVoiceTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        if (mins > 0) return `${mins}:${secs.toString().padStart(2, '0')}`;
        return `${secs}s`;
    };

    // ── File Upload ──
    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (userPlan === 'free') {
            alert('File uploads with Marko AI are reserved for Basic, Pro, and Enterprise users. Please upgrade your plan.');
            e.target.value = '';
            window.location.href = '/growth-plan';
            return;
        }

        const file = e.target.files?.[0];
        if (!file) return;

        // ── Auto-detect image/video uploads → route to scheduling media storage ──
        const imageVideoMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm', 'video/mpeg'];
        if (imageVideoMimeTypes.includes(file.type)) {
            if (file.size > MAX_MEDIA_SIZE) {
                alert(`Media file too large! Maximum is 200MB. Your file: ${(file.size / 1024 / 1024).toFixed(1)}MB`);
                e.target.value = '';
                return;
            }
            // Upload to Supabase storage as scheduling media
            setIsUploadingMedia(true);
            setAttachedFile(file); // Show visual indicator
            try {
                const formData = new FormData();
                formData.append('file', file);
                const res = await fetch('/api/scheduling/upload', { method: 'POST', body: formData });
                const data = await res.json();
                if (data.success) {
                    setSchedulingMedia(prev => [...prev, { url: data.url, type: data.mediaType, name: data.fileName }]);
                    setFileContent(`[MEDIA_ATTACHED] User uploaded ${data.mediaType}: ${data.fileName} (${(file.size / 1024).toFixed(1)}KB). URL: ${data.url}`);
                } else {
                    alert(data.error || 'Failed to upload media');
                    setAttachedFile(null);
                }
            } catch {
                alert('Failed to upload media. Please try again.');
                setAttachedFile(null);
            }
            setIsUploadingMedia(false);
            e.target.value = '';
            return;
        }

        // ── Regular file (CSV, PDF, etc.) — text extraction ──
        if (file.size > MAX_FILE_SIZE) {
            alert(`File too large! Maximum size is 5MB.\nYour file: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
            e.target.value = '';
            return;
        }
        setAttachedFile(file);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await fetch('/api/marko/upload', { method: 'POST', body: formData });
            const data = await res.json();
            if (data.success) setFileContent(data.extractedText);
            else { alert(data.error || 'Failed to process file'); setAttachedFile(null); }
        } catch { alert('Failed to upload file'); setAttachedFile(null); }
    };

    // ── Submit ──
    const handleSubmit = async () => {
        if (!input.trim() && !attachedFile) return;

        if (userPlan === 'free' && markoUses >= 10) {
            alert('Your free access to Marko AI has reached its limit (10 prompts). Upgrade to Basic, Pro or Enterprise plan to get unlimited access.');
            window.location.href = '/growth-plan';
            return;
        }

        if (userPlan === 'free') {
            const newUses = markoUses + 1;
            setMarkoUses(newUses);
            try { localStorage.setItem('vikdash_marko_free_uses', newUses.toString()); } catch { }
        }

        const queryText = input.trim() || 'Please analyze this file';
        const attachments: Message['attachments'] = [];
        if (attachedFile) attachments.push({ name: attachedFile.name, size: `${(attachedFile.size / 1024).toFixed(1)}KB`, type: attachedFile.name.split('.').pop() || 'file' });

        const userMsg: Message = { role: 'user', content: queryText, timestamp: new Date(), attachments: attachments.length > 0 ? attachments : undefined };
        const newMessages = [...messages, userMsg];
        setMessages(newMessages);
        setInput('');
        setIsTyping(true);
        if (inputRef.current) inputRef.current.style.height = 'auto';
        const currentFileContent = fileContent;
        setAttachedFile(null);
        setFileContent('');

        // ── Collect saved Insights profiles from localStorage ──
        // These are the user's own brands added in the Insights section
        const savedProfiles: Record<string, { username: string; data: any }[]> = {};
        const platforms = ['youtube', 'instagram', 'facebook', 'twitter', 'tiktok'];
        platforms.forEach(platform => {
            try {
                const raw = localStorage.getItem(`vikdash_accounts_${platform}`);
                if (raw) {
                    const accounts = JSON.parse(raw);
                    if (accounts.length > 0) {
                        savedProfiles[platform] = accounts.map((a: any) => ({
                            username: a.username,
                            data: a.data ? {
                                displayName: a.data.displayName || a.data.name || a.data.channelName,
                                followers: a.data.followers || a.data.subscribers,
                                following: a.data.following,
                                totalPosts: a.data.totalPosts || a.data.videos,
                                totalViews: a.data.totalViews || a.data.views,
                                engagementRate: a.data.engagementRate,
                                bio: a.data.bio,
                                avatar: a.data.avatar,
                                handle: a.data.handle,
                                grade: a.data.grade,
                                verified: a.data.verified,
                            } : null,
                        }));
                    }
                }
            } catch (e) {
                console.warn(`[Marko Frontend] Failed to read ${platform} from localStorage:`, e);
            }
        });

        // DEBUG: Log what we're sending
        const profileCount = Object.values(savedProfiles).reduce((sum, arr) => sum + arr.length, 0);
        console.log(`[Marko Frontend] Collected ${profileCount} profiles from Insights:`, JSON.stringify(savedProfiles, null, 2));

        try {
            const res = await fetch('/api/marko/query', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query: queryText,
                    history: messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
                    fileContent: currentFileContent,
                    context: { memory: `User: ${userId}` },
                    savedProfiles, // User's own brands from Insights section
                }),
            });
            const data = await res.json();
            const assistantMsg: Message = { role: 'assistant', content: data.answer || 'I encountered an issue.', timestamp: new Date(), source: data.source, webSearchUsed: data.webSearchUsed, hasDownloadableData: data.hasDownloadableData };

            // ── Check for scheduling action in Marko's response ──
            const scheduleMatch = (data.answer || '').match(/\[MARKO_SCHEDULE_ACTION\]\s*([\s\S]*?)\s*\[\/MARKO_SCHEDULE_ACTION\]/);
            if (scheduleMatch) {
                try {
                    const scheduleAction = JSON.parse(scheduleMatch[1].trim());
                    if (scheduleAction.action === 'schedule_post') {
                        // Execute the schedule via API
                        const schedRes = await fetch('/api/marko/schedule', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                text: scheduleAction.text,
                                mediaUrls: schedulingMedia.length > 0 ? schedulingMedia : undefined,
                                platforms: scheduleAction.platforms,
                                scheduledAt: scheduleAction.scheduledAt,
                                postNow: scheduleAction.postNow || false,
                                hashtags: scheduleAction.hashtags || [],
                            }),
                        });
                        const schedData = await schedRes.json();
                        if (schedData.success) {
                            // Clean the action block from the visible message
                            assistantMsg.content = assistantMsg.content.replace(/\[MARKO_SCHEDULE_ACTION\][\s\S]*?\[\/MARKO_SCHEDULE_ACTION\]/g, '').trim();
                            assistantMsg.content += `\n\n✅ **Post ${scheduleAction.postNow ? 'Published' : 'Scheduled'} Successfully!**\n${schedData.message}\n\n🔗 [View in Scheduler](/schedule)`;
                            setScheduleSuccess(schedData.message);
                            setSchedulingMedia([]);
                            setTimeout(() => setScheduleSuccess(null), 8000);
                        } else {
                            assistantMsg.content = assistantMsg.content.replace(/\[MARKO_SCHEDULE_ACTION\][\s\S]*?\[\/MARKO_SCHEDULE_ACTION\]/g, '').trim();
                            assistantMsg.content += `\n\n⚠️ **Scheduling Failed:** ${schedData.message || schedData.error}`;
                        }
                    }
                } catch (parseErr) {
                    console.error('[Marko Schedule Parse]', parseErr);
                    assistantMsg.content = assistantMsg.content.replace(/\[MARKO_SCHEDULE_ACTION\][\s\S]*?\[\/MARKO_SCHEDULE_ACTION\]/g, '').trim();
                }
            }

            const updatedMessages = [...newMessages, assistantMsg];
            setMessages(updatedMessages);

            const sessionTitle = newMessages.length <= 1 ? queryText.slice(0, 50) : (sessions.find(s => s.id === activeSessionId)?.title || queryText.slice(0, 50));
            if (activeSessionId) {
                setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, messages: updatedMessages, title: sessionTitle } : s));
            } else {
                const newId = `session_${Date.now()}`;
                setActiveSessionId(newId);
                setSessions(prev => [...prev, { id: newId, title: sessionTitle, messages: updatedMessages, createdAt: new Date() }]);
            }
            try { await fetch('/api/marko/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId, sessionId: activeSessionId || `session_${Date.now()}`, messages: updatedMessages.slice(-2) }) }); } catch { }
        } catch {
            setMessages(prev => [...prev, { role: 'assistant', content: '⚠️ **Connection Error**\n\nFailed to reach the analysis engine.', timestamp: new Date() }]);
        }
        setIsTyping(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } };
    const startNewChat = () => { setMessages([]); setActiveSessionId(''); setAttachedFile(null); setFileContent(''); };
    const loadSession = (s: ChatSession) => { setMessages(s.messages); setActiveSessionId(s.id); setShowSessions(false); };

    // ── Format content with full markdown ──
    const formatContent = (text: string) => {
        return text.split('\n').map((line, i) => {
            // Headers
            if (line.startsWith('### ')) return <div key={i} style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '14px', marginBottom: '6px' }} dangerouslySetInnerHTML={{ __html: applyInline(line.slice(4)) }} />;
            if (line.startsWith('## ')) return <div key={i} style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '16px', marginBottom: '8px' }} dangerouslySetInnerHTML={{ __html: applyInline(line.slice(3)) }} />;
            if (line.startsWith('# ')) return <div key={i} style={{ fontSize: '19px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '18px', marginBottom: '8px' }} dangerouslySetInnerHTML={{ __html: applyInline(line.slice(2)) }} />;
            // Divider
            if (/^-{3,}$/.test(line.trim())) return <hr key={i} style={{ border: 'none', borderTop: '1px solid var(--border-default)', margin: '12px 0' }} />;
            // Table rows
            if (line.startsWith('|') && line.endsWith('|')) {
                const cells = line.split('|').filter(c => c.trim());
                if (cells.every(c => /^[\s-:]+$/.test(c))) return null;
                return (<div key={i} style={{ display: 'grid', gridTemplateColumns: `repeat(${cells.length}, 1fr)`, gap: '1px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '2px', fontSize: '12px' }}>{cells.map((cell, j) => (<div key={j} style={{ padding: '6px 10px', background: 'var(--bg-elevated)' }} dangerouslySetInnerHTML={{ __html: applyInline(cell.trim()) }} />))}</div>);
            }
            // Bullet points (* or -)
            const bulletMatch = line.match(/^(\s*)[*\-]\s+(.+)/);
            if (bulletMatch) {
                const indent = Math.floor((bulletMatch[1]?.length || 0) / 2);
                return <div key={i} style={{ paddingLeft: `${16 + indent * 16}px`, position: 'relative', marginBottom: '3px', lineHeight: '1.7' }}><span style={{ position: 'absolute', left: `${indent * 16}px`, color: '#FF6B35' }}>•</span><span dangerouslySetInnerHTML={{ __html: applyInline(bulletMatch[2]) }} /></div>;
            }
            // Numbered list
            const numMatch = line.match(/^(\d+)\.\s+(.+)/);
            if (numMatch) return <div key={i} style={{ paddingLeft: '16px', position: 'relative', marginBottom: '3px', lineHeight: '1.7' }}><span style={{ position: 'absolute', left: '0', color: '#FF6B35', fontWeight: 700 }}>{numMatch[1]}.</span><span dangerouslySetInnerHTML={{ __html: applyInline(numMatch[2]) }} /></div>;
            // Empty line
            if (line.trim() === '') return <br key={i} />;
            // Normal text
            return <div key={i} dangerouslySetInnerHTML={{ __html: applyInline(line) }} style={{ marginBottom: '2px', lineHeight: '1.7' }} />;
        });
    };

    const applyInline = (text: string) => {
        let r = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        r = r.replace(/\*(.+?)\*/g, '<em>$1</em>');
        r = r.replace(/`(.+?)`/g, '<code style="background:rgba(255,0,0,0.1);padding:1px 5px;border-radius:4px;font-size:12px">$1</code>');
        return r;
    };

    const sendQuickPrompt = (text: string) => {
        if (userPlan === 'free' && markoUses >= 10) {
            alert('Your free access to Marko AI has reached its limit (10 prompts). Upgrade to Basic, Pro or Enterprise plan to get unlimited access.');
            window.location.href = '/growth-plan';
            return;
        }

        if (userPlan === 'free') {
            const newUses = markoUses + 1;
            setMarkoUses(newUses);
            try { localStorage.setItem('vikdash_marko_free_uses', newUses.toString()); } catch { }
        }

        const userMsg: Message = { role: 'user', content: text, timestamp: new Date() };
        setMessages([userMsg]);
        setIsTyping(true);
        const newId = `session_${Date.now()}`;
        setActiveSessionId(newId);

        // Collect saved Insights profiles from localStorage (same as handleSubmit)
        const savedProfiles: Record<string, { username: string; data: any }[]> = {};
        const platforms = ['youtube', 'instagram', 'facebook', 'twitter', 'tiktok'];
        platforms.forEach(platform => {
            try {
                const raw = localStorage.getItem(`vikdash_accounts_${platform}`);
                if (raw) {
                    const accounts = JSON.parse(raw);
                    if (accounts.length > 0) {
                        savedProfiles[platform] = accounts.map((a: any) => ({
                            username: a.username,
                            data: a.data ? {
                                displayName: a.data.displayName || a.data.name || a.data.channelName,
                                followers: a.data.followers || a.data.subscribers,
                                following: a.data.following,
                                totalPosts: a.data.totalPosts || a.data.videos,
                                totalViews: a.data.totalViews || a.data.views,
                                engagementRate: a.data.engagementRate,
                                bio: a.data.bio,
                                avatar: a.data.avatar,
                                handle: a.data.handle,
                                grade: a.data.grade,
                                verified: a.data.verified,
                            } : null,
                        }));
                    }
                }
            } catch { }
        });

        console.log(`[Marko QuickPrompt] Sending with ${Object.values(savedProfiles).reduce((s, a) => s + a.length, 0)} profiles`);

        fetch('/api/marko/query', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: text, history: [], context: { memory: `User: ${userId}` }, savedProfiles }) })
            .then(r => r.json())
            .then(data => {
                const am: Message = { role: 'assistant', content: data.answer || 'Please try again.', timestamp: new Date(), source: data.source, hasDownloadableData: data.hasDownloadableData };
                setMessages([userMsg, am]);
                setSessions(prev => [...prev, { id: newId, title: text.slice(0, 50), messages: [userMsg, am], createdAt: new Date() }]);
                setIsTyping(false);
            })
            .catch(() => { setMessages(prev => [...prev, { role: 'assistant', content: '⚠️ Connection error.', timestamp: new Date() }]); setIsTyping(false); });
    };

    // ── Automated scheduling promo for non-logged-in users ──
    const showSchedulingPromo = () => {
        const promoUserMsg: Message = { role: 'user', content: 'Schedule a social media post', timestamp: new Date() };
        const promoAssistantMsg: Message = {
            role: 'assistant',
            content: `## 📅 Schedule Your Social Media Post in Seconds!

Here's how easy it is to automate your social media with VikDash:

---

### Step 1 — Choose Your Platform
Tell Marko where you'd like to post:
- 📸 **Instagram** — Feed posts, Reels & Stories
- ▶️ **YouTube** — Shorts & long-form videos
- 🎵 **TikTok** — Video content
- 📘 **Facebook** — Page posts & videos
- 🐦 **Twitter/X** — Tweets & threads
- 💼 **LinkedIn** — Professional updates

### Step 2 — Provide Your Content
Just type or paste your caption, hashtags, and upload any images or videos. Or let Marko **generate the perfect content** for you using AI!

### Step 3 — Pick a Time & Publish
Choose when to post — now, later today, or schedule days in advance. Marko handles the rest automatically.

---

### 🚀 What Makes This Powerful?
- **One Click Scheduling** — Just tell Marko what to post and on which platform. Done.
- **AI-Generated Content** — Don't know what to write? Marko creates captions, hashtags, and even suggests the best posting times.
- **Multi-Platform Publishing** — Post to Instagram, YouTube, TikTok, Facebook, Twitter, and LinkedIn all at once.
- **Smart Automation** — Set it and forget it. Your content goes live exactly when you want.

---

### ✨ Ready to Automate Your Social Media?

**Sign up for free** and start scheduling posts in seconds. Just open Marko AI, tell it what to post, and watch the magic happen.

👉 **[Log in to start scheduling →](/login)**

Schedule any post in one click. Automate your entire social media in just one click — Marko does everything for you.`,
            timestamp: new Date(),
            source: 'system'
        };
        const newId = `session_${Date.now()}`;
        setActiveSessionId(newId);
        setMessages([promoUserMsg, promoAssistantMsg]);
        setSessions(prev => [...prev, { id: newId, title: 'Schedule a social media post', messages: [promoUserMsg, promoAssistantMsg], createdAt: new Date() }]);
    };

    const quickPrompts = [
        { icon: <CalendarClock size={20} color="#FF9100" />, text: 'Schedule a social media post' },
        { icon: <BarChart3 size={20} color="#FF6B35" />, text: 'Analyze my marketing performance this month' },
        { icon: <TrendingUp size={20} color="#FFD600" />, text: 'How to improve my ROAS on Meta Ads?' },
        { icon: <Target size={20} color="#FF4081" />, text: 'Create a social media content strategy' },
        { icon: <Globe size={20} color="#4facfe" />, text: 'Compare Google Ads vs Meta Ads performance' },
        { icon: <Brain size={20} color="#BB86FC" />, text: 'What are the best AI marketing tools in 2026?' },
    ];

    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-main)' }}>
            <Sidebar />
            <main style={{ flex: 1, display: 'flex', flexDirection: 'column', marginLeft: 'var(--sidebar-width)', transition: 'margin-left var(--transition-normal)' }}>
                <TopBar />
                <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
                    {/* ── ChatGPT-Style Sidebar ── */}
                    <div style={{ width: showSessions ? '280px' : '0px', background: 'var(--bg-card)', borderRight: showSessions ? '1px solid var(--border-default)' : 'none', overflow: 'hidden', transition: 'width 0.3s ease', flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
                        {/* Sidebar Header */}
                        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-default)' }}>
                            <button onClick={startNewChat} style={{ width: '100%', padding: '10px', borderRadius: '10px', background: 'linear-gradient(135deg, #FF0000, #FF6B35)', color: 'white', border: 'none', fontWeight: 700, fontSize: '13px', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                                New Chat
                            </button>
                        </div>

                        {/* Sidebar Navigation */}
                        <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            {[
                                { key: 'chats', icon: <MessageSquare size={16} />, label: 'Chats' },
                                { key: 'search', icon: <Search size={16} />, label: 'Search Chats' },
                                { key: 'images', icon: <Image size={16} />, label: 'Images' },
                                { key: 'apps', icon: <AppWindow size={16} />, label: 'Apps' },
                                { key: 'projects', icon: <FolderOpen size={16} />, label: 'Projects' },
                            ].map(item => (
                                <button key={item.key} onClick={() => setSidebarTab(item.key as any)}
                                    style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', borderRadius: '8px', border: 'none', background: sidebarTab === item.key ? 'rgba(255,0,0,0.1)' : 'transparent', color: sidebarTab === item.key ? '#FF6B35' : 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px', fontWeight: sidebarTab === item.key ? 700 : 500, fontFamily: 'inherit', width: '100%', textAlign: 'left', transition: 'all 0.15s' }}>
                                    <span style={{ display: 'flex', alignItems: 'center' }}>{item.icon}</span>
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <div style={{ borderTop: '1px solid var(--border-default)', margin: '4px 12px' }} />

                        {/* Sidebar Content */}
                        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>

                            {/* === CHATS TAB === */}
                            {sidebarTab === 'chats' && (
                                <div>
                                    <div style={{ padding: '4px 16px 8px', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Recent</div>
                                    {sessions.length === 0 && <div style={{ padding: '20px 16px', fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>No chats yet. Start a conversation!</div>}
                                    {sessions.slice().reverse().map(s => (
                                        <div key={s.id} onClick={() => loadSession(s)} style={{ padding: '10px 16px', cursor: 'pointer', background: s.id === activeSessionId ? 'rgba(255,0,0,0.06)' : 'transparent', borderLeft: s.id === activeSessionId ? '3px solid #FF0000' : '3px solid transparent', transition: 'all 0.15s' }}>
                                            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>{s.messages.length} msgs</div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* === SEARCH TAB === */}
                            {sidebarTab === 'search' && (
                                <div style={{ padding: '8px 12px' }}>
                                    <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search conversations..."
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
                                    <div style={{ marginTop: '12px' }}>
                                        {sessions.filter(s => s.title.toLowerCase().includes(searchQuery.toLowerCase()) || s.messages.some(m => m.content.toLowerCase().includes(searchQuery.toLowerCase()))).map(s => (
                                            <div key={s.id} onClick={() => { loadSession(s); setSidebarTab('chats'); }} style={{ padding: '10px 12px', cursor: 'pointer', borderRadius: '8px', marginBottom: '4px', background: 'var(--bg-elevated)', transition: 'all 0.15s' }}
                                                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,0,0,0.06)'}
                                                onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-elevated)'}>
                                                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</div>
                                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{s.messages.length} messages</div>
                                            </div>
                                        ))}
                                        {searchQuery && sessions.filter(s => s.title.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                                            <div style={{ padding: '20px', fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>No results found</div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* === IMAGES TAB === */}
                            {sidebarTab === 'images' && (
                                <div style={{ padding: '12px' }}>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
                                        <span style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}><Image size={32} color="var(--text-muted)" /></span>
                                        Images from your chats and reports will appear here
                                    </div>
                                    {sessions.flatMap(s => s.messages.filter(m => m.attachments?.some(a => ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(a.type)))).length === 0 && (
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', paddingTop: '8px' }}>No images uploaded yet</div>
                                    )}
                                </div>
                            )}

                            {/* === APPS TAB (Social Platforms) === */}
                            {sidebarTab === 'apps' && (
                                <div style={{ padding: '8px 12px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px', padding: '0 4px' }}>Social Media Platforms</div>
                                    {[
                                        {
                                            id: 'youtube', name: 'YouTube', color: '#FF0000', desc: 'Channel analytics & growth',
                                            svgIcon: <svg viewBox="0 0 24 24" width="20" height="20" fill="#FF0000"><path d="M23.5 6.19a3.02 3.02 0 00-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.55A3.02 3.02 0 00.5 6.19 31.56 31.56 0 000 12a31.56 31.56 0 00.5 5.81 3.02 3.02 0 002.12 2.14c1.84.55 9.38.55 9.38.55s7.54 0 9.38-.55a3.02 3.02 0 002.12-2.14A31.56 31.56 0 0024 12a31.56 31.56 0 00-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z" /></svg>
                                        },
                                        {
                                            id: 'instagram', name: 'Instagram', color: '#E4405F', desc: 'Profile insights & engagement',
                                            svgIcon: <svg viewBox="0 0 24 24" width="20" height="20" fill="#E4405F"><path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.7.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.63-6.78-6.98-6.98C15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 100 12.32 6.16 6.16 0 000-12.32zM12 16a4 4 0 110-8 4 4 0 010 8zm6.41-11.85a1.44 1.44 0 100 2.88 1.44 1.44 0 000-2.88z" /></svg>
                                        },
                                        {
                                            id: 'facebook', name: 'Facebook', color: '#1877F2', desc: 'Page performance & reach',
                                            svgIcon: <svg viewBox="0 0 24 24" width="20" height="20" fill="#1877F2"><path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.89v2.26h3.33l-.53 3.49h-2.8v8.44C19.61 23.08 24 18.09 24 12.07z" /></svg>
                                        },
                                        {
                                            id: 'twitter', name: 'Twitter/X', color: '#000000', desc: 'Tweet analytics & followers',
                                            svgIcon: <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                                        },
                                        {
                                            id: 'tiktok', name: 'TikTok', color: '#00F2EA', desc: 'Video performance & trends',
                                            svgIcon: <svg viewBox="0 0 24 24" width="20" height="20"><path fill="#00F2EA" d="M9.37 23.5a7.12 7.12 0 01-7.12-7.12 7.12 7.12 0 017.12-7.13v3.57a3.56 3.56 0 100 7.12 3.56 3.56 0 003.56-3.56V.5h3.56a7.12 7.12 0 006.01 6.44v3.56a10.64 10.64 0 01-6-1.87v7.75a7.12 7.12 0 01-7.13 7.12z" /></svg>
                                        },
                                        {
                                            id: 'google_ads', name: 'Google Ads', color: '#4285F4', desc: 'Ad campaigns & ROAS',
                                            svgIcon: <svg viewBox="0 0 24 24" width="20" height="20"><path fill="#FBBC04" d="M3.27 15.28l5.99-10.37 3.46 2-5.99 10.37z" /><path fill="#4285F4" d="M20.73 15.28l-5.99-10.37-3.46 2 5.99 10.37z" /><circle fill="#34A853" cx="6.73" cy="17.28" r="3.46" /></svg>
                                        },
                                    ].map(platform => (
                                        <button key={platform.id} onClick={() => {
                                            setAppMode(platform.id);
                                            setSidebarTab('chats');
                                            startNewChat();
                                            setTimeout(() => {
                                                setInput(`Show me my ${platform.name} analytics and performance report for the last 30 days`);
                                            }, 100);
                                        }}
                                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-default)', background: appMode === platform.id ? 'rgba(255,0,0,0.06)' : 'var(--bg-elevated)', cursor: 'pointer', width: '100%', textAlign: 'left', fontFamily: 'inherit', marginBottom: '6px', transition: 'all 0.15s' }}
                                            onMouseEnter={e => e.currentTarget.style.borderColor = platform.color}
                                            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-default)'}>
                                            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: `${platform.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{platform.svgIcon}</div>
                                            <div>
                                                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{platform.name}</div>
                                                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{platform.desc}</div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* === PROJECTS TAB === */}
                            {sidebarTab === 'projects' && (
                                <div style={{ padding: '8px 12px' }}>
                                    <button onClick={() => setShowNewProject(true)}
                                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '10px', border: '1px dashed rgba(255,107,53,0.3)', background: 'transparent', cursor: 'pointer', width: '100%', textAlign: 'left', fontFamily: 'inherit', color: '#FF6B35', fontSize: '13px', fontWeight: 600, marginBottom: '12px', transition: 'all 0.15s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,107,53,0.05)'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                                        New Project
                                    </button>

                                    {showNewProject && (
                                        <div style={{ padding: '14px', background: 'var(--bg-elevated)', borderRadius: '12px', marginBottom: '12px', border: '1px solid var(--border-default)' }}>
                                            <input type="text" value={newProjectName} onChange={e => setNewProjectName(e.target.value)} placeholder="Project name (e.g., Q1 Campaign)"
                                                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'inherit', outline: 'none', marginBottom: '8px', boxSizing: 'border-box' }} />
                                            <input type="text" value={newProjectDesc} onChange={e => setNewProjectDesc(e.target.value)} placeholder="Description (optional)"
                                                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'inherit', outline: 'none', marginBottom: '10px', boxSizing: 'border-box' }} />
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button onClick={() => {
                                                    if (newProjectName.trim()) {
                                                        const newProject = { id: `proj_${Date.now()}`, name: newProjectName.trim(), description: newProjectDesc.trim(), chatIds: [], createdAt: new Date() };
                                                        setProjects(prev => [...prev, newProject]);
                                                        localStorage.setItem(`marko_projects_${userId}`, JSON.stringify([...projects, newProject]));
                                                        setNewProjectName(''); setNewProjectDesc(''); setShowNewProject(false);
                                                    }
                                                }}
                                                    style={{ flex: 1, padding: '8px', borderRadius: '8px', background: 'linear-gradient(135deg, #FF0000, #FF6B35)', color: 'white', border: 'none', fontWeight: 700, fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>Create</button>
                                                <button onClick={() => { setShowNewProject(false); setNewProjectName(''); setNewProjectDesc(''); }}
                                                    style={{ padding: '8px 16px', borderRadius: '8px', background: 'var(--bg-card)', color: 'var(--text-muted)', border: '1px solid var(--border-default)', fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                                            </div>
                                        </div>
                                    )}

                                    {projects.length === 0 && !showNewProject && (
                                        <div style={{ padding: '20px', fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>
                                            <span style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}><FolderOpen size={28} color="var(--text-muted)" /></span>
                                            Create projects to organize your campaigns, budgets, and data
                                        </div>
                                    )}

                                    {projects.map(proj => (
                                        <div key={proj.id} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', marginBottom: '6px', cursor: 'pointer' }}
                                            onClick={() => { setSidebarTab('chats'); }}>
                                            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>{proj.name}</div>
                                            {proj.description && <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{proj.description}</div>}
                                            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>{proj.chatIds.length} chats</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ── Main Chat ── */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', maxWidth: '100%' }}>
                        {/* Header — Clean minimal */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 24px', borderBottom: '1px solid var(--border-default)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <button onClick={() => setShowSessions(!showSessions)} style={{ padding: '8px', borderRadius: '8px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', cursor: 'pointer' }}>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12h18M3 6h18M3 18h18" /></svg>
                                </button>
                            </div>
                            <button onClick={startNewChat} style={{ padding: '8px 16px', borderRadius: '10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'inherit' }}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                                New Chat
                            </button>
                        </div>

                        {/* Messages */}
                        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {messages.length === 0 && (
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '40px 20px' }}>
                                    <div style={{ marginBottom: '20px' }}>
                                        <img src="/icons/marko-logo.png" alt="Marko AI Logo" style={{ width: '80px', height: '80px', objectFit: 'contain' }} />
                                    </div>
                                    <h2 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>What can I help you analyze?</h2>
                                    <p style={{ fontSize: '15px', color: 'var(--text-muted)', maxWidth: '500px', lineHeight: '1.6', marginBottom: '32px' }}>
                                        I&apos;m your marketing AI agent. Ask about campaigns, competitors, trends, or growth strategies. Social media automation.
                                    </p>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginBottom: '24px' }}>
                                        {[
                                            { icon: <Mic size={13} />, label: 'Voice Input' },
                                            { icon: <FileUp size={13} />, label: 'File Upload' },
                                            { icon: <Globe size={13} />, label: 'Web Search' },
                                            { icon: <Brain size={13} />, label: 'Memory' },
                                            { icon: <BarChart3 size={13} />, label: 'Analytics' },
                                            { icon: <TrendingUp size={13} />, label: 'Forecasting' },
                                        ].map((cap, i) => (
                                            <span key={i} style={{ padding: '6px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '99px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>{cap.icon} {cap.label}</span>
                                        ))}
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', maxWidth: '560px', width: '100%' }}>
                                        {quickPrompts.map((p, i) => (
                                            <button key={i} onClick={() => {
                                                if (p.text === 'Schedule a social media post' && !session) {
                                                    showSchedulingPromo();
                                                } else {
                                                    sendQuickPrompt(p.text);
                                                }
                                            }}
                                                style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 16px', background: p.text.includes('Schedule') ? 'linear-gradient(135deg, rgba(255,145,0,0.08), rgba(255,65,53,0.08))' : 'var(--bg-card)', border: `1px solid ${p.text.includes('Schedule') ? 'rgba(255,145,0,0.3)' : 'var(--border-default)'}`, borderRadius: '12px', cursor: 'pointer', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '13px', fontFamily: 'inherit', transition: 'all 0.2s' }}
                                                onMouseEnter={e => { e.currentTarget.style.borderColor = p.text.includes('Schedule') ? 'rgba(255,145,0,0.6)' : 'rgba(255,0,0,0.3)'; e.currentTarget.style.background = p.text.includes('Schedule') ? 'rgba(255,145,0,0.1)' : 'rgba(255,0,0,0.04)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                                                onMouseLeave={e => { e.currentTarget.style.borderColor = p.text.includes('Schedule') ? 'rgba(255,145,0,0.3)' : 'var(--border-default)'; e.currentTarget.style.background = p.text.includes('Schedule') ? 'linear-gradient(135deg, rgba(255,145,0,0.08), rgba(255,65,53,0.08))' : 'var(--bg-card)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                                            >
                                                <span style={{ display: 'flex', alignItems: 'center' }}>{p.icon}</span>
                                                <span>{p.text}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {messages.map((msg, idx) => (
                                <div key={idx} style={{ display: 'flex', gap: '12px', maxWidth: '800px', width: '100%', margin: '0 auto', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }}>
                                    {msg.role === 'assistant' && (
                                        <div style={{ width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '2px' }}>
                                            <img src="/icons/marko-logo.png" alt="Marko" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                        </div>
                                    )}
                                    <div style={{ maxWidth: '85%', padding: '14px 18px', background: msg.role === 'user' ? 'rgba(255,0,0,0.08)' : 'var(--bg-card)', border: `1px solid ${msg.role === 'user' ? 'rgba(255,0,0,0.15)' : 'var(--border-default)'}`, borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                            {msg.role === 'user' ? (
                                                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>You</span>
                                            ) : (
                                                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>Marko AI</span>
                                            )}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                {msg.source === 'llm' && <span style={{ fontSize: '9px', padding: '1px 6px', background: 'rgba(255,0,0,0.12)', color: '#FF6B35', borderRadius: '99px', fontWeight: 600 }}>⚡ Marko</span>}
                                                <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                        </div>
                                        {msg.attachments && (
                                            <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' }}>
                                                {msg.attachments.map((a, ai) => (
                                                    <span key={ai} style={{ padding: '4px 10px', background: 'rgba(255,107,53,0.1)', border: '1px solid rgba(255,107,53,0.2)', borderRadius: '8px', fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}><FileText size={12} /> {a.name} ({a.size})</span>
                                                ))}
                                            </div>
                                        )}
                                        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.7', wordBreak: 'break-word' }}>
                                            {msg.role === 'assistant' ? formatContent(msg.content) : msg.content}
                                        </div>
                                        {/* Download buttons — ONLY when user asked for report/data/metrics/analytics AND NOT FREE PLAN */}
                                        {msg.role === 'assistant' && msg.hasDownloadableData && userPlan !== 'free' && (
                                            <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
                                                {/* CSV Download — Two-step: POST generates file → window.open downloads with proper filename */}
                                                <button onClick={async (e) => {
                                                    const btn = e.currentTarget as HTMLButtonElement;
                                                    btn.textContent = '⏳ Generating CSV...';
                                                    btn.disabled = true;
                                                    try {
                                                        const res = await fetch('/api/marko/export', {
                                                            method: 'POST',
                                                            headers: { 'Content-Type': 'application/json' },
                                                            body: JSON.stringify({ content: msg.content, format: 'csv', title: 'Marko_Analytics_Report' }),
                                                        });
                                                        if (!res.ok) throw new Error('Export failed');
                                                        const json = await res.json();
                                                        if (json.downloadUrl) {
                                                            // Navigate to the download URL — server serves file with Content-Disposition header
                                                            window.open(json.downloadUrl, '_blank');
                                                            btn.innerHTML = '✅ CSV Downloaded!';
                                                        } else {
                                                            throw new Error('No download URL');
                                                        }
                                                    } catch {
                                                        btn.innerHTML = '❌ Failed — Try Again';
                                                    }
                                                    btn.disabled = false;
                                                    setTimeout(() => { btn.innerHTML = '📊 Download CSV'; }, 3000);
                                                }}
                                                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 18px', background: 'linear-gradient(135deg, #FF0000, #FF6B35)', border: 'none', borderRadius: '10px', color: 'white', fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s', boxShadow: '0 2px 10px rgba(255,0,0,0.2)' }}
                                                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(255,0,0,0.3)'; }}
                                                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 10px rgba(255,0,0,0.2)'; }}
                                                >
                                                    📊 Download CSV
                                                </button>
                                                {/* PPT Download — Two-step: POST generates .pptx → window.open downloads */}
                                                <button onClick={async (e) => {
                                                    const btn = e.currentTarget as HTMLButtonElement;
                                                    btn.textContent = '⏳ Generating PPT...';
                                                    btn.disabled = true;
                                                    try {
                                                        const res = await fetch('/api/marko/export', {
                                                            method: 'POST',
                                                            headers: { 'Content-Type': 'application/json' },
                                                            body: JSON.stringify({ content: msg.content, format: 'pptx', title: 'Marko_Analytics_Presentation' }),
                                                        });
                                                        if (!res.ok) throw new Error('Export failed');
                                                        const json = await res.json();
                                                        if (json.downloadUrl) {
                                                            window.open(json.downloadUrl, '_blank');
                                                            btn.innerHTML = '✅ PPT Downloaded!';
                                                        } else {
                                                            throw new Error('No download URL');
                                                        }
                                                    } catch {
                                                        btn.innerHTML = '❌ Failed — Try Again';
                                                    }
                                                    btn.disabled = false;
                                                    setTimeout(() => { btn.innerHTML = '🎯 Download PPT'; }, 3000);
                                                }}
                                                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 18px', background: 'linear-gradient(135deg, #1a1a2e, #2d2d44)', border: '1px solid rgba(255,107,53,0.3)', borderRadius: '10px', color: '#FF6B35', fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s' }}
                                                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.borderColor = 'rgba(255,107,53,0.6)'; }}
                                                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'rgba(255,107,53,0.3)'; }}
                                                >
                                                    🎯 Download PPT
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {isTyping && (
                                <div style={{ display: 'flex', gap: '12px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
                                    <div style={{ width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <img src="/icons/marko-logo.png" alt="Marko" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                    </div>
                                    <div style={{ padding: '14px 18px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '18px 18px 18px 4px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Marko is thinking</span>
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                                {[0, 1, 2].map(i => (<div key={i} style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#FF0000', animation: `typingBounce 1.4s ease-in-out infinite`, animationDelay: `${i * 0.15}s` }} />))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* ── Scheduling Media Preview ── */}
                        {schedulingMedia.length > 0 && (
                            <div style={{ padding: '8px 24px', borderTop: '1px solid rgba(255,145,0,0.2)', background: 'rgba(255,145,0,0.03)' }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: '#FF9100', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>📎 Scheduling Media ({schedulingMedia.length})</div>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {schedulingMedia.map((m, i) => (
                                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: 'var(--bg-elevated)', border: '1px solid rgba(255,145,0,0.2)', borderRadius: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                            <span>{m.type === 'video' ? '🎬' : '🖼️'}</span>
                                            <span style={{ maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</span>
                                            <button onClick={() => setSchedulingMedia(prev => prev.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', color: '#FF5252', cursor: 'pointer', fontSize: '16px', padding: 0, lineHeight: 1 }}>×</button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* ── Schedule Success Toast ── */}
                        {scheduleSuccess && (
                            <div style={{ padding: '12px 24px', background: 'linear-gradient(135deg, rgba(0,230,118,0.08), rgba(0,200,83,0.04))', borderTop: '1px solid rgba(0,230,118,0.3)', display: 'flex', alignItems: 'center', gap: '10px', animation: 'fadeIn 0.3s ease' }}>
                                <span style={{ fontSize: '20px' }}>✅</span>
                                <span style={{ fontSize: '13px', color: '#00E676', fontWeight: 600 }}>{scheduleSuccess}</span>
                                <a href="/schedule" style={{ marginLeft: 'auto', fontSize: '12px', color: '#FF6B35', fontWeight: 700, textDecoration: 'none' }}>View in Scheduler →</a>
                            </div>
                        )}

                        {/* ── Attachment Preview ── */}
                        {attachedFile && (
                            <div style={{ padding: '8px 24px', borderTop: '1px solid var(--border-default)', background: 'rgba(255,107,53,0.03)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', background: 'var(--bg-elevated)', border: '1px solid rgba(255,107,53,0.2)', borderRadius: '8px', fontSize: '13px', color: 'var(--text-secondary)', width: 'fit-content' }}>
                                    <FileText size={14} /> {attachedFile.name} ({(attachedFile.size / 1024).toFixed(1)}KB)
                                    <button onClick={() => { setAttachedFile(null); setFileContent(''); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '18px', padding: 0, lineHeight: 1 }}>×</button>
                                </div>
                            </div>
                        )}

                        {/* ══════════════════════════════════ */}
                        {/* INPUT AREA — with Grok Voice UI   */}
                        {/* ══════════════════════════════════ */}
                        <div style={{ padding: '0 24px 32px', background: 'transparent' }}>
                            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '24px', padding: '10px 14px', boxShadow: '0 8px 32px rgba(0,0,0,0.15)', transition: 'all 0.2s' }}>

                                    {/* Voice Recording Bar (Grok-style) */}
                                    {isListening && (
                                        <div className="marko-voice-bar">
                                            <div className="marko-voice-timer">{formatVoiceTime(voiceTime)}</div>
                                            <div className="marko-voice-waveform">
                                                {waveformLevels.map((level, i) => (
                                                    <div key={i} className="marko-wave-bar" style={{ height: `${Math.max(4, level * 28)}px` }} />
                                                ))}
                                            </div>
                                            <button className="marko-voice-cancel" onClick={cancelVoice} title="Cancel">
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12" /></svg>
                                            </button>
                                            <button className="marko-voice-confirm" onClick={confirmVoice} title="Confirm">
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5" /></svg>
                                            </button>
                                        </div>
                                    )}

                                    {/* Voice text preview */}
                                    {isListening && voiceText && (
                                        <div style={{ padding: '8px 14px', marginBottom: '8px', background: 'var(--bg-elevated)', borderRadius: '10px', fontSize: '13px', color: 'var(--text-primary)', fontStyle: 'italic', border: '1px solid rgba(255,0,0,0.15)' }}>
                                            &quot;{voiceText}&quot;
                                        </div>
                                    )}

                                    {/* Regular input (hidden during voice) */}
                                    {!isListening && (
                                        <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', marginBottom: '8px' }}>
                                            <textarea ref={inputRef} value={input} onChange={handleInputChange} onKeyDown={handleKeyDown} placeholder="Ask Marko anything..." rows={1}
                                                style={{ flex: 1, padding: '12px 12px 12px 8px', background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '15px', fontFamily: 'inherit', outline: 'none', resize: 'none', minHeight: '44px', maxHeight: '200px' }}
                                            />
                                            <button onClick={handleSubmit} disabled={!input.trim() && !attachedFile}
                                                style={{ width: '40px', height: '40px', borderRadius: '50%', background: (input.trim() || attachedFile) ? 'linear-gradient(135deg, #FF0000, #FF6B35)' : 'var(--bg-elevated)', border: 'none', color: (input.trim() || attachedFile) ? 'white' : 'var(--text-muted)', cursor: (input.trim() || attachedFile) ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s', boxShadow: (input.trim() || attachedFile) ? '0 4px 12px rgba(255,0,0,0.3)' : 'none', marginBottom: '4px' }}
                                            >
                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginLeft: '-2px', marginTop: '2px' }}><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                                            </button>
                                        </div>
                                    )}

                                    {/* Toolbar */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingLeft: '4px', paddingBottom: '2px' }}>
                                        <div style={{ display: 'flex', gap: '4px' }}>
                                            <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls,.pdf,.txt,.json,.md,.log,image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/webm" onChange={handleFileSelect} hidden />
                                            <button onClick={() => fileInputRef.current?.click()} className="marko-toolbar-btn">
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>
                                                Upload File
                                            </button>
                                            <input ref={mediaInputRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/webm" onChange={async (e) => {
                                                const file = e.target.files?.[0];
                                                if (!file) return;
                                                if (file.size > MAX_MEDIA_SIZE) {
                                                    alert(`Media file too large! Maximum is 200MB. Your file: ${(file.size / 1024 / 1024).toFixed(1)}MB`);
                                                    e.target.value = '';
                                                    return;
                                                }
                                                setIsUploadingMedia(true);
                                                try {
                                                    const formData = new FormData();
                                                    formData.append('file', file);
                                                    const res = await fetch('/api/scheduling/upload', { method: 'POST', body: formData });
                                                    const data = await res.json();
                                                    if (data.success) {
                                                        setSchedulingMedia(prev => [...prev, { url: data.url, type: data.mediaType, name: data.fileName }]);
                                                    } else {
                                                        alert(data.error || 'Failed to upload media');
                                                    }
                                                } catch {
                                                    alert('Failed to upload media. Please try again.');
                                                }
                                                setIsUploadingMedia(false);
                                                e.target.value = '';
                                            }} hidden />
                                            <button onClick={() => mediaInputRef.current?.click()} className="marko-toolbar-btn" disabled={isUploadingMedia} style={isUploadingMedia ? { opacity: 0.5 } : {}}>
                                                {isUploadingMedia ? (
                                                    <><span style={{ width: '14px', height: '14px', border: '2px solid rgba(255,145,0,0.3)', borderTop: '2px solid #FF9100', borderRadius: '50%', display: 'inline-block', animation: 'spin 1s linear infinite' }} /> Uploading...</>
                                                ) : (
                                                    <><Upload size={14} /> Media</>
                                                )}
                                            </button>
                                            {!isListening && (
                                                <button onClick={startVoice} className="marko-toolbar-btn">
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><path d="M12 19v4M8 23h8" /></svg>
                                                    Voice
                                                </button>
                                            )}
                                        </div>
                                        <span style={{ fontSize: '10px', color: 'var(--text-muted)', opacity: 0.5, paddingRight: '12px' }}>Powered by VikDash AI Engine</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
