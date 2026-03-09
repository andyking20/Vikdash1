"use client";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Script from "next/script";
import ExperienceGrid from "@/components/ExperienceGrid";

// --- Type declarations for iconify-icon web component ---
declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace JSX {
        interface IntrinsicElements {
            "iconify-icon": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement> & { icon: string }, HTMLElement>;
        }
    }
}

// --- DATA STRUCTURES (Exact from old JS) ---
const PLATFORMS: Record<string, {
    icon: string; live: boolean; followers: string; growth: string;
    eng: string; engGrade: string; reach: string; reachSub: string; posts: string;
    chart: { name: string; trend: string; engRate: string; rateSuffix: string; reachText: string; reachVal: string; reachSub2: string };
    insights: { color: string; title: string; desc: string }[];
}> = {
    instagram: {
        icon: 'lucide:instagram', live: true,
        followers: '85.0M', growth: '+1.2%',
        eng: '1.16%', engGrade: 'A-',
        reach: '247K', reachSub: 'Last 7 days', posts: '462',
        chart: { name: 'Instagram', trend: '+2.4% this week', engRate: '1.16%', rateSuffix: '%', reachText: 'Views / Reach', reachVal: '247K', reachSub2: 'Attribution modeled' },
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Engagement surges on short-form', desc: 'Reels-style posts are outperforming baseline by 18% — prioritize 3x/week cadence.' },
            { color: 'bg-[#00D9FF]', title: 'Cross-platform synergy detected', desc: 'YouTube viewers exposed to Google Ads convert 20% higher. Sync campaign messaging.' },
            { color: 'bg-[#7B61FF]', title: 'CPC trends rising', desc: 'Consider shifting spend to high-retention creatives to protect ROAS this week.' }
        ]
    },
    youtube: {
        icon: 'lucide:youtube', live: true,
        followers: '2.2M', growth: '+18.2%',
        eng: '5.6%', engGrade: 'B+',
        reach: '394.9M', reachSub: 'Last 7 days', posts: '1,204',
        chart: { name: 'YouTube', trend: '+18.2% this month', engRate: '5.6%', rateSuffix: '%', reachText: 'Views', reachVal: '394.9M', reachSub2: 'Cross-platform' },
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Watch-time is the lever', desc: 'Optimize first 3 seconds; retention improvements correlate with higher reach.' },
            { color: 'bg-[#00D9FF]', title: 'Catalog compounding', desc: 'Top evergreen videos drive 46% of new subscriber growth over 30 days.' },
            { color: 'bg-[#7B61FF]', title: 'Title + thumbnail pairing', desc: 'Variant B has a 68% higher probability of beating baseline CTR.' }
        ]
    },
    tiktok: {
        icon: 'simple-icons:tiktok', live: true,
        followers: '2.3M', growth: '+31.4%',
        eng: '3.4%', engGrade: 'A',
        reach: '479.2M', reachSub: 'Last 7 days', posts: '890',
        chart: { name: 'TikTok', trend: '+42% this week', engRate: '3.4%', rateSuffix: '%', reachText: 'Views', reachVal: '479.2M', reachSub2: 'Viral reach' },
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Trend windows are short', desc: 'Ship trend-aligned creative within 24 hours to maximize distribution.' },
            { color: 'bg-[#00D9FF]', title: 'Hook density matters', desc: 'Add 2–3 pattern breaks per video to keep average watch time high.' },
            { color: 'bg-[#7B61FF]', title: 'Repurpose winners', desc: 'Port top performers into Reels/Shorts with platform-native pacing.' }
        ]
    },
    facebook: {
        icon: 'lucide:facebook', live: false,
        followers: '26.6M', growth: '+0.1%',
        eng: '0.48%', engGrade: 'C+',
        reach: '247M', reachSub: 'Last 7 days', posts: '12k',
        chart: { name: 'Facebook', trend: '-2% this week', engRate: '0.48%', rateSuffix: '%', reachText: 'Reach', reachVal: '247M', reachSub2: 'Attribution modeled' },
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Audience overlap detected', desc: 'Strong overlap with Instagram audiences — unify targeting and creative.' },
            { color: 'bg-[#00D9FF]', title: 'Comments drive distribution', desc: 'Ask a question in the caption to lift early interaction velocity.' },
            { color: 'bg-[#7B61FF]', title: 'Creative fatigue', desc: 'Rotate primary visuals every 5–7 days to maintain CTR stability.' }
        ]
    },
    x: {
        icon: 'simple-icons:x', live: true,
        followers: '236.2K', growth: '+5.2%',
        eng: '2.8%', engGrade: 'B',
        reach: '7.6M', reachSub: 'Last 7 days', posts: '14k',
        chart: { name: 'X / Twitter', trend: '+12% this week', engRate: '2.8%', rateSuffix: '%', reachText: 'Total Reach', reachVal: '7.6M', reachSub2: 'Attribution modeled' },
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Timing clusters', desc: 'Your best engagement lands around 2 windows: 10–11am and 6–8pm.' },
            { color: 'bg-[#00D9FF]', title: 'Thread performance', desc: 'Threads with a strong first tweet yield 2.1x more profile clicks.' },
            { color: 'bg-[#7B61FF]', title: 'Link strategy', desc: 'Use fewer outbound links early; increase after conversation velocity builds.' }
        ]
    }
};
const PLATFORM_KEYS = ['instagram', 'youtube', 'tiktok', 'facebook', 'x'];

