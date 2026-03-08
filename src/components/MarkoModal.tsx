'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';

interface MarkoModalProps {
    isOpen: boolean;
    onClose: () => void;
}

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    attachments?: { type: 'file' | 'image'; name: string; size?: string }[];
    isStreaming?: boolean;
}

// ── Persistent Memory Helpers ──
const MEMORY_KEY = 'marko_memory_v2';
const HISTORY_KEY = 'marko_history_v2';

function loadMemory(): string[] {
    try { return JSON.parse(localStorage.getItem(MEMORY_KEY) || '[]'); } catch { return []; }
}
function saveMemory(items: string[]) {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(items.slice(-50)));
}
function loadHistory(): Message[] {
    try {
        const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
        return raw.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
    } catch { return []; }
}
function saveHistory(msgs: Message[]) {
    const toSave = msgs.slice(-40).map(m => ({ role: m.role, content: m.content, timestamp: m.timestamp.toISOString() }));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(toSave));
}

// Helper to collect saved Insights profiles from localStorage
function collectSavedProfiles(): Record<string, { username: string; data: any }[]> {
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
                            handle: a.data.handle,
                            grade: a.data.grade,
                            verified: a.data.verified,
                        } : null,
                    }));
                }
            }
        } catch { }
    });
    return savedProfiles;
}

