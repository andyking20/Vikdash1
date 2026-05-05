/**
 * VIKDASH STANDALONE LANDING PAGE SCRIPT
 * Handles all interactivity without React/Next.js dependencies.
 */

// --- DATA STRUCTURES ---
const PLATFORMS = {
    instagram: {
        icon: 'lucide:instagram',
        followers: '85.0M',
        eng: '1.16%',
        engGrade: 'A-',
        reachVal: '247K',
        trend: '+2.4% this week',
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Engagement surges on short-form', desc: 'Reels-style posts are outperforming baseline by 18% — prioritize 3x/week cadence.' },
            { color: 'bg-[#00D9FF]', title: 'Cross-platform synergy detected', desc: 'YouTube viewers exposed to Google Ads convert 20% higher. Sync campaign messaging.' },
            { color: 'bg-[#7B61FF]', title: 'CPC trends rising', desc: 'Consider shifting spend to high-retention creatives to protect ROAS this week.' }
        ]
    },
    youtube: {
        icon: 'lucide:youtube',
        followers: '2.2M',
        eng: '5.6%',
        engGrade: 'B+',
        reachVal: '394.9M',
        trend: '+18.2% this month',
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Watch-time is the lever', desc: 'Optimize first 3 seconds; retention improvements correlate with higher reach.' },
            { color: 'bg-[#00D9FF]', title: 'Catalog compounding', desc: 'Top evergreen videos drive 46% of new subscriber growth over 30 days.' },
            { color: 'bg-[#7B61FF]', title: 'Title + thumbnail pairing', desc: 'Variant B has a 68% higher probability of beating baseline CTR.' }
        ]
    },
    tiktok: {
        icon: 'simple-icons:tiktok',
        followers: '2.3M',
        eng: '3.4%',
        engGrade: 'A',
        reachVal: '479.2M',
        trend: '+42% this week',
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Trend windows are short', desc: 'Ship trend-aligned creative within 24 hours to maximize distribution.' },
            { color: 'bg-[#00D9FF]', title: 'Hook density matters', desc: 'Add 2–3 pattern breaks per video to keep average watch time high.' },
            { color: 'bg-[#7B61FF]', title: 'Repurpose winners', desc: 'Port top performers into Reels/Shorts with platform-native pacing.' }
        ]
    },
    facebook: {
        icon: 'lucide:facebook',
        followers: '26.6M',
        eng: '0.48%',
        engGrade: 'C+',
        reachVal: '247M',
        trend: '-2% this week',
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Audience overlap detected', desc: 'Strong overlap with Instagram audiences — unify targeting and creative.' },
            { color: 'bg-[#00D9FF]', title: 'Comments drive distribution', desc: 'Ask a question in the caption to lift early interaction velocity.' },
            { color: 'bg-[#7B61FF]', title: 'Creative fatigue', desc: 'Rotate primary visuals every 5–7 days to maintain CTR stability.' }
        ]
    },
    x: {
        icon: 'simple-icons:x',
        followers: '236.2K',
        eng: '2.8%',
        engGrade: 'B',
        reachVal: '7.6M',
        trend: '+12% this week',
        insights: [
            { color: 'bg-[#FF2A2A]', title: 'Timing clusters', desc: 'Your best engagement lands around 2 windows: 10–11am and 6–8pm.' },
            { color: 'bg-[#00D9FF]', title: 'Thread performance', desc: 'Threads with a strong first tweet yield 2.1x more profile clicks.' },
            { color: 'bg-[#7B61FF]', title: 'Link strategy', desc: 'Use fewer outbound links early; increase after conversation velocity builds.' }
        ]
    }
};

const EXPERIENCE_CARDS = [
    {
        id: 'public_analyzer',
        title: 'Public Analyzer',
        subtitle: 'Instant profile intelligence',
        desc: 'Instantly analyze public metrics, uncover audience engagement trends, and track competitor growth with precision.',
        icon: 'lucide:radar',
        color: 'vik-red',
        metrics: { label: '@nike', rank: '#502', f: '85.0M', e: '1.16%', r: '247K', p: '462' }
    },
    {
        id: 'social_insights',
        title: 'Social Insights',
        subtitle: 'Connected analytics',
        desc: 'Connect your accounts and monitor real-time analytics across all platforms.',
        icon: 'lucide:line-chart',
        color: 'vik-purple'
    },
    {
        id: 'reports',
        title: 'Reports',
        subtitle: 'Templates → exports',
        desc: 'Instantly generate beautiful, investor-ready analytics and campaign performance reports.',
        icon: 'lucide:file-text',
        color: 'white'
    },
    {
        id: 'workspaces',
        title: 'Workspaces',
        subtitle: 'Live collaboration',
        desc: 'Empower your marketing team with secure, real-time shared workspaces and continuous AI-driven insights.',
        icon: 'lucide:layout-dashboard',
        color: 'white'
    }
];

