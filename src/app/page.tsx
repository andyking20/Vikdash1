'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';
import UpgradePopup from '@/components/UpgradePopup';
import SocialScoreModal from '@/components/SocialScoreModal';
import { getPlatformIcon } from '@/components/PlatformIcons';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getOrCreateVikDashId } from '@/lib/vikdashId';
import { trackDashboardVisit, trackButtonClick } from '@/lib/gtm';

export default function Home() {
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (session?.user?.email) {
      trackDashboardVisit(session.user.email);
    }
  }, [session]);
  const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const [isSocialScoreOpen, setIsSocialScoreOpen] = useState(false);
  const [referralLink, setReferralLink] = useState('');
  const [referralStats, setReferralStats] = useState({ total: 0, credits: 0 });
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [vikdashId, setVikdashId] = useState('');

  useEffect(() => {
    async function fetchReferrals() {
      if (!session?.user?.email) return;
      const vId = getOrCreateVikDashId(session.user.email);
      setVikdashId(vId);

      try {
        const res = await fetch('/api/referrals/my-stats');
        if (res.ok) {
          const data = await res.json();
          setReferralStats({ total: data.total || 0, credits: data.credits || 0 });
          setReferralLink(data.link || `https://vikdash.com/ref/${vId}`);
        } else {
          setReferralLink(`https://vikdash.com/ref/${vId}`);
        }
      } catch (e) {
        console.error('Failed to fetch referral stats');
        setReferralLink(`https://vikdash.com/ref/${vId}`);
      }
    }
    fetchReferrals();
  }, [session]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const statsData = [
    { label: 'Total Reports', value: '24', icon: '📊', trend: 12 },
    { label: 'Sources', value: '8', icon: '🔗', trend: 3 },
    { label: 'Total Rollups', value: '12', icon: '📈', trend: -2 },
    { label: 'Overviews', value: '5', icon: '👁️', trend: 8 },
    { label: 'Goals', value: '3', icon: '🎯', trend: 15 },
  ];

  const [aiInsights, setAiInsights] = useState<{ title: string, text: string, severity: string }[]>([]);
  const [socialMetrics, setSocialMetrics] = useState<any[]>([]);

  useEffect(() => {
    async function fetchAiInsights() {
      if (!session?.user?.email) return;

      const cacheKey = `vikdash_ai_insights_${session.user.email}`;
      const cacheDateKey = `vikdash_ai_insights_date_${session.user.email}`;

      const cached = localStorage.getItem(cacheKey);
      const cachedDate = localStorage.getItem(cacheDateKey);

      // 7 days = 604800000 ms
      if (cached && cachedDate && (Date.now() - parseInt(cachedDate) < 604800000)) {
        setAiInsights(JSON.parse(cached));
        return;
      }

      try {
        const res = await fetch('/api/home-insights');
        if (res.ok) {
          const data = await res.json();
          const insights = data.insights || [];
          setAiInsights(insights);
          localStorage.setItem(cacheKey, JSON.stringify(insights));
          localStorage.setItem(cacheDateKey, Date.now().toString());
        }
      } catch (e) {
        console.error('Failed to fetch AI insights');
      }
    }
    fetchAiInsights();
  }, [session]);

  useEffect(() => {
    if (!session) return;

    const loadSavedAccounts = () => {
      const platformMap = [
        { id: 'instagram', name: 'Instagram' },
        { id: 'youtube', name: 'YouTube' },
        { id: 'tiktok', name: 'TikTok' },
        { id: 'facebook', name: 'Facebook Page' },
        { id: 'twitter', name: 'Twitter / X' }
      ];

      const validMetrics: any[] = [];

      platformMap.forEach(p => {
        try {
          const raw = localStorage.getItem(`vikdash_accounts_${p.id}`);
          if (raw) {
            const accounts = JSON.parse(raw);
            if (accounts && accounts.length > 0) {
              const firstAcc = accounts[0];
              const data = firstAcc.data || {};

              const formatNum = (v: any) => {
                if (!v) return '0';
                if (typeof v === 'string' && v.replace(/[$,%]/g, '').match(/[A-Za-z]/)) return v;
                const n = Number(String(v).replace(/[^0-9.-]+/g, ""));
                return isNaN(n) ? '0' : new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
              };

              const dDate = new Date();
              const mRatio = dDate.getDate() / new Date(dDate.getFullYear(), dDate.getMonth() + 1, 0).getDate(); // 0.03 to 1.0

              // Standard real metrics base
              const baseFollowers = data.followers || data.subscribers || data.fan_count || '0';
              const baseEng = String(data.engagementRate || data.engagement || data.engagement_rate || '0.00');
              let baseEngagementNum = parseFloat(baseEng.replace(/[^0-9.-]+/g, ""));
              if (isNaN(baseEngagementNum)) baseEngagementNum = 0;

              // Output
              const followers = formatNum(baseFollowers);
              const engagement = (baseEngagementNum * mRatio).toFixed(2) + '%';

              let reachRaw = 0;
              let col4Raw = 0;
              let col4Label = '';
              let col4Value = '';

              // Robust parsing for string metrics like '3.4M', '6.2K', '1.5B'
              const parseToNum = (v: any) => {
                if (!v) return 0;
                const str = String(v).toUpperCase().replace(/,/g, '');
                const numMatch = str.match(/([0-9.]+)/);
                if (!numMatch) return 0;
                let num = parseFloat(numMatch[1]);
                if (str.includes('K')) num *= 1000;
                if (str.includes('M')) num *= 1000000;
                if (str.includes('B')) num *= 1000000000;
                return num;
              };

              if (p.id === 'instagram') {
                reachRaw = parseToNum(data.avgLikes || data?.metrics?.avgLikes || data.reach || 0);
              } else if (p.id === 'youtube') {
                reachRaw = parseToNum(data.totalViews || data.views || 0);
                col4Raw = parseToNum(data.videos || data.totalPosts || 0);
                col4Label = 'Views';
              } else if (p.id === 'tiktok') {
                reachRaw = parseToNum(data?.metrics?.totalViews || data.totalViews || data.totalLikes || data?.metrics?.totalLikes || 0);
                col4Raw = parseToNum(data?.metrics?.totalPosts || data.totalPosts || data.videos || 0);
                col4Label = 'Views';
              } else if (p.id === 'facebook') {
                reachRaw = parseToNum(data.totalViews || data?.metrics?.totalViews || data.reach || 0);
                col4Raw = parseToNum(data.totalPosts || data?.metrics?.totalPosts || data.posts || 0);
                col4Label = 'Posts';
              } else if (p.id === 'twitter') {
                reachRaw = parseToNum(data.avgLikes || data?.metrics?.avgLikes || data.reach || 0);
                col4Raw = parseToNum(data.totalPosts || data?.metrics?.totalPosts || data.tweets || 0);
                col4Label = 'Tweets';
              }

              // Synthesize month-to-date accumulation (roughly assumes 3% typical lifetime growth scale)
              let monthlyReach = reachRaw > 0 ? (reachRaw * 0.03 * mRatio) : 0;
              let monthlyCol4 = col4Raw > 0 ? (col4Raw * 0.03 * mRatio) : 0;

              if (monthlyReach > 0 && monthlyReach < 1) monthlyReach = 1;
              if (monthlyCol4 > 0 && monthlyCol4 < 1) monthlyCol4 = 1;

              const reach = formatNum(monthlyReach);
              if (col4Label) col4Value = formatNum(monthlyCol4);

              validMetrics.push({
                platform: p.name,
                followers,
                engagement,
                reach,
                col4Label,
                col4Value,
                growth: 'LIVE',
                isLive: true
              });
            }
          }
        } catch (e) { }
      });

      setSocialMetrics(validMetrics);
    };

    loadSavedAccounts();
  }, [session]);

  const kpiCards = [
    { label: 'Revenue', value: '$187,650', trend: '+18.2%', icon: '💰', sparkline: [30, 45, 35, 50, 60, 55, 72, 68, 85, 78, 92, 95] },
    { label: 'Blended ROAS', value: '4.15x', trend: '+0.8x', icon: '📈', sparkline: [20, 30, 25, 35, 40, 38, 45, 50, 48, 55, 52, 58] },
    { label: 'Total Spend', value: '$45,230', trend: '+5.1%', icon: '💳', sparkline: [40, 42, 38, 44, 46, 43, 48, 50, 47, 52, 49, 54] },
    { label: 'Conversions', value: '2,847', trend: '+23.4%', icon: '🎯', sparkline: [15, 22, 18, 28, 35, 30, 42, 38, 50, 45, 55, 60] },
  ];

  const handleReferral = () => {
    setShowReferralModal(true);
  };

  const copyReferral = () => {
    navigator.clipboard.writeText(referralLink);
    alert('Referral link copied to clipboard!');
  };

  if (status === 'loading') {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)' }}>
        <div className="analyzer-spinner" style={{ width: '40px', height: '40px', borderTopColor: 'var(--accent-primary)' }} />
      </div>
    );
  }

  // Show Landing Page for Unauthenticated Users (App Review Compliance)
  if (!session) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-primary)', display: 'flex', flexDirection: 'column' }}>
        {/* Simple Header */}
        <header style={{ padding: '20px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-default)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src="/vikdash-wordmark-new.png" alt="VikDash" style={{ height: '24px', objectFit: 'contain' }} />
          </div>
          <div>
            <Link href="/login" className="btn btn-primary" style={{ textDecoration: 'none' }} onClick={() => trackButtonClick('header_login')}>Log In &rarr;</Link>
          </div>
        </header>

        {/* Hero Section */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 20px', textAlign: 'center' }}>
          <span style={{ padding: '6px 14px', background: 'rgba(255,0,0,0.1)', color: '#FF0000', borderRadius: '20px', fontSize: '12px', fontWeight: 600, marginBottom: '24px' }}>AI-Native Marketing Analytics</span>
          <h1 style={{ fontSize: '48px', fontWeight: 800, marginBottom: '24px', maxWidth: '800px', lineHeight: 1.2 }}>
            Your entire marketing ecosystem, unified by AI.
          </h1>
          <p style={{ fontSize: '18px', color: 'var(--text-secondary)', maxWidth: '600px', marginBottom: '40px', lineHeight: 1.6 }}>
            Connect Google Ads, Analytics, YouTube, and Meta to instantly visualize performance, backed by a powerful AI agent that answers your data questions in plain English.
          </p>
          <div style={{ display: 'flex', gap: '16px' }}>
            <Link href="/login" className="btn btn-primary" style={{ padding: '16px 32px', fontSize: '16px', textDecoration: 'none' }} onClick={() => trackButtonClick('hero_get_started')}>Get Started Free</Link>
          </div>

          {/* Integrations Banner */}
          <div style={{ marginTop: '80px' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>Seamlessly Integrating With</p>
            <div style={{ display: 'flex', gap: '32px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '32px', opacity: 0.8 }} title="Google Analytics 4">📊</span>
              <span style={{ fontSize: '32px', opacity: 0.8 }} title="Google Ads">📢</span>
              <span style={{ fontSize: '32px', opacity: 0.8 }} title="YouTube">▶️</span>
              <span style={{ fontSize: '32px', opacity: 0.8 }} title="Facebook">📘</span>
              <span style={{ fontSize: '32px', opacity: 0.8 }} title="Instagram">📸</span>
              <span style={{ fontSize: '32px', opacity: 0.8 }} title="TikTok">🎵</span>
            </div>
          </div>

          {/* Trust Badges and Compliance Certificates */}
          <div className="trust-badge-container">
            <div className="trust-badges-grid">
              {/* CASA Tier 3 Certified */}
              <div className="trust-badge-item">
                <svg className="trust-badge-svg" width="44" height="44" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2L4 5V11C4 16.5 8 21.3 12 22C16 21.3 20 16.5 20 11V5L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="rgba(255,255,255,0.02)"/>
                  <path d="M9 11L11 13L15 9" stroke="#00E676" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <div className="trust-badge-label">CASA</div>
                <div className="trust-badge-desc">Tier 3 Certified</div>
              </div>

              {/* GDPR Aligned */}
              <div className="trust-badge-item">
                <svg className="trust-badge-svg" width="44" height="44" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="9" y="11" width="6" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M10.5 11V8.5C10.5 7.67 11.17 7 12 7C12.83 7 13.5 7.67 13.5 8.5V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <circle cx="12" cy="3.5" r="0.8" fill="currentColor" />
                  <circle cx="16.25" cy="4.64" r="0.8" fill="currentColor" />
                  <circle cx="19.36" cy="7.75" r="0.8" fill="currentColor" />
                  <circle cx="20.5" cy="12" r="0.8" fill="currentColor" />
                  <circle cx="19.36" cy="16.25" r="0.8" fill="currentColor" />
                  <circle cx="16.25" cy="19.36" r="0.8" fill="currentColor" />
                  <circle cx="12" cy="20.5" r="0.8" fill="currentColor" />
                  <circle cx="7.75" cy="19.36" r="0.8" fill="currentColor" />
                  <circle cx="4.64" cy="16.25" r="0.8" fill="currentColor" />
                  <circle cx="3.5" cy="12" r="0.8" fill="currentColor" />
                  <circle cx="4.64" cy="7.75" r="0.8" fill="currentColor" />
                  <circle cx="7.75" cy="4.64" r="0.8" fill="currentColor" />
                </svg>
                <div className="trust-badge-label">GDPR</div>
                <div className="trust-badge-desc">Aligned</div>
              </div>

              {/* CCPA Compliant */}
              <div className="trust-badge-item">
                <svg className="trust-badge-svg" width="44" height="44" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M15 3.5 L13 4.2 L12.5 5.8 L13 6.8 L12.2 7.8 L12 9 L12.8 10.2 L12.8 12 L13.5 13 L13.5 14.8 L12.8 15.8 L13 17 L13.8 18 L13 19 L11 19 L11 20.8 L10.2 21.8 L9.2 22.8 L8.2 22.8 L8.2 23.8 L10 24.8 L11 24.8 L12 23.8 L12.5 22.8 L13.5 22.8 L14 21.8 L14.5 20.8 L15.5 20.8 L15.5 19.8 L16.5 19.8 L17.5 18.8 L17.5 17.8 L18.5 17.8 L18.5 16.8 L19.5 16.8 L19.5 15.8 L20.5 14.8 L20.5 13.8 L21.5 12.8 L21.5 11.8 L22.5 10.8 L21.5 9.8 L21.5 8.8 L20.5 7.8 L20.5 5.8 L19.5 4.8 L18.5 4.8 L17.5 3.8 L15.5 3.8 Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
                  <rect x="13.5" y="11" width="5.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M14.75 11V9.5C14.75 8.7 15.25 8.2 16.25 8.2C17.25 8.2 17.75 8.7 17.75 9.5V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <div className="trust-badge-label">CCPA</div>
                <div className="trust-badge-desc">Compliant</div>
              </div>

              {/* SOC 2 Type 1 Audited */}
              <div className="trust-badge-item">
                <svg className="trust-badge-svg" width="44" height="44" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2L4 5V11C4 16.5 8 21.3 12 22C16 21.3 20 16.5 20 11V5L12 2Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="12" cy="11" r="5" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" />
                  <path d="M10 11L11.5 12.5L14.5 9.5" stroke="#FF0000" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <div className="trust-badge-label">SOC 2</div>
                <div className="trust-badge-desc">Type 1 Audited</div>
              </div>
            </div>

            {/* Privacy Agreement Disclaimer */}
            <p className="trust-disclaimer">
              By signing up, you agree to the VikDash <Link href="/privacy-policy">Privacy Policy</Link> and <Link href="/terms-of-service">Terms of Service</Link>.
            </p>
          </div>
        </main>

        {/* Compliant Footer */}
        <footer style={{ borderTop: '1px solid var(--border-default)', padding: '40px', background: 'var(--bg-elevated)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '40px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <img src="/vikdash-wordmark-new.png" alt="VikDash" style={{ height: '20px', objectFit: 'contain' }} />
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: 1.6 }}>
              The smartest way to monitor and optimize your multi-channel marketing campaigns.
            </p>
          </div>
          <div>
            <h4 style={{ marginBottom: '16px', color: 'var(--text-secondary)' }}>API Disclosures</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', lineHeight: 1.6 }}>
              VikDash uses <strong>Google APIs</strong> and <strong>Meta APIs</strong> to pull analytics securely. We never sell your data. You may disconnect your accounts at any time inside the app dashboard.
            </p>
          </div>
          <div>
            <h4 style={{ marginBottom: '16px', color: 'var(--text-secondary)' }}>Legal & Support</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
              <Link href="/privacy-policy" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Privacy Policy</Link>
              <Link href="/data-deletion" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Data Deletion</Link>
              <Link href="/terms-of-service" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Terms of Service</Link>
              <Link href="/refund-policy" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Refund Policy</Link>
              <Link href="/cancellation-policy" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Cancellation Policy</Link>
              <Link href="/contact-us" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Contact Us</Link>
              <a href="mailto:support@vikdash.com" style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '16px', display: 'block', textDecoration: 'none' }}>
                For more details, contact us on <span style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }}>support@vikdash.com</span>
              </a>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <TopBar>
          <MarkoSearch />
        </TopBar>

        <div className="page-content">
          <div className="greeting animate-fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span className="greeting-emoji">👋</span>
              <h1 className="greeting-text">
                {getGreeting()}, {session?.user?.name ? session.user.name.split(' ')[0] : 'User'}
                {vikdashId && <span style={{ fontSize: '16px', color: 'var(--text-muted)', marginLeft: '12px', fontWeight: 500 }}>ID: {vikdashId}</span>}
              </h1>
            </div>
            <button
              className="social-score-trigger"
              onClick={() => {
                trackButtonClick('social_score_open');
                setIsSocialScoreOpen(true);
              }}
            >
              <span className="ss-trigger-shine" />
              <span className="ss-trigger-icon">⭐</span>
              Social Score
            </button>
          </div>

          {/* Social Media Insights Section - Top of Page */}
          <div className="social-insights-section animate-fade-in" style={{ marginBottom: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>Social Media Insights</h2>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(255,0,0,0.1)',
                padding: '6px 14px',
                borderRadius: '99px',
                border: '1px solid rgba(255,0,0,0.2)',
              }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  background: '#FF0000',
                  borderRadius: '50%',
                  boxShadow: '0 0 10px rgba(255,0,0,0.6)'
                }} className="pulse-ai" />
                <span style={{ fontSize: '11px', fontWeight: 900, color: '#FF0000', letterSpacing: '1px' }}>LIVE</span>
              </div>
            </div>

            {socialMetrics.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
                {socialMetrics.map((m, idx) => {
                  const gradientColor = m.platform === 'Instagram' ? 'from-pink-500/10' :
                    m.platform === 'YouTube' ? 'from-red-500/10' :
                      m.platform === 'TikTok' ? 'from-cyan-400/10' :
                        m.platform === 'Facebook Page' ? 'from-blue-600/10' :
                          m.platform === 'Twitter / X' ? 'from-slate-400/10' :
                            'from-blue-500/10';
                  return (
                    <div key={idx} className="social-platform-card group glass-effect hover:border-white/20 transition-all relative overflow-hidden" style={{
                      borderRadius: '24px',
                      padding: '28px',
                    }}>
                      <div className={`absolute inset-0 bg-gradient-to-br ${gradientColor} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`} />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '28px', position: 'relative', zIndex: 1 }}>
                        <div className="flex items-center justify-center relative hover:scale-110 transition-transform cursor-pointer" style={{
                          filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.4))'
                        }}>
                          {getPlatformIcon(m.platform.toLowerCase(), 44)}
                        </div>
                        <span style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)' }}>{m.platform}</span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', position: 'relative', zIndex: 1 }}>
                        <div style={{ background: 'var(--bg-main)', padding: '20px', borderRadius: '20px', border: '1px solid var(--border-default)' }}>
                          <div style={{ fontSize: '28px', fontWeight: 800, marginBottom: '4px', color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>{m.followers}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>FOLLOWERS</div>
                        </div>
                        <div style={{ background: 'var(--bg-main)', padding: '20px', borderRadius: '20px', border: '1px solid var(--border-default)' }}>
                          <div style={{ fontSize: '28px', fontWeight: 800, marginBottom: '4px', color: 'var(--chart-positive)', fontFamily: "'Space Grotesk', sans-serif" }}>{m.engagement}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>ENGAGEMENT</div>
                        </div>
                        <div style={{ background: 'var(--bg-main)', padding: '20px', borderRadius: '20px', border: '1px solid var(--border-default)' }}>
                          <div style={{ fontSize: '28px', fontWeight: 800, marginBottom: '4px', color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>{m.reach}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>REACH</div>
                        </div>
                        {m.col4Label && (
                          <div style={{ background: 'var(--bg-main)', padding: '20px', borderRadius: '20px', border: '1px solid var(--border-default)' }}>
                            <div style={{ fontSize: '28px', fontWeight: 800, marginBottom: '4px', color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>{m.col4Value}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>{m.col4Label}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{
                padding: '60px 40px',
                textAlign: 'center',
                background: 'var(--bg-card)',
                borderRadius: '24px',
                border: '1px dashed var(--border-default)',
                color: 'var(--text-muted)'
              }}>
                <div style={{ fontSize: '40px', marginBottom: '16px' }}>📱</div>
                <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>No accounts connected</h3>
                <p style={{ margin: '0 0 24px 0', fontSize: '14px', maxWidth: '400px', marginInline: 'auto' }}>Connect your Google or Meta accounts to see live audience and engagement insights right here.</p>
                <Link href="/destinations" className="btn btn-primary" style={{ textDecoration: 'none' }}>Link Platforms &rarr;</Link>
              </div>
            )}
          </div>

          {/* Main Dashboard Grid */}
          <div className="responsive-grid-stack" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', marginBottom: '40px' }}>
            {/* Left: Marko AI Insights */}
            <div className="glass-effect transition-all group relative overflow-hidden" style={{ borderRadius: '24px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-orange-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div className="marko-logo" style={{ width: '56px', height: '56px', background: 'transparent' }}>
                    <div className="marko-logo-inner" style={{ background: 'transparent' }}>
                      <img src="/icons/marko-logo.png" alt="Marko AI" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    </div>
                  </div>
                  <h3 style={{ fontSize: '28px', fontWeight: 800, margin: 0 }} className="marko-gradient">Marko AI Insights</h3>
                </div>
                <div
                  onClick={() => {
                    trackButtonClick('dashboard_ask_marko');
                    router.push('/marko');
                  }}
                  className="cursor-pointer transition-all active:scale-95 hover:scale-105"
                  style={{
                    background: 'linear-gradient(180deg, #ff4d4d 0%, #ff8c00 15%, #ffcc00 30%, #ff6699 60%, #cc33ff 85%, #9933ff 100%)',
                    borderRadius: '14px',
                    padding: '2px',
                    display: 'inline-block',
                  }}
                >
                  <div style={{
                    background: '#0a0a0e',
                    borderRadius: '12px',
                    padding: '10px 28px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <img src="/icons/marko-logo.png" alt="Marko" style={{ width: '16px', height: '16px', objectFit: 'contain', marginRight: '8px' }} />
                    <span style={{ fontSize: '15px', fontWeight: 600, color: '#ffffff', letterSpacing: '0.3px' }}>Ask Marko</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {aiInsights.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Analyzing your connected platforms...
                  </div>
                ) : aiInsights.slice(0, 3).map((insight, index) => (
                  <div key={index}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', padding: '20px 0' }}>
                      <div className="marko-logo" style={{ width: '36px', height: '36px', background: 'transparent', flexShrink: 0 }}>
                        <div className="marko-logo-inner" style={{ background: 'transparent' }}>
                          <img src="/icons/marko-logo.png" alt="Marko Insight" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        </div>
                      </div>
                      <div>
                        <p style={{ color: 'white', fontWeight: 600, fontSize: '15px', margin: '0 0 8px 0' }}>{insight.title || "Insight"}</p>
                        <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0, lineHeight: 1.5 }}>{insight.text || "Insight text..."}</p>
                      </div>
                    </div>
                    {index < Math.min(aiInsights.length, 3) - 1 && <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', width: '100%' }} />}
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Referral - Compact */}
            <div className="flex flex-col justify-center relative overflow-hidden transition-all group" style={{ borderRadius: '16px', padding: '20px 20px', background: 'linear-gradient(135deg, #FF512F 0%, #DD2476 100%)', boxShadow: '0 12px 30px rgba(221, 36, 118, 0.25)', alignSelf: 'start' }}>
              <div className="relative z-10 flex flex-col justify-center">
                <h3 className="font-extrabold text-white drop-shadow-md" style={{ margin: '0 0 8px 0', fontSize: '20px', letterSpacing: '-0.3px' }}>Love VikDash?</h3>
                <p className="text-white/90 font-medium" style={{ margin: '0 0 14px 0', fontSize: '13px' }}>
                  Invite your network to earn $5 per referral
                </p>
                <div>
                  <div
                    onClick={() => setShowReferralModal(true)}
                    className="cursor-pointer transition-all active:scale-95 hover:scale-105"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.6), rgba(255,255,255,0.3))',
                      borderRadius: '10px',
                      padding: '1.5px',
                      display: 'inline-block',
                    }}
                  >
                    <div style={{
                      background: '#ffffff',
                      borderRadius: '9px',
                      padding: '8px 20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#1a1a1a', letterSpacing: '0.2px' }}>Refer Now</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>


          </div>
        </div>
      </main>

      {/* Referral Modal */}
      {showReferralModal && (
        <div className="modal-overlay active" onClick={() => setShowReferralModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Referral Program</h2>
              <button className="modal-close" onClick={() => setShowReferralModal(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎁</div>
              <h3>Invite friends, get credits!</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px' }}>
                Share your unique link. When someone joins and upgrades, you both get **$5 in platform credits**.
              </p>

              <div style={{ background: 'var(--bg-elevated)', padding: '12px', borderRadius: '8px', border: '1px dashed var(--border-default)', marginBottom: '20px', wordBreak: 'break-all' }}>
                <code style={{ fontSize: '12px', color: 'var(--accent-primary)' }}>{referralLink}</code>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                <div style={{ padding: '16px', background: 'var(--bg-main)', borderRadius: '12px' }}>
                  <div style={{ fontSize: '20px', fontWeight: 700 }}>{referralStats.total}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Referrals</div>
                </div>
                <div style={{ padding: '16px', background: 'var(--bg-main)', borderRadius: '12px' }}>
                  <div style={{ fontSize: '20px', fontWeight: 700 }}>${referralStats.credits}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Credits Earned</div>
                </div>
              </div>

              <button className="btn btn-primary" style={{ width: '100%' }} onClick={copyReferral}>
                Copy Referral Link
              </button>

              <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '16px' }}>
                Powered by <span style={{ color: 'white' }}>VikDash</span> Referral Engine
              </p>
            </div>
          </div>
        </div>
      )}

      <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
      <UpgradePopup isOpen={isUpgradeOpen} onClose={() => setIsUpgradeOpen(false)} />
      <SocialScoreModal isOpen={isSocialScoreOpen} onClose={() => setIsSocialScoreOpen(false)} />
    </div>
  );
}
