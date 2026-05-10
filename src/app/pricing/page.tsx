'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

// ---------------------------------------------------------------
// Public Pricing Page (Mirrors Growth Plan UI)
// ---------------------------------------------------------------

interface PlanTier {
    id: string;
    name: string;
    monthlyPrice: number | null;
    annualPrice: number | null;
    description: string;
    analyticsFeatures: string[];
    schedulerFeatures: string[];
    highlight?: boolean;
    badge?: string;
    color: string;
    gradient: string;
    reportLimit: string;
    cta: string;
    icon: string;
}

const PLANS: PlanTier[] = [
    {
        id: 'starter',
        name: 'Starter',
        monthlyPrice: 20,
        annualPrice: 19,
        description: 'Perfect for individuals getting started with AI-powered social media management.',
        analyticsFeatures: [
            'Public Analyzer (40/mo)',
            'Report Downloads (CSV)',
            'Marko File Upload & Extracts',
            'Team Workspace (1 member)',
            '4 connected platforms',
            '60-day data range',
            'Standard data fetching',
            'Engagement analytics',
            'Standard branding',
            'Personalized Marko AI',
        ],
        schedulerFeatures: [
            '4 Social Media Platforms',
            '500 Posts per month',
            'Marko Co-Pilot',
            'Advanced Image Editor',
            'Social Media Calendar View',
            'Social Media Analytics',
            'Social Media Scheduling',
            'Live Notifications',
        ],
        color: '#8B5CF6',
        gradient: 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
        reportLimit: '30/month',
        cta: 'Get Started',
        icon: '🚀',
    },
    {
        id: 'basic',
        name: 'Basic',
        monthlyPrice: 49,
        annualPrice: 46,
        description: 'For growing creators and small marketing teams who need more power.',
        analyticsFeatures: [
            'Public Analyzer (Unlimited)',
            'Report Downloads (CSV, Excel)',
            'Marko File Upload & Extracts',
            'Team Workspace (up to 3 members)',
            '8 connected platforms',
            '30-day data range',
            'Standard data fetching',
            'Engagement analytics',
            'Standard branding',
            'Personalized Marko AI',
        ],
        schedulerFeatures: [
            '8 Social Media Platforms',
            'Unlimited Posts per month',
            'Unlimited Team Members',
            'Marko Co-Pilot',
            'Advanced Image Editor',
            'Social Media Calendar View',
            'Social Media Analytics',
            'Social Media Scheduling',
            'Live Notifications',
        ],
        color: '#F59E0B',
        gradient: 'linear-gradient(135deg, #F59E0B, #D97706)',
        reportLimit: '30/month',
        cta: 'Upgrade to Basic',
        icon: '⚡',
    },
    {
        id: 'pro',
        name: 'Pro',
        monthlyPrice: 199,
        annualPrice: 189,
        description: 'For agencies and professional marketing teams with advanced needs.',
        analyticsFeatures: [
            'Public Analyzer (Unlimited)',
            'Report Downloads (CSV, Excel, PPT)',
            'Marko File Upload & Extracts',
            'Team Templates (Unlimited)',
            'Team Workspace (up to 10 members)',
            'Unlimited connected platforms',
            '2-year data range',
            'Priority data fetching',
            'Advanced segment metrics',
            'Custom branding',
            'Personalized Marko AI',
        ],
        schedulerFeatures: [
            'Unlimited Social Media Platforms',
            'Unlimited Posts per month',
            'Unlimited Team Members',
            'Unlimited Image Generation',
            'Marko Co-Pilot',
            'Advanced Image Editor',
            'Social Media Calendar View',
            'Social Media Analytics',
            'Social Media Scheduling',
            'Live Notifications',
        ],
        highlight: true,
        badge: '⭐ Most Popular',
        color: '#EF4444',
        gradient: 'linear-gradient(135deg, #EF4444, #DC2626)',
        reportLimit: '100/month',
        cta: 'Upgrade to Pro',
        icon: '👑',
    },
    {
        id: 'enterprise',
        name: 'Enterprise',
        monthlyPrice: null,
        annualPrice: null,
        description: 'For large organizations with custom needs and dedicated support.',
        analyticsFeatures: [
            'Public Analyzer (Unlimited)',
            'Report Downloads (All formats)',
            'Marko File Upload & Extracts',
            'Team Templates (Unlimited)',
            'Team Workspace (Unlimited)',
            'Unlimited connected platforms',
            '3-year+ data retention',
            'Priority data fetching',
            'Custom metrics',
            'Custom branding',
            'Personalized Marko AI',
        ],
        schedulerFeatures: [
            'Unlimited Social Media Platforms',
            'Unlimited Posts per month',
            'Unlimited Team Members',
            'Unlimited Image Generation',
            'Marko Co-Pilot',
            'Advanced Image Editor',
            'Social Media Calendar View',
            'Social Media Analytics',
            'Social Media Scheduling',
            'Live Notifications',
            'Social Media Webhook',
            'Social Media API Access',
        ],
        color: '#10B981',
        gradient: 'linear-gradient(135deg, #10B981, #059669)',
        reportLimit: 'Unlimited',
        cta: 'Contact Sales',
        icon: '🏢',
    },
];