const PRICING_PLANS = [
    {
        name: 'Starter',
        price: '$0',
        desc: 'Perfect for individuals',
        sub: 'No credit card required',
        features: ['Basic analytics', '5 Marko AI queries/month', 'Public Analyzer access', 'Community support'],
        btn: 'Get Started',
        highlight: false
    },
    {
        name: 'Pro',
        price: '$29',
        desc: 'For growing teams',
        sub: 'Upgrade anytime',
        features: ['Unlimited analytics', '100 Marko AI queries', 'Automated reports', 'Workspace collaboration', 'Priority support', 'Custom integrations'],
        btn: 'Start Pro',
        highlight: true
    },
    {
        name: 'Enterprise',
        price: 'Custom',
        desc: 'For enterprises',
        sub: 'Security, scale, compliance',
        features: ['Everything in Pro', 'Unlimited workspaces', 'Advanced security', 'Dedicated support', 'SLA guarantee', 'API access'],
        btn: 'Contact Sales',
        highlight: false
    }
];

// --- INITIALIZATION ---

document.addEventListener('DOMContentLoaded', () => {
    console.log("VikDash: Initializing interactive components...");

    // Core visibility script - must run first or be very resilient
    const runSafe = (fn, name) => {
        try {
            fn();
        } catch (e) {
            console.warn(`VikDash: ${name} component failed to init:`, e);
        }
    };

    runSafe(initGlowEffects, "GlowEffects");
    runSafe(initDashboard, "Dashboard");
    runSafe(initChat, "Chat");
    runSafe(initExperience, "Experience");
    runSafe(initPricing, "Pricing");
    runSafe(initPerspectiveScroll, "PerspectiveScroll");

    // Final reveal - crucial for visibility
    runSafe(initRevealOnScroll, "RevealOnScroll");

    console.log("VikDash: Initialization complete.");
});

// --- GLOW EFFECTS ---
function initGlowEffects() {
    document.addEventListener('mousemove', (e) => {
        const windows = document.querySelectorAll('.glow-window');
        windows.forEach(win => {
            const rect = win.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            win.style.setProperty('--mx', `${x}px`);
            win.style.setProperty('--my', `${y}px`);
        });
    });
}

// --- REVEAL ON SCROLL ---
function initRevealOnScroll() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// --- PERSPECTIVE SCROLL (ContainerScroll clone) ---
function initPerspectiveScroll() {
    const dashboard = document.querySelector('.interactive-dashboard');
    if (!dashboard) return;

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;
        const triggerPos = 100;
        const maxScroll = 600;

        let progress = (scrollY - triggerPos) / maxScroll;
        progress = Math.max(0, Math.min(1, progress));

        // Rotate from 15deg to 0deg as we scroll
        const rotateX = 15 - (progress * 15);
        // Scale from 0.9 to 1
        const scale = 0.9 + (progress * 0.1);

        dashboard.style.transform = `rotateX(${rotateX}deg) scale(${scale})`;
    });
}

// --- INTERACTIVE DASHBOARD ---
let currentPlat = 'instagram';
let platInterval;

