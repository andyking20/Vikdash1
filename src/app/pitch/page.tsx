'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

// Note: metadata is exported from a separate file (metadata.ts) since this is a client component

const TOTAL_SLIDES = 14;

const slideLabels = [
  'Cover',
  'Mission',
  'The Problem',
  'The Solution',
  'Marko AI',
  'Traction',
  'Features',
  'Market Opportunity',
  'Competition',
  'Business Model',
  'Financials',
  'Product Roadmap',
  'Team',
  'The Ask',
];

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
const CONTAIN_SLIDES = new Set([10]);

// SlideFrame: renders the slide image with PPT-style entrance animation
function SlideFrame({ slideNum, isAnimating, direction, animKey }: {
  slideNum: number;
  isAnimating: boolean;
  direction: 'next' | 'prev';
  animKey: number;
}) {
  const objectFit = CONTAIN_SLIDES.has(slideNum) ? 'contain' : 'cover';

  return (
    <>
      {/* Inject animation style once */}
      <style dangerouslySetInnerHTML={{ __html: SLIDE_ANIMATION_STYLE }} />
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          background: CONTAIN_SLIDES.has(slideNum) ? '#f5f0e6' : 'transparent',
          opacity: isAnimating ? 0 : 1,
          transform: isAnimating
            ? `translateX(${direction === 'next' ? '-40px' : '40px'})`
            : 'translateX(0)',
          transition: 'opacity 0.28s ease, transform 0.28s ease',
        }}
      >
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
            // PPT-style entrance animation per slide
            animation: 'slideEnter 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
          }}
        />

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