export default function PricingPage() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

    // Redirect logged-in users to /growth-plan
    useEffect(() => {
        if (status === 'authenticated') {
            router.push('/growth-plan');
        }
    }, [status, router]);

    const handleAction = (planId: string) => {
        if (planId === 'enterprise') {
            alert('Please connect with us at vikdashbusiness@gmail.com for Enterprise services. Our team will get back to you within 24 hours.');
            window.location.href = 'mailto:vikdashbusiness@gmail.com?subject=Enterprise Plan Inquiry';
            return;
        }
        // For all other plans on the public page, redirect to login
        router.push('/login');
    };

    if (status === 'authenticated') {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#09090B', color: 'white' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '40px', height: '40px', border: '3px solid #8B5CF6', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
                    <p style={{ fontSize: '14px', color: '#A1A1AA' }}>Redirecting to your dashboard...</p>
                    <style jsx>{`
                        @keyframes spin { to { transform: rotate(360deg); } }
                    `}</style>
                </div>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100vh', background: '#09090B', color: 'white', position: 'relative', overflowX: 'hidden' }}>
            {/* Background Orbs */}
            <div style={{ position: 'fixed', top: '-10%', left: '-10%', width: '40%', height: '40%', background: 'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)', filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0 }}></div>
            <div style={{ position: 'fixed', bottom: '-10%', right: '-10%', width: '40%', height: '40%', background: 'radial-gradient(circle, rgba(239, 68, 68, 0.1) 0%, transparent 70%)', filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0 }}></div>

            {/* Nav */}
            <nav style={{ padding: '20px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 100, background: 'rgba(9, 9, 11, 0.8)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}>
                    <video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline style={{ width: '32px', height: '32px', objectFit: 'contain', borderRadius: '8px' }} />
                    <img src="/vikdash-wordmark-new.png" alt="VikDash" style={{ height: '24px', objectFit: 'contain' }} />
                </Link>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <Link href="/login" style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', color: 'white', textDecoration: 'none', fontSize: '14px', fontWeight: 600, transition: 'all 0.2s' }}>Sign In</Link>
                    <Link href="/login" style={{ padding: '10px 20px', borderRadius: '10px', background: '#8B5CF6', color: 'white', textDecoration: 'none', fontSize: '14px', fontWeight: 600, transition: 'all 0.2s' }}>Get Started</Link>
                </div>
            </nav>

            <div style={{ padding: '60px 20px', maxWidth: '1240px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '48px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', borderRadius: '99px', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.2)', marginBottom: '16px', fontSize: '13px', fontWeight: 600, color: '#A78BFA' }}>
                        💳 Flexible Pricing
                    </div>
                    <h1 style={{ fontSize: '48px', fontWeight: 800, color: 'white', marginBottom: '16px', letterSpacing: '-0.02em' }}>
                        Choose Your <span style={{ background: 'linear-gradient(135deg, #8B5CF6, #EF4444, #F59E0B)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Growth Plan</span>
                    </h1>
                    <p style={{ fontSize: '18px', color: '#A1A1AA', maxWidth: '600px', margin: '0 auto 32px', lineHeight: 1.6 }}>
                        Scale your marketing with AI-powered analytics & social media scheduling. No hidden fees.
                    </p>

                    {/* Billing Toggle */}
                    <div style={{ display: 'inline-flex', gap: '4px', padding: '4px', background: '#18181B', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <button onClick={() => setBillingCycle('monthly')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', background: billingCycle === 'monthly' ? 'linear-gradient(135deg, #8B5CF6, #7C3AED)' : 'transparent', color: billingCycle === 'monthly' ? 'white' : '#71717A', fontWeight: 700, fontSize: '14px', cursor: 'pointer', transition: 'all 0.3s' }}>Monthly</button>
                        <button onClick={() => setBillingCycle('yearly')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', background: billingCycle === 'yearly' ? 'linear-gradient(135deg, #8B5CF6, #7C3AED)' : 'transparent', color: billingCycle === 'yearly' ? 'white' : '#71717A', fontWeight: 700, fontSize: '14px', cursor: 'pointer', transition: 'all 0.3s' }}>
                            Yearly <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '99px', background: billingCycle === 'yearly' ? 'rgba(255,255,255,0.2)' : 'rgba(16,185,129,0.15)', color: billingCycle === 'yearly' ? '#fff' : '#10B981', fontWeight: 700, marginLeft: '6px' }}>Save 5%</span>
                        </button>
                    </div>
                </div>

                {/* Plan Cards Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '80px' }}>
                    {PLANS.map(plan => {
                        const displayPrice = billingCycle === 'yearly' && plan.annualPrice !== null ? plan.annualPrice : plan.monthlyPrice;

                        return (
                            <div key={plan.id} style={{
                                background: plan.highlight ? `linear-gradient(135deg, #18181B, #09090B)` : '#09090B',
                                border: plan.highlight ? `2px solid ${plan.color}50` : '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '24px', padding: '32px 28px', position: 'relative',
                                display: 'flex', flexDirection: 'column', transition: 'all 0.3s ease',
                                boxShadow: plan.highlight ? `0 20px 40px -12px ${plan.color}20` : 'none'
                            }}>
                                {plan.badge && (
                                    <div style={{ position: 'absolute', top: '-14px', left: '50%', transform: 'translateX(-50%)', padding: '5px 20px', borderRadius: '99px', background: plan.gradient, color: 'white', fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap', boxShadow: `0 4px 14px ${plan.color}40` }}>
                                        {plan.badge}
                                    </div>
                                )}

                                {/* Icon + Name */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                    <span style={{ fontSize: '28px' }}>{plan.icon}</span>
                                    <h3 style={{ fontSize: '22px', fontWeight: 800, color: plan.color, margin: 0 }}>{plan.name}</h3>
                                </div>

                                {/* Price */}
                                <div style={{ marginBottom: '12px' }}>
                                    {displayPrice !== null ? (
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                                            <span style={{ fontSize: '48px', fontWeight: 900, color: 'white', letterSpacing: '-0.02em' }}>${displayPrice}</span>
                                            <span style={{ fontSize: '14px', color: '#71717A' }}>
                                                {billingCycle === 'yearly' ? '/mo billed yearly' : '/month'}
                                            </span>
                                        </div>
                                    ) : (
                                        <span style={{ fontSize: '48px', fontWeight: 900, color: 'white' }}>Custom</span>
                                    )}
                                </div>

                                <p style={{ fontSize: '14px', color: '#A1A1AA', marginBottom: '24px', lineHeight: '1.5' }}>{plan.description}</p>

                                {/* CTA */}
                                <button onClick={() => handleAction(plan.id)}
                                    style={{
                                        width: '100%', padding: '16px', borderRadius: '14px',
                                        border: `1px solid ${plan.color}80`,
                                        background: plan.highlight ? plan.gradient : '#18181B',
                                        color: 'white', fontWeight: 700, fontSize: '16px', cursor: 'pointer',
                                        transition: 'all 0.2s', marginBottom: '32px',
                                        boxShadow: plan.highlight ? `0 10px 20px -10px ${plan.color}80` : 'none'
                                    }}
                                >
                                    {plan.cta}
                                </button>

                                {/* Features */}
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#71717A', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>📈 Analytics & Reports</div>
                                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0' }}>
                                        {plan.analyticsFeatures.map((f, i) => (
                                            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px', color: '#D4D4D8', marginBottom: '10px', lineHeight: '1.4' }}>
                                                <span style={{ color: '#10B981', fontWeight: 'bold' }}>✓</span>{f}
                                            </li>
                                        ))}
                                    </ul>

                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#71717A', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>📅 Social Media Scheduler</div>
                                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                        {plan.schedulerFeatures.map((f, i) => (
                                            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px', color: '#D4D4D8', marginBottom: '10px', lineHeight: '1.4' }}>
                                                <span style={{ color: '#8B5CF6', fontWeight: 'bold' }}>✓</span>{f}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* FAQ */}
                <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
                    <h2 style={{ fontSize: '32px', fontWeight: 800, color: 'white', marginBottom: '40px' }}>Frequently Asked Questions</h2>
                    <div style={{ display: 'grid', gap: '16px', textAlign: 'left' }}>
                        {[
                            { q: 'Is there a free plan?', a: 'Yes! Free users can explore the platform and use basic Public Analyzer features. To schedule posts and connect multiple social platforms, subscribe to our Starter plan starting at just $20/month.' },
                            { q: 'What payment methods do you accept?', a: 'We accept all major credit cards, debit cards, UPI, and net banking via Razorpay for secure processing.' },
                            { q: 'Can I cancel anytime?', a: 'Absolutely. You can cancel your subscription at any time from your settings. Your benefits will continue until the end of the current billing cycle.' },
                            { q: 'What is Marko AI?', a: 'Marko is our proprietary AI data agent that helps you analyze trends and optimize your social media strategy using natural language.' },
                        ].map((faq, i) => (
                            <div key={i} style={{ padding: '24px', background: '#18181B', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <div style={{ fontWeight: 700, fontSize: '16px', color: 'white', marginBottom: '8px' }}>{faq.q}</div>
                                <div style={{ fontSize: '14px', color: '#A1A1AA', lineHeight: 1.6 }}>{faq.a}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Footer Placeholder */}
            <footer style={{ padding: '60px 20px', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.05)', color: '#71717A', fontSize: '14px' }}>
                &copy; {new Date().getFullYear()} VikDash Marketing AI. All rights reserved.
            </footer>
        </div>
    );
}