function initDashboard() {
    const tabContainer = document.getElementById('platform-tabs');
    if (!tabContainer) return; // Prevent crash if using static dashboard
    const keys = Object.keys(PLATFORMS);

    // Create tabs
    keys.forEach(key => {
        const btn = document.createElement('button');
        btn.className = `px-4 py-2 rounded-full text-xs font-medium transition-colors bg-transparent border border-white/10 text-[#9CA3AF] hover:text-white`;
        btn.innerHTML = `<span class="inline-flex items-center gap-2"><iconify-icon icon="${PLATFORMS[key].icon}"></iconify-icon> <span class="capitalize">${key === 'x' ? 'x' : key}</span></span>`;
        btn.onclick = () => {
            clearInterval(platInterval);
            switchPlatform(key);
            startAutoRotate();
        };
        btn.setAttribute('data-plat', key);
        tabContainer.appendChild(btn);
    });

    // Connected Apps Grid
    const appGrid = document.getElementById('connected-apps-grid');
    keys.forEach(key => {
        if (key === 'x') return; // X has its own separate wide tile below the grid
        const item = document.createElement('div');
        item.className = `rounded-lg p-2.5 flex items-center gap-2 bg-white/5 border border-white/5 transition-all duration-300 app-item-${key}`;
        item.innerHTML = `<iconify-icon icon="${PLATFORMS[key].icon}" class="text-[#9CA3AF]"></iconify-icon> <div class="text-[11px] text-[#9CA3AF] capitalize">${key}</div>`;
        appGrid.appendChild(item);
    });

    switchPlatform('instagram');
    startAutoRotate();
}

function startAutoRotate() {
    const keys = Object.keys(PLATFORMS);
    platInterval = setInterval(() => {
        const idx = keys.indexOf(currentPlat);
        const next = keys[(idx + 1) % keys.length];
        switchPlatform(next);
    }, 3000);
}

// --- ANIMATED COUNTUP ---
function animateCountUp(element, targetStr, duration) {
    duration = duration || 1200;
    // Parse the target string like '85.0M', '1.16%', '247K', '394.9M', '2.8%', '#502'
    const str = targetStr.trim();

    // Handle special cases like '#502'
    if (str.startsWith('#')) {
        const num = parseFloat(str.substring(1));
        if (isNaN(num)) { element.textContent = str; return; }
        animateNumber(element, 0, num, duration, 0, '#', '');
        return;
    }

    // Extract prefix, number, suffix
    let prefix = '';
    let suffix = '';
    let numStr = str;

    // Check for suffix: %, M, K, B
    if (numStr.endsWith('%')) {
        suffix = '%';
        numStr = numStr.slice(0, -1);
    } else if (numStr.endsWith('M')) {
        suffix = 'M';
        numStr = numStr.slice(0, -1);
    } else if (numStr.endsWith('K')) {
        suffix = 'K';
        numStr = numStr.slice(0, -1);
    } else if (numStr.endsWith('B')) {
        suffix = 'B';
        numStr = numStr.slice(0, -1);
    }

    const targetNum = parseFloat(numStr);
    if (isNaN(targetNum)) { element.textContent = str; return; }

    // Determine decimal places from the original string
    const decimalPlaces = numStr.includes('.') ? numStr.split('.')[1].length : 0;

    animateNumber(element, 0, targetNum, duration, decimalPlaces, prefix, suffix);
}

function animateNumber(element, start, end, duration, decimals, prefix, suffix) {
    const startTime = performance.now();
    const easeOutExpo = (t) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t);

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easedProgress = easeOutExpo(progress);
        const current = start + (end - start) * easedProgress;

        element.textContent = prefix + current.toFixed(decimals) + suffix;

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            element.textContent = prefix + end.toFixed(decimals) + suffix;
        }
    }
    requestAnimationFrame(update);
}