const MarkoModal: React.FC<MarkoModalProps> = ({ isOpen, onClose }) => {
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [isTyping, setIsTyping] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [attachedFile, setAttachedFile] = useState<File | null>(null);
    const [attachedImage, setAttachedImage] = useState<File | null>(null);
    const [sessionCount, setSessionCount] = useState(0);
    const [showMemory, setShowMemory] = useState(false);
    const [memoryItems, setMemoryItems] = useState<string[]>([]);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const recognitionRef = useRef<any>(null);

    // Load persisted conversation on mount
    useEffect(() => {
        if (isOpen) {
            const saved = loadHistory();
            if (saved.length > 0 && messages.length === 0) {
                setMessages(saved);
            }
            setMemoryItems(loadMemory());
            inputRef.current?.focus();
        }
    }, [isOpen]);

    // Escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [onClose]);

    // Auto-scroll
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    // Save history on change
    useEffect(() => {
        if (messages.length > 0) saveHistory(messages);
    }, [messages]);

    // ── Voice Recognition ──
    const toggleVoice = useCallback(() => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
            return;
        }

        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert('Voice input is not supported in this browser. Try Chrome or Edge.');
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.interimResults = true;
        recognition.continuous = false;
        recognitionRef.current = recognition;

        recognition.onresult = (event: any) => {
            const transcript = Array.from(event.results)
                .map((r: any) => r[0].transcript)
                .join('');
            setInput(transcript);
        };

        recognition.onend = () => setIsListening(false);
        recognition.onerror = () => setIsListening(false);

        recognition.start();
        setIsListening(true);
    }, [isListening]);

    // ── File Handling ──
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) setAttachedFile(file);
    };

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) setAttachedImage(file);
    };

    // ── Submit Handler ──
    const handleSubmit = async () => {
        if (!input.trim() && !attachedFile && !attachedImage) return;

        const attachments: Message['attachments'] = [];
        let queryText = input.trim();

        if (attachedFile) {
            attachments.push({ type: 'file', name: attachedFile.name, size: `${(attachedFile.size / 1024).toFixed(1)}KB` });
            queryText += queryText ? `\n\n[Attached File: ${attachedFile.name}]` : `[Attached File: ${attachedFile.name}] Please analyze this file.`;
        }
        if (attachedImage) {
            attachments.push({ type: 'image', name: attachedImage.name, size: `${(attachedImage.size / 1024).toFixed(1)}KB` });
            queryText += queryText ? `\n\n[Attached Image: ${attachedImage.name}]` : `[Attached Image: ${attachedImage.name}] Please analyze this image.`;
        }

        const userMessage: Message = {
            role: 'user',
            content: queryText || 'Analyze this attachment',
            timestamp: new Date(),
            attachments: attachments.length > 0 ? attachments : undefined,
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setAttachedFile(null);
        setAttachedImage(null);
        setIsTyping(true);
        setSessionCount(prev => prev + 1);

        // Save to memory
        const mem = loadMemory();
        mem.push(queryText.slice(0, 200));
        saveMemory(mem);
        setMemoryItems(mem);

        try {
            // Build history for API
            const historyForAPI = messages.slice(-8).map(m => ({
                role: m.role,
                content: m.content,
            }));

            const res = await fetch('/api/marko/query', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query: queryText,
                    history: historyForAPI,
                    context: {
                        memory: mem.slice(-5).join('; '),
                        sessionCount,
                    },
                    savedProfiles: collectSavedProfiles(),
                }),
            });

            const data = await res.json();
            const answer = data.answer || 'I apologize, I encountered an issue processing your request. Please try again.';

            setMessages(prev => [...prev, {
                role: 'assistant',
                content: answer,
                timestamp: new Date(),
            }]);
        } catch (error) {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: '⚠️ **Connection Error**\n\nI couldn\'t reach the analysis engine. Please check your internet connection and try again.',
                timestamp: new Date(),
            }]);
        }

        setIsTyping(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    const clearConversation = () => {
        setMessages([]);
        localStorage.removeItem(HISTORY_KEY);
    };

    // ── Format message content with markdown-like rendering ──
    const formatContent = (text: string) => {
        return text.split('\n').map((line, i) => {
            // Bold
            let formatted = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
            // Italic
            formatted = formatted.replace(/\*(.+?)\*/g, '<em>$1</em>');
            // Inline code
            formatted = formatted.replace(/`(.+?)`/g, '<code style="background:rgba(255,0,0,0.1);padding:1px 5px;border-radius:4px;font-size:12px">$1</code>');
            // Table rows  
            if (formatted.startsWith('|') && formatted.endsWith('|')) {
                const cells = formatted.split('|').filter(c => c.trim());
                const isHeader = cells.every(c => /^[\s-]+$/.test(c));
                if (isHeader) return null;
                return (
                    <div key={i} style={{ display: 'grid', gridTemplateColumns: `repeat(${cells.length}, 1fr)`, gap: '1px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '2px', fontSize: '12px' }}>
                        {cells.map((cell, j) => (
                            <div key={j} style={{ padding: '6px 10px', background: 'var(--bg-elevated)' }} dangerouslySetInnerHTML={{ __html: cell.trim().replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') }} />
                        ))}
                    </div>
                );
            }
            if (line.trim() === '') return <br key={i} />;
            return <div key={i} dangerouslySetInnerHTML={{ __html: formatted }} style={{ marginBottom: '2px', lineHeight: '1.65' }} />;
        });
    };

    const quickPrompts = [
        { icon: '📊', text: 'Why did ROAS drop this week?' },
        { icon: '💰', text: 'Show revenue breakdown by platform' },
        { icon: '🏆', text: 'Which campaign gave max profit?' },
        { icon: '🔮', text: 'Forecast next month\'s performance' },
        { icon: '🔍', text: 'Analyze my competitor\'s strategy' },
        { icon: '🧠', text: 'Brand sentiment analysis' },
    ];

    if (!isOpen) return null;

    return (
        <div className="marko-overlay" onClick={onClose}>
            <div className="marko-panel" onClick={e => e.stopPropagation()}>
                {/* ── Header ── */}
                <div className="marko-header">
                    <div className="marko-header-left">
                        <div className="marko-logo" style={{ background: 'transparent' }}>
                            <div className="marko-logo-inner" style={{ background: 'transparent' }}>
                                <img src="/icons/marko-logo.png" alt="Marko" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                            </div>
                            <div className="marko-logo-pulse" />
                        </div>
                        <div>
                            <div className="marko-title">
                                Marko
                                <span className="marko-badge-ai">AI Agent</span>
                                <span className="marko-badge-live">● Live</span>
                            </div>
                            <div className="marko-sub">Super-intelligent marketing analyst</div>
                        </div>
                    </div>
                    <div className="marko-header-actions">
                        <button
                            className="marko-header-btn"
                            onClick={() => setShowMemory(!showMemory)}
                            title="Memory & Context"
                        >
                            🧠
                        </button>
                        <button
                            className="marko-header-btn"
                            onClick={clearConversation}
                            title="New conversation"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                        </button>
                        <button className="marko-header-btn marko-close" onClick={onClose}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                        </button>
                    </div>
                </div>

                {/* ── Memory Panel ── */}
                {showMemory && (
                    <div className="marko-memory-panel">
                        <div className="marko-memory-title">🧠 Marko's Memory ({memoryItems.length} items)</div>
                        <div className="marko-memory-items">
                            {memoryItems.length === 0 ? (
                                <div style={{ color: 'var(--text-muted)', fontSize: '12px', padding: '8px' }}>No memory yet. Start chatting and Marko will remember your preferences.</div>
                            ) : (
                                memoryItems.slice(-8).reverse().map((item, i) => (
                                    <div key={i} className="marko-memory-item">
                                        <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>#{memoryItems.length - i}</span>
                                        <span>{item.slice(0, 80)}{item.length > 80 ? '...' : ''}</span>
                                    </div>
                                ))
                            )}
                        </div>
                        <button className="marko-memory-clear" onClick={() => { saveMemory([]); setMemoryItems([]); }}>
                            Clear Memory
                        </button>
                    </div>
                )}

                {/* ── Messages ── */}
                <div className="marko-messages">
                    {messages.length === 0 && (
                        <div className="marko-welcome">
                            <div className="marko-welcome-glow" />
                            <div className="marko-welcome-icon" style={{ background: 'transparent' }}>
                                <img src="/icons/marko-logo.png" alt="Marko" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                            </div>
                            <h3>What can I help you analyze?</h3>
                            <p>I'm your super-intelligent marketing AI. I can analyze campaigns, compare platforms, forecast trends, and provide actionable insights.</p>

                            <div className="marko-capabilities">
                                <div className="marko-cap-item">
                                    <span className="marko-cap-icon">📊</span>
                                    <span>Campaign Analytics</span>
                                </div>
                                <div className="marko-cap-item">
                                    <span className="marko-cap-icon">🎤</span>
                                    <span>Voice Input</span>
                                </div>
                                <div className="marko-cap-item">
                                    <span className="marko-cap-icon">📁</span>
                                    <span>File Analysis</span>
                                </div>
                                <div className="marko-cap-item">
                                    <span className="marko-cap-icon">🖼️</span>
                                    <span>Image Analysis</span>
                                </div>
                                <div className="marko-cap-item">
                                    <span className="marko-cap-icon">🧠</span>
                                    <span>Persistent Memory</span>
                                </div>
                                <div className="marko-cap-item">
                                    <span className="marko-cap-icon">🔮</span>
                                    <span>Trend Forecasting</span>
                                </div>
                            </div>

                            <div className="marko-prompts-grid">
                                {quickPrompts.map((p, i) => (
                                    <button
                                        key={i}
                                        className="marko-prompt-card"
                                        onClick={() => {
                                            setInput(p.text);
                                            setTimeout(() => {
                                                setInput('');
                                                const userMsg: Message = { role: 'user', content: p.text, timestamp: new Date() };
                                                setMessages(prev => [...prev, userMsg]);
                                                setIsTyping(true);
                                                fetch('/api/marko/query', {
                                                    method: 'POST',
                                                    headers: { 'Content-Type': 'application/json' },
                                                    body: JSON.stringify({ query: p.text, history: [], context: {}, savedProfiles: collectSavedProfiles() }),
                                                })
                                                    .then(r => r.json())
                                                    .then(data => {
                                                        setMessages(prev => [...prev, { role: 'assistant', content: data.answer || 'Processing...', timestamp: new Date() }]);
                                                        setIsTyping(false);
                                                    })
                                                    .catch(() => {
                                                        setMessages(prev => [...prev, { role: 'assistant', content: '⚠️ Connection error. Please try again.', timestamp: new Date() }]);
                                                        setIsTyping(false);
                                                    });
                                            }, 100);
                                        }}
                                    >
                                        <span className="prompt-card-icon">{p.icon}</span>
                                        <span className="prompt-card-text">{p.text}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {messages.map((msg, idx) => (
                        <div key={idx} className={`marko-msg ${msg.role}`}>
                            {msg.role === 'assistant' && (
                                <div className="marko-msg-avatar" style={{ background: 'transparent' }}>
                                    <img src="/icons/marko-logo.png" alt="Marko" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                </div>
                            )}
                            <div className="marko-msg-bubble">
                                <div className="marko-msg-meta">
                                    <span className="marko-msg-sender">{msg.role === 'user' ? 'You' : 'Marko'}</span>
                                    <span className="marko-msg-time">{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                {msg.attachments && msg.attachments.length > 0 && (
                                    <div className="marko-attachments">
                                        {msg.attachments.map((att, ai) => (
                                            <div key={ai} className="marko-attachment-chip">
                                                <span>{att.type === 'image' ? '🖼️' : '📄'}</span>
                                                <span>{att.name}</span>
                                                {att.size && <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>{att.size}</span>}
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <div className="marko-msg-text">
                                    {msg.role === 'assistant' ? formatContent(msg.content) : msg.content}
                                </div>
                            </div>
                        </div>
                    ))}

                    {isTyping && (
                        <div className="marko-msg assistant">
                            <div className="marko-msg-avatar" style={{ background: 'transparent' }}>
                                <img src="/icons/marko-logo.png" alt="Marko" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                            </div>
                            <div className="marko-msg-bubble">
                                <div className="marko-typing">
                                    <div className="marko-typing-text">Marko is analyzing</div>
                                    <div className="marko-typing-dots">
                                        <span /><span /><span />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* ── Attachment Preview ── */}
                {(attachedFile || attachedImage) && (
                    <div className="marko-attach-preview">
                        {attachedFile && (
                            <div className="marko-attach-chip">
                                📄 {attachedFile.name}
                                <button onClick={() => setAttachedFile(null)}>×</button>
                            </div>
                        )}
                        {attachedImage && (
                            <div className="marko-attach-chip">
                                🖼️ {attachedImage.name}
                                <button onClick={() => setAttachedImage(null)}>×</button>
                            </div>
                        )}
                    </div>
                )}

                {/* ── Input Area ── */}
                <div className="marko-input-area">
                    <div className="marko-input-row">
                        <textarea
                            ref={inputRef}
                            className="marko-input"
                            placeholder={isListening ? '🎤 Listening...' : 'Ask Marko anything about your marketing data...'}
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            rows={1}
                            style={isListening ? { borderColor: '#FF0000', boxShadow: '0 0 20px rgba(255,0,0,0.3)' } : {}}
                        />
                        <button
                            className="marko-send"
                            onClick={handleSubmit}
                            disabled={!input.trim() && !attachedFile && !attachedImage}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                        </button>
                    </div>
                    <div className="marko-toolbar">
                        <div className="marko-tools-left">
                            <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageSelect} hidden />
                            <button className="marko-tool-btn" onClick={() => imageInputRef.current?.click()} title="Upload Image">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" /><path d="M21 15L16 10L5 21" /></svg>
                                <span>Image</span>
                            </button>
                            <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls,.pdf,.txt,.json" onChange={handleFileSelect} hidden />
                            <button className="marko-tool-btn" onClick={() => fileInputRef.current?.click()} title="Upload File">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>
                                <span>File</span>
                            </button>
                            <button
                                className={`marko-tool-btn ${isListening ? 'active-voice' : ''}`}
                                onClick={toggleVoice}
                                title="Voice Input"
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><path d="M12 19v4M8 23h8" /></svg>
                                <span>{isListening ? 'Stop' : 'Voice'}</span>
                            </button>
                        </div>
                        <div className="marko-powered">
                            Powered by VikDash AI Engine
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MarkoModal;
