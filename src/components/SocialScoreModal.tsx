'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { getPlatformIcon } from '@/components/PlatformIcons';
import type { CombinedScore, PlatformScore } from '@/lib/social-score';

interface SocialScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PLATFORMS = [
  { id: 'instagram', name: 'Instagram', placeholder: 'https://instagram.com/username or @username', color: '#E1306C', gradient: 'linear-gradient(135deg, #833AB4, #FD1D1D, #FCAF45)' },
  { id: 'youtube', name: 'YouTube', placeholder: 'https://youtube.com/@channel or @channelname', color: '#FF0000', gradient: 'linear-gradient(135deg, #FF0000, #CC0000)' },
  { id: 'facebook', name: 'Facebook', placeholder: 'https://facebook.com/page or page-name', color: '#1877F2', gradient: 'linear-gradient(135deg, #1877F2, #42A5F5)' },
  { id: 'twitter', name: 'Twitter / X', placeholder: 'https://x.com/handle or @handle', color: '#1DA1F2', gradient: 'linear-gradient(135deg, #1DA1F2, #0D8BD9)' },
  { id: 'tiktok', name: 'TikTok', placeholder: 'https://tiktok.com/@username or @username', color: '#00F2EA', gradient: 'linear-gradient(135deg, #00F2EA, #FF0050)' },
];

type Screen = 'connect' | 'calculating' | 'results';