function switchPlatform(key) {
    currentPlat = key;
    const p = PLATFORMS[key];
    const keys = Object.keys(PLATFORMS);

    // Update Tab UI
    document.querySelectorAll('#platform-tabs button').forEach(btn => {
        const isSelf = btn.getAttribute('data-plat') === key;
        btn.className = isSelf
            ? `px-4 py-2 rounded-full text-xs font-medium transition-colors bg-[#FF2A2A]/10 border border-[#FF2A2A]/40 text-white fill-white`
            : `px-4 py-2 rounded-full text-xs font-medium transition-colors bg-transparent border border-white/10 text-[#9CA3AF] hover:text-white`;

        const iconInfo = btn.querySelector('.inline-flex');
        if (iconInfo) {
            const icon = iconInfo.querySelector('iconify-icon');
            if (icon) icon.className = isSelf ? 'text-white' : 'text-[#9CA3AF]';
        }
    });

    // Update Connected Apps Grid Activity
    keys.forEach(k => {
        const div = document.querySelector(`.app-item-${k}`);
        if (!div) return;

        const isSelf = (k === key);
        if (k === 'x') {
            div.className = isSelf
                ? `mt-2 rounded-lg p-3 flex items-center justify-between shrink-0 bg-[#FF2A2A]/10 border border-[#FF2A2A]/20 transition-all duration-300 app-item-x`
                : `mt-2 rounded-lg p-3 flex items-center justify-between shrink-0 bg-white/5 border border-white/5 transition-all duration-300 app-item-x`;
        } else {
            div.className = isSelf
                ? `rounded-lg p-2.5 flex items-center gap-2 bg-[#FF2A2A]/10 border border-[#FF2A2A]/20 transition-all duration-300 app-item-${k}`
                : `rounded-lg p-2.5 flex items-center gap-2 bg-white/5 border border-white/5 transition-all duration-300 app-item-${k}`;
        }
    });

    // Update Metrics with animated countup
    const metricsContainer = document.getElementById('platform-metrics');
    metricsContainer.innerHTML = `
        <div class="rounded-xl bg-[#0F0F0F] border border-white/5 p-5 relative overflow-hidden animate-fadeUp">
            <div class="text-xs text-[#9CA3AF] font-medium">Followers</div>
            <div class="mt-2 text-3xl font-bold tabular-nums text-white" data-countup="${p.followers}">0</div>
            <div class="mt-3 text-xs ${p.trend.includes('+') ? 'text-[#34D399]' : 'text-[#FF2A2A]'} inline-flex items-center font-medium gap-1">
                <iconify-icon icon="lucide:${p.trend.includes('+') ? 'arrow-up-right' : 'arrow-down-right'}" class="text-sm"></iconify-icon>${p.trend}
            </div>
        </div>
        <div class="rounded-xl bg-[#0F0F0F] border border-white/5 p-5 relative overflow-hidden animate-fadeUp" style="animation-delay: 100ms">
            <div class="text-xs text-[#9CA3AF] font-medium">Engagement Rate</div>
            <div class="mt-2 text-3xl font-bold tabular-nums text-white" data-countup="${p.eng}">0</div>
            <div class="mt-3 text-xs text-[#9CA3AF]">Quality score: <span class="text-white font-semibold">${p.engGrade}</span></div>
        </div>
        <div class="rounded-xl bg-[#0F0F0F] border border-white/5 p-5 relative overflow-hidden animate-fadeUp" style="animation-delay: 200ms">
            <div class="text-xs text-[#9CA3AF] font-medium">Total Reach</div>
            <div class="mt-2 text-3xl font-bold tabular-nums text-white" data-countup="${p.reachVal}">0</div>
            <div class="mt-3 text-xs text-[#9CA3AF]">Attribution modeled</div>
        </div>
    `;

    // Trigger countup animations
    metricsContainer.querySelectorAll('[data-countup]').forEach((el, i) => {
        const target = el.getAttribute('data-countup');
        setTimeout(() => animateCountUp(el, target, 1000), i * 120);
    });

    // Update Insights
    const insightContainer = document.getElementById('platform-insights');
    insightContainer.innerHTML = p.insights.map((ins, i) => `
        <div class="flex gap-3 items-start animate-fadeUp" style="animation-delay: ${i * 100}ms">
            <div class="mt-1.5 w-2 h-2 rounded-full ${ins.color} shadow-[0_0_10px_currentColor] shrink-0"></div>
            <div>
                <div class="text-sm font-semibold text-white">${ins.title}</div>
                <div class="text-xs text-[#9CA3AF] mt-1 leading-relaxed">${ins.desc}</div>
            </div>
        </div>
    `).join('');
}

// --- MARKO AI CHAT ---
let queryCountSize = 5;

