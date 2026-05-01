'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

// Note: metadata is exported from a separate file (metadata.ts) since this is a client component

const TOTAL_SLIDES = 15;

const slideLabels = [
  'Cover',
  'Mission',
  'The Problem',
  'The Solution',
  'Marko AI',
  'Social Media Autopilot',
  'Traction',
  'Features',
  'Market Opportunity',
  'Competition',
  'Business Model',
  'Financials',
  'Growth Plan',
  'Team',
  'The Ask',
];

// Slides rendered as custom HTML instead of images
const CUSTOM_HTML_SLIDES = new Set([6, 13, 15]);

// CSS for slide entrance animation — injected once
const SLIDE_ANIMATION_STYLE = `
@keyframes slideEnter {
  from {
    opacity: 0;
    transform: translateY(22px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes logoSpin {
  from { transform: scale(0.7) rotate(-8deg); opacity: 0; }
  to   { transform: scale(1)   rotate(0deg);  opacity: 1; }
}
`;

// Slides that should NOT be cropped (contain mode to show full image)
const CONTAIN_SLIDES = new Set([11]);

/* ─── Slide 6: Social Media Autopilot ─── */
function AutopilotSlide() {
  const platforms = ['Instagram','YouTube','LinkedIn','TikTok','Facebook','X','Threads'];
  const platformColors: Record<string, string> = { Instagram:'#E1306C', YouTube:'#FF0000', LinkedIn:'#0A66C2', TikTok:'#00f2ea', Facebook:'#1877F2', X:'#fff', Threads:'#fff' };
  const features = [
    { icon: '🤖', title: 'AI Caption Generation', desc: 'Marko AI writes platform-optimized captions with trending hashtags. Edit or approve — your content, your control.', color: '#FF6B6B' },
    { icon: '📅', title: 'Visual Calendar', desc: 'Drag-and-drop scheduling with a beautiful calendar view. See all your planned posts across every platform at a glance.', color: '#FFB347' },
    { icon: '✈️', title: 'One-Click Multi-Publish', desc: 'Post to Instagram, YouTube, TikTok, Facebook, X, LinkedIn & Threads simultaneously. No more switching between apps.', color: '#4FC3F7' },
    { icon: '🖼️', title: 'Media Upload & Preview', desc: 'Upload images, videos, and carousels. Preview exactly how your post will look on each platform before publishing.', color: '#AB47BC' },
    { icon: '📊', title: 'Post Analytics', desc: 'Track impressions, engagement, and reach for every published post. Know what\'s working and double down on winning content.', color: '#66BB6A' },
    { icon: '🔒', title: 'Secure & Private', desc: 'Enterprise-grade OAuth connections. Your credentials are never stored — we use official platform APIs with encrypted tokens.', color: '#26C6DA' },
  ];
  return (
    <div style={{ width:'100%', height:'100%', background:'#0a0a0a', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'flex-start', overflow:'auto', fontFamily:'Inter, system-ui, sans-serif', padding:'2.5% 4%', boxSizing:'border-box' }}>
      {/* Platform pills */}
      <div style={{ display:'flex', gap:'8px', flexWrap:'wrap', justifyContent:'center', marginBottom:'16px' }}>
        {platforms.map(p => (
          <span key={p} style={{ background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.15)', borderRadius:'20px', padding:'5px 14px', fontSize:'11px', fontWeight:600, color: platformColors[p] || '#fff', display:'flex', alignItems:'center', gap:'5px' }}>
            {p}
          </span>
        ))}
      </div>
      {/* Hero heading */}
      <h1 style={{ fontSize:'clamp(28px, 4vw, 52px)', fontWeight:900, color:'#fff', textAlign:'center', margin:'0 0 4px', lineHeight:1.1 }}>
        Your Social Media
      </h1>
      <h1 style={{ fontSize:'clamp(28px, 4vw, 52px)', fontWeight:900, background:'linear-gradient(135deg, #FF6B35, #FFD700, #FF4500)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', textAlign:'center', margin:'0 0 10px', lineHeight:1.1 }}>
        On Autopilot
      </h1>
      <p style={{ color:'rgba(255,255,255,0.6)', fontSize:'clamp(11px, 1.3vw, 16px)', textAlign:'center', maxWidth:'600px', margin:'0 0 12px', lineHeight:1.5 }}>
        Plan, generate captions, and publish posts automatically across all your social media platforms. Just tell <strong style={{ color:'#fff' }}>Marko AI</strong> what to post — and it handles the rest.
      </p>
      {/* MVP Feature badge */}
      <div style={{ background:'rgba(255,107,53,0.15)', border:'1px solid rgba(255,107,53,0.3)', borderRadius:'20px', padding:'4px 14px', marginBottom:'8px' }}>
        <span style={{ color:'#FF6B35', fontSize:'10px', fontWeight:700, letterSpacing:'1.5px', textTransform:'uppercase' }}>✦ MVP Feature</span>
      </div>
      <h2 style={{ fontSize:'clamp(20px, 2.5vw, 34px)', fontWeight:800, color:'#fff', textAlign:'center', margin:'0 0 6px' }}>
        Just Ask <span style={{ color:'#FF6B35' }}>Marko AI</span>
      </h2>
      <p style={{ color:'rgba(255,255,255,0.55)', fontSize:'clamp(10px, 1.1vw, 14px)', textAlign:'center', maxWidth:'560px', margin:'0 0 12px', lineHeight:1.5 }}>
        Stop manually juggling multiple platforms. Simply tell Marko what you want to post, and your AI marketing agent schedules and publishes it for you — across every connected platform.
      </p>
      {/* Chat example */}
      <div style={{ display:'flex', flexDirection:'column', gap:'8px', maxWidth:'520px', width:'100%', marginBottom:'16px' }}>
        <div style={{ background:'linear-gradient(135deg, rgba(255,107,53,0.2), rgba(255,165,0,0.15))', border:'1px solid rgba(255,107,53,0.3)', borderRadius:'14px', padding:'12px 16px', marginLeft:'auto', maxWidth:'90%' }}>
          <p style={{ color:'#fff', fontSize:'clamp(10px, 1vw, 13px)', margin:0, lineHeight:1.5 }}>
            &ldquo;Hey Marko, schedule this product launch video to Instagram, TikTok and Facebook tomorrow at 10am. Use an engaging caption with relevant hashtags.&rdquo;
          </p>
        </div>
        <div style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'14px', padding:'12px 16px', maxWidth:'90%' }}>
          <p style={{ color:'#fff', fontSize:'clamp(10px, 1vw, 12px)', fontWeight:700, margin:'0 0 8px' }}>Done! I&apos;ve scheduled your product launch video:</p>
          {[{p:'Instagram',c:'#E1306C'},{p:'TikTok',c:'#00f2ea'},{p:'Facebook',c:'#1877F2'}].map(x => (
            <div key={x.p} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'3px 0' }}>
              <span style={{ color:'rgba(255,255,255,0.8)', fontSize:'11px' }}><span style={{ color:x.c, marginRight:'6px' }}>●</span>{x.p} — Tomorrow, 10:00 AM</span>
              <span style={{ color:'#4CAF50', fontSize:'10px', fontWeight:600 }}>✓ Scheduled</span>
            </div>
          ))}
          <p style={{ color:'rgba(255,255,255,0.5)', fontSize:'10px', margin:'6px 0 0' }}>Caption: &ldquo;The wait is over 🚀 Our newest product is here...&rdquo; <span style={{ color:'#4FC3F7' }}>#LaunchDay #NewProduct</span></p>
        </div>
      </div>
      {/* Features heading */}
      <h3 style={{ fontSize:'clamp(16px, 2vw, 26px)', fontWeight:800, color:'#fff', textAlign:'center', margin:'0 0 4px' }}>
        Everything You Need to <span style={{ color:'#FF4444' }}>Dominate Social</span>
      </h3>
      <p style={{ color:'rgba(255,255,255,0.5)', fontSize:'clamp(9px, 0.9vw, 12px)', textAlign:'center', maxWidth:'500px', margin:'0 0 12px' }}>
        From AI-generated captions to multi-platform publishing — VikDash puts your entire social media strategy on autopilot.
      </p>
      {/* Feature grid */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:'10px', width:'100%', maxWidth:'720px' }}>
        {features.map(f => (
          <div key={f.title} style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'12px', padding:'14px' }}>
            <div style={{ fontSize:'18px', marginBottom:'6px' }}>{f.icon}</div>
            <div style={{ color:'#fff', fontSize:'clamp(10px, 1vw, 13px)', fontWeight:700, marginBottom:'4px' }}>{f.title}</div>
            <div style={{ color:'rgba(255,255,255,0.5)', fontSize:'clamp(8px, 0.8vw, 11px)', lineHeight:1.4 }}>{f.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Slide 13: Growth Plan / Subscription Model ─── */
function GrowthPlanSlide() {
  const plans = [
    { name:'Starter', icon:'🚀', color:'#FF6B6B', price:'$20', sub:'Perfect for individuals getting started with AI-powered social media management.',
      analytics:['Public Analyzer (40/mo)','Report Downloads (CSV)','Marko File Upload & Extracts','Team Workspace (1 member)','4 connected platforms','60-day data range','Standard data fetching','Engagement analytics','Standard branding','Personalized Marko AI'],
      scheduler:['4 Social Media Platforms','500 Posts per month','Marko Co-Pilot','Advanced Image Editor','Social Media Calendar View','Social Media Analytics','Social Media Scheduling','Live Notifications'] },
    { name:'Basic', icon:'⚡', color:'#FFB347', price:'$49', sub:'For growing creators and small marketing teams who need more power.',
      analytics:['Public Analyzer (Unlimited)','Report Downloads (CSV, Excel)','Marko File Upload & Extracts','Team Workspace (up to 3 members)','8 connected platforms','30-day data range','Standard data fetching','Engagement analytics','Standard branding','Personalized Marko AI'],
      scheduler:['8 Social Media Platforms','Unlimited Posts per month','Unlimited Team Members','Marko Co-Pilot','Advanced Image Editor','Social Media Calendar View','Social Media Analytics','Social Media Scheduling','Live Notifications'] },
    { name:'Pro', icon:'👑', color:'#AB47BC', price:'$199', sub:'For agencies and professional marketing teams with advanced needs.', popular:true,
      analytics:['Public Analyzer (Unlimited)','Report Downloads (CSV, Excel, PPT)','Marko File Upload & Extracts','Team Templates (Unlimited)','Team Workspace (up to 10 members)','Unlimited connected platforms','2-year data range','Priority data fetching','Advanced segment metrics','Custom branding','Personalized Marko AI'],
      scheduler:['Unlimited Social Media Platforms','Unlimited Posts per month','Unlimited Team Members','Unlimited Image Generation','Marko Co-Pilot','Advanced Image Editor','Social Media Calendar View','Social Media Analytics','Social Media Scheduling','Live Notifications'] },
    { name:'Enterprise', icon:'🏢', color:'#4FC3F7', price:'Custom', sub:'For large organizations with custom needs and dedicated support.',
      analytics:['Public Analyzer (Unlimited)','Report Downloads (All formats)','Marko File Upload & Extracts','Team Templates (Unlimited)','Team Workspace (Unlimited)','Unlimited connected platforms','3-year+ data retention','Priority data fetching','Custom metrics','Custom branding','Personalized Marko AI'],
      scheduler:['Unlimited Social Media Platforms','Unlimited Posts per month','Unlimited Team Members','Unlimited Image Generation','Marko Co-Pilot','Advanced Image Editor','Social Media Calendar View','Social Media Analytics','Social Media Scheduling','Live Notifications','Social Media Webhook','Social Media API Access'] },
  ];
  return (
    <div style={{ width:'100%', height:'100%', background:'#faf8f5', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'flex-start', overflow:'auto', fontFamily:'Georgia, serif', padding:'2% 3%', boxSizing:'border-box' }}>
      <h1 style={{ fontSize:'clamp(24px, 3.5vw, 44px)', fontWeight:800, margin:'0 0 4px', textAlign:'center' }}>
        Choose Your <span style={{ background:'linear-gradient(135deg, #4CAF50, #66BB6A)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Growth Plan</span>
      </h1>
      <p style={{ color:'#666', fontSize:'clamp(10px, 1vw, 14px)', textAlign:'center', margin:'0 0 12px' }}>
        Scale your marketing with AI-powered analytics & social media scheduling. No hidden fees.
      </p>
      <div style={{ display:'flex', gap:'6px', marginBottom:'14px', background:'#f0ede8', borderRadius:'20px', padding:'3px' }}>
        <span style={{ background:'#1a1a1a', color:'#fff', borderRadius:'16px', padding:'5px 16px', fontSize:'12px', fontWeight:600 }}>Monthly</span>
        <span style={{ color:'#666', borderRadius:'16px', padding:'5px 16px', fontSize:'12px', fontWeight:500 }}>Yearly <span style={{ color:'#4CAF50', fontSize:'10px', fontWeight:700 }}>Save 5%</span></span>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'10px', width:'100%', maxWidth:'900px' }}>
        {plans.map(p => (
          <div key={p.name} style={{ background:'#fff', border: p.popular ? '2px solid #AB47BC' : '1px solid #e5e2dc', borderRadius:'14px', padding:'14px 12px', position:'relative', display:'flex', flexDirection:'column' }}>
            {p.popular && <div style={{ position:'absolute', top:'-10px', left:'50%', transform:'translateX(-50%)', background:'#FF6B35', color:'#fff', fontSize:'9px', fontWeight:700, padding:'3px 10px', borderRadius:'10px', whiteSpace:'nowrap' }}>⭐ Most Popular</div>}
            <div style={{ display:'flex', alignItems:'center', gap:'5px', marginBottom:'4px' }}>
              <span style={{ fontSize:'14px' }}>{p.icon}</span>
              <span style={{ color: p.color, fontSize:'clamp(12px, 1.2vw, 16px)', fontWeight:800 }}>{p.name}</span>
            </div>
            <div style={{ display:'flex', alignItems:'baseline', gap:'2px', marginBottom:'4px' }}>
              <span style={{ fontSize:'clamp(20px, 2.5vw, 32px)', fontWeight:900, color:'#1a1a1a' }}>{p.price}</span>
              {p.price !== 'Custom' && <span style={{ color:'#999', fontSize:'11px' }}>/month</span>}
            </div>
            <p style={{ color:'#888', fontSize:'clamp(8px, 0.7vw, 10px)', margin:'0 0 8px', lineHeight:1.3 }}>{p.sub}</p>
            <div style={{ background:'#1a1a1a', color:'#fff', textAlign:'center', padding:'7px', borderRadius:'8px', fontSize:'11px', fontWeight:600, marginBottom:'8px', cursor:'pointer' }}>
              {p.name === 'Enterprise' ? 'Contact Sales' : p.name === 'Pro' ? 'Upgrade to Pro' : p.name === 'Basic' ? 'Upgrade to Basic' : 'Get Started'}
            </div>
            <div style={{ fontSize:'8px', fontWeight:700, color:'#666', letterSpacing:'1px', textTransform:'uppercase', marginBottom:'4px' }}>📊 Analytics & Reports</div>
            {p.analytics.slice(0, 6).map(a => (
              <div key={a} style={{ fontSize:'clamp(7px, 0.65vw, 9px)', color:'#555', padding:'1px 0', display:'flex', alignItems:'center', gap:'3px' }}>
                <span style={{ color:'#4CAF50', fontSize:'8px' }}>✓</span> {a}
              </div>
            ))}
            <div style={{ fontSize:'8px', fontWeight:700, color:'#666', letterSpacing:'1px', textTransform:'uppercase', margin:'6px 0 4px' }}>📱 Social Media Scheduler</div>
            {p.scheduler.slice(0, 5).map(s => (
              <div key={s} style={{ fontSize:'clamp(7px, 0.65vw, 9px)', color:'#555', padding:'1px 0', display:'flex', alignItems:'center', gap:'3px' }}>
                <span style={{ color:'#4CAF50', fontSize:'8px' }}>✓</span> {s}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Slide 15: The Ask — $500K at $5M Valuation ─── */
function TheAskSlide() {
  const allocations = [
    { pct: '40%', label: 'Product & Engineering' },
    { pct: '25%', label: 'AI Infrastructure' },
    { pct: '20%', label: 'Growth & Marketing' },
    { pct: '15%', label: 'Hiring & Ops' },
  ];
  const bottom = [
    { val: '$500K', label: 'Raise Amount' },
    { val: '$5M', label: 'Valuation' },
    { val: '10%', label: 'Dilution' },
  ];
  return (
    <div style={{ width:'100%', height:'100%', background:'#faf8f5', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', fontFamily:'Georgia, serif', padding:'5% 8%', boxSizing:'border-box' }}>
      <h1 style={{ fontSize:'clamp(28px, 4vw, 54px)', fontWeight:800, background:'linear-gradient(135deg, #FF6B6B, #FFB347, #FF8C42)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', margin:'0 0 8px', textAlign:'center' }}>
        Raising $500K
      </h1>
      <p style={{ fontSize:'clamp(14px, 1.5vw, 20px)', fontWeight:700, color:'#1a1a1a', margin:'0 0 30px', textAlign:'center' }}>
        Pre-Seed Round at $5M Valuation
      </p>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'24px', width:'100%', maxWidth:'800px', marginBottom:'36px' }}>
        {allocations.map(a => (
          <div key={a.label} style={{ textAlign:'center' }}>
            <div style={{ fontSize:'clamp(32px, 5vw, 64px)', fontWeight:900, color:'#1a1a1a', lineHeight:1 }}>{a.pct}</div>
            <div style={{ fontSize:'clamp(11px, 1.1vw, 16px)', fontWeight:700, color:'#333', marginTop:'6px' }}>{a.label}</div>
          </div>
        ))}
      </div>
      <div style={{ width:'60%', height:'1px', background:'#e0dcd6', marginBottom:'28px' }} />
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:'36px', width:'100%', maxWidth:'700px' }}>
        {bottom.map(b => (
          <div key={b.label} style={{ textAlign:'center' }}>
            <div style={{ fontSize:'clamp(28px, 4vw, 56px)', fontWeight:900, color:'#1a1a1a', lineHeight:1 }}>{b.val}</div>
            <div style={{ fontSize:'clamp(11px, 1.1vw, 16px)', fontWeight:600, color:'#555', marginTop:'6px' }}>{b.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// SlideFrame: renders the slide image or custom HTML with PPT-style entrance animation
function SlideFrame({ slideNum, isAnimating, direction, animKey }: {
  slideNum: number;
  isAnimating: boolean;
  direction: 'next' | 'prev';
  animKey: number;
}) {
  const objectFit = CONTAIN_SLIDES.has(slideNum) ? 'contain' : 'cover';
  const isCustom = CUSTOM_HTML_SLIDES.has(slideNum);

  return (
    <>
      {/* Inject animation style once */}
      <style dangerouslySetInnerHTML={{ __html: SLIDE_ANIMATION_STYLE }} />
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          background: isCustom ? 'transparent' : (CONTAIN_SLIDES.has(slideNum) ? '#f5f0e6' : 'transparent'),
          opacity: isAnimating ? 0 : 1,
          transform: isAnimating
            ? `translateX(${direction === 'next' ? '-40px' : '40px'})`
            : 'translateX(0)',
          transition: 'opacity 0.28s ease, transform 0.28s ease',
          animation: 'slideEnter 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
        }}
      >
        {isCustom ? (
          <>
            {slideNum === 6 && <AutopilotSlide />}
            {slideNum === 13 && <GrowthPlanSlide />}
            {slideNum === 15 && <TheAskSlide />}
          </>
        ) : (
          <img
            key={animKey}
            src={`/pitch-images/image${slideNum}.png`}
            alt={`Slide ${slideNum}`}
            style={{
              width: '100%',
              height: '100%',
              objectFit,
              objectPosition: 'center',
              display: 'block',
              animation: 'slideEnter 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
            }}
          />
        )}

        {/* VikDash animated logo — slide 1 only, top-left corner */}
        {slideNum === 1 && (
          <div
            style={{
              position: 'absolute',
              top: '16px',
              left: '18px',
              zIndex: 20,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              pointerEvents: 'none',
              animation: 'logoSpin 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both',
            }}
          >
            {/* Animated video logo — mix-blend-mode:screen removes black background */}
            <video
              src="/logo-anim.mp4"
              autoPlay
              loop
              muted
              playsInline
              style={{
                width: '80px',
                height: '80px',
                objectFit: 'contain',
                filter: 'invert(1)',
                mixBlendMode: 'multiply',
              }}
            />
            <span style={{
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontSize: '21px',
              fontWeight: 800,
              color: '#1a0a3a',
              letterSpacing: '0.3px',
            }}>
              VikDash
            </span>
          </div>
        )}
      </div>
    </>
  );
}

export default function PitchDeckViewer() {

  const [currentSlide, setCurrentSlide] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNav, setShowNav] = useState(true);
  const [showThumbs, setShowThumbs] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const hideNavTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const goToSlide = useCallback((n: number, dir: 'next' | 'prev' = 'next') => {
    if (n < 1 || n > TOTAL_SLIDES || isAnimating) return;
    setDirection(dir);
    setIsAnimating(true);
    setTimeout(() => {
      setCurrentSlide(n);
      setIsAnimating(false);
    }, 250);
  }, [isAnimating]);

  const prev = useCallback(() => goToSlide(currentSlide - 1, 'prev'), [currentSlide, goToSlide]);
  const next = useCallback(() => goToSlide(currentSlide + 1, 'next'), [currentSlide, goToSlide]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); prev(); }
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      if (e.key === 'Escape') setShowThumbs(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [next, prev]);

  const resetHideNavTimer = useCallback(() => {
    setShowNav(true);
    if (hideNavTimer.current) clearTimeout(hideNavTimer.current);
    hideNavTimer.current = setTimeout(() => setShowNav(false), 3000);
  }, []);

  useEffect(() => {
    resetHideNavTimer();
    return () => { if (hideNavTimer.current) clearTimeout(hideNavTimer.current); };
  }, [currentSlide, resetHideNavTimer]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const progress = ((currentSlide - 1) / (TOTAL_SLIDES - 1)) * 100;

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        background: '#0a0a0a',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'fixed',
        top: 0,
        left: 0,
        cursor: showNav ? 'default' : 'none',
        userSelect: 'none',
      }}
      onMouseMove={resetHideNavTimer}
      onMouseDown={resetHideNavTimer}
    >
      {/* Slide Image Area */}
      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {/* Main Slide */}
        <SlideFrame
          slideNum={currentSlide}
          isAnimating={isAnimating}
          direction={direction}
          animKey={currentSlide}
        />

        {/* Left click area */}
        <div
          onClick={prev}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: '15%',
            height: '100%',
            cursor: currentSlide > 1 ? 'w-resize' : 'default',
            zIndex: 20,
          }}
        />
        {/* Right click area */}
        <div
          onClick={next}
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            width: '15%',
            height: '100%',
            cursor: currentSlide < TOTAL_SLIDES ? 'e-resize' : 'default',
            zIndex: 20,
          }}
        />

        {/* Left Arrow */}
        <button
          onClick={prev}
          disabled={currentSlide === 1}
          style={{
            position: 'absolute',
            left: '20px',
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 30,
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            background: 'rgba(0,0,0,0.5)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: '#fff',
            fontSize: '20px',
            cursor: currentSlide === 1 ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: showNav ? (currentSlide === 1 ? 0.3 : 1) : 0,
            transition: 'opacity 0.3s ease, background 0.2s',
            backdropFilter: 'blur(8px)',
          }}
        >
          ‹
        </button>

        {/* Right Arrow */}
        <button
          onClick={next}
          disabled={currentSlide === TOTAL_SLIDES}
          style={{
            position: 'absolute',
            right: '20px',
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 30,
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            background: 'rgba(0,0,0,0.5)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: '#fff',
            fontSize: '20px',
            cursor: currentSlide === TOTAL_SLIDES ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: showNav ? (currentSlide === TOTAL_SLIDES ? 0.3 : 1) : 0,
            transition: 'opacity 0.3s ease, background 0.2s',
            backdropFilter: 'blur(8px)',
          }}
        >
          ›
        </button>

        {/* Slide counter badge */}
        <div style={{
          position: 'absolute',
          top: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 30,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: '20px',
          padding: '6px 16px',
          color: '#fff',
          fontSize: '13px',
          fontWeight: 600,
          fontFamily: 'sans-serif',
          opacity: showNav ? 1 : 0,
          transition: 'opacity 0.3s ease',
          whiteSpace: 'nowrap',
        }}>
          {slideLabels[currentSlide - 1]} &nbsp;·&nbsp; {currentSlide} / {TOTAL_SLIDES}
        </div>

        {/* Top control bar */}
        <div style={{
          position: 'absolute',
          top: '16px',
          right: '16px',
          zIndex: 30,
          display: 'flex',
          gap: '8px',
          opacity: showNav ? 1 : 0,
          transition: 'opacity 0.3s ease',
        }}>
          {/* Thumbnails toggle */}
          <button
            onClick={() => setShowThumbs(!showThumbs)}
            title="Toggle Slides Panel"
            style={{
              width: '36px', height: '36px', borderRadius: '8px',
              background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff', fontSize: '14px', cursor: 'pointer', display: 'flex',
              alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(8px)',
            }}
          >
            ▦
          </button>
          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            style={{
              width: '36px', height: '36px', borderRadius: '8px',
              background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff', fontSize: '12px', cursor: 'pointer', display: 'flex',
              alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(8px)',
            }}
          >
            {isFullscreen ? '⊡' : '⛶'}
          </button>
        </div>

        {/* Thumbnails Panel */}
        {showThumbs && (
          <div style={{
            position: 'absolute',
            left: 0,
            top: 0,
            height: '100%',
            width: '200px',
            background: 'rgba(10,10,10,0.92)',
            backdropFilter: 'blur(12px)',
            borderRight: '1px solid rgba(255,255,255,0.1)',
            overflowY: 'auto',
            zIndex: 50,
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}>
            <div style={{ color: '#fff', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', paddingBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              All Slides
            </div>
            {Array.from({ length: TOTAL_SLIDES }, (_, i) => i + 1).map((n) => (
              <div
                key={n}
                onClick={() => { goToSlide(n); setShowThumbs(false); }}
                style={{
                  cursor: 'pointer',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: n === currentSlide ? '2px solid #a855f7' : '2px solid transparent',
                  opacity: n === currentSlide ? 1 : 0.7,
                  transition: 'all 0.15s ease',
                }}
              >
                <img
                  src={`/pitch-images/image${n}.png`}
                  alt={`Slide ${n}`}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
                <div style={{
                  background: n === currentSlide ? '#a855f7' : 'rgba(255,255,255,0.08)',
                  color: n === currentSlide ? '#fff' : '#aaa',
                  fontSize: '10px',
                  fontWeight: 600,
                  padding: '4px 8px',
                  textAlign: 'center',
                  fontFamily: 'sans-serif',
                }}>
                  {n}. {slideLabels[n - 1]}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom progress bar + dot nav */}
      <div style={{
        background: 'rgba(10,10,10,0.9)',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        padding: '10px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        opacity: showNav ? 1 : 0,
        transition: 'opacity 0.3s ease',
      }}>
        {/* VikDash brand */}
        <span style={{ fontFamily: 'sans-serif', fontSize: '11px', fontWeight: 800, color: '#a855f7', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>
          VikDash
        </span>

        {/* Dot navigation */}
        <div style={{ display: 'flex', gap: '6px', flex: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
          {Array.from({ length: TOTAL_SLIDES }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => goToSlide(n)}
              title={`Slide ${n}: ${slideLabels[n - 1]}`}
              style={{
                width: n === currentSlide ? '24px' : '8px',
                height: '8px',
                borderRadius: '4px',
                background: n === currentSlide ? '#a855f7' : 'rgba(255,255,255,0.25)',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                transition: 'all 0.2s ease',
                flexShrink: 0,
              }}
            />
          ))}
        </div>

        {/* Slide counter */}
        <span style={{ fontFamily: 'sans-serif', fontSize: '11px', color: '#666', whiteSpace: 'nowrap' }}>
          {currentSlide}/{TOTAL_SLIDES}
        </span>
      </div>

      {/* Thin top progress bar */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        height: '3px',
        width: `${progress}%`,
        background: 'linear-gradient(90deg, #a855f7, #fb923c)',
        transition: 'width 0.3s ease',
        zIndex: 100,
      }} />
    </div>
  );
}
