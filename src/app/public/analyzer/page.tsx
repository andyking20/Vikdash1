'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import ProfileCard from '@/components/ProfileCard';
import { getPlatformIcon } from '@/components/PlatformIcons';

export default function PublicAnalyzerPage() {
    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
    const [platform, setPlatform] = useState('youtube');
    const [handle, setHandle] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [results, setResults] = useState<null | {
        platform: string;
        handle: string;
        name: string;
        bio: string;
        avatar: string;
        metrics: { followers: string; engagement: string; views30d: string; growth: string };
        topPosts: Array<{ title: string; views: string; likes: string }>;
    }>(null);

    const platforms = [
        { value: 'youtube', label: 'YouTube', color: '#FF0000' },
        { value: 'instagram', label: 'Instagram', color: '#E1306C' },
        { value: 'tiktok', label: 'TikTok', color: '#69C9D0' },
        { value: 'facebook', label: 'Facebook', color: '#1877F2' },
    ];

    const mockData: Record<string, typeof results> = {
        youtube: {
            platform: 'youtube',
            handle: 'VikDashChannel',
            name: 'VikDash Marketing',
            bio: 'The #1 AI-powered marketing analytics channel. Tips, tutorials, and data-driven strategies to grow your business.',
            avatar: '▶️',
            metrics: { followers: '120K', engagement: '6.2%', views30d: '450K', growth: '+8.3%' },
            topPosts: [
                { title: 'How to 10x Your ROAS with AI', views: '45K', likes: '3.2K' },
                { title: 'Marketing Analytics Deep Dive 2026', views: '38K', likes: '2.8K' },
                { title: 'Paid vs Organic: The Complete Guide', views: '32K', likes: '2.1K' },
            ],
        },
        instagram: {
            platform: 'instagram',
            handle: 'vikdash.io',
            name: 'VikDash',
            bio: '📊 AI Marketing Intelligence | 🚀 Helping brands scale with data | 💡 Daily marketing insights',
            avatar: '📸',
            metrics: { followers: '45.2K', engagement: '4.8%', views30d: '125K', growth: '+12.5%' },
            topPosts: [
                { title: 'Carousel: 5 Marketing Trends for 2026', views: '18K', likes: '4.5K' },
                { title: 'Reel: Behind the Dashboard', views: '65K', likes: '8.2K' },
                { title: 'Infographic: Social Media ROI', views: '12K', likes: '3.1K' },
            ],
        },
        tiktok: {
            platform: 'tiktok',
            handle: 'vikdash',
            name: 'VikDash ✨',
            bio: 'Making marketing data fun & accessible 📊 AI-powered insights for growth 🚀',
            avatar: '🎵',
            metrics: { followers: '67.8K', engagement: '8.4%', views30d: '340K', growth: '+25.1%' },
            topPosts: [
                { title: 'POV: Your ROAS just hit 10x', views: '2.3M', likes: '180K' },
                { title: 'Marketing fails that cost $10K', views: '890K', likes: '95K' },
                { title: 'Dashboard makeover transformation', views: '450K', likes: '52K' },
            ],
        },
        facebook: {
            platform: 'facebook',
            handle: 'vikdash',
            name: 'VikDash Marketing Platform',
            bio: 'Enterprise-grade marketing intelligence powered by AI. Connect all your data sources.',
            avatar: '👤',
            metrics: { followers: '23.4K', engagement: '3.1%', views30d: '89K', growth: '+4.2%' },
            topPosts: [
                { title: 'How we helped 500+ businesses scale', views: '15K', likes: '890' },
                { title: 'New Feature: Marko AI Agent', views: '12K', likes: '1.2K' },
                { title: 'Case Study: 5x ROAS in 30 days', views: '8K', likes: '650' },
            ],
        },
    };

    const handleAnalyze = async () => {
        if (!handle.trim()) return;
        setIsAnalyzing(true);
        setResults(null);

        try {
            const response = await fetch('/api/public/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ platform, handle: handle.trim() }),
            });

            const data = await response.json();

            if (response.ok) {
                setResults(data.data);
            } else if (response.status === 401) {
                alert("Please authenticate via the 'Sources' tab with your Google or Meta account to unleash live API queries! (Falling back to dummy data for demonstration)");
                setResults(mockData[platform] || mockData.youtube);
            } else {
                alert(`API Error: ${data.error || 'Failed to analyze profile'}`);
                setResults(mockData[platform] || mockData.youtube);
            }
        } catch (error) {
            alert("Network error. Falling back to dummy data.");
            setResults(mockData[platform] || mockData.youtube);
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="app-container">
            <Sidebar />
            <main className="main-content">
                <TopBar>
                    <MarkoSearch onOpenModal={() => setIsMarkoModalOpen(true)} />
                </TopBar>

                <div className="page-content">
                    {/* Hero Section */}
                    <div className="analyzer-hero">
                        <div className="analyzer-hero-glow"></div>
                        <h1 className="analyzer-title">
                            <span className="gradient-text">Public Profile</span> Analyzer
                        </h1>
                        <p className="analyzer-subtitle">
                            Enter any username or profile URL to get instant public metrics, engagement analysis, and growth trends.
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

                            <div className="analyzer-input-row">
                                <div className="analyzer-input-wrapper">
                                    <span className="analyzer-input-prefix">@</span>
                                    <input
                                        type="text"
                                        className="analyzer-input"
                                        placeholder={`Enter ${platforms.find(p => p.value === platform)?.label} username or profile URL`}
                                        value={handle}
                                        onChange={(e) => setHandle(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                                    />
                                </div>
                                <button
                                    className="btn btn-primary analyzer-btn"
                                    onClick={handleAnalyze}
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
                        </div>
                    </div>

                    {/* Loading State */}
                    {isAnalyzing && (
                        <div className="analyzer-loading">
                            <div className="analyzer-loading-spinner"></div>
                            <p>Analyzing public profile data...</p>
                            <p className="analyzer-loading-sub">Fetching metrics from {platforms.find(p => p.value === platform)?.label} API</p>
                        </div>
                    )}

                    {/* Results */}
                    {results && !isAnalyzing && (
                        <div className="analyzer-results animate-fade-in">
                            <ProfileCard
                                platform={results.platform}
                                handle={results.handle}
                                name={results.name}
                                bio={results.bio}
                                avatar={results.avatar}
                                metrics={results.metrics}
                                topPosts={results.topPosts}
                            />
                        </div>
                    )}

                    {/* Empty State */}
                    {!results && !isAnalyzing && (
                        <div className="analyzer-empty">
                            <div className="analyzer-empty-icon">🔍</div>
                            <h3>Enter a profile to analyze</h3>
                            <p>Select a platform and enter a username to see public metrics, engagement rates, and growth trends.</p>
                            <div className="analyzer-examples">
                                <span>Try: </span>
                                <button onClick={() => { setHandle('MrBeast'); setPlatform('youtube'); }}>@MrBeast</button>
                                <button onClick={() => { setHandle('nike'); setPlatform('instagram'); }}>@nike</button>
                                <button onClick={() => { setHandle('charlidamelio'); setPlatform('tiktok'); }}>@charlidamelio</button>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
        </div>
    );
}
