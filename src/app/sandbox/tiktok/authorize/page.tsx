'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Shield, Check, Info } from 'lucide-react';

function TikTokAuthorizeInner() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [isAuthorizing, setIsAuthorizing] = useState(false);

    const redirectUriParam = searchParams.get('redirect') || '';
    const state = searchParams.get('state') || '';

    // Determine where to redirect after clicking Authorize
    const handleAuthorize = () => {
        setIsAuthorizing(true);
        setTimeout(() => {
            let callbackUrl = '';
            
            // Check if the redirect is for the sources page or scheduler page
            if (redirectUriParam.includes('sources') || state.includes('sources')) {
                callbackUrl = `/api/tiktok/callback?code=mock_sandbox_code&state=${state}`;
            } else {
                callbackUrl = `/api/scheduling/oauth/callback?code=mock_sandbox_code&state=${state}`;
            }
            
            router.push(callbackUrl);
        }, 1500);
    };

    const handleCancel = () => {
        router.back();
    };

    return (
        <div style={{
            minHeight: '100vh',
            background: '#0B090C',
            color: '#FFFFFF',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
        }}>
            <div style={{
                width: '100%',
                maxWidth: '460px',
                background: '#121014',
                borderRadius: '24px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: '0 24px 64px rgba(0,0,0,0.7), 0 0 80px rgba(254, 44, 85, 0.05)',
                overflow: 'hidden',
                position: 'relative'
            }}>
                {/* TikTok Red/Cyan Glowing Accents */}
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '4px',
                    background: 'linear-gradient(90deg, #25F4EE 0%, #FE2C55 100%)'
                }} />

                <div style={{ padding: '36px 32px' }}>
                    {/* Header: Platform Logos */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '16px',
                        marginBottom: '32px'
                    }}>
                        <div style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '16px',
                            background: '#000000',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid rgba(255,255,255,0.1)'
                        }}>
                            {/* TikTok SVG Icon */}
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 15.68l.01.2a6.33 6.33 0 0 0 6.27 6.11A6.33 6.33 0 0 0 15.7 17.5V8.65a8.21 8.21 0 0 0 5.3 1.95V7.07a5.1 5.1 0 0 1-1.41-.38z" fill="#FFFFFF"/>
                            </svg>
                        </div>
                        <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '20px' }}>&times;</div>
                        <div style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '16px',
                            background: '#1F1A24',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid rgba(139, 92, 246, 0.2)'
                        }}>
                            <img src="/vikdash-logo.png" alt="WeDash" style={{ width: '36px', height: '36px', objectFit: 'contain' }} onError={(e) => {
                                // Fallback if image not found
                                e.currentTarget.style.display = 'none';
                                if (e.currentTarget.nextElementSibling) {
                                    (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'block';
                                }
                            }} />
                            <div style={{ display: 'none', fontSize: '24px' }}>⚡</div>
                        </div>
                    </div>

                    {/* App Authorization Message */}
                    <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                        <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 8px', letterSpacing: '-0.3px' }}>
                            Authorize WeDash Marketing
                        </h2>
                        <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.5, margin: 0 }}>
                            This application is requesting permissions to access your TikTok account using the <strong style={{ color: '#25F4EE' }}>TikTok Developer Sandbox</strong>.
                        </p>
                    </div>

                    {/* Scopes Box */}
                    <div style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        borderRadius: '16px',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        padding: '20px',
                        marginBottom: '28px'
                    }}>
                        <div style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            color: 'rgba(255,255,255,0.4)',
                            textTransform: 'uppercase',
                            letterSpacing: '1px',
                            marginBottom: '14px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            <Shield size={12} color="#FE2C55" /> Requested Products &amp; Scopes
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <ScopeItem 
                                title="user.info.basic" 
                                desc="Read basic profile info (username, display name, avatar)." 
                            />
                            <ScopeItem 
                                title="user.info.profile" 
                                desc="Read your profile web link, profile deep link, bio description, and verification status." 
                            />
                            <ScopeItem 
                                title="user.info.stats" 
                                desc="Read creator stats including likes count, follower count, following count, and video count." 
                            />
                            <ScopeItem 
                                title="video.list" 
                                desc="Read metadata of your public video catalog." 
                            />
                            <ScopeItem 
                                title="video.publish" 
                                desc="Schedule and publish videos to your TikTok account." 
                            />
                        </div>
                    </div>

                    {/* Sandbox Mode Alert */}
                    <div style={{
                        padding: '12px 14px',
                        background: 'rgba(37, 244, 238, 0.06)',
                        border: '1px solid rgba(37, 244, 238, 0.15)',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        marginBottom: '32px'
                    }}>
                        <Info size={16} color="#25F4EE" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <p style={{ fontSize: '11px', color: 'rgba(37, 244, 238, 0.85)', lineHeight: 1.5, margin: 0 }}>
                            <strong>Sandbox Mode active:</strong> You are authorizing using a virtual mockup profile. No real credentials or credit cards will be queried.
                        </p>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <button 
                            onClick={handleAuthorize}
                            disabled={isAuthorizing}
                            style={{
                                width: '100%',
                                padding: '14px',
                                borderRadius: '12px',
                                border: 'none',
                                background: isAuthorizing ? '#555' : 'linear-gradient(90deg, #25F4EE 0%, #FE2C55 100%)',
                                color: '#FFFFFF',
                                fontSize: '14px',
                                fontWeight: 700,
                                cursor: isAuthorizing ? 'wait' : 'pointer',
                                transition: 'all 0.2s',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px'
                            }}
                        >
                            {isAuthorizing ? 'Authorizing in Sandbox...' : 'Authorize Sandbox Access'}
                        </button>
                        <button 
                            onClick={handleCancel}
                            disabled={isAuthorizing}
                            style={{
                                width: '100%',
                                padding: '12px',
                                borderRadius: '12px',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                background: 'transparent',
                                color: 'rgba(255, 255, 255, 0.7)',
                                fontSize: '13px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.15s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                            Cancel
                        </button>
                    </div>
                </div>

                {/* Footer Info */}
                <div style={{
                    padding: '16px 20px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                    background: 'rgba(0, 0, 0, 0.2)',
                    textAlign: 'center',
                    fontSize: '11px',
                    color: 'rgba(255, 255, 255, 0.3)'
                }}>
                    By authorizing, you agree to WeDash's Terms and Privacy Policy.
                </div>
            </div>
        </div>
    );
}

function ScopeItem({ title, desc }: { title: string; desc: string }) {
    return (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <div style={{
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                background: 'rgba(37, 244, 238, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '2px'
            }}>
                <Check size={10} color="#25F4EE" />
            </div>
            <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#FFFFFF', marginBottom: '2px' }}>{title}</div>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', lineHeight: 1.4 }}>{desc}</div>
            </div>
        </div>
    );
}

export default function TikTokAuthorizePage() {
    return (
        <Suspense fallback={
            <div style={{ minHeight: '100vh', background: '#0B090C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: '32px', height: '32px', border: '2px solid rgba(255,255,255,0.1)', borderTopColor: '#FE2C55', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            </div>
        }>
            <TikTokAuthorizeInner />
        </Suspense>
    );
}
