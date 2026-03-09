import fs from 'fs';

const restHtml = fs.readFileSync('tmp_rest.html', 'utf8');

// The restHtml contains <!-- EXPERIENCE ... down to the end of the body
// I need to convert its class= to className= and handle <iconify-icon ... class="..."></iconify-icon> to className="..."
// And self-closing tags like <img> and <input>.

let convertedRest = restHtml
    .replace(/class=/g, 'className=')
    .replace(/<!--.*?-->/g, '') // remove comments
    .replace(/<img(.*?)>/g, (match) => {
        if (match.endsWith('/>')) return match;
        return match.replace(/>$/, ' />');
    })
    .replace(/<input(.*?)>/g, (match) => {
        if (match.endsWith('/>')) return match;
        return match.replace(/>$/, ' />');
    })
    .replace(/style="([^"]*)"/g, (match, styleVal) => {
        // very basic inline style handling since there's barely any in the rest section
        if (styleVal.includes('animation-delay')) {
            const delay = styleVal.match(/animation-delay:\s*([^;]+)/)[1];
            return `style={{ animationDelay: '${delay.trim()}' }}`;
        }
        return match;
    });

const output = `
"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Script from "next/script";
import { ContainerScroll } from "@/components/ui/container-scroll-animation";

// --- DATA STRUCTURES (Exact from old JS) ---
const PLATFORMS = {
  instagram: {
    icon: 'lucide:instagram',
    live: true,
    followers: '85.0M', growth: '+1.2%',
    eng: '1.16%', engGrade: 'A-',
    reach: '247K', reachSub: 'Last 7 days',
    posts: '462',
    chart: { name: 'Instagram', trend: '+2.4% this week', engRate: '1.16%', rateSuffix: '%', reachText: 'Views / Reach', reachVal: '247K', reachSub2: 'Attribution modeled' },
    insights: [
      { color: 'bg-vik-red', title: 'Engagement surges on short-form', desc: 'Reels-style posts are outperforming baseline by 18% — prioritize 3x/week cadence.' },
      { color: 'bg-vik-cyan', title: 'Cross-platform synergy detected', desc: 'YouTube viewers exposed to Google Ads convert 20% higher. Sync campaign messaging.' },
      { color: 'bg-vik-purple', title: 'CPC trends rising', desc: 'Consider shifting spend to high-retention creatives to protect ROAS this week.' }
    ]
  },
  youtube: {
    icon: 'lucide:youtube',
    live: true,
    followers: '2.2M', growth: '+18.2%',
    eng: '5.6%', engGrade: 'B+',
    reach: '394.9M', reachSub: 'Last 7 days',
    posts: '1,204',
    chart: { name: 'YouTube', trend: '+18.2% this month', engRate: '5.6%', rateSuffix: '%', reachText: 'Views', reachVal: '394.9M', reachSub2: 'Cross-platform' },
    insights: [
      { color: 'bg-vik-red', title: 'Watch-time is the lever', desc: 'Optimize first 3 seconds; retention improvements correlate with higher reach.' },
      { color: 'bg-vik-cyan', title: 'Catalog compounding', desc: 'Top evergreen videos drive 46% of new subscriber growth over 30 days.' },
      { color: 'bg-vik-purple', title: 'Title + thumbnail pairing', desc: 'Variant B has a 68% higher probability of beating baseline CTR.' }
    ]
  },
  tiktok: {
    icon: 'simple-icons:tiktok',
    live: true,
    followers: '2.3M', growth: '+31.4%',
    eng: '3.4%', engGrade: 'A',
    reach: '479.2M', reachSub: 'Last 7 days',
    posts: '890',
    chart: { name: 'TikTok', trend: '+42% this week', engRate: '3.4%', rateSuffix: '%', reachText: 'Views', reachVal: '479.2M', reachSub2: 'Viral reach' },
    insights: [
      { color: 'bg-vik-red', title: 'Trend windows are short', desc: 'Ship trend-aligned creative within 24 hours to maximize distribution.' },
      { color: 'bg-vik-cyan', title: 'Hook density matters', desc: 'Add 2–3 pattern breaks per video to keep average watch time high.' },
      { color: 'bg-vik-purple', title: 'Repurpose winners', desc: 'Port top performers into Reels/Shorts with platform-native pacing.' }
    ]
  },
  facebook: {
    icon: 'lucide:facebook',
    live: false,
    followers: '26.6M', growth: '+0.1%',
    eng: '0.48%', engGrade: 'C+',
    reach: '247M', reachSub: 'Last 7 days',
    posts: '12k',
    chart: { name: 'Facebook', trend: '-2% this week', engRate: '0.48%', rateSuffix: '%', reachText: 'Reach', reachVal: '247M', reachSub2: 'Attribution modeled' },
    insights: [
      { color: 'bg-vik-red', title: 'Audience overlap detected', desc: 'Strong overlap with Instagram audiences — unify targeting and creative.' },
      { color: 'bg-vik-cyan', title: 'Comments drive distribution', desc: 'Ask a question in the caption to lift early interaction velocity.' },
      { color: 'bg-vik-purple', title: 'Creative fatigue', desc: 'Rotate primary visuals every 5–7 days to maintain CTR stability.' }
    ]
  },
  x: {
    icon: 'simple-icons:x',
    live: true,
    followers: '236.2K', growth: '+5.2%',
    eng: '2.8%', engGrade: 'B',
    reach: '7.6M', reachSub: 'Last 7 days',
    posts: '14k',
    chart: { name: 'X / Twitter', trend: '+12% this week', engRate: '2.8%', rateSuffix: '%', reachText: 'Impressions', reachVal: '7.6M', reachSub2: 'Attribution modeled' },
    insights: [
      { color: 'bg-vik-red', title: 'Timing clusters', desc: 'Your best engagement lands around 2 windows: 10–11am and 6–8pm.' },
      { color: 'bg-vik-cyan', title: 'Thread performance', desc: 'Threads with a strong first tweet yield 2.1x more profile clicks.' },
      { color: 'bg-vik-purple', title: 'Link strategy', desc: 'Use fewer outbound links early; increase after conversation velocity builds.' }
    ]
  }
};
const PLATFORM_KEYS = Object.keys(PLATFORMS);

function OriginalDashboardUI() {
  const [activeTab, setActiveTab] = useState('instagram');
  const [idx, setIdx] = useState(0);

  // Mouse tracking for hover effect precisely like old vanilla JS implementation
  const containerRef = useRef<HTMLDivElement>(null);
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    containerRef.current.style.setProperty('--mx', \`\${x}px\`);
    containerRef.current.style.setProperty('--my', \`\${y}px\`);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setIdx((prev) => {
        const next = (prev + 1) % PLATFORM_KEYS.length;
        setActiveTab(PLATFORM_KEYS[next]);
        return next;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const p = PLATFORMS[activeTab as keyof typeof PLATFORMS];

  return (
    <div className="w-full text-left" style={{ cursor: 'default' }}>
      <div 
        ref={containerRef}
        onMouseMove={handleMouseMove}
        className="glow-window noise" data-glow=""
        style={{ '--mx': '50%', '--my': '20%', width: '100%' } as React.CSSProperties}
      >
        <div className="glow-inner glass-panel rounded-3xl p-5 md:p-6 lg:p-8 bg-[#111]/80 backdrop-blur-xl border border-white/10 shadow-2xl relative">
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                <iconify-icon icon="lucide:layout-dashboard" className="text-white text-xl"></iconify-icon>
              </div>
              <div>
                <div className="font-semibold text-white">Unified Marketing Dashboard</div>
                <div className="text-xs text-vik-sub">All platforms • One view</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-vik-red opacity-60"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-vik-red"></span>
                </span>
                LIVE
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white">
                <iconify-icon icon="lucide:sparkles" className="text-vik-purple"></iconify-icon>
                Marko AI
              </span>
            </div>
          </div>

          {/* Platform bar */}
          <div className="mt-5 flex flex-wrap gap-2">
            {PLATFORM_KEYS.map((key) => {
              const plat = PLATFORMS[key as keyof typeof PLATFORMS];
              const isActive = activeTab === key;
              return (
                <button 
                  key={key}
                  onClick={() => { setActiveTab(key); setIdx(PLATFORM_KEYS.indexOf(key)); }}
                  type="button" 
                  className={\`platform-pill focus-ring px-3 py-2 rounded-xl text-xs font-semibold transition-colors \${isActive ? 'bg-vik-red/10 border-vik-red/35 text-white shadow-[0_0_18px_rgba(255,42,42,0.22)] border' : 'bg-white/5 border border-white/10 text-vik-sub hover:text-white'}\`}
                >
                  <span className="inline-flex items-center gap-2">
                    <iconify-icon icon={plat.icon} className={isActive ? 'text-white' : 'text-vik-sub'}></iconify-icon> 
                    <span className="capitalize">{key === 'x' ? 'X' : key}</span>
                  </span>
                </button>
              )
            })}
          </div>

          {/* Metric cards (auto-rotate/swaps) */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4" id="hero-metrics">
            <div className="metric-card rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent"></div>
              <div className="relative">
                <div className="text-xs text-vik-sub">Followers</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-white" key={p.followers + 'f'}>{p.followers}</div>
                <div className="mt-2 text-xs text-green-400 inline-flex items-center gap-1"><iconify-icon icon="lucide:arrow-up-right" className="text-sm"></iconify-icon> {p.chart.trend}</div>
              </div>
            </div>

            <div className="metric-card rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent"></div>
              <div className="relative">
                <div className="text-xs text-vik-sub">Engagement Rate</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-white" key={p.eng + 'e'}>{p.eng}</div>
                <div className="mt-2 text-xs text-vik-sub flex justify-between items-center w-full">
                  <span>Quality score: <span className="text-white font-semibold">{p.engGrade}</span></span>
                </div>
              </div>
            </div>

            <div className="metric-card rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent"></div>
              <div className="relative">
                <div className="text-xs text-vik-sub">{p.chart.reachText}</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-white" key={p.chart.reachVal + 'r'}>{p.chart.reachVal}</div>
                <div className="mt-2 text-xs text-vik-sub">{p.chart.reachSub2}</div>
              </div>
            </div>
          </div>

          {/* Lower panel: Marko AI Insights (animated swap) */}
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-3 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden flex flex-col min-h-[220px]">
              <div className="absolute inset-0 bg-gradient-to-br from-vik-purple/10 via-transparent to-transparent"></div>
              <div className="relative flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-vik-red/25 to-vik-purple/25 border border-white/10 flex items-center justify-center">
                      <iconify-icon icon="lucide:sparkles" className="text-white"></iconify-icon>
                    </div>
                    <div>
                      <div className="font-semibold text-white">Marko AI Insights</div>
                      <div className="text-xs text-vik-sub">Auto-generated recommendations</div>
                    </div>
                  </div>
                  <button type="button" className="focus-ring h-9 px-3 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold hover:bg-white/10 transition-colors text-white">Ask Marko</button>
                </div>

                <div className="mt-4 space-y-3 flex-1 overflow-y-auto">
                  {p.insights.map((ins, i) => (
                    <div key={activeTab + i} className="insight-row flex gap-3 items-start animate-[fadeUp_400ms_ease-in-out]" style={{ animationDelay: \`\${i * 100}ms\` }}>
                      <div className={\`mt-1 w-2.5 h-2.5 rounded-full \${ins.color} shadow-[0_0_14px_currentColor]\`}></div>
                      <div>
                        <div className="text-sm font-semibold text-white">{ins.title}</div>
                        <div className="text-xs text-vik-sub mt-0.5">{ins.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden flex flex-col min-h-[220px]">
              <div className="absolute inset-0 bg-gradient-to-br from-vik-red/10 via-transparent to-transparent"></div>
              <div className="relative flex-1 flex flex-col">
                <div className="flex items-center justify-between shrink-0">
                  <div>
                    <div className="text-sm font-semibold text-white">Connected Apps</div>
                    <div className="text-xs text-vik-sub">Data streams active</div>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-white/5 border border-white/10 text-vik-sub">5/5</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 shrink-0">
                  {['instagram', 'youtube', 'tiktok', 'facebook'].map(platKey => {
                    const isCurrent = activeTab === platKey;
                    return (
                      <div key={platKey} className={\`rounded-xl p-3 flex items-center gap-2 transition-colors \${isCurrent ? 'bg-vik-red/10 border border-vik-red/30' : 'bg-white/5 border border-white/10'}\`}>
                        <iconify-icon icon={PLATFORMS[platKey as keyof typeof PLATFORMS].icon} className="text-vik-sub"></iconify-icon>
                        <div className="text-xs text-vik-sub capitalize">{platKey}</div>
                      </div>
                    );
                  })}
                </div>

                <div className={\`mt-3 rounded-xl p-3 flex items-center justify-between shrink-0 transition-colors \${activeTab === 'x' ? 'bg-vik-red/10 border border-vik-red/30' : 'bg-white/5 border border-white/10'}\`}>
                  <div className="inline-flex items-center gap-2">
                    <iconify-icon icon="simple-icons:x" className="text-vik-sub"></iconify-icon>
                    <div className="text-xs text-vik-sub">X / Twitter</div>
                  </div>
                  <span className="text-[11px] text-green-400">Streaming</span>
                </div>

                <div className="mt-auto pt-3 text-xs text-vik-sub inline-flex items-center gap-2 shrink-0">
                  <iconify-icon icon="lucide:shield" className="text-vik-sub"></iconify-icon>
                  <span>Encrypted data processing</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
      
      <div className="mt-4 text-xs text-vik-sub flex items-center justify-between w-full max-w-full">
        <span></span>
        <span className="inline-flex items-center gap-2"><iconify-icon icon="lucide:refresh-cw" className="text-sm"></iconify-icon> Metrics rotate every ~5s</span>
      </div>
    </div>
  );
}

export default function LandingPreview() {
  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans relative overflow-x-hidden selection:bg-vik-purple/30">
      <Script src="https://code.iconify.design/iconify-icon/1.0.7/iconify-icon.min.js" strategy="afterInteractive" />

      {/* HEADER */}
      <header className="fixed top-0 left-0 w-full z-50 bg-[#050505]/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-vik-cyan/35 via-white/10 to-vik-red/20 blur-md opacity-80 group-hover:opacity-100 transition-opacity"></div>
              <div className="absolute inset-0 rounded-xl border border-white/10 bg-white/5"></div>
              <div className="absolute inset-0 rounded-xl flex items-center justify-center">
                <img src="/vikdash_logo.png" alt="VikDash" className="w-7 h-7 object-contain drop-shadow-[0_0_14px_rgba(0,217,255,0.35)] transition-all" />
              </div>
            </div>
            <div className="leading-tight text-left">
              <div className="text-xl font-semibold tracking-tight">VikDash</div>
              <div className="text-[11px] text-vik-sub">Marketing intelligence</div>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-vik-sub hover:text-white transition-colors">Features</a>
            <a href="#marco-ai" className="text-sm font-medium text-vik-sub hover:text-white transition-colors inline-flex items-center gap-1">
              Marko AI <iconify-icon icon="lucide:sparkles" className="text-vik-purple text-xs"></iconify-icon>
            </a>
            <a href="#experience" className="text-sm font-medium text-vik-sub hover:text-white transition-colors">Experience</a>
            <a href="#pricing" className="text-sm font-medium text-vik-sub hover:text-white transition-colors">Pricing</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden md:inline-flex h-10 px-4 rounded-lg text-sm font-medium text-white hover:text-vik-sub transition-colors items-center">Login</Link>
            <Link href="/login" className="inline-flex h-10 px-5 rounded-lg bg-vik-red hover:bg-[#ff4444] text-white text-sm font-semibold items-center justify-center shadow-[0_0_18px_rgba(255,42,42,0.30)] transition-all">
              Start Free
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION WITH CONTAINER SCROLL */}
      <main className="pt-20 relative px-4 md:px-0 z-10">
        <div className="absolute top-20 -left-24 w-[560px] h-[560px] bg-vik-red/10 rounded-full blur-[150px] pointer-events-none"></div>
        <div className="absolute -bottom-24 right-10 w-[720px] h-[720px] bg-vik-purple/10 rounded-full blur-[180px] pointer-events-none"></div>

        <div className="flex flex-col items-center justify-center overflow-hidden pb-[10vh] pt-[5vh] md:pt-[10vh]">
          {/* Note: ContainerScroll forces text-center on the title element internally. 
              To get a beautiful layout that mirrors desktop but uses the animation, we format the title block here nicely. */}
          <ContainerScroll
            titleComponent={
              <div className="mb-4 md:mb-12 flex flex-col items-center">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-vik-purple/30 bg-vik-purple/10 mb-6">
                  <iconify-icon icon="lucide:cpu" className="text-vik-purple text-sm"></iconify-icon>
                  <span className="text-xs font-semibold text-vik-purple tracking-wide uppercase">Powered by Marko AI</span>
                </div>
                
                {/* Hero Title Typography Fix */}
                <span className="block text-4xl md:text-[5rem] font-bold mt-1 leading-[1.05] tracking-tight text-white mb-2">
                  The Ultimate AI Marketing<br />
                  <span style={{ background: 'linear-gradient(135deg, #FFFFFF 0%, #9CA3AF 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    Intelligence Platform
                  </span><br />
                  <span className="text-white">for the AI Era</span>
                </span>
                
                <p className="mt-6 md:mt-8 text-lg lg:text-xl text-vik-sub leading-relaxed max-w-3xl mx-auto text-center font-normal">
                  Analyze marketing campaigns, track real-time social performance, and generate automated intelligence reports. Unify your entire digital footprint into one powerful, interactive dashboard.
                </p>

                <div className="mt-8 md:mt-10 flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="/login" className="h-14 px-8 rounded-xl bg-vik-red hover:bg-[#ff4444] text-white text-base font-semibold inline-flex items-center justify-center gap-2 shadow-[0_0_18px_rgba(255,42,42,0.30)] hover:shadow-[0_0_28px_rgba(255,42,42,0.5)] transition-all">
                    Start Free Analysis
                    <iconify-icon icon="lucide:arrow-right"></iconify-icon>
                  </Link>
                  <a href="#marco-ai" className="h-14 px-8 rounded-xl glass-panel bg-[rgba(17,17,17,0.62)] border border-[rgba(255,255,255,0.08)] backdrop-blur-md hover:bg-white/5 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-all">
                    Ask Marko AI
                    <iconify-icon icon="lucide:sparkles" className="text-vik-purple"></iconify-icon>
                  </a>
                </div>
              </div>
            }
          >
            <OriginalDashboardUI />
          </ContainerScroll>
        </div>

        {/* REST OF THE ORIGINAL PAGE CONTENT */}
        <div dangerouslySetInnerHTML={{ __html: \`${convertedRest.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\` }} />

      </main>
    </div>
  );
}
`;

fs.writeFileSync('src/components/LandingPreview.tsx', output);
console.log('Successfully wrote combined React component.');