function initChat() {
    const form = document.getElementById('chat-form');
    const input = document.getElementById('chat-input');
    const history = document.getElementById('chat-history');
    const counter = document.getElementById('query-counter');

    form.onsubmit = (e) => {
        e.preventDefault();
        const val = input.value.trim();
        if (!val || queryCountSize <= 0) return;

        sendMessage(val, true);
        input.value = '';

        setTimeout(() => simulateResponse(), 800);
    };

    document.querySelectorAll('.demo-prompt').forEach(btn => {
        btn.onclick = () => {
            if (queryCountSize <= 0) {
                const loginGate = document.getElementById('chat-modal') || document.getElementById('login-gate');
                if (loginGate) loginGate.classList.remove('hidden');
                return;
            }
            if (btn.id === 'schedule-promo-btn') {
                triggerSchedulePromo();
                return;
            }
            const text = btn.getAttribute('data-prompt') || btn.innerText.replace(/[“”]/g, '').trim();
            if (text) {
                sendMessage(text, true);
                setTimeout(() => simulateResponse(), 800);
            }
        };
    });

    function triggerSchedulePromo() {
        sendMessage("Schedule a social media post", true);
        
        // Show typing indicator if exists
        const typing = document.getElementById('typing-indicator');
        if (typing) typing.classList.remove('hidden');

        setTimeout(() => {
            if (typing) typing.classList.add('hidden');
            const promoMsg = `I can help you schedule posts across Instagram, TikTok, YouTube, Facebook, X (Twitter), LinkedIn, and Threads! 🚀

To get started, I'll need:
1. **Platform(s)** you want to post to
2. **Caption** and hashtags
3. **Media** (image or video)
4. **Scheduled time**

Please **Log in** to start scheduling your posts directly from this chat!`;
            sendMessage(promoMsg, false);
            queryCountSize--;
            const counter = document.getElementById('query-counter');
            if (counter) counter.innerText = `${queryCountSize} free queries remaining`;
            
            if (queryCountSize <= 0) {
                setTimeout(() => {
                    const loginGate = document.getElementById('chat-modal') || document.getElementById('login-gate');
                    if (loginGate) loginGate.classList.remove('hidden');
                }, 1500);
            }
        }, 850);
    }
}

function sendMessage(text, isUser) {
    const history = document.getElementById('chat-history');
    const div = document.createElement('div');
    if (isUser) {
        div.className = 'flex gap-4 max-w-[88%] ml-auto flex-row-reverse';
        div.innerHTML = `
            <div class="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center shrink-0 border border-white/10">
                <iconify-icon icon="lucide:user" class="text-white"></iconify-icon>
            </div>
            <div class="bg-vik-purple/20 border border-vik-purple/30 rounded-2xl rounded-tr-none p-4 shadow-[0_0_20px_rgba(123,97,255,0.1)]">
                <p class="text-sm leading-relaxed">${text}</p>
            </div>
        `;
    } else {
        div.className = 'flex gap-4 max-w-[88%] animate-fadeUp';
        div.innerHTML = `
            <div class="w-10 h-10 rounded-full bg-gradient-to-br from-vik-red to-vik-purple flex items-center justify-center shrink-0 shadow-lg">
                <iconify-icon icon="lucide:sparkles" class="text-white"></iconify-icon>
            </div>
            <div class="bg-white/5 border border-white/10 rounded-2xl rounded-tl-none p-4">
                <p class="text-sm leading-relaxed">${text}</p>
            </div>
        `;
    }
    history.appendChild(div);
    history.scrollTop = history.scrollHeight;
}

function simulateResponse() {
    queryCountSize--;
    document.getElementById('query-counter').innerText = `${queryCountSize} free queries remaining`;

    if (queryCountSize === 0) {
        // Show limit reached message
        sendMessage("You've reached your free limit! Please create an account to unlock unlimited AI marketing intelligence.", false);
        return;
    }

    const responses = [
        "Based on your current engagement trends, Tuesday mornings between 9-11 AM are your peak conversion windows.",
        "I've analyzed the top 5 competitors in your niche; focusing on 'sustainability' keywords could lift your reach by 14%.",
        "Your ROAS on Google Ads is stable at 3.2x, but switching 15% of that budget to TikTok Reels could improve acquisition cost by 8%."
    ];
    const pick = responses[Math.floor(Math.random() * responses.length)];
    sendMessage(pick, false);
}

