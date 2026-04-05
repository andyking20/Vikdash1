'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';

interface PlatformData {
  platform: string;
  handle: string;
  score: number;
  rank: string;
  badge: string;
  tier: string;
  followers: number;
  engagement: number;
  posts: number;
  metrics: { followerScore: number; engagementScore: number; contentScore: number; consistencyScore: number };
}

interface ScoreData {
  overallScore: number;
  overallRank: string;
  overallBadge: string;
  overallTier: string;
  totalFollowers: number;
  avgEngagement: number;
  worldRank: number;
  percentile: number;
  platforms: PlatformData[];
  strengths: string[];
  improvements: string[];
}

// Helper: dynamically set a meta tag
function setMetaTag(name: string, content: string) {
  const isOg = name.startsWith('og:');
  const isTwitter = name.startsWith('twitter:');
  let el: HTMLMetaElement | null = null;
  
  if (isOg) {
    el = document.querySelector(`meta[property="${name}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', name);
      document.head.appendChild(el);
    }
  } else if (isTwitter) {
    el = document.querySelector(`meta[name="${name}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
  }
  if (el) el.setAttribute('content', content);
}

export default function ScoreViewPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const shareId = params?.id as string;
  const refPlatform = searchParams?.get('ref') || 'direct';
  const [scoreData, setScoreData] = useState<ScoreData | null>(null);
  const [userName, setUserName] = useState('VikDash User');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [viewCount, setViewCount] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    // Check if user has an active session (simple check via cookie or fetch)
    try {
      const sessionExists = document.cookie.includes('next-auth.session-token') || document.cookie.includes('__Secure-next-auth.session-token');
      setIsLoggedIn(sessionExists);
    } catch {}
  }, []);

  useEffect(() => {
    if (!shareId) return;

    async function fetchScore() {
      try {
        // Build API URL — pass along query params 'd' and 'u' if present (self-contained links)
        const urlParams = new URLSearchParams(window.location.search);
        const dParam = urlParams.get('d') || '';
        const uParam = urlParams.get('u') || '';
        
        let apiUrl = `/api/social-score/share?id=${shareId}`;
        if (dParam) apiUrl += `&d=${encodeURIComponent(dParam)}`;
        if (uParam) apiUrl += `&u=${encodeURIComponent(uParam)}`;
        
        const res = await fetch(apiUrl);
        const data = await res.json();
        if (data.success) {
          setScoreData(data.scoreData);
          setUserName(data.userName || 'VikDash User');
          setViewCount(data.views || 0);

          // Update page title dynamically for OG
          document.title = `${data.userName}'s Social Score: ${data.scoreData.overallScore}/100 | VikDash`;
          
          // Set OG meta tags dynamically
          setMetaTag('og:title', `${data.userName}'s Social Score: ${data.scoreData.overallScore}/100`);
          setMetaTag('og:description', `${data.scoreData.overallBadge} — ${data.scoreData.overallRank} • World Rank: #${data.scoreData.worldRank?.toLocaleString()} • Powered by VikDash Social Intelligence`);
          setMetaTag('og:image', `${window.location.origin}/og-social-score.png`);
          setMetaTag('og:url', window.location.href);
          setMetaTag('og:type', 'website');
          setMetaTag('twitter:card', 'summary_large_image');
          setMetaTag('twitter:title', `${data.userName}'s Social Score: ${data.scoreData.overallScore}/100`);
          setMetaTag('twitter:description', `${data.scoreData.overallBadge} — ${data.scoreData.overallRank} • Powered by VikDash`);
          setMetaTag('twitter:image', `${window.location.origin}/og-social-score.png`);
        } else {
          setError(true);
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    fetchScore();
  }, [shareId, refPlatform]);

  const formatNum = (n: number): string => {
    if (n >= 1000000000) return (n / 1000000000).toFixed(1) + 'B';
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toString();
  };

  const getScoreColor = (score: number): string => {
    if (score >= 80) return '#00E676';
    if (score >= 60) return '#FFD700';
    if (score >= 40) return '#FFA500';
    return '#FF5252';
  };

  const tierGradients: Record<string, string> = {
    diamond: 'linear-gradient(135deg, #B9F2FF, #00D4FF, #7B68EE)',
    platinum: 'linear-gradient(135deg, #E5E4E2, #C9C9C9, #A0A0A0)',
    gold: 'linear-gradient(135deg, #FFD700, #FFA500, #FF8C00)',
    silver: 'linear-gradient(135deg, #C0C0C0, #A8A8A8, #808080)',
    bronze: 'linear-gradient(135deg, #CD7F32, #A05D2C, #8B4513)',
  };

  const getPlatformSvg = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('instagram')) return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <rect x="2" y="2" width="20" height="20" rx="5" stroke="url(#igGradPub)" strokeWidth="2"/>
        <circle cx="12" cy="12" r="5" stroke="url(#igGradPub)" strokeWidth="2"/>
        <circle cx="18" cy="6" r="1.5" fill="#E1306C"/>
        <defs><linearGradient id="igGradPub" x1="2" y1="22" x2="22" y2="2"><stop stopColor="#FCAF45"/><stop offset="0.5" stopColor="#E1306C"/><stop offset="1" stopColor="#833AB4"/></linearGradient></defs>
      </svg>
    );
    if (n.includes('youtube')) return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="#FF0000"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
    );
    if (n.includes('facebook')) return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
    );
    if (n.includes('twitter') || n.includes('x')) return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="white"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
    );
    if (n.includes('tiktok')) return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="white"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.93a8.24 8.24 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.36z"/></svg>
    );
    return <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} />;
  };

  // Ask Marko link: logged in → /marko, not logged in → homepage
  const markoLink = isLoggedIn ? '/marko' : '/';

  if (loading) {
    return (
      <div className="sp-loading">
        <div className="sp-loading-inner">
          <div className="sp-spinner" />
          <p>Loading Social Score...</p>
        </div>
      </div>
    );
  }

  if (error || !scoreData) {
    return (
      <div className="sp-error-page">
        <div className="sp-error-inner">
          <div className="sp-error-emoji">🔍</div>
          <h1>Score Not Found</h1>
          <p>This Social Score link may have expired or doesn&apos;t exist.</p>
          <Link href="/" className="sp-cta-btn">
            Find Your Social Score →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="sp-page">
      {/* Ambient glow background */}
      <div className="sp-ambient" />

      {/* Header */}
      <header className="sp-header">
        <Link href="/" className="sp-logo-link">
          <img src="/logo.png" alt="VikDash" className="sp-logo-img" />
          <span className="sp-logo-text">VikDash</span>
        </Link>
        <span className="sp-header-tag">Social Score Card</span>
      </header>

      {/* Main Content */}
      <main className="sp-main">
        {/* Score Card Container */}
        <div className="sp-card">
          {/* User Row */}
          <div className="sp-user-row">
            <div className="sp-user-avatar">{userName.charAt(0).toUpperCase()}</div>
            <div className="sp-user-info">
              <h1 className="sp-user-name">{userName}&apos;s Social Score</h1>
              <span className="sp-score-id">ID: {shareId}</span>
            </div>
          </div>

          {/* Hero Score Ring */}
          <div className="sp-hero">
            <div className="sp-ring-wrap">
              <svg viewBox="0 0 200 200" width="180" height="180">
                <defs>
                  <linearGradient id="spGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FF0000" />
                    <stop offset="50%" stopColor="#FF6B00" />
                    <stop offset="100%" stopColor="#FFD700" />
                  </linearGradient>
                </defs>
                <circle cx="100" cy="100" r="85" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
                <circle
                  cx="100" cy="100" r="85"
                  fill="none"
                  stroke="url(#spGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(scoreData.overallScore / 100) * 534} 534`}
                  transform="rotate(-90 100 100)"
                  style={{ transition: 'stroke-dasharray 1.5s ease' }}
                />
              </svg>
              <div className="sp-score-center">
                <span className="sp-score-big">{scoreData.overallScore}</span>
                <span className="sp-score-of">/100</span>
              </div>
            </div>

            <div className="sp-badge-pill" style={{ background: tierGradients[scoreData.overallTier] || tierGradients.gold }}>
              {scoreData.overallBadge}
            </div>

            <div className="sp-rank-row">
              <span className="sp-rank-text">{scoreData.overallRank}</span>
              <span className="sp-rank-divider">•</span>
              <span className="sp-rank-text">World Rank: #{scoreData.worldRank.toLocaleString()}</span>
            </div>
          </div>

          {/* Stats Strip */}
          <div className="sp-stats-strip">
            <div className="sp-stat-box">
              <span className="sp-stat-val">{formatNum(scoreData.totalFollowers)}</span>
              <span className="sp-stat-lbl">Total Followers</span>
            </div>
            <div className="sp-stat-divider" />
            <div className="sp-stat-box">
              <span className="sp-stat-val">{scoreData.percentile}%</span>
              <span className="sp-stat-lbl">Influence Percentile</span>
            </div>
            <div className="sp-stat-divider" />
            <div className="sp-stat-box">
              <span className="sp-stat-val">{scoreData.platforms.length}</span>
              <span className="sp-stat-lbl">Platforms</span>
            </div>
          </div>

          {/* Platform Breakdown — 2 COLUMN GRID */}
          <div className="sp-platforms-section">
            <h2 className="sp-section-heading">Platform Breakdown</h2>
            <div className="sp-platforms-grid">
              {scoreData.platforms.map((p, idx) => (
                <div key={idx} className="sp-platform-card">
                  {/* Top Row: Icon + Info + Score */}
                  <div className="sp-pc-top">
                    <div className="sp-pc-icon">{getPlatformSvg(p.platform)}</div>
                    <div className="sp-pc-info">
                      <span className="sp-pc-name">{p.platform}</span>
                      <span className="sp-pc-handle">@{p.handle}</span>
                    </div>
                    <div className="sp-pc-score-block">
                      <span className="sp-pc-score" style={{ color: getScoreColor(p.score) }}>{p.score}</span>
                      <span className="sp-pc-score-label">/100</span>
                    </div>
                  </div>

                  {/* Middle: Stats Row — Followers + Engagement only */}
                  <div className="sp-pc-stats">
                    <div className="sp-pc-stat-item">
                      <span className="sp-pc-stat-num">{formatNum(p.followers)}</span>
                      <span className="sp-pc-stat-label">Followers</span>
                    </div>
                    <div className="sp-pc-stat-item">
                      <span className="sp-pc-stat-num">{p.engagement.toFixed(1)}%</span>
                      <span className="sp-pc-stat-label">Engagement</span>
                    </div>
                  </div>

                  {/* Metric Bars — Followers + Engagement only */}
                  <div className="sp-pc-bars">
                    <div className="sp-pc-bar-row">
                      <span className="sp-pc-bar-label">Followers</span>
                      <div className="sp-pc-bar-track"><div className="sp-pc-bar-fill" style={{ width: `${p.metrics.followerScore}%`, background: getScoreColor(p.metrics.followerScore) }} /></div>
                      <span className="sp-pc-bar-val">{p.metrics.followerScore}</span>
                    </div>
                    <div className="sp-pc-bar-row">
                      <span className="sp-pc-bar-label">Engagement</span>
                      <div className="sp-pc-bar-track"><div className="sp-pc-bar-fill" style={{ width: `${p.metrics.engagementScore}%`, background: getScoreColor(p.metrics.engagementScore) }} /></div>
                      <span className="sp-pc-bar-val">{p.metrics.engagementScore}</span>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="sp-pc-footer">
                    <span className="sp-pc-badge">{p.badge}</span>
                    <span className="sp-pc-rank">{p.rank}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Powered By */}
          <div className="sp-powered">
            <p>Powered by <strong>VikDash</strong> Social Intelligence • <strong>Marko AI</strong></p>
          </div>
        </div>

        {/* CTA: Find Your Score — ONLY on referral page */}
        <div className="sp-cta-section">
          <div className="sp-cta-glow" />
          {/* 3D Holographic revolving VikDash logo */}
          <div className="sp-holo-logo">
            <img src="/logo.png" alt="VikDash" className="sp-holo-img" />
          </div>
          <h3>Want to know your Social Score?</h3>
          <p>Analyze your social media presence across all platforms for free.</p>
          <Link href="/" className="sp-cta-btn">
            Find Your Social Score →
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="sp-footer">
        <p>© 2026 VikDash. All rights reserved. | <Link href="/">vikdash.com</Link></p>
      </footer>
    </div>
  );
}
