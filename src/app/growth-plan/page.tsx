'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Script from 'next/script';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

// ═══════════════════════════════════════════════════════════════
// Growth Plan — Subscription Plans Page
// ═══════════════════════════════════════════════════════════════

interface PlanTier {
    id: string;
    name: string;
    price: string;
    period: string;
    description: string;
    features: string[];
    highlight?: boolean;
    badge?: string;
    color: string;
    reportLimit: string;
    cta: string;
}

const PLANS: PlanTier[] = [
    {
        id: 'free',
        name: 'Free',
        price: '$0',
        period: 'forever',
        description: 'Get started with basic analytics and limited reports.',
        features: [
            'Public Analyzer access (20/mo)',
            '❌ Report Downloads',
            '❌ Marko File Upload',
            '❌ Marko Extracts',
            '❌ Team Templates',
            '❌ Workspaces',
            '0 connected platforms',
            '30-day data range',
            'Standard data fetching',
            'Basic metrics',
            'Standard branding',
            'Personalized Marko AI',
        ],
        color: '#888888',
        reportLimit: '0/month',
        cta: 'Current Plan',
    },
    {
        id: 'basic',
        name: 'Basic',
        price: '$49',
        period: '/month',
        description: 'For growing creators and small marketing teams.',
        features: [
            'Public Analyzer (Unlimited)',
            'Report Downloads (CSV, Excel)',
            'Marko File Upload & Extracts',
            'Team Workspace (up to 3 members)',
            '3 connected platforms',
            '30-day data range',
            'Standard data fetching',
            'Engagement analytics',
            'Standard branding',
            'Personalized Marko AI',
        ],
        color: '#FFD600',
        reportLimit: '30/month',
        cta: 'Upgrade to Basic',
    },
    {
        id: 'pro',
        name: 'Pro',
        price: '$199',
        period: '/month',
        description: 'For agencies and professional marketing teams.',
        features: [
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
        highlight: true,
        badge: '⭐ Most Popular',
        color: '#FF0000',
        reportLimit: '100/month',
        cta: 'Upgrade to Pro',
    },
    {
        id: 'enterprise',
        name: 'Enterprise',
        price: 'Custom',
        period: '',
        description: 'For large organizations with custom needs.',
        features: [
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
        color: '#00E676',
        reportLimit: 'Unlimited',
        cta: 'Contact Sales',
    },
];

export default function GrowthPlanPage() {
    const router = useRouter();
    const { data: session } = useSession();
    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
    const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
    const [localCurrency, setLocalCurrency] = useState({ code: 'USD', rate: 1, symbol: '$' });

    React.useEffect(() => {
        const fetchCurrency = async () => {
            try {
                let currencyCode = 'USD';
                try {
                    const country = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/')[1];
                    if (country === 'Calcutta' || country === 'Kolkata') currencyCode = 'INR';
                    else if (country === 'London') currencyCode = 'GBP';
                    else if (country === 'Paris' || country === 'Berlin' || country === 'Rome') currencyCode = 'EUR';
                    else {
                        const parts = new Intl.NumberFormat().resolvedOptions().currency;
                        if (parts) currencyCode = parts;
                    }
                } catch (e) { }

                if (currencyCode === 'USD') return;

                const res = await fetch('https://open.er-api.com/v6/latest/USD');
                const data = await res.json();
                if (data.rates[currencyCode]) {
                    const amountInCurrency = data.rates[currencyCode];
                    const symbolResult = (0).toLocaleString(undefined, { style: 'currency', currency: currencyCode, minimumFractionDigits: 0, maximumFractionDigits: 0 });
                    const symbol = symbolResult.replace(/[\d.,]/g, '').trim() || currencyCode;
                    setLocalCurrency({ code: currencyCode, rate: amountInCurrency, symbol: symbol });
                }
            } catch (e) { }
        };
        fetchCurrency();
    }, []);

    const handleCheckout = async (planId: string) => {
        const isAnnual = billingCycle === 'yearly';

        if (!session?.user?.email) {
            router.push('/login');
            return;
        }

        if (planId === 'free' || planId === 'enterprise') {
            if (planId === 'enterprise') window.location.href = 'mailto:support@vikdash.com';
            return;
        }

        try {
            setLoadingPlan(planId);
            // 1. Create order on secure backend
            const orderRes = await fetch('/api/razorpay/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ planId, isAnnual })
            });

            const order = await orderRes.json();
            if (order.error) throw new Error(order.error);

            // 2. Setup Razorpay options
            const options: any = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
                name: 'VikDash Analytics',
                description: `Upgrade to ${planId.toUpperCase()} Plan (Auto-Renewing)`,
                theme: { color: '#FF0000' },
                prefill: {
                    name: session.user.name || '',
                    email: session.user.email || '',
                },
                handler: async function (response: any) {
                    // 3. Dual-Verify payment on backend
                    const verifyRes = await fetch('/api/razorpay/verify', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_subscription_id: response.razorpay_subscription_id,
                            razorpay_signature: response.razorpay_signature,
                            planId: planId,
                            isAnnual: isAnnual
                        })
                    });

                    const verifyData = await verifyRes.json();
                    if (verifyData.success) {
                        alert(`Payment Successful! You are now subscribed to ${planId.toUpperCase()}! Please log out and back in if features are locked.`);
                        router.push('/settings');
                    } else {
                        alert('Payment Verification Failed!');
                    }
                }
            };

            // Link the created server payload dynamically 
            if (order.isSubscription) {
                options.subscription_id = order.id;
            } else {
                options.order_id = order.id;
                options.amount = order.amount;
                options.currency = order.currency;
            }

            // 4. Open Razorpay Check Modal
            const rzp = new (window as any).Razorpay(options);
            rzp.on('payment.failed', async function (response: any) {
                alert(`Payment Failed: ${response.error.description}`);
                try {
                    await fetch('/api/razorpay/failed', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            error_code: response.error.code,
                            error_description: response.error.description,
                            error_reason: response.error.reason,
                            order_id: response.error.metadata?.order_id,
                            payment_id: response.error.metadata?.payment_id
                        })
                    });
                } catch (e) { /* ignore */ }
            });
            rzp.open();

        } catch (e: any) {
            alert('Failed to initiate checkout: ' + e.message);
        } finally {
            setLoadingPlan(null);
        }
    };

    return (
        <div className="app-container">
            <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
            <Sidebar />
            <main className="main-content">
                <TopBar><MarkoSearch /></TopBar>

                <div className="page-content">
                    {/* Header */}
                    <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                        <h1 className="page-title" style={{ fontSize: '32px', marginBottom: '12px' }}>
                            ⚡ Growth Plan
                        </h1>
                        <p className="page-subtitle" style={{ maxWidth: '600px', margin: '0 auto 24px', fontSize: '15px' }}>
                            Choose the perfect plan for your marketing needs. Scale your analytics as you grow.
                        </p>

                        {/* Billing Toggle */}
                        <div style={{
                            display: 'inline-flex', gap: '4px', padding: '4px',
                            background: 'var(--bg-elevated)', borderRadius: '12px',
                            border: '1px solid var(--border-default)',
                        }}>
                            <button
                                onClick={() => setBillingCycle('monthly')}
                                style={{
                                    padding: '8px 20px', borderRadius: '8px', border: 'none',
                                    background: billingCycle === 'monthly' ? 'var(--accent-primary)' : 'transparent',
                                    color: billingCycle === 'monthly' ? 'white' : 'var(--text-muted)',
                                    fontWeight: 600, fontSize: '13px', cursor: 'pointer',
                                    transition: 'all 0.2s',
                                }}
                            >
                                Monthly
                            </button>
                            <button
                                onClick={() => setBillingCycle('yearly')}
                                style={{
                                    padding: '8px 20px', borderRadius: '8px', border: 'none',
                                    background: billingCycle === 'yearly' ? 'var(--accent-primary)' : 'transparent',
                                    color: billingCycle === 'yearly' ? 'white' : 'var(--text-muted)',
                                    fontWeight: 600, fontSize: '13px', cursor: 'pointer',
                                    transition: 'all 0.2s',
                                }}
                            >
                                Yearly <span style={{ fontSize: '11px', color: billingCycle === 'yearly' ? '#FFD600' : '#00E676' }}>Save 5%</span>
                            </button>
                        </div>
                    </div>

                    {/* Plan Cards Grid */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: '20px',
                        maxWidth: '1200px',
                        margin: '0 auto',
                    }}>
                        {PLANS.map(plan => {
                            const yearlyPrice = plan.price === '$49' ? '$46' : plan.price === '$199' ? '$189' : plan.price;
                            const displayPrice = billingCycle === 'yearly' && plan.price !== '$0' && plan.price !== 'Custom'
                                ? yearlyPrice : plan.price;

                            return (
                                <div
                                    key={plan.id}
                                    style={{
                                        background: plan.highlight
                                            ? 'linear-gradient(135deg, rgba(255,0,0,0.05), rgba(255,68,68,0.02))'
                                            : 'var(--bg-card)',
                                        border: plan.highlight
                                            ? `2px solid ${plan.color}60`
                                            : '1px solid var(--border-default)',
                                        borderRadius: '20px',
                                        padding: '28px 24px',
                                        position: 'relative',
                                        transition: 'all 0.3s ease',
                                        display: 'flex',
                                        flexDirection: 'column',
                                    }}
                                    onMouseEnter={e => {
                                        e.currentTarget.style.transform = 'translateY(-4px)';
                                        e.currentTarget.style.boxShadow = `0 12px 40px ${plan.color}15`;
                                    }}
                                    onMouseLeave={e => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = 'none';
                                    }}
                                >
                                    {/* Badge */}
                                    {plan.badge && (
                                        <div style={{
                                            position: 'absolute', top: '-12px', left: '50%', transform: 'translateX(-50%)',
                                            padding: '4px 16px', borderRadius: '20px',
                                            background: `linear-gradient(135deg, ${plan.color}, ${plan.color}CC)`,
                                            color: 'white', fontSize: '11px', fontWeight: 700,
                                            whiteSpace: 'nowrap',
                                        }}>
                                            {plan.badge}
                                        </div>
                                    )}

                                    {/* Plan Name */}
                                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: plan.color, marginBottom: '8px' }}>
                                        {plan.name}
                                    </h3>

                                    {/* Price */}
                                    <div style={{ marginBottom: '8px' }}>
                                        <div style={{ display: 'flex', alignItems: 'baseline' }}>
                                            <span style={{ fontSize: '36px', fontWeight: 800, color: 'var(--text-primary)' }}>
                                                {displayPrice}
                                            </span>
                                            {plan.period && (
                                                <span style={{ fontSize: '14px', color: 'var(--text-muted)', marginLeft: '4px' }}>
                                                    {billingCycle === 'yearly' && plan.price !== '$0' && plan.price !== 'Custom'
                                                        ? '/month (billed yearly)' : plan.period}
                                                </span>
                                            )}
                                        </div>
                                        {localCurrency.code !== 'USD' && plan.price !== '$0' && plan.price !== 'Custom' && (
                                            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px', fontWeight: 500 }}>
                                                ≈ {localCurrency.symbol}{Math.round(parseInt(displayPrice.replace('$', '')) * localCurrency.rate).toLocaleString()} {localCurrency.code}
                                            </div>
                                        )}
                                    </div>

                                    {/* Description */}
                                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px', lineHeight: '1.5' }}>
                                        {plan.description}
                                    </p>

                                    {/* Report Limit Highlight */}
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: '8px',
                                        padding: '10px 14px', borderRadius: '10px',
                                        background: `${plan.color}10`,
                                        border: `1px solid ${plan.color}25`,
                                        marginBottom: '18px',
                                    }}>
                                        <span style={{ fontSize: '16px' }}>📊</span>
                                        <div>
                                            <div style={{ fontSize: '13px', fontWeight: 700, color: plan.color }}>
                                                {plan.reportLimit} Reports
                                            </div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                                per billing month
                                            </div>
                                        </div>
                                    </div>

                                    {/* Features */}
                                    <ul style={{
                                        listStyle: 'none', padding: 0, margin: '0 0 24px 0',
                                        flex: 1,
                                    }}>
                                        {plan.features.map((f, i) => {
                                            const isLocked = f.startsWith('❌');
                                            const text = isLocked ? f.replace('❌ ', '') : f;
                                            return (
                                                <li key={i} style={{
                                                    display: 'flex', alignItems: 'flex-start', gap: '8px',
                                                    fontSize: '13px', color: isLocked ? 'var(--text-muted)' : 'var(--text-secondary)',
                                                    marginBottom: '10px', lineHeight: '1.4',
                                                    textDecoration: isLocked ? 'line-through' : 'none',
                                                    opacity: isLocked ? 0.6 : 1,
                                                }}>
                                                    <span style={{ color: isLocked ? '#FF5252' : '#00E676', fontSize: '14px', flexShrink: 0, marginTop: '1px' }}>
                                                        {isLocked ? '✕' : '✓'}
                                                    </span>
                                                    {text}
                                                </li>
                                            )
                                        })}
                                    </ul>

                                    {/* CTA Button */}
                                    <button
                                        onClick={() => handleCheckout(plan.id)}
                                        disabled={plan.id === 'free' || loadingPlan === plan.id}
                                        style={{
                                            width: '100%', padding: '14px 20px', borderRadius: '12px',
                                            border: plan.highlight ? 'none' : `1px solid ${plan.color}40`,
                                            background: plan.highlight
                                                ? `linear-gradient(135deg, ${plan.color}, ${plan.color}CC)`
                                                : plan.id === 'free' ? 'var(--bg-elevated)' : `${plan.color}12`,
                                            color: plan.highlight ? 'white' :
                                                plan.id === 'free' ? 'var(--text-muted)' : plan.color,
                                            fontWeight: 700, fontSize: '14px',
                                            cursor: plan.id === 'free' ? 'default' : 'pointer',
                                            opacity: plan.id === 'free' ? 0.6 : 1,
                                            transition: 'all 0.2s',
                                        }}
                                    >
                                        {loadingPlan === plan.id ? 'Processing...' : plan.cta}
                                    </button>

                                    {plan.id !== 'free' && plan.id !== 'enterprise' && (
                                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '12px', lineHeight: '1.4' }}>
                                            Auto-renews securely. <br />
                                            <span style={{ opacity: 0.8 }}>To setup the mandate cleanly, your bank may do a fully refundable {localCurrency.code === 'INR' ? '₹1' : '$1'} verification.</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* FAQ Section */}
                    <div style={{ maxWidth: '700px', margin: '60px auto 0', textAlign: 'center' }}>
                        <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '24px' }}>
                            Frequently Asked Questions
                        </h2>
                        {[
                            {
                                q: 'What counts as a report?',
                                a: 'Each time you generate and download a CSV or Excel report for a social media profile, it counts as one report. Viewing analytics on the Public Analyzer does NOT count.',
                            },
                            {
                                q: 'Can I upgrade or downgrade anytime?',
                                a: 'Yes! You can change your plan at any time. When upgrading, you get immediate access. When downgrading, changes take effect at the next billing cycle. For more information, you can drop a mail to support@vikdash.com.',
                            },
                            {
                                q: 'What happens if I hit my report limit?',
                                a: 'You\'ll see a prompt to upgrade your plan. Your existing reports and data remain safe.',
                            },
                            {
                                q: 'What payment methods do you accept?',
                                a: 'All major credit cards via Razorpay. Enterprise plans support invoicing.',
                            },
                        ].map((faq, i) => (
                            <div key={i} style={{
                                textAlign: 'left', padding: '18px 20px', marginBottom: '12px',
                                background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                                borderRadius: '14px',
                            }}>
                                <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)', marginBottom: '6px' }}>
                                    {faq.q}
                                </div>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                                    {faq.a}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
        </div>
    );
}