// --- EXPERIENCE GRID ---
function initExperience() {
    const container = document.getElementById('experience-grid');
    if (!container) return; // Prevent crash if manually overridden to static HTML
    EXPERIENCE_CARDS.forEach(card => {
        const art = document.createElement('article');
        art.className = 'glow-window reveal';
        art.setAttribute('data-glow', '');

        let subContent = `<div class="mt-10 h-40 flex items-center justify-center text-vik-sub border border-white/5 rounded-2xl bg-white/[0.02]">Interactive Preview Loaded</div>`;

        if (card.id === 'public_analyzer') {
            const m = card.metrics;
            subContent = `
                <div class="mt-5 rounded-2xl bg-[#0b0b0b] border border-white/10 p-4">
                    <div class="flex items-center gap-4">
                        <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-vik-orange/25 via-vik-red/10 to-vik-purple/15 border border-white/10 flex items-center justify-center">
                            <iconify-icon icon="lucide:user" class="text-white text-2xl"></iconify-icon>
                        </div>
                        <div class="flex-1">
                            <div class="flex items-center justify-between">
                                <div class="text-sm font-semibold">${m.label}</div>
                                <div class="text-sm font-semibold">${m.rank}</div>
                            </div>
                            <div class="mt-3 grid grid-cols-4 gap-2">
                                <div class="rounded-xl bg-white/5 border border-white/10 p-2"><div class="text-[10px] text-vik-sub">F</div><div class="text-xs font-semibold">${m.f}</div></div>
                                <div class="rounded-xl bg-white/5 border border-white/10 p-2"><div class="text-[10px] text-vik-sub">E</div><div class="text-xs font-semibold text-green-400">${m.e}</div></div>
                                <div class="rounded-xl bg-white/5 border border-white/10 p-2"><div class="text-[10px] text-vik-sub">R</div><div class="text-xs font-semibold">${m.r}</div></div>
                                <div class="rounded-xl bg-white/5 border border-white/10 p-2"><div class="text-[10px] text-vik-sub">P</div><div class="text-xs font-semibold">${m.p}</div></div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        art.innerHTML = `
            <div class="glow-inner glass-panel rounded-3xl p-8 h-full flex flex-col">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shadow-lg">
                        <iconify-icon icon="${card.icon}" class="text-white text-xl"></iconify-icon>
                    </div>
                    <div>
                        <div class="text-sm font-semibold">${card.title}</div>
                        <div class="text-xs text-vik-sub">${card.subtitle}</div>
                    </div>
                </div>
                ${subContent}
                <div class="mt-auto pt-6">
                    <h3 class="text-2xl font-semibold tracking-tight">${card.title}</h3>
                    <p class="mt-2 text-vik-sub">${card.desc}</p>
                </div>
            </div>
        `;
        container.appendChild(art);
    });
}

// --- PRICING GRID ---
function initPricing() {
    const container = document.querySelector('#pricing .grid');
    PRICING_PLANS.forEach(plan => {
        const div = document.createElement('div');
        div.className = plan.highlight ? 'glow-window reveal' : 'glass-panel rounded-3xl p-8 border border-white/10 reveal';
        if (plan.highlight) div.setAttribute('data-glow', '');

        const innerClass = plan.highlight ? 'glow-inner glass-panel rounded-3xl p-8 border border-vik-red/35 shadow-[0_0_50px_rgba(255,42,42,0.18)]' : '';

        div.innerHTML = `
            ${plan.highlight ? `<div class="${innerClass} relative overflow-hidden h-full">` : '<div class="h-full flex flex-col">'}
                ${plan.highlight ? '<div class="absolute inset-0 bg-gradient-to-b from-vik-red/10 via-transparent to-transparent"></div>' : ''}
                <div class="flex items-start justify-between relative">
                    <div>
                        <h3 class="text-xl font-semibold">${plan.name}</h3>
                        <p class="mt-1 text-sm text-vik-sub">${plan.desc}</p>
                    </div>
                    ${plan.highlight ? '<span class="text-xs px-3 py-1.5 rounded-full bg-vik-red text-white font-semibold">Most Popular</span>' : ''}
                </div>
                <div class="mt-6 relative">
                    <div class="text-4xl font-semibold">${plan.price}${plan.price.includes('$') && plan.price !== '$0' ? '<span class="text-base text-vik-sub">/month</span>' : ''}</div>
                    <div class="text-sm text-vik-sub mt-1">${plan.sub}</div>
                </div>
                <ul class="mt-8 space-y-3 text-sm relative flex-1">
                    ${plan.features.map(f => `<li class="flex items-center gap-3"><iconify-icon icon="lucide:check" class="${plan.highlight ? 'text-vik-red' : 'text-white'}"></iconify-icon> ${f}</li>`).join('')}
                </ul>
                <a href="https://www.vikdash.com/login" class="mt-8 inline-flex w-full h-12 rounded-xl ${plan.highlight ? 'bg-vik-red hover:bg-[#ff4444] text-white' : 'bg-white text-black hover:bg-gray-200'} font-semibold items-center justify-center transition-all">${plan.btn}</a>
            ${plan.highlight ? '</div>' : '</div>'}
        `;
        container.appendChild(div);
    });
}
