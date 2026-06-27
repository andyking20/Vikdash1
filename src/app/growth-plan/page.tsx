'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

// ---------------------------------------------------------------
// Growth Plan — Subscription Plans Page (Updated May 2026)
// No Free plan displayed. Starter ($20) → Basic ($49) → Pro ($199) → Enterprise (Custom)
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

export default function GrowthPlanPage() {
    const router = useRouter();
    const { data: session, status } = useSession();
    
    React.useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/login');
        }
    }, [status, router]);

    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
    const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
    const [expandedPlan, setExpandedPlan] = useState<string | null>(null);

    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            if (typeof window !== 'undefined' && typeof (window as any).Razorpay === 'function') { resolve(true); return; }
            if (document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')) {
                const check = setInterval(() => { if (typeof (window as any).Razorpay === 'function') { clearInterval(check); resolve(true); } }, 200);
                setTimeout(() => { clearInterval(check); resolve(false); }, 5000); return;
            }
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const handleCheckout = async (planId: string) => {
        const isAnnual = billingCycle === 'yearly';
        if (!session?.user?.email) { router.push('/login'); return; }
        
        if (planId === 'enterprise') { 
            alert('Please connect with us at vikdashbusiness@gmail.com for Enterprise services. Our team will get back to you within 24 hours.');
            window.location.href = 'mailto:vikdashbusiness@gmail.com?subject=Enterprise Plan Inquiry'; 
            return; 
        }

        try {
            setLoadingPlan(planId);
            const isLoaded = await loadRazorpayScript();
            if (!isLoaded) { alert('Razorpay gateway failed to load.'); setLoadingPlan(null); return; }

            let localCurrency = 'USD';
            try {
                const ipRes = await fetch('https://ipapi.co/currency');
                const currText = await ipRes.text();
                if (currText && currText.length === 3 && !currText.includes('Err')) localCurrency = currText.trim().toUpperCase();
            } catch (e) { console.warn('Currency detection failed', e); }

            const orderRes = await fetch(`/api/razorpay/create-order?t=${Date.now()}`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ planId, isAnnual, currency: localCurrency })
            });
            const order = await orderRes.json();
            if (order.error) throw new Error(order.error);

            const options: any = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
                name: 'VikDash Analytics',
                description: `Upgrade to ${planId.toUpperCase()} ${isAnnual ? '(Yearly)' : '(Monthly)'}`,
                theme: { color: '#8B5CF6' },
                prefill: { 
                    name: session.user.name || '', 
                    email: session.user.email || '',
                    contact: '9999999999'
                },
                handler: async function (response: any) {
                    const verifyRes = await fetch('/api/razorpay/verify', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_subscription_id: response.razorpay_subscription_id,
                            razorpay_signature: response.razorpay_signature,
                            planId, isAnnual
                        })
                    });
                    const verifyData = await verifyRes.json();
                    if (verifyData.success) { alert(`Welcome to ${planId.toUpperCase()}! 🎉`); router.push('/settings'); }
                    else alert('Payment Verification Failed!');
                }
            };

            if (order.isSubscription) options.subscription_id = order.id;
            else { options.order_id = order.id; options.amount = order.amount; options.currency = order.currency; }
            if (order.currency && order.currency !== 'INR') options.external = { wallets: ['paypal'] };
            if (isAnnual) options.config = { display: { hide: [{ method: "upi" }], preferences: { show_default_blocks: true } } };

            const rzp = new (window as any).Razorpay(options);
            rzp.on('payment.failed', async (response: any) => {
                alert(`Payment Failed: ${response.error.description}`);
                try { await fetch('/api/razorpay/failed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error_code: response.error.code, error_description: response.error.description }) }); } catch {}
            });
            rzp.open();
        } catch (e: any) { alert('Checkout failed: ' + e.message); }
        finally { setLoadingPlan(null); }
    };

    return (
        <div className="app-container">
            <Sidebar />
            <main className="main-content">
                <TopBar><MarkoSearch /></TopBar>
                <div className="page-content">
                    {/* Header */}
                    <div style={{ textAlign: 'center', marginBottom: '48px' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', borderRadius: '99px', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.2)', marginBottom: '16px', fontSize: '13px', fontWeight: 600, color: '#A78BFA' }}>
                            ⚡ AI-Powered Growth Plans
                        </div>
                        <h1 style={{ fontSize: '36px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px', letterSpacing: '-0.02em' }}>
                            Choose Your <span style={{ background: 'linear-gradient(135deg, #8B5CF6, #EF4444, #F59E0B)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Growth Plan</span>
                        </h1>
                        <p style={{ fontSize: '16px', color: 'var(--text-muted)', maxWidth: '550px', margin: '0 auto 28px', lineHeight: 1.6 }}>
                            Scale your marketing with AI-powered analytics & social media scheduling. No hidden fees.
                        </p>

                        {/* Billing Toggle */}
                        <div style={{ display: 'inline-flex', gap: '4px', padding: '4px', background: 'var(--bg-elevated)', borderRadius: '14px', border: '1px solid var(--border-default)' }}>
                            <button onClick={() => setBillingCycle('monthly')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', background: billingCycle === 'monthly' ? 'linear-gradient(135deg, #8B5CF6, #7C3AED)' : 'transparent', color: billingCycle === 'monthly' ? 'white' : 'var(--text-muted)', fontWeight: 700, fontSize: '14px', cursor: 'pointer', transition: 'all 0.3s' }}>Monthly</button>
                            <button onClick={() => setBillingCycle('yearly')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', background: billingCycle === 'yearly' ? 'linear-gradient(135deg, #8B5CF6, #7C3AED)' : 'transparent', color: billingCycle === 'yearly' ? 'white' : 'var(--text-muted)', fontWeight: 700, fontSize: '14px', cursor: 'pointer', transition: 'all 0.3s' }}>
                                Yearly <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '99px', background: billingCycle === 'yearly' ? 'rgba(255,255,255,0.2)' : 'rgba(16,185,129,0.15)', color: billingCycle === 'yearly' ? '#fff' : '#10B981', fontWeight: 700, marginLeft: '6px' }}>Save 5%</span>
                            </button>
                        </div>
                    </div>

                    {/* Plan Cards Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '20px', maxWidth: '1240px', margin: '0 auto' }}>
                        {PLANS.map(plan => {
                            const displayPrice = billingCycle === 'yearly' && plan.annualPrice !== null ? plan.annualPrice : plan.monthlyPrice;
                            const isExpanded = expandedPlan === plan.id;

                            return (
                                <div key={plan.id} style={{
                                    background: plan.highlight ? `linear-gradient(135deg, ${plan.color}08, ${plan.color}03)` : 'var(--bg-card)',
                                    border: plan.highlight ? `2px solid ${plan.color}50` : '1px solid var(--border-default)',
                                    borderRadius: '20px', padding: '28px 24px', position: 'relative',
                                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', display: 'flex', flexDirection: 'column',
                                }}
                                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.boxShadow = `0 20px 50px ${plan.color}18`; }}
                                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
                                >
                                    {plan.badge && (
                                        <div style={{ position: 'absolute', top: '-14px', left: '50%', transform: 'translateX(-50%)', padding: '5px 20px', borderRadius: '99px', background: plan.gradient, color: 'white', fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap', boxShadow: `0 4px 14px ${plan.color}40` }}>
                                            {plan.badge}
                                        </div>
                                    )}

                                    {/* Plan Icon + Name */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '24px' }}>{plan.icon}</span>
                                        <h3 style={{ fontSize: '20px', fontWeight: 800, color: plan.color, margin: 0 }}>{plan.name}</h3>
                                    </div>

                                    {/* Price */}
                                    <div style={{ marginBottom: '8px' }}>
                                        {displayPrice !== null ? (
                                            <>
                                                <span style={{ fontSize: '42px', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>${displayPrice}</span>
                                                <span style={{ fontSize: '14px', color: 'var(--text-muted)', marginLeft: '4px' }}>
                                                    {billingCycle === 'yearly' ? '/mo (billed yearly)' : '/month'}
                                                </span>
                                            </>
                                        ) : (
                                            <span style={{ fontSize: '42px', fontWeight: 900, color: 'var(--text-primary)' }}>Custom</span>
                                        )}
                                    </div>

                                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px', lineHeight: '1.5' }}>{plan.description}</p>

                                    {/* CTA Button */}
                                    <button onClick={() => handleCheckout(plan.id)} disabled={loadingPlan === plan.id}
                                        style={{
                                            width: '100%', padding: '14px 20px', borderRadius: '12px',
                                            border: `1px solid ${plan.color}80`,
                                            background: '#09090B',
                                            color: '#FFFFFF',
                                            fontWeight: 600, fontSize: '15px', cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            boxShadow: `0 4px 16px ${plan.color}20, inset 0 0 8px ${plan.color}10`,
                                            marginBottom: '24px',
                                        }}
                                        onMouseEnter={e => {
                                            e.currentTarget.style.background = '#18181B';
                                            e.currentTarget.style.boxShadow = `0 6px 20px ${plan.color}40, inset 0 0 12px ${plan.color}20`;
                                            e.currentTarget.style.borderColor = plan.color;
                                        }}
                                        onMouseLeave={e => {
                                            e.currentTarget.style.background = '#09090B';
                                            e.currentTarget.style.boxShadow = `0 4px 16px ${plan.color}20, inset 0 0 8px ${plan.color}10`;
                                            e.currentTarget.style.borderColor = `${plan.color}80`;
                                        }}
                                        >
                                        {loadingPlan === plan.id ? '⏳ Processing...' : plan.cta}
                                    </button>

                                    {/* Section: Analytics Features */}
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>📈 Analytics & Reports</div>
                                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 16px 0' }}>
                                        {plan.analyticsFeatures.map((f, i) => (
                                            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '7px', lineHeight: '1.4' }}>
                                                <span style={{ color: '#10B981', fontSize: '13px', flexShrink: 0, marginTop: '1px' }}>✓</span>{f}
                                            </li>
                                        ))}
                                    </ul>

                                    {/* Section: Scheduler Features */}
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>📅 Social Media Scheduler</div>
                                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, flex: 1 }}>
                                        {plan.schedulerFeatures.map((f, i) => (
                                            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '7px', lineHeight: '1.4' }}>
                                                <span style={{ color: '#8B5CF6', fontSize: '13px', flexShrink: 0, marginTop: '1px' }}>✓</span>{f}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            );
                        })}
                    </div>

                    {/* FAQ */}
                    <div style={{ maxWidth: '700px', margin: '60px auto 0', textAlign: 'center' }}>
                        <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '24px' }}>Frequently Asked Questions</h2>
                        {[
                            { q: 'Is there a free plan?', a: 'Yes! Free users can explore the platform, view the scheduler UI, and use basic Public Analyzer features. To schedule posts and connect social media platforms, subscribe to our Starter plan starting at just $20/month.' },
                            { q: 'How does billing work?', a: 'Auto-renews securely each month or year. No hidden fees. Cancel anytime from your settings.' },
                            { q: 'Can I upgrade or downgrade?', a: 'Yes! Change your plan anytime. Upgrades are immediate. Downgrades take effect at the next billing cycle.' },
                            { q: 'What payment methods do you accept?', a: 'All major credit/debit cards, UPI, net banking, and wallets via Razorpay. Enterprise plans support invoicing.' },
                            { q: 'What is the Social Media Scheduler?', a: 'Our AI-powered scheduler lets you create, schedule, and auto-publish posts across Instagram, Facebook, YouTube, TikTok and more — all from one dashboard.' },
                        ].map((faq, i) => (
                            <div key={i} style={{ textAlign: 'left', padding: '18px 20px', marginBottom: '12px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '14px' }}>
                                <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)', marginBottom: '6px' }}>{faq.q}</div>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5' }}>{faq.a}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
        </div>
    );
}