function OriginalDashboardUI() {
    const [activeTab, setActiveTab] = useState('x');
    const containerRef = useRef<HTMLDivElement>(null);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        containerRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        containerRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
    };

    useEffect(() => {
        let i = 0;
        const timer = setInterval(() => {
            i = (i + 1) % PLATFORM_KEYS.length;
            setActiveTab(PLATFORM_KEYS[i]);
        }, 5000);
        return () => clearInterval(timer);
    }, []);

    const p = PLATFORMS[activeTab];

    return (
        <>
            <div ref={containerRef} onMouseMove={handleMouseMove}
                style={{ '--mx': '50%', '--my': '20%' } as React.CSSProperties}>
                <div className="glow-inner glass-panel rounded-3xl p-5 md:p-6 lg:p-8 relative">

                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                                <iconify-icon icon="lucide:layout-dashboard" className="text-white text-xl"></iconify-icon>
                            </div>
                            <div>
                                <div className="font-semibold text-white">Unified Marketing Dashboard</div>
                                <div className="text-xs text-[#9CA3AF]">All platforms • One view</div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white">
                                <span className="relative flex h-2.5 w-2.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF2A2A] opacity-60"></span>
                                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FF2A2A]"></span>
                                </span>LIVE
                            </span>
                            <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white">
                                <iconify-icon icon="lucide:sparkles" className="text-[#FF2A2A]"></iconify-icon>Marko AI
                            </span>
                        </div>
                    </div>

                    {/* Platform tabs */}
                    <div className="mt-5 flex flex-wrap gap-2">
                        {PLATFORM_KEYS.map((key) => {
                            const plat = PLATFORMS[key];
                            const isActive = activeTab === key;
                            return (
                                <button key={key} onClick={() => setActiveTab(key)} type="button"
                                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${isActive ? 'bg-[#FF2A2A]/10 border-[#FF2A2A]/35 text-white shadow-[0_0_18px_rgba(255,42,42,0.22)] border' : 'bg-white/5 border border-white/10 text-[#9CA3AF] hover:text-white'}`}>
                                    <span className="inline-flex items-center gap-2">
                                        <iconify-icon icon={plat.icon} className={isActive ? 'text-white' : 'text-[#9CA3AF]'}></iconify-icon>
                                        <span className="capitalize">{key === 'x' ? 'X' : key}</span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Metric cards */}
                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden transition-all duration-300">
                            <div className="relative">
                                <div className="text-xs text-[#9CA3AF]">Followers</div>
                                <div className="mt-1 text-2xl font-semibold tabular-nums text-white">{p.followers}</div>
                                <div className="mt-2 text-xs text-green-400 inline-flex items-center gap-1">
                                    <iconify-icon icon="lucide:arrow-up-right" className="text-sm"></iconify-icon>{p.chart.trend}
                                </div>
                            </div>
                        </div>
                        <div className="rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden transition-all duration-300">
                            <div className="relative">
                                <div className="text-xs text-[#9CA3AF]">Engagement Rate</div>
                                <div className="mt-1 text-2xl font-semibold tabular-nums text-white">{p.eng}</div>
                                <div className="mt-2 text-xs text-[#9CA3AF]">Quality score: <span className="text-white font-semibold">{p.engGrade}</span></div>
                            </div>
                        </div>
                        <div className="rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden transition-all duration-300">
                            <div className="relative">
                                <div className="text-xs text-[#9CA3AF]">{p.chart.reachText}</div>
                                <div className="mt-1 text-2xl font-semibold tabular-nums text-white">{p.chart.reachVal}</div>
                                <div className="mt-2 text-xs text-[#9CA3AF]">{p.chart.reachSub2}</div>
                            </div>
                        </div>
                    </div>

                    {/* Marko AI Insights + Connected Apps */}
                    <div className="mt-5 grid grid-cols-1 lg:grid-cols-5 gap-4">
                        <div className="lg:col-span-3 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden flex flex-col min-h-[220px]">
                            <div className="absolute inset-0 bg-gradient-to-br from-[#FF2A2A]/10 via-transparent to-transparent"></div>
                            <div className="relative flex-1 flex flex-col">
                                <div className="flex items-center justify-between">
                                    <div className="inline-flex items-center gap-2">
                                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF2A2A]/25 to-[#FF2A2A]/25 border border-white/10 flex items-center justify-center">
                                            <iconify-icon icon="lucide:sparkles" className="text-white"></iconify-icon>
                                        </div>
                                        <div>
                                            <div className="font-semibold text-white">Marko AI Insights</div>
                                            <div className="text-xs text-[#9CA3AF]">Auto-generated recommendations</div>
                                        </div>
                                    </div>
                                    <button type="button" className="h-9 px-3 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold hover:bg-white/10 transition-colors text-white">Ask Marko</button>
                                </div>
                                <div className="mt-4 space-y-3 flex-1 overflow-y-auto">
                                    {p.insights.map((ins, i) => (
                                        <div key={activeTab + i} className="flex gap-3 items-start" style={{ animation: `fadeUp 400ms ease-in-out ${i * 100}ms both` }}>
                                            <div className={`mt-1 w-2.5 h-2.5 rounded-full ${ins.color} shadow-[0_0_14px_currentColor]`}></div>
                                            <div>
                                                <div className="text-sm font-semibold text-white">{ins.title}</div>
                                                <div className="text-xs text-[#9CA3AF] mt-0.5">{ins.desc}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="lg:col-span-2 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4 relative overflow-hidden flex flex-col min-h-[220px]">
                            <div className="absolute inset-0 bg-gradient-to-br from-[#FF2A2A]/10 via-transparent to-transparent"></div>
                            <div className="relative flex-1 flex flex-col">
                                <div className="flex items-center justify-between shrink-0">
                                    <div>
                                        <div className="text-sm font-semibold text-white">Connected Apps</div>
                                        <div className="text-xs text-[#9CA3AF]">Data streams active</div>
                                    </div>
                                    <span className="text-xs px-2 py-1 rounded-full bg-white/5 border border-white/10 text-[#9CA3AF]">5/5</span>
                                </div>
                                <div className="mt-4 grid grid-cols-2 gap-3 shrink-0">
                                    {['instagram', 'youtube', 'tiktok', 'facebook'].map(platKey => (
                                        <div key={platKey} className={`rounded-xl p-3 flex items-center gap-2 transition-colors ${activeTab === platKey ? 'bg-[#FF2A2A]/10 border border-[#FF2A2A]/30' : 'bg-white/5 border border-white/10'}`}>
                                            <iconify-icon icon={PLATFORMS[platKey as keyof typeof PLATFORMS].icon} className="text-[#9CA3AF]"></iconify-icon>
                                            <div className="text-xs text-[#9CA3AF] capitalize">{platKey}</div>
                                        </div>
                                    ))}
                                </div>
                                <div className={`mt-3 rounded-xl p-3 flex items-center justify-between shrink-0 transition-colors ${activeTab === 'x' ? 'bg-[#FF2A2A]/10 border border-[#FF2A2A]/30' : 'bg-white/5 border border-white/10'}`}>
                                    <div className="inline-flex items-center gap-2">
                                        <iconify-icon icon="simple-icons:x" className="text-[#9CA3AF]"></iconify-icon>
                                        <div className="text-xs text-[#9CA3AF]">X / Twitter</div>
                                    </div>
                                    <span className="text-[11px] text-green-400">Streaming</span>
                                </div>
                                <div className="mt-auto pt-3 text-xs text-[#9CA3AF] inline-flex items-center gap-2 shrink-0">
                                    <iconify-icon icon="lucide:shield" className="text-[#9CA3AF]"></iconify-icon>
                                    <span>Encrypted data processing</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="mt-4 text-xs text-[#9CA3AF] flex items-center justify-end w-full px-2">
                <span className="inline-flex items-center gap-2"><iconify-icon icon="lucide:refresh-cw" className="text-sm"></iconify-icon> Metrics rotate every ~5s</span>
            </div>
        </>
    );
}

// --- Component to auto-resize an iframe ---
function OldSectionsEmbed() {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [height, setHeight] = useState(3000);

    useEffect(() => {
        const resize = () => {
            try {
                const doc = iframeRef.current?.contentDocument || iframeRef.current?.contentWindow?.document;
                if (doc?.body) {
                    setHeight(doc.body.scrollHeight + 50);
                }
            } catch { /* cross-origin fallback */ }
        };
        const interval = setInterval(resize, 500);
        return () => clearInterval(interval);
    }, []);

    return (
        <iframe
            ref={iframeRef}
            src="/landing-sections.html"
            title="Landing Page Sections"
            onLoad={() => {
                try {
                    const doc = iframeRef.current?.contentDocument || iframeRef.current?.contentWindow?.document;
                    if (doc?.body) setHeight(doc.body.scrollHeight + 50);
                } catch { /* cross-origin */ }
            }}
            style={{ width: '100%', height: `${height}px`, border: 'none', overflow: 'hidden' }}
            scrolling="no"
        />
    );
}

export default function HeroLanding() {
    const dashboardRef = React.useRef<HTMLDivElement>(null);

    // Scroll-based perspective animation
    useEffect(() => {
        const handleScroll = () => {
            if (!dashboardRef.current) return;
            const scrollY = window.scrollY;
            const triggerPos = 100;
            const maxScroll = 600;
            let progress = (scrollY - triggerPos) / maxScroll;
            progress = Math.max(0, Math.min(1, progress));
            const rotateX = 15 - (progress * 15);
            const scale = 0.9 + (progress * 0.1);
            dashboardRef.current.style.transform = `rotateX(${rotateX}deg) scale(${scale})`;
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <div className="min-h-screen bg-[#050505] text-white font-sans relative overflow-x-hidden selection:bg-[#7B61FF]/30">
            <Script src="https://code.iconify.design/iconify-icon/1.0.7/iconify-icon.min.js" strategy="afterInteractive" />

            {/* HEADER */}
            <header className="fixed top-0 left-0 w-full z-50 bg-[#050505]/80 backdrop-blur-md border-b border-white/5">
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-3 group">
                        <div className="relative w-10 h-10">
                            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-[#00D9FF]/35 via-white/10 to-[#FF2A2A]/20 blur-md opacity-80 group-hover:opacity-100 transition-opacity"></div>
                            <div className="absolute inset-0 rounded-xl border border-white/10 bg-white/5"></div>
                            <div className="absolute inset-0 rounded-xl flex items-center justify-center">
                                <img src="/vikdash_logo.png" alt="VikDash" className="w-7 h-7 object-contain drop-shadow-[0_0_14px_rgba(0,217,255,0.35)] transition-all" />
                            </div>
                        </div>
                        <div className="leading-tight text-left">
                            <div className="text-xl font-semibold tracking-tight">VikDash</div>
                            <div className="text-[11px] text-[#9CA3AF]">Marketing intelligence</div>
                        </div>
                    </Link>
                    <nav className="hidden lg:flex items-center gap-8">
                        <a href="#features" className="text-sm font-medium text-[#9CA3AF] hover:text-white transition-colors">Features</a>
                        <a href="#marco-ai" className="text-sm font-medium text-[#9CA3AF] hover:text-white transition-colors inline-flex items-center gap-1">
                            Marko AI <iconify-icon icon="lucide:sparkles" className="text-[#7B61FF] text-xs"></iconify-icon>
                        </a>
                        <a href="#experience" className="text-sm font-medium text-[#9CA3AF] hover:text-white transition-colors">Experience</a>
                        <a href="#pricing" className="text-sm font-medium text-[#9CA3AF] hover:text-white transition-colors">Pricing</a>
                    </nav>
                    <div className="flex items-center gap-3">
                        <Link href="/login" className="hidden md:inline-flex h-10 px-4 rounded-lg text-sm font-medium text-white hover:text-[#9CA3AF] transition-colors items-center">Login</Link>
                        <Link href="/login" className="inline-flex h-10 px-5 rounded-lg bg-[#FF2A2A] hover:bg-[#ff4444] text-white text-sm font-semibold items-center justify-center shadow-[0_0_18px_rgba(255,42,42,0.30)] transition-all">Start Free</Link>
                    </div>
                </div>
            </header>

            {/* HERO SECTION */}
            <main className="relative z-10">
                <section className="min-h-screen flex flex-col justify-center pt-32 pb-20 relative px-4 md:px-0">
                    <div className="absolute top-20 -left-24 w-[560px] h-[560px] bg-[#FF2A2A]/10 rounded-full blur-[150px] pointer-events-none"></div>
                    <div className="absolute bottom-0 right-10 w-[720px] h-[720px] bg-[#7B61FF]/10 rounded-full blur-[180px] pointer-events-none"></div>

                    <div className="max-w-7xl mx-auto flex flex-col items-center">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#7B61FF]/30 bg-white/5 mb-6">
                            <iconify-icon icon="lucide:cpu" className="text-[#7B61FF] text-sm"></iconify-icon>
                            <span className="text-xs font-semibold text-[#7B61FF] tracking-wide uppercase">POWERED BY MARKO AI</span>
                        </div>
                        <h1 className="text-4xl md:text-5xl lg:text-7xl font-bold mt-1 leading-[1.12] tracking-tight text-white mb-6 py-4 text-center max-w-4xl mx-auto drop-shadow-lg">
                            The Ultimate AI Marketing<br />
                            Intelligence Platform<br />
                            for the AI Era
                        </h1>
                        <p className="mt-6 md:mt-8 text-lg lg:text-xl text-[#9CA3AF] leading-relaxed max-w-3xl mx-auto text-center font-normal">
                            Analyze marketing campaigns, track real-time social performance, and generate automated intelligence reports. Unify your entire digital footprint into one powerful, interactive dashboard.
                        </p>
                        <div className="mt-8 md:mt-10 flex flex-col sm:flex-row gap-4 justify-center">
                            <Link href="/login" className="h-14 px-8 rounded-xl bg-[#FF2A2A] hover:bg-[#ff4444] text-white text-base font-semibold inline-flex items-center justify-center gap-2 shadow-[0_0_18px_rgba(255,42,42,0.30)] hover:shadow-[0_0_28px_rgba(255,42,42,0.5)] transition-all">
                                Start Free Analysis
                                <iconify-icon icon="lucide:arrow-right"></iconify-icon>
                            </Link>
                            <a href="#marco-ai" className="h-14 px-8 rounded-xl bg-[rgba(17,17,17,0.62)] border border-[rgba(255,255,255,0.08)] backdrop-blur-md hover:bg-white/5 text-white text-base font-semibold inline-flex items-center justify-center gap-2 transition-all">
                                Ask Marko AI
                                <iconify-icon icon="lucide:sparkles" className="text-white opacity-50"></iconify-icon>
                            </a>
                        </div>

                        {/* DASHBOARD WITH PERSPECTIVE SCROLL */}
                        <div className="mt-20 w-full max-w-5xl mx-auto scroll-perspective">
                            <div ref={dashboardRef} className="glow-window noise interactive-dashboard" data-glow="">
                                <div className="glow-inner">
                                    <OriginalDashboardUI />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* EXPERIENCE GRID — DETAILED FEATURE BLOCKS */}
                <ExperienceGrid />

                {/* REST OF THE SITE: Marko AI, Pricing, Footer — loaded via iframe */}
                <OldSectionsEmbed />
            </main>
        </div>
    );
}
