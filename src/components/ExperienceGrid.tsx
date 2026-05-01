"use client";
import React from "react";
import Script from "next/script";



export default function ExperienceGrid() {
    return (
        <section id="experience" className="py-24 relative">
            <Script src="https://code.iconify.design/iconify-icon/1.0.7/iconify-icon.min.js" strategy="afterInteractive" />

            {/* Background glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[980px] h-[640px] bg-[#FF2A2A]/5 blur-[150px]"></div>
            <div className="absolute -top-10 right-0 w-[520px] h-[520px] bg-[#00D9FF]/5 rounded-full blur-[150px]"></div>

            <div className="max-w-7xl mx-auto px-6">
                <div className="text-center mb-14">
                    <h2 className="text-3xl md:text-5xl font-semibold tracking-tight text-white">
                        Experience Next-Generation Marketing Analytics
                    </h2>
                    <p className="mt-4 text-[#9CA3AF] text-lg">
                        Discover the power of our interactive platform. No static mockups—experience real-time insights instantly.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                    {/* ========= WINDOW 1: Social Media Autopilot (NEW) ========= */}
                    <article className="glow-window" data-glow="">
                        <div className="glow-inner glass-panel rounded-3xl p-6">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-[0_0_18px_rgba(255,107,0,0.22)]" style={{background:'linear-gradient(135deg,rgba(255,0,0,0.15),rgba(255,107,0,0.15))',border:'1px solid rgba(255,107,0,0.25)'}}>
                                        <iconify-icon icon="lucide:send" className="text-[#FF6B00] text-xl"></iconify-icon>
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-white">Social Media Autopilot</div>
                                        <div className="text-xs text-[#9CA3AF]">AI-powered scheduling</div>
                                    </div>
                                </div>
                                <span className="text-xs px-2.5 py-1 rounded-full text-[#FFD700] font-bold" style={{background:'rgba(255,215,0,0.1)',border:'1px solid rgba(255,215,0,0.25)'}}>NEW</span>
                            </div>

                            <div className="mt-5 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="text-sm font-semibold text-white">Scheduled Posts</div>
                                    <div className="flex items-center gap-1.5">
                                        {['mdi:instagram','mdi:youtube','ic:baseline-tiktok','mdi:facebook','ri:twitter-x-fill','ri:threads-fill','mdi:linkedin'].map((ic, i) => (
                                            <iconify-icon key={i} icon={ic} className="text-[#9CA3AF] text-sm"></iconify-icon>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#E1306C]/20 to-[#FF6B00]/20 flex items-center justify-center"><iconify-icon icon="lucide:image" className="text-[#E1306C]"></iconify-icon></div>
                                        <div className="flex-1"><div className="text-xs font-semibold text-white">Product Launch Reel</div><div className="text-[10px] text-[#9CA3AF]">Instagram • TikTok • Today, 6:00 PM</div></div>
                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-400/15 text-green-400 border border-green-400/20">Ready</span>
                                    </div>
                                    <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF0000]/20 to-[#FF6B00]/20 flex items-center justify-center"><iconify-icon icon="lucide:video" className="text-[#FF0000]"></iconify-icon></div>
                                        <div className="flex-1"><div className="text-xs font-semibold text-white">Behind the Scenes</div><div className="text-[10px] text-[#9CA3AF]">YouTube • Facebook • Tomorrow, 10 AM</div></div>
                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFD700]/15 text-[#FFD700] border border-[#FFD700]/20">Queued</span>
                                    </div>
                                </div>

                                <div className="mt-3 rounded-xl bg-gradient-to-br from-[#FF2A2A]/10 to-[#FF6B00]/10 border border-white/10 p-3">
                                    <div className="flex items-center gap-2 mb-1">
                                        <img src="/icons/marko-logo.png" alt="Marko" className="w-4 h-4 object-contain" />
                                        <span className="text-xs font-semibold text-white">Marko AI</span>
                                    </div>
                                    <div className="text-xs text-[#9CA3AF]">"Schedule my new video to all platforms tomorrow at 10am with trending hashtags" — <span className="text-white font-semibold">Done ✓</span></div>
                                </div>

                                <a href="/social-media-scheduler" className="mt-3 w-full h-11 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 text-white text-sm" style={{background:'linear-gradient(135deg,#FF0000,#FF6B00)',boxShadow:'0 4px 20px rgba(255,0,0,0.25)'}}>
                                    Post Now <iconify-icon icon="lucide:arrow-right"></iconify-icon>
                                </a>
                            </div>

                            <h3 className="mt-6 text-2xl font-semibold tracking-tight text-white">Your Social Media, On Autopilot</h3>
                            <p className="mt-2 text-[#9CA3AF]">
                                Schedule posts, generate AI captions, and publish across 7 platforms with one click — or just ask Marko AI.
                            </p>
                        </div>
                    </article>

                    {/* ========= WINDOW 2: Social Score ========= */}
                    <article className="glow-window" data-glow="">
                        <div className="glow-inner glass-panel rounded-3xl p-6">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-[#FFD700]/15 border border-[#FFD700]/25 flex items-center justify-center shadow-[0_0_18px_rgba(255,215,0,0.22)]">
                                        <iconify-icon icon="lucide:star" className="text-[#FFD700] text-xl"></iconify-icon>
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-white">Social Score</div>
                                        <div className="text-xs text-[#9CA3AF]">Global ranking & influence</div>
                                    </div>
                                </div>
                                <span className="text-xs px-2.5 py-1 rounded-full text-green-400 font-bold" style={{background:'rgba(0,230,118,0.1)',border:'1px solid rgba(0,230,118,0.25)'}}>FREE</span>
                            </div>

                            <div className="mt-5 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4">
                                <div className="text-xs font-bold mb-1" style={{color:'#FF6B00'}}>Your Score</div>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="text-[10px] text-[#9CA3AF]">Out of 100 on 5 platforms</div>
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-400/15 text-green-400 border border-green-400/20 font-bold">TOP 10%</span>
                                </div>

                                <div className="flex justify-center my-4">
                                    <div className="relative w-[120px] h-[120px]">
                                        <svg viewBox="0 0 120 120" width="120" height="120">
                                            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                                            <circle cx="60" cy="60" r="52" fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray="255 327" transform="rotate(-90 60 60)" style={{stroke:'url(#ssGrad)'}} />
                                            <defs><linearGradient id="ssGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#FF0000"/><stop offset="50%" stopColor="#FF6B00"/><stop offset="100%" stopColor="#FFD700"/></linearGradient></defs>
                                        </svg>
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <span className="text-3xl font-black" style={{background:'linear-gradient(135deg,#FF0000,#FF6B00,#FFD700)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>78</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2 mt-2">
                                    <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                                        <div className="text-[10px] text-[#9CA3AF]">Strongest Platform</div>
                                        <div className="text-sm font-semibold text-white flex items-center gap-1"><iconify-icon icon="mdi:youtube" style={{color:'#FF0000',fontSize:'14px'}}></iconify-icon> YouTube (85)</div>
                                    </div>
                                    <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                                        <div className="text-[10px] text-[#9CA3AF]">Influence Tier</div>
                                        <div className="text-sm font-semibold text-white flex items-center gap-1"><iconify-icon icon="lucide:trophy" style={{color:'#FFD700',fontSize:'14px'}}></iconify-icon> Gold Badge</div>
                                    </div>
                                </div>

                                <a href="/social-score" className="mt-3 w-full h-11 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 text-white text-sm" style={{background:'linear-gradient(135deg,#FF0000,#FF6B00)',boxShadow:'0 4px 20px rgba(255,0,0,0.25)'}}>
                                    Calculate My Score <iconify-icon icon="lucide:arrow-right"></iconify-icon>
                                </a>
                            </div>

                            <h3 className="mt-6 text-2xl font-semibold tracking-tight text-white">Compare & Analyze Influence</h3>
                            <p className="mt-2 text-[#9CA3AF]">
                                Calculate your global social ranking, benchmark against competitors, and generate beautiful score cards to prove your brand value.
                            </p>
                        </div>
                    </article>

                    {/* ========= WINDOW 3: Public Analyzer ========= */}
                    <article className="glow-window" data-glow="">
                        <div className="glow-inner glass-panel rounded-3xl p-6">
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-[#FF2A2A]/15 border border-[#FF2A2A]/25 flex items-center justify-center shadow-[0_0_18px_rgba(255,42,42,0.22)]">
                                        <iconify-icon icon="lucide:radar" className="text-[#FF2A2A] text-xl"></iconify-icon>
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-white">Public Analyzer</div>
                                        <div className="text-xs text-[#9CA3AF]">Instant profile intelligence</div>
                                    </div>
                                </div>
                                <span className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[#9CA3AF]">A+</span>
                            </div>

                            {/* Profile Card */}
                            <div className="mt-5 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4">
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF6B35]/25 via-[#FF2A2A]/10 to-[#7B61FF]/15 border border-white/10 flex items-center justify-center">
                                        <iconify-icon icon="lucide:user" className="text-white text-2xl"></iconify-icon>
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-sm font-semibold text-white">@nike</div>
                                                <div className="text-xs text-[#9CA3AF]">Public profile • Auto-fetched</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xs text-[#9CA3AF]">Rank</div>
                                                <div className="text-sm font-semibold text-white">#502</div>
                                            </div>
                                        </div>
                                        {/* Metric pills */}
                                        <div className="mt-3 grid grid-cols-4 gap-2">
                                            <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                                                <div className="text-[10px] text-[#9CA3AF]">Followers</div>
                                                <div className="text-sm font-semibold tabular-nums text-white">85.0M</div>
                                            </div>
                                            <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                                                <div className="text-[10px] text-[#9CA3AF]">Engagement</div>
                                                <div className="text-sm font-semibold text-green-400 tabular-nums">1.16%</div>
                                            </div>
                                            <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                                                <div className="text-[10px] text-[#9CA3AF]">Reach</div>
                                                <div className="text-sm font-semibold tabular-nums text-white">247K</div>
                                            </div>
                                            <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                                                <div className="text-[10px] text-[#9CA3AF]">Posts</div>
                                                <div className="text-sm font-semibold tabular-nums text-white">462</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Mini bar chart */}
                                <div className="mt-4 grid grid-cols-5 gap-2 items-end h-16">
                                    <div className="h-[28%] bg-white/10 rounded-t"></div>
                                    <div className="h-[40%] bg-white/10 rounded-t"></div>
                                    <div className="h-[55%] bg-[#FF2A2A]/40 rounded-t"></div>
                                    <div className="h-[72%] bg-[#FF2A2A]/70 rounded-t"></div>
                                    <div className="h-[92%] bg-[#FF2A2A] rounded-t shadow-[0_0_16px_rgba(255,42,42,0.45)]"></div>
                                </div>

                                {/* AI Notes */}
                                <div className="mt-4 rounded-xl bg-white/5 border border-white/10 p-3">
                                    <div className="text-xs font-semibold text-white">AI Notes</div>
                                    <div className="mt-1 text-xs text-[#9CA3AF]">
                                        Post every <span className="text-white font-semibold">1.0 days</span>. High-performing content clusters around product drops + athlete highlights.
                                    </div>
                                </div>
                            </div>

                            <h3 className="mt-6 text-2xl font-semibold tracking-tight text-white">Deep-Dive Social Analytics</h3>
                            <p className="mt-2 text-[#9CA3AF]">
                                Instantly analyze public metrics, uncover audience engagement trends, and track competitor growth with precision.
                            </p>
                        </div>
                    </article>

                    {/* ========= WINDOW 2: Social Insights ========= */}
                    <article className="glow-window" data-glow="">
                        <div className="glow-inner glass-panel rounded-3xl p-6">
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-[#7B61FF]/15 border border-[#7B61FF]/25 flex items-center justify-center shadow-[0_0_18px_rgba(123,97,255,0.22)]">
                                        <iconify-icon icon="lucide:line-chart" className="text-[#7B61FF] text-xl"></iconify-icon>
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-white">Social Insights</div>
                                        <div className="text-xs text-[#9CA3AF]">Connected analytics</div>
                                    </div>
                                </div>
                                <span className="text-xs px-2.5 py-1 rounded-full bg-[#FF2A2A]/15 border border-[#FF2A2A]/25 text-[#FF2A2A] inline-flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF2A2A]"></span> LIVE
                                </span>
                            </div>

                            {/* Social panel */}
                            <div className="mt-5 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-sm font-semibold text-white">Nike • @nike</div>
                                        <div className="text-xs text-[#9CA3AF]">Cross-platform overview</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button type="button" className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF]">Instagram</button>
                                        <button type="button" className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF]">YouTube</button>
                                        <button type="button" className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF]">TikTok</button>
                                    </div>
                                </div>

                                {/* Stats grid */}
                                <div className="mt-4 grid grid-cols-2 gap-3">
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                                        <div className="text-[11px] text-[#9CA3AF]">Followers</div>
                                        <div className="mt-1 text-xl font-semibold tabular-nums text-white">2.2M</div>
                                        <div className="mt-2 text-[11px] text-green-400">+0.39%</div>
                                    </div>
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                                        <div className="text-[11px] text-[#9CA3AF]">Views / Reach</div>
                                        <div className="mt-1 text-xl font-semibold tabular-nums text-white">394.9M</div>
                                        <div className="mt-2 text-[11px] text-[#9CA3AF]">7 days</div>
                                    </div>
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                                        <div className="text-[11px] text-[#9CA3AF]">Engagement</div>
                                        <div className="mt-1 text-xl font-semibold tabular-nums text-white">0.48%</div>
                                        <div className="mt-2 text-[11px] text-[#9CA3AF]">Grade <span className="text-white font-semibold">A-</span></div>
                                    </div>
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                                        <div className="text-[11px] text-[#9CA3AF]">Growth</div>
                                        <div className="mt-1 text-xl font-semibold tabular-nums text-white">+18.2%</div>
                                        <div className="mt-2 text-[11px] text-[#9CA3AF]">Rank <span className="text-white font-semibold">#1.3K</span></div>
                                    </div>
                                </div>

                                {/* Engagement trend chart */}
                                <div className="mt-4 rounded-2xl bg-white/5 border border-white/10 p-4">
                                    <div className="flex items-center justify-between">
                                        <div className="text-xs font-semibold text-white">Engagement trend</div>
                                        <div className="text-[11px] text-[#9CA3AF]">last 14 days</div>
                                    </div>
                                    <div className="mt-3 h-20 relative">
                                        <svg viewBox="0 0 120 60" className="absolute inset-0 w-full h-full">
                                            <defs>
                                                <linearGradient id="eg1" x1="0" y1="0" x2="1" y2="0">
                                                    <stop offset="0%" stopColor="#FF6B35" stopOpacity="0.9"></stop>
                                                    <stop offset="55%" stopColor="#FF2A2A" stopOpacity="0.75"></stop>
                                                    <stop offset="100%" stopColor="#00D9FF" stopOpacity="0.55"></stop>
                                                </linearGradient>
                                            </defs>
                                            <path d="M0,44 C16,36 24,46 36,40 C48,34 58,38 72,26 C88,12 98,24 120,10" fill="none" stroke="url(#eg1)" strokeWidth="3" strokeLinecap="round" strokeDasharray="240" strokeDashoffset="0" />
                                            <path d="M0,58 L0,44 C16,36 24,46 36,40 C48,34 58,38 72,26 C88,12 98,24 120,10 L120,58 Z" fill="url(#eg1)" opacity="0.12" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            <h3 className="mt-6 text-2xl font-semibold tracking-tight text-white">Track Your Social Performance</h3>
                            <p className="mt-2 text-[#9CA3AF]">
                                Connect your accounts and monitor real-time analytics across all platforms.
                            </p>
                        </div>
                    </article>

                    {/* ========= WINDOW 3: Reports ========= */}
                    <article className="glow-window" data-glow="">
                        <div className="glow-inner glass-panel rounded-3xl p-6">
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/[0.15] flex items-center justify-center shadow-[0_0_16px_rgba(255,255,255,0.08)]">
                                        <iconify-icon icon="lucide:file-text" className="text-white text-xl"></iconify-icon>
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-white">Reports</div>
                                        <div className="text-xs text-[#9CA3AF]">Templates → exports</div>
                                    </div>
                                </div>
                                <span className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[#9CA3AF]">Enterprise</span>
                            </div>

                            {/* Report builder */}
                            <div className="mt-5 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-sm font-semibold text-white">Report Builder</div>
                                        <div className="text-xs text-[#9CA3AF]">User ID: WD-MM6BW84S-4TFH</div>
                                    </div>
                                    <div className="inline-flex items-center gap-2">
                                        <button type="button" className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF] hover:text-white transition-colors">PDF</button>
                                        <button type="button" className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF] hover:text-white transition-colors">CSV</button>
                                        <button type="button" className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF] hover:text-white transition-colors">PNG</button>
                                    </div>
                                </div>

                                {/* Filter tabs */}
                                <div className="mt-4 flex items-center gap-2">
                                    <span className="px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-xs font-semibold text-white">My Reports</span>
                                    <span className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF]">Automated</span>
                                    <span className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF]">Templates</span>
                                    <span className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF]">Archived</span>
                                </div>

                                {/* Report items */}
                                <div className="mt-4 grid grid-cols-2 gap-3">
                                    {/* Instagram Weekly */}
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-sm font-semibold text-white">Instagram — Weekly</div>
                                                <div className="text-xs text-[#9CA3AF]">Performance + growth</div>
                                            </div>
                                            <button type="button" className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors" aria-label="Download">
                                                <iconify-icon icon="lucide:download" className="text-white"></iconify-icon>
                                            </button>
                                        </div>
                                        <div className="mt-3">
                                            <div className="text-[11px] text-[#9CA3AF]">Generating…</div>
                                            <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
                                                <div className="h-full w-[68%] bg-gradient-to-r from-[#FF6B35] to-[#FF2A2A] shadow-[0_0_16px_rgba(255,42,42,0.35)]"></div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Google Ads ROAS */}
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-sm font-semibold text-white">Google Ads — ROAS</div>
                                                <div className="text-xs text-[#9CA3AF]">Attribution summary</div>
                                            </div>
                                            <span className="text-[11px] px-2 py-1 rounded-full bg-[#7B61FF]/15 text-[#7B61FF] border border-[#7B61FF]/20">Auto</span>
                                        </div>
                                        <div className="mt-3 grid grid-cols-2 gap-2">
                                            <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                                                <div className="text-[10px] text-[#9CA3AF]">Spend</div>
                                                <div className="text-sm font-semibold text-white">$12.4k</div>
                                            </div>
                                            <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                                                <div className="text-[10px] text-[#9CA3AF]">ROAS</div>
                                                <div className="text-sm font-semibold text-green-400">3.2x</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* AI Summary */}
                                <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#FF2A2A]/15 to-[#7B61FF]/10 border border-white/10 p-4">
                                    <div className="text-xs font-semibold text-white">AI Summary</div>
                                    <div className="mt-2 text-xs text-[#9CA3AF]">
                                        Video creatives drove <span className="text-white font-semibold">80%</span> of conversions. Reallocate budget toward high-retention variants to protect ROAS.
                                    </div>
                                </div>

                                {/* CTA */}
                                <div className="mt-4">
                                    <button type="button" className="w-full h-11 rounded-xl bg-white text-black font-semibold hover:bg-gray-200 transition-colors">
                                        Create Another Report
                                    </button>
                                </div>
                            </div>

                            <h3 className="mt-6 text-2xl font-semibold tracking-tight text-white">Automated Executive Reports</h3>
                            <p className="mt-2 text-[#9CA3AF]">
                                Instantly generate beautiful, investor-ready analytics and campaign performance reports.
                            </p>
                        </div>
                    </article>

                    {/* ========= WINDOW 4: Workspaces ========= */}
                    <article className="glow-window" data-glow="">
                        <div className="glow-inner glass-panel rounded-3xl p-6">
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/[0.15] flex items-center justify-center shadow-[0_0_18px_rgba(255,42,42,0.14)]">
                                        <iconify-icon icon="lucide:layout-dashboard" className="text-white text-xl"></iconify-icon>
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-white">Workspaces</div>
                                        <div className="text-xs text-[#9CA3AF]">Live collaboration</div>
                                    </div>
                                </div>
                                <span className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[#9CA3AF] inline-flex items-center gap-1">
                                    <iconify-icon icon="lucide:github" className="text-sm"></iconify-icon>
                                    Synced
                                </span>
                            </div>

                            {/* Workspace panel */}
                            <div className="mt-5 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-sm font-semibold text-white">Workspace: Launch Ops</div>
                                        <div className="text-xs text-[#9CA3AF]">Unified analytics • AI threads</div>
                                    </div>
                                    <span className="text-[11px] px-2 py-1 rounded-full bg-[#FF2A2A]/15 text-[#FF2A2A] border border-[#FF2A2A]/20">Marko AI</span>
                                </div>

                                {/* Stats grid */}
                                <div className="mt-4 grid grid-cols-4 gap-2">
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                                        <div className="text-[10px] text-[#9CA3AF]">Members</div>
                                        <div className="text-lg font-semibold text-white">8</div>
                                    </div>
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                                        <div className="text-[10px] text-[#9CA3AF]">Reports</div>
                                        <div className="text-lg font-semibold text-white">42</div>
                                    </div>
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                                        <div className="text-[10px] text-[#9CA3AF]">Platforms</div>
                                        <div className="text-lg font-semibold text-white">6</div>
                                    </div>
                                    <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                                        <div className="text-[10px] text-[#9CA3AF]">AI Threads</div>
                                        <div className="text-lg font-semibold text-white">19</div>
                                    </div>
                                </div>

                                {/* Team + Activity columns */}
                                <div className="mt-4 grid grid-cols-2 gap-3">
                                    {/* Team Members */}
                                    <div className="rounded-2xl bg-[#090909] border border-white/10 p-4">
                                        <div className="flex items-center justify-between">
                                            <div className="text-sm font-semibold text-white">Team Members</div>
                                            <div className="text-xs text-[#9CA3AF]">Role-based</div>
                                        </div>
                                        <div className="mt-3 space-y-3">
                                            {/* Aisha */}
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center">
                                                    <iconify-icon icon="lucide:user" className="text-white"></iconify-icon>
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-sm font-semibold text-white">Aisha</div>
                                                    <div className="text-xs text-[#9CA3AF]">Growth lead</div>
                                                </div>
                                                <span className="text-[11px] px-2 py-1 rounded-full bg-[#FF2A2A]/15 text-[#FF2A2A] border border-[#FF2A2A]/20">Admin</span>
                                            </div>
                                            {/* Noah */}
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center">
                                                    <iconify-icon icon="lucide:user" className="text-white"></iconify-icon>
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-sm font-semibold text-white">Noah</div>
                                                    <div className="text-xs text-[#9CA3AF]">Performance</div>
                                                </div>
                                                <span className="text-[11px] px-2 py-1 rounded-full bg-white/5 text-white border border-white/10">Editor</span>
                                            </div>
                                            {/* Mina */}
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center">
                                                    <iconify-icon icon="lucide:user" className="text-white"></iconify-icon>
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-sm font-semibold text-white">Mina</div>
                                                    <div className="text-xs text-[#9CA3AF]">Agency partner</div>
                                                </div>
                                                <span className="text-[11px] px-2 py-1 rounded-full bg-[#7B61FF]/15 text-[#7B61FF] border border-[#7B61FF]/20">Viewer</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Latest Activity */}
                                    <div className="rounded-2xl bg-[#090909] border border-white/10 p-4">
                                        <div className="flex items-center justify-between">
                                            <div className="text-sm font-semibold text-white">Latest Activity</div>
                                            <div className="text-xs text-[#9CA3AF]">Live updates</div>
                                        </div>
                                        <div className="mt-3 space-y-3 text-sm">
                                            <div className="flex items-start gap-3">
                                                <span className="mt-1 w-2 h-2 rounded-full bg-[#FF2A2A] shrink-0"></span>
                                                <div>
                                                    <div className="font-semibold text-white">Competitor spike detected</div>
                                                    <div className="text-xs text-[#9CA3AF]">@adidas engagement +18% over 48h</div>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-3">
                                                <span className="mt-1 w-2 h-2 rounded-full bg-[#7B61FF] shrink-0"></span>
                                                <div>
                                                    <div className="font-semibold text-white">Marko AI report generated</div>
                                                    <div className="text-xs text-[#9CA3AF]">Q3 Campaign ROI exported to PDF</div>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-3">
                                                <span className="mt-1 w-2 h-2 rounded-full bg-green-400 shrink-0"></span>
                                                <div>
                                                    <div className="font-semibold text-white">UTM conventions synced</div>
                                                    <div className="text-xs text-[#9CA3AF]">Pulled from GitHub: vikdash/ops</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Security footer */}
                                <div className="mt-4 text-xs text-[#9CA3AF] inline-flex items-center gap-2">
                                    <iconify-icon icon="lucide:shield" className="text-[#9CA3AF]"></iconify-icon>
                                    Intelligent AI Agent • Context-Aware Insights • Secure &amp; Private
                                </div>
                            </div>

                            <h3 className="mt-6 text-2xl font-semibold tracking-tight text-white">Seamless Team Collaboration</h3>
                            <p className="mt-2 text-[#9CA3AF]">
                                Empower your marketing team with secure, real-time shared workspaces and continuous AI-driven insights.
                            </p>
                        </div>
                    </article>
                </div>
            </div>
        </section>
    );
}