const SocialScoreModal: React.FC<SocialScoreModalProps> = ({ isOpen, onClose }) => {
  const { data: session } = useSession();
  const [screen, setScreen] = useState<Screen>('connect');
  const [handles, setHandles] = useState<Record<string, string>>({});
  const [activePlatforms, setActivePlatforms] = useState<Set<string>>(new Set());
  const [scoreData, setScoreData] = useState<CombinedScore | null>(null);
  const [calcProgress, setCalcProgress] = useState(0);
  const [calcStatus, setCalcStatus] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [shareId, setShareId] = useState('');
  const [showSharePanel, setShowSharePanel] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [error, setError] = useState('');

  // Load saved handles from localStorage
  useEffect(() => {
    if (!isOpen) return;
    try {
      const saved = localStorage.getItem('vikdash_social_score_handles');
      if (saved) {
        const parsed = JSON.parse(saved);
        setHandles(parsed);
        const active = new Set<string>();
        Object.entries(parsed).forEach(([k, v]) => { if (v) active.add(k); });
        setActivePlatforms(active);
      }
    } catch {}
  }, [isOpen]);

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setScreen('connect');
      setCalcProgress(0);
      setCalcStatus('');
      setShowSharePanel(false);
      setCopySuccess(false);
      setError('');
    }
  }, [isOpen]);

  const togglePlatform = (id: string) => {
    setActivePlatforms(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const calculateScore = async () => {
    const platformsToScore = PLATFORMS.filter(p => activePlatforms.has(p.id) && handles[p.id]?.trim());
    if (platformsToScore.length === 0) {
      setError('Please add at least one platform with a username');
      return;
    }

    setError('');
    setScreen('calculating');
    setCalcProgress(0);

    localStorage.setItem('vikdash_social_score_handles', JSON.stringify(handles));

    const statuses = [
      'Connecting to platforms...',
      'Scraping live data...',
      'Analyzing follower metrics...',
      'Computing engagement rates...',
      'Benchmarking against industry...',
      'Calculating global ranking...',
      'Generating your Social Score...',
    ];

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 12;
      if (progress > 90) progress = 90;
      setCalcProgress(Math.round(progress));
      setCalcStatus(statuses[Math.min(Math.floor(progress / 14), statuses.length - 1)]);
    }, 400);

    try {
      const res = await fetch('/api/social-score/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platforms: platformsToScore.map(p => {
            const input = handles[p.id]!.trim();
            const isUrl = input.startsWith('http');
            return {
              platform: p.id,
              handle: isUrl ? input.split('/').pop()?.replace('@', '') || input : input.replace('@', ''),
              profileUrl: isUrl ? input : '',
            };
          }),
        }),
      });

      const data = await res.json();
      clearInterval(interval);

      if (data.success) {
        setCalcProgress(100);
        setCalcStatus('Score Ready!');

        try {
          const history = JSON.parse(localStorage.getItem('vikdash_score_history') || '[]');
          history.unshift({ ...data, calculatedAt: new Date().toISOString() });
          localStorage.setItem('vikdash_score_history', JSON.stringify(history.slice(0, 30)));
        } catch {}

        // Reset share URL for new calculation
        setShareUrl('');
        setShareId('');
        setShowSharePanel(false);

        setTimeout(() => {
          setScoreData(data);
          setScreen('results');
        }, 800);
      } else {
        setError(data.error || 'Failed to calculate score');
        setScreen('connect');
      }
    } catch (err: any) {
      clearInterval(interval);
      setError('Connection error. Please try again.');
      setScreen('connect');
    }
  };

  const handleShare = async () => {
    if (!scoreData) return;
    setShowSharePanel(true);

    if (shareUrl) return; // Already generated

    try {
      const res = await fetch('/api/social-score/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scoreData,
          userName: session?.user?.name || 'Big Dash User',
          userEmail: session?.user?.email || '',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShareUrl(data.shareUrl);
        setShareId(data.shareId);
      }
    } catch {
      // If API fails, generate a fallback URL
      const fid = `SS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      setShareUrl(`${window.location.origin}/social-score/share/${fid}`);
      setShareId(fid);
    }

    // GA: track share generation
    if (typeof window !== 'undefined' && (window as any).dataLayer) {
      (window as any).dataLayer.push({
        event: 'social_score_share_generated',
        score: scoreData?.overallScore,
        platforms_count: scoreData?.platforms?.length,
      });
    }
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  // Track share to a platform
  const trackAndShare = (platform: string, url: string) => {
    // GA: track share click
    if (typeof window !== 'undefined' && (window as any).dataLayer) {
      (window as any).dataLayer.push({
        event: 'social_score_share_click',
        share_platform: platform,
        share_id: shareId,
      });
    }

    // Fire internal tracking
    fetch('/api/social-score/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shareId, platform, action: 'share' }),
    }).catch(() => {});

    window.open(url, '_blank');
  };

  if (!isOpen) return null;

  const tierGradients: Record<string, string> = {
    diamond: 'linear-gradient(135deg, #B9F2FF, #00D4FF, #7B68EE)',
    platinum: 'linear-gradient(135deg, #E5E4E2, #C9C9C9, #A0A0A0)',
    gold: 'linear-gradient(135deg, #FFD700, #FFA500, #FF8C00)',
    silver: 'linear-gradient(135deg, #C0C0C0, #A8A8A8, #808080)',
    bronze: 'linear-gradient(135deg, #CD7F32, #A05D2C, #8B4513)',
  };

  const shareText = scoreData ? `My Social Score is ${scoreData.overallScore}/100! ${scoreData.overallBadge} — Check yours at` : '';
  const encodedShareUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);

  return (
    <div className="social-score-overlay" onClick={onClose}>
      <div className="social-score-modal" onClick={e => e.stopPropagation()}>
        <button className="ss-close-btn" onClick={onClose}>✕</button>

        {/* ──────── SCREEN: CONNECT PLATFORMS ──────── */}
        {screen === 'connect' && (
          <div className="ss-connect-screen">
            <div className="ss-header">
              <div className="ss-logo-container">
                <div className="ss-logo-ring">
                  <div className="ss-logo-inner">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="url(#scoreGrad)" strokeWidth="2" strokeLinecap="round">
                      <defs>
                        <linearGradient id="scoreGrad" x1="0" y1="0" x2="24" y2="24">
                          <stop offset="0%" stopColor="#FF0000" />
                          <stop offset="50%" stopColor="#FF6B00" />
                          <stop offset="100%" stopColor="#FFD700" />
                        </linearGradient>
                      </defs>
                      <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                    </svg>
                  </div>
                </div>
              </div>
              <h2 className="ss-title">Social Score</h2>
              <p className="ss-subtitle">Connect your platforms to discover your global social media ranking</p>
            </div>

            <div className="ss-platforms-grid">
              {PLATFORMS.map(p => (
                <div
                  key={p.id}
                  className={`ss-platform-card ${activePlatforms.has(p.id) ? 'active' : ''}`}
                  style={{ '--platform-color': p.color, '--platform-gradient': p.gradient } as React.CSSProperties}
                >
                  <div className="ss-platform-header" onClick={() => togglePlatform(p.id)}>
                    <div className="ss-platform-icon">
                      {getPlatformIcon(p.id, 28)}
                    </div>
                    <span className="ss-platform-name">{p.name}</span>
                    <div className={`ss-platform-toggle ${activePlatforms.has(p.id) ? 'on' : ''}`}>
                      <div className="ss-toggle-knob" />
                    </div>
                  </div>
                  {activePlatforms.has(p.id) && (
                    <div className="ss-platform-input-wrap">
                      <input
                        type="text"
                        className="ss-platform-input"
                        placeholder={p.placeholder}
                        value={handles[p.id] || ''}
                        onChange={e => setHandles(prev => ({ ...prev, [p.id]: e.target.value }))}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {error && (
              <div className="ss-error">
                <span>⚠️</span> {error}
              </div>
            )}

            <button
              className="ss-calculate-btn"
              onClick={calculateScore}
              disabled={activePlatforms.size === 0}
            >
              <span className="ss-calc-icon">⚡</span>
              Calculate My Social Score
            </button>
          </div>
        )}

        {/* ──────── SCREEN: CALCULATING ──────── */}
        {screen === 'calculating' && (
          <div className="ss-calculating-screen">
            <div className="ss-calc-animation">
              <div className="ss-calc-rings">
                <div className="ss-ring ss-ring-1" />
                <div className="ss-ring ss-ring-2" />
                <div className="ss-ring ss-ring-3" />
                <div className="ss-calc-center">
                  <span className="ss-calc-percent">{calcProgress}%</span>
                </div>
              </div>
            </div>
            <h2 className="ss-calc-title">Analyzing Your Presence</h2>
            <p className="ss-calc-status">{calcStatus}</p>
            <div className="ss-progress-bar">
              <div className="ss-progress-fill" style={{ width: `${calcProgress}%` }} />
            </div>
          </div>
        )}

        {/* ──────── SCREEN: RESULTS ──────── */}
        {screen === 'results' && scoreData && (
          <div className="ss-results-screen">
            {/* Hero Score */}
            <div className="ss-score-hero">
              <div className="ss-score-ring-container">
                <svg className="ss-score-ring-svg" viewBox="0 0 200 200">
                  <defs>
                    <linearGradient id="scoreRingGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FF0000" />
                      <stop offset="50%" stopColor="#FF6B00" />
                      <stop offset="100%" stopColor="#FFD700" />
                    </linearGradient>
                  </defs>
                  <circle className="ss-ring-bg" cx="100" cy="100" r="85" />
                  <circle
                    className="ss-ring-progress"
                    cx="100" cy="100" r="85"
                    stroke="url(#scoreRingGrad)"
                    strokeDasharray={`${(scoreData.overallScore / 100) * 534} 534`}
                    strokeDashoffset="0"
                  />
                </svg>
                <div className="ss-score-number">
                  <span className="ss-score-value">{scoreData.overallScore}</span>
                  <span className="ss-score-max">/100</span>
                </div>
              </div>

              <div className="ss-score-meta">
                <div className="ss-badge-display" style={{ background: tierGradients[scoreData.overallTier] }}>
                  {scoreData.overallBadge}
                </div>
                <div className="ss-rank-display">
                  <span className="ss-rank-label">{scoreData.overallRank}</span>
                  <span className="ss-rank-detail">World Rank: #{scoreData.worldRank.toLocaleString()}</span>
                </div>
              </div>

              <div className="ss-quick-stats">
                <div className="ss-quick-stat">
                  <span className="ss-qs-value">{formatNum(scoreData.totalFollowers)}</span>
                  <span className="ss-qs-label">Total Followers</span>
                </div>
                <div className="ss-quick-stat-divider" />
                <div className="ss-quick-stat">
                  <span className="ss-qs-value">{scoreData.percentile || Math.round(100 - (scoreData.worldRank / 200000000) * 100)}%</span>
                  <span className="ss-qs-label">Influence Percentile</span>
                </div>
                <div className="ss-quick-stat-divider" />
                <div className="ss-quick-stat">
                  <span className="ss-qs-value">{scoreData.platforms.length}</span>
                  <span className="ss-qs-label">Platforms</span>
                </div>
              </div>
            </div>

            {/* Platform Breakdown — 2 COLUMN GRID */}
            <div className="ss-platforms-breakdown">
              <h3 className="ss-section-title">Platform Breakdown</h3>
              <div className="ss-platforms-list">
                {scoreData.platforms.map((p, idx) => (
                  <div key={idx} className="ss-platform-result">
                    {/* Header: Icon + Info + Score */}
                    <div className="ss-pr-header">
                      <div className="ss-pr-icon">
                        {getPlatformIcon(platformIdFromName(p.platform), 32)}
                      </div>
                      <div className="ss-pr-info">
                        <span className="ss-pr-name">{p.platform}</span>
                        <span className="ss-pr-handle">@{p.handle}</span>
                      </div>
                      <span className="ss-pr-score" style={{ color: getScoreColor(p.score) }}>{p.score}</span>
                    </div>

                    {/* Metric Bars — Followers + Engagement only */}
                    <div className="ss-pr-metrics">
                      <div className="ss-metric-bar">
                        <div className="ss-mb-label">
                          <span>Followers</span>
                          <span className="ss-mb-value">{p.metrics.followerScore}</span>
                        </div>
                        <div className="ss-mb-track"><div className="ss-mb-fill" style={{ width: `${p.metrics.followerScore}%`, background: getScoreColor(p.metrics.followerScore) }} /></div>
                      </div>
                      <div className="ss-metric-bar">
                        <div className="ss-mb-label">
                          <span>Engagement</span>
                          <span className="ss-mb-value">{p.metrics.engagementScore}</span>
                        </div>
                        <div className="ss-mb-track"><div className="ss-mb-fill" style={{ width: `${p.metrics.engagementScore}%`, background: getScoreColor(p.metrics.engagementScore) }} /></div>
                      </div>
                    </div>

                    {/* Footer: Badge + Rank */}
                    <div className="ss-pr-footer">
                      <span className="ss-pr-badge">{p.badge}</span>
                      <span className="ss-pr-rank">{p.rank}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Improvements */}
            <div className="ss-insights-grid">
              <div className="ss-insight-card ss-strengths">
                <h4>💪 Strengths</h4>
                {scoreData.strengths.map((s, i) => (
                  <div key={i} className="ss-insight-item">
                    <span className="ss-insight-check">✓</span>
                    <span>{s}</span>
                  </div>
                ))}
              </div>
              <div className="ss-insight-card ss-improvements">
                <h4>🎯 Grow Your Score</h4>
                {scoreData.improvements.map((imp, i) => (
                  <div key={i} className="ss-insight-item">
                    <span className="ss-insight-arrow">→</span>
                    <span>{imp}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Powered By Footer */}
            <div className="ss-powered-by">
              <span>Powered by <strong>Big Dash</strong> Social Intelligence • <strong>Marko AI</strong></span>
            </div>

            {/* Action Buttons */}
            <div className="ss-actions">
              <button className="ss-share-btn" onClick={handleShare}>
                <ShareIcon /> Share My Score
              </button>
              <button className="ss-recalc-btn" onClick={() => setScreen('connect')}>
                ↻ Recalculate
              </button>
            </div>

            {/* Share Panel — FB, IG, YT, Twitter */}
            {showSharePanel && (
              <div className="ss-share-panel">
                <h4>🔗 Share Your Social Score</h4>
                <p className="ss-share-desc">Share your score card on social media to flex your ranking!</p>
                <div className="ss-share-link-box">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl || 'Generating link...'}
                    className="ss-share-link-input"
                  />
                  <button
                    className="ss-copy-btn"
                    onClick={copyShareLink}
                    disabled={!shareUrl}
                  >
                    {copySuccess ? '✓ Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="ss-share-platforms-row">
                  {/* Twitter/X */}
                  <button
                    className="ss-share-platform-btn"
                    onClick={() => trackAndShare('twitter', `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedShareUrl}`)}
                    title="Share on Twitter"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                    <span>Twitter</span>
                  </button>

                  {/* Facebook */}
                  <button
                    className="ss-share-platform-btn"
                    onClick={() => trackAndShare('facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}&quote=${encodedText}`)}
                    title="Share on Facebook"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                    <span>Facebook</span>
                  </button>

                  {/* Instagram (opens story share intention) */}
                  <button
                    className="ss-share-platform-btn"
                    onClick={() => {
                      trackAndShare('instagram', shareUrl);
                      // Instagram doesn't have a web share API, copy the link for story sharing
                      navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
                      alert('Link copied! Paste it in your Instagram bio or story.');
                    }}
                    title="Share on Instagram"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                    <span>Instagram</span>
                  </button>

                  {/* YouTube (community post) */}
                  <button
                    className="ss-share-platform-btn"
                    onClick={() => {
                      trackAndShare('youtube', shareUrl);
                      navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
                      alert('Link copied! Share it in your YouTube community post or video description.');
                    }}
                    title="Share for YouTube"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                    <span>YouTube</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Helper Components
const ShareIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
);

function formatNum(n: number): string {
  if (n >= 1000000000) return (n / 1000000000).toFixed(1) + 'B';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toString();
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#00E676';
  if (score >= 60) return '#FFD700';
  if (score >= 40) return '#FFA500';
  return '#FF5252';
}

function platformIdFromName(name: string): string {
  const map: Record<string, string> = {
    'Instagram': 'instagram',
    'YouTube': 'youtube',
    'Facebook': 'facebook',
    'Facebook Page': 'facebook',
    'Twitter / X': 'twitter',
    'Twitter': 'twitter',
    'TikTok': 'tiktok',
  };
  return map[name] || name.toLowerCase();
}

export default SocialScoreModal;
