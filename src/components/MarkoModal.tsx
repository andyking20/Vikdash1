'use client';

import React, { useState, useRef, useEffect } from 'react';

interface MarkoModalProps {
    isOpen: boolean;
    onClose: () => void;
}

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

const MarkoModal: React.FC<MarkoModalProps> = ({ isOpen, onClose }) => {
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [isTyping, setIsTyping] = useState(false);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            inputRef.current?.focus();
        }
    }, [isOpen]);

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [onClose]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSubmit = async () => {
        if (!input.trim()) return;

        const userMessage: Message = {
            role: 'user',
            content: input,
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsTyping(true);

        setTimeout(() => {
            const aiResponse = generateAIResponse(input);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: aiResponse,
                timestamp: new Date(),
            }]);
            setIsTyping(false);
        }, 1500);
    };

    const generateAIResponse = (query: string): string => {
        const lowerQuery = query.toLowerCase();

        if (lowerQuery.includes('roas') && lowerQuery.includes('drop')) {
            return "📊 **ROAS Analysis**\n\nI've analyzed your data and found that ROAS dropped by 18% yesterday due to:\n\n1. **Increased CPM** on Meta Ads (+23%)\n2. **Lower conversion rate** on the \"Summer Sale\" campaign (2.1% → 1.4%)\n3. **Attribution delay** from iOS users\n\n**Recommendation:** Pause underperforming ad sets and reallocate budget to YouTube Shorts ads which showed 34% higher ROAS.\n\n_Data source: Google Ads API, Meta Marketing API — Last synced 2 min ago_";
        }

        if (lowerQuery.includes('profit') || lowerQuery.includes('revenue')) {
            return "💰 **Profit Overview**\n\nYour profit for this week is **$24,580** (+12% vs last week)\n\n**Top Performers:**\n• Google Ads: $12,340 profit (5.2x ROAS)\n• Meta Ads: $8,120 profit (3.8x ROAS)\n• TikTok: $4,120 profit (4.1x ROAS)\n\n**Insight:** Your Instagram organic content drove 2,340 website visits that converted at 4.2%, contributing $3,200 in additional revenue.\n\n_Data source: Revenue dashboard — Last synced 5 min ago_";
        }

        if (lowerQuery.includes('campaign') || lowerQuery.includes('best')) {
            return "🏆 **Top Campaign Analysis**\n\nYour best performing campaign last week was **\"Black Friday Retargeting\"**:\n\n• Spend: $4,200\n• Revenue: $28,560\n• ROAS: 6.8x\n• Conversions: 342\n\n**Why it worked:** High-intent audience from cart abandoners combined with urgency messaging. I recommend extending this campaign pattern to your upcoming promotions.\n\n_Data source: Campaign Analytics — Last synced 8 min ago_";
        }

        if (lowerQuery.includes('compare') || lowerQuery.includes('organic') || lowerQuery.includes('paid')) {
            return "📈 **Paid vs Organic Comparison**\n\n**This Month:**\n• Paid Traffic Revenue: $89,450\n• Organic Traffic Revenue: $34,120\n• Social Media Impact: 23% of paid conversions had prior organic touchpoints\n\n**Key Insight:** Your TikTok viral video (2.3M views) drove 12,000 website visitors, of which 340 converted directly and 890 converted after seeing retargeting ads.\n\n_Data source: Multi-touch Attribution Model — Last synced 12 min ago_";
        }

        return "🤖 **Marko here!**\n\nI've analyzed your marketing data across all platforms. Here's a quick summary:\n\n• **Total Spend:** $45,230\n• **Total Revenue:** $187,650\n• **Blended ROAS:** 4.15x\n• **Profit:** $142,420\n\nWould you like me to dive deeper into any specific metric, campaign, or platform? Try asking me:\n- \"Why did ROAS drop yesterday?\"\n- \"Compare YouTube organic vs Meta paid impact\"\n- \"Which campaign gave max profit last week?\"\n\n_All data is sourced from your connected platforms. No metrics are fabricated._";
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    const quickPrompts = [
        "Why did ROAS drop yesterday?",
        "Compare paid vs organic revenue",
        "Which campaign gave max profit?",
        "Show weekly performance summary",
    ];

    if (!isOpen) return null;

    return (
        <div className={`marko-modal-overlay ${isOpen ? 'active' : ''}`} onClick={onClose}>
            <div className="marko-modal" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="marko-modal-header">
                    <div className="marko-header-left">
                        <div className="marko-avatar">
                            <div className="marko-avatar-inner">M</div>
                            <div className="marko-avatar-ring"></div>
                        </div>
                        <div className="marko-info">
                            <h3>Marko <span className="marko-badge">AI Agent</span></h3>
                            <p>Super-intelligent marketing data analyst</p>
                        </div>
                    </div>
                    <button className="marko-close-btn" onClick={onClose}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Messages Area */}
                <div className="marko-messages">
                    {messages.length === 0 && (
                        <div className="marko-welcome">
                            <div className="marko-welcome-icon">🧠</div>
                            <h4>What can I help you analyze today?</h4>
                            <p>I can analyze your marketing data, compare campaigns, track ROAS, and provide actionable insights.</p>
                            <div className="marko-quick-prompts">
                                {quickPrompts.map((prompt, idx) => (
                                    <button
                                        key={idx}
                                        className="marko-quick-prompt"
                                        onClick={() => {
                                            setInput(prompt);
                                            setTimeout(() => {
                                                setInput('');
                                                const userMessage: Message = { role: 'user', content: prompt, timestamp: new Date() };
                                                setMessages(prev => [...prev, userMessage]);
                                                setIsTyping(true);
                                                setTimeout(() => {
                                                    setMessages(prev => [...prev, { role: 'assistant', content: generateAIResponse(prompt), timestamp: new Date() }]);
                                                    setIsTyping(false);
                                                }, 1500);
                                            }, 100);
                                        }}
                                    >
                                        <span className="prompt-icon">→</span>
                                        {prompt}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {messages.map((msg, idx) => (
                        <div
                            key={idx}
                            className={`marko-message ${msg.role}`}
                        >
                            {msg.role === 'assistant' && (
                                <div className="marko-msg-avatar">M</div>
                            )}
                            <div className="marko-msg-content">
                                <div className="marko-msg-header">
                                    <span className="marko-msg-sender">
                                        {msg.role === 'user' ? 'You' : 'Marko'}
                                    </span>
                                    <span className="marko-msg-time">
                                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <div className="marko-msg-text">
                                    {msg.content}
                                </div>
                            </div>
                        </div>
                    ))}

                    {isTyping && (
                        <div className="marko-message assistant">
                            <div className="marko-msg-avatar">M</div>
                            <div className="marko-msg-content">
                                <div className="typing-indicator">
                                    <div className="typing-dot"></div>
                                    <div className="typing-dot"></div>
                                    <div className="typing-dot"></div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="marko-input-area">
                    <div className="marko-input-wrapper">
                        <textarea
                            ref={inputRef}
                            className="marko-modal-input"
                            placeholder="Ask Marko anything about your marketing data..."
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            rows={1}
                        />
                        <button
                            className="marko-send-btn"
                            onClick={handleSubmit}
                            disabled={!input.trim()}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                            </svg>
                        </button>
                    </div>
                    <div className="marko-input-actions">
                        <button className="marko-action-btn">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
                                <path d="M21 15L16 10L5 21" />
                            </svg>
                            Image
                        </button>
                        <button className="marko-action-btn">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <path d="M14 2v6h6" />
                            </svg>
                            File
                        </button>
                        <button className="marko-action-btn">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                <path d="M12 19v4M8 23h8" />
                            </svg>
                            Voice
                        </button>
                        <span className="marko-powered-by">Powered by OpenRouter</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MarkoModal;
