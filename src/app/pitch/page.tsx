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
  'The Ask',
  'Thank You',
];

// Slides rendered as custom HTML instead of images
const CUSTOM_HTML_SLIDES = new Set([6, 13, 14, 15]);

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
  const platforms = [
    { name:'Instagram', color:'#E1306C' }, { name:'YouTube', color:'#FF0000' },
    { name:'LinkedIn', color:'#0A66C2' }, { name:'TikTok', color:'#000' },
    { name:'Facebook', color:'#1877F2' }, { name:'X (Twitter)', color:'#000' }, { name:'Threads', color:'#000' },
  ];
  return (
    <div style={{ width:'100%', height:'100%', background:'#faf8f5', display:'flex', flexDirection:'column', fontFamily:'Georgia, serif', padding:'3% 5%', boxSizing:'border-box', overflow:'hidden' }}>
      {/* Section tag */}
      <div style={{ marginBottom:'6px' }}>
        <span style={{ color:'#FF6B35', fontSize:'clamp(10px, 1vw, 13px)', fontWeight:700, letterSpacing:'2px', textTransform:'uppercase' }}>SOCIAL MEDIA AUTOPILOT</span>
      </div>
      {/* Main heading */}
      <h1 style={{ fontSize:'clamp(26px, 3.8vw, 50px)', fontWeight:800, color:'#1a1a1a', margin:'0 0 4px', lineHeight:1.15 }}>
        Your Social Media, <span style={{ color:'#FF6B35' }}>On Autopilot</span>
      </h1>
      <p style={{ color:'#555', fontSize:'clamp(11px, 1.2vw, 16px)', margin:'0 0 14px', maxWidth:'700px', lineHeight:1.5 }}>
        Plan, generate captions, and publish posts automatically across all your connected platforms. Powered by <strong style={{ color:'#1a1a1a' }}>Marko AI</strong> — your intelligent marketing agent.
      </p>
      {/* Platform row */}
      <div style={{ display:'flex', gap:'12px', flexWrap:'wrap', marginBottom:'16px' }}>
        {platforms.map(p => (
          <span key={p.name} style={{ display:'flex', alignItems:'center', gap:'5px', fontSize:'clamp(10px, 0.9vw, 13px)', fontWeight:600, color:'#333' }}>
            <span style={{ width:'10px', height:'10px', borderRadius:'50%', background: p.color, display:'inline-block', flexShrink:0 }} />
            {p.name}
          </span>
        ))}
      </div>
      {/* Two column layout */}
      <div style={{ display:'flex', gap:'3%', flex:1, minHeight:0 }}>
        {/* Left: Just Ask Marko AI */}
        <div style={{ flex:'1 1 48%', display:'flex', flexDirection:'column' }}>
          <h2 style={{ fontSize:'clamp(18px, 2.4vw, 32px)', fontWeight:800, color:'#1a1a1a', margin:'0 0 6px' }}>
            Just Ask <span style={{ color:'#FF6B35' }}>Marko AI</span>
          </h2>
          <p style={{ color:'#666', fontSize:'clamp(9px, 0.95vw, 13px)', margin:'0 0 12px', lineHeight:1.5 }}>
            Stop manually juggling multiple platforms. Simply tell Marko what you want to post, and your AI marketing agent schedules and publishes it for you.
          </p>
          {/* Chat example */}
          <div style={{ background:'#fff', border:'1px solid #e5e2dc', borderRadius:'12px', padding:'14px 16px', marginBottom:'10px' }}>
            <div style={{ background:'linear-gradient(135deg, #FF6B35, #FF8C42)', borderRadius:'8px', padding:'10px 14px', marginBottom:'10px' }}>
              <p style={{ color:'#fff', fontSize:'clamp(9px, 0.85vw, 12px)', margin:0, lineHeight:1.5, fontStyle:'italic' }}>
                &ldquo;Hey Marko, schedule this product launch video to Instagram, TikTok and Facebook tomorrow at 10am. Use an engaging caption with relevant hashtags.&rdquo;
              </p>
            </div>
            <p style={{ fontSize:'clamp(9px, 0.85vw, 12px)', fontWeight:700, color:'#1a1a1a', margin:'0 0 6px' }}>Done! I&apos;ve scheduled your product launch video:</p>
            {[{p:'Instagram',c:'#E1306C'},{p:'TikTok',c:'#000'},{p:'Facebook',c:'#1877F2'}].map(x => (
              <div key={x.p} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'3px 0' }}>
                <span style={{ color:'#333', fontSize:'clamp(8px, 0.8vw, 11px)' }}><span style={{ color:x.c, marginRight:'5px', fontSize:'8px' }}>●</span>{x.p} — Tomorrow, 10:00 AM</span>
                <span style={{ color:'#4CAF50', fontSize:'clamp(8px, 0.75vw, 10px)', fontWeight:600 }}>✓ Scheduled</span>
              </div>
            ))}
            <p style={{ color:'#888', fontSize:'clamp(7px, 0.7vw, 9px)', margin:'6px 0 0' }}>Caption: &ldquo;The wait is over 🚀 Our newest product is here...&rdquo; #LaunchDay #NewProduct</p>
          </div>
        </div>
        {/* Right: Features */}
        <div style={{ flex:'1 1 48%', display:'flex', flexDirection:'column' }}>
          <h3 style={{ fontSize:'clamp(16px, 2vw, 26px)', fontWeight:800, color:'#1a1a1a', margin:'0 0 4px' }}>
            Everything You Need to <span style={{ color:'#FF4444' }}>Dominate Social</span>
          </h3>
          <p style={{ color:'#888', fontSize:'clamp(8px, 0.8vw, 11px)', margin:'0 0 10px' }}>
            From AI-generated captions to multi-platform publishing — VikDash puts your entire social media strategy on autopilot.
          </p>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px' }}>
            {[
              { t:'AI Caption Generation', d:'Platform-optimized captions with trending hashtags, generated instantly.' },
              { t:'Visual Calendar', d:'Drag-and-drop scheduling across every platform at a glance.' },
              { t:'One-Click Multi-Publish', d:'Post to all 7 platforms simultaneously — no more app switching.' },
              { t:'Media Upload & Preview', d:'Upload images, videos, carousels. Preview before publishing.' },
              { t:'Post Analytics', d:'Track impressions, engagement, and reach for every published post.' },
              { t:'Image Generation', d:'AI-powered image creation for social posts, stories, and ads.' },
              { t:'Video Generation', d:'Generate short-form videos with AI models for Reels, Shorts & TikTok.' },
              { t:'Secure & Private', d:'Enterprise-grade OAuth. Official platform APIs with encrypted tokens.' },
            ].map(f => (
              <div key={f.t} style={{ background:'#fff', border:'1px solid #e5e2dc', borderRadius:'8px', padding:'8px 10px' }}>
                <div style={{ fontSize:'clamp(9px, 0.9vw, 12px)', fontWeight:700, color:'#1a1a1a', marginBottom:'2px' }}>{f.t}</div>
                <div style={{ fontSize:'clamp(7px, 0.7vw, 10px)', color:'#777', lineHeight:1.35 }}>{f.d}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Slide 13: Growth Plan / Subscription Model ─── */
function GrowthPlanSlide() {
  const plans = [
    { name:'Starter', color:'#FF6B6B', price:'$20', btn:'Get Started',
      features:['Public Analyzer (40/mo)','Report Downloads (CSV)','Marko File Upload & Extracts','Team Workspace (1 member)','4 connected platforms','60-day data range','4 Social Media Platforms','500 Posts per month','Marko Co-Pilot','Advanced Image Editor','Social Media Calendar'] },
    { name:'Basic', color:'#FFB347', price:'$49', btn:'Upgrade to Basic',
      features:['Public Analyzer (Unlimited)','Report Downloads (CSV, Excel)','Marko File Upload & Extracts','Team Workspace (up to 3)','8 connected platforms','30-day data range','8 Social Media Platforms','Unlimited Posts per month','Unlimited Team Members','Marko Co-Pilot','Advanced Image Editor'] },
    { name:'Pro', color:'#AB47BC', price:'$199', btn:'Upgrade to Pro', popular:true,
      features:['Public Analyzer (Unlimited)','Report Downloads (All formats)','Team Templates (Unlimited)','Team Workspace (up to 10)','Unlimited platforms','2-year data range','Unlimited Social Platforms','Unlimited Posts per month','Unlimited Team Members','Unlimited Image Generation','Marko Co-Pilot'] },
    { name:'Enterprise', color:'#4FC3F7', price:'Custom', btn:'Contact Sales',
      features:['Public Analyzer (Unlimited)','Report Downloads (All formats)','Team Templates (Unlimited)','Team Workspace (Unlimited)','Unlimited platforms','3-year+ data retention','Unlimited Social Platforms','Unlimited Posts per month','Unlimited Image Generation','Social Media Webhook','Social Media API Access'] },
  ];
  return (
    <div style={{ width:'100%', height:'100%', background:'#faf8f5', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', fontFamily:'Georgia, serif', padding:'3% 4%', boxSizing:'border-box', overflow:'hidden' }}>
      <h1 style={{ fontSize:'clamp(30px, 4.5vw, 56px)', fontWeight:800, margin:'0 0 6px', textAlign:'center' }}>
        <span style={{ color:'#FF6B35' }}>Choose Your</span> <span style={{ background:'linear-gradient(135deg, #4CAF50, #2E7D32)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Growth Plan</span>
      </h1>
      <p style={{ color:'#666', fontSize:'clamp(12px, 1.3vw, 18px)', textAlign:'center', margin:'0 0 14px' }}>
        Scale your marketing with AI-powered analytics & social media scheduling. No hidden fees.
      </p>
      <div style={{ display:'flex', gap:'8px', marginBottom:'18px', background:'#f0ede8', borderRadius:'24px', padding:'4px' }}>
        <span style={{ background:'#1a1a1a', color:'#fff', borderRadius:'20px', padding:'6px 20px', fontSize:'clamp(11px, 1vw, 14px)', fontWeight:600 }}>Monthly</span>
        <span style={{ color:'#666', borderRadius:'20px', padding:'6px 20px', fontSize:'clamp(11px, 1vw, 14px)', fontWeight:500 }}>Yearly <span style={{ color:'#4CAF50', fontWeight:700 }}>Save 5%</span></span>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'14px', width:'100%', maxWidth:'1000px', flex:'1', minHeight:0 }}>
        {plans.map(p => (
          <div key={p.name} style={{ background:'#fff', border: p.popular ? '2px solid #AB47BC' : '1px solid #e5e2dc', borderRadius:'16px', padding:'18px 16px', position:'relative', display:'flex', flexDirection:'column' }}>
            {p.popular && <div style={{ position:'absolute', top:'-12px', left:'50%', transform:'translateX(-50%)', background:'#FF6B35', color:'#fff', fontSize:'clamp(9px, 0.8vw, 11px)', fontWeight:700, padding:'4px 14px', borderRadius:'12px', whiteSpace:'nowrap' }}>Most Popular</div>}
            <div style={{ color: p.color, fontSize:'clamp(16px, 1.6vw, 22px)', fontWeight:800, marginBottom:'6px' }}>{p.name}</div>
            <div style={{ display:'flex', alignItems:'baseline', gap:'3px', marginBottom:'10px' }}>
              <span style={{ fontSize:'clamp(28px, 3.5vw, 44px)', fontWeight:900, color:'#1a1a1a' }}>{p.price}</span>
              {p.price !== 'Custom' && <span style={{ color:'#999', fontSize:'clamp(11px, 1vw, 14px)' }}>/month</span>}
            </div>
            <div style={{ background:'#1a1a1a', color:'#fff', textAlign:'center', padding:'10px', borderRadius:'10px', fontSize:'clamp(11px, 1vw, 14px)', fontWeight:600, marginBottom:'12px', cursor:'pointer' }}>{p.btn}</div>
            {p.features.map(f => (
              <div key={f} style={{ fontSize:'clamp(9px, 0.85vw, 12px)', color:'#555', padding:'2px 0', display:'flex', alignItems:'center', gap:'5px' }}>
                <span style={{ color:'#4CAF50', fontSize:'clamp(9px, 0.85vw, 12px)', flexShrink:0 }}>✓</span> {f}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Slide 14: The Ask — $500K at $5M Valuation ─── */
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

/* ─── Slide 15: Thank You / Closing ─── */
function ClosingSlide() {
  return (
    <div style={{ width:'100%', height:'100%', background:'#faf8f5', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', fontFamily:'Georgia, serif', padding:'8% 10%', boxSizing:'border-box', textAlign:'center' }}>
      <h2 style={{ fontSize:'clamp(24px, 3.5vw, 48px)', fontWeight:800, color:'#FF6B35', margin:'0 0 30px', letterSpacing:'-0.5px' }}>Thank You</h2>
      {/* VikDash logo */}
      <div style={{ marginBottom:'24px' }}>
        <video src="/logo-anim.mp4" autoPlay loop muted playsInline style={{ width:'80px', height:'80px', objectFit:'contain', filter:'invert(1)', mixBlendMode:'multiply' }} />
      </div>
      <h1 style={{ fontSize:'clamp(22px, 3vw, 42px)', fontWeight:800, color:'#1a1a1a', margin:'0 0 10px', lineHeight:1.3, maxWidth:'700px' }}>
        &ldquo;Marketing decisions should be <span style={{ color:'#FF6B35' }}>intelligent</span> and <span style={{ color:'#7B4BB8' }}>agentic</span>.<br />VikDash will make them.&rdquo;
      </h1>
      <p style={{ fontSize:'clamp(14px, 1.5vw, 20px)', color:'#555', margin:'0 0 30px' }}>Let&apos;s build the future of marketing intelligence.</p>
      <div style={{ display:'flex', gap:'30px', alignItems:'center', justifyContent:'center' }}>
        <span style={{ fontSize:'clamp(13px, 1.3vw, 18px)', color:'#333', fontWeight:600 }}>🌐 vikdash.com</span>
        <span style={{ fontSize:'clamp(13px, 1.3vw, 18px)', color:'#333', fontWeight:600 }}>✉️ support@vikdash.com</span>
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
            {slideNum === 14 && <TheAskSlide />}
            {slideNum === 15 && <ClosingSlide />}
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
