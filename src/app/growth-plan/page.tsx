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
    monthlyPrice: number | null;
    annualPricePerMonth: number | null;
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
        monthlyPrice: 0,
        annualPricePerMonth: 0,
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
        monthlyPrice: 49,
        annualPricePerMonth: 46,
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
        monthlyPrice: 199,
        annualPricePerMonth: 189,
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
        monthlyPrice: null,
        annualPricePerMonth: null,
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

            // 1. Create order on secure backend (USD full upfront — no ₹1 issue)
            const orderRes = await fetch('/api/razorpay/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ planId, isAnnual })
            });

            const order = await orderRes.json();
            if (order.error) throw new Error(order.error);

            console.log('[DEBUG] Razorpay Order Payload:', order);

            // 2. Setup Razorpay options — ALL payment methods enabled
            const options: any = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
                name: 'VikDash Analytics',
                image: '/logo.png',
                description: `${order.planName || planId.toUpperCase()} Plan — $${order.amountDisplay} USD`,
                order_id: order.id,
                amount: order.amount,
                currency: order.currency || 'USD',
                theme: { color: '#FF0000' },
                prefill: {
                    name: session.user.name || '',
                    email: session.user.email || '',
                },
                // ═══════════════════════════════════════════════════════
                // PAYMENT METHODS — Enable ALL supported gateways
                // Cards, UPI, Netbanking, Wallets, PayPal, Apple Pay,
                // International Bank Transfer (ACH), EMI, etc.
                // ═══════════════════════════════════════════════════════
                method: {
                    card: true,         // Visa, Mastercard, Amex, Diners, JCB, etc.
                    upi: true,          // Google Pay, PhonePe, Paytm UPI, etc.
                    netbanking: true,   // All supported banks (domestic + intl)
                    wallet: true,       // Paytm, PhonePe, Amazon Pay, etc.
                    emi: true,          // EMI options for large plans
                    paylater: true,     // Buy now pay later (Simpl, LazyPay, etc.)
                    bank_transfer: true,// International bank/ACH transfers
                },
                // External payment methods (PayPal + Apple Pay via Razorpay)
                external: {
                    wallets: ['paypal', 'applepay'],
                },
                config: {
                    display: {
                        blocks: {
                            banks: {
                                name: 'Pay via Bank',
                                instruments: [
                                    { method: 'bank_transfer' },
                                    { method: 'netbanking' },
                                ],
                            },
                            international: {
                                name: 'International Payment',
                                instruments: [
                                    { method: 'card', issuers: ['VISA', 'MASTERCARD', 'AMEX', 'DINERS', 'JCB'] },
                                    { method: 'wallet', wallets: ['paypal'] },
                                ],
                            },
                        },
                        sequence: ['block.banks', 'block.international'],
                        preferences: {
                            show_default_blocks: true,
                        },
                    },
                },
                notes: {
                    planId: planId,
                    isAnnual: isAnnual ? 'true' : 'false',
                    amountUSD: order.amountDisplay?.toString() || '',
                },
                handler: async function (response: any) {
                    // 3. Verify payment securely on backend
                    const verifyRes = await fetch('/api/razorpay/verify', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_signature: response.razorpay_signature,
                            planId: planId,
                            isAnnual: isAnnual
                        })
                    });

                    const verifyData = await verifyRes.json();
                    if (verifyData.success) {
                        alert(`✅ Payment Successful! You are now subscribed to ${planId.toUpperCase()}! Please log out and back in if features are locked.`);
                        router.push('/settings');
                    } else {
                        alert('❌ Payment Verification Failed! Please contact support@vikdash.com');
                    }
                },
                modal: {
                    escape: true,
                    confirm_close: true,
                    ondismiss: function () {
                        console.log('[RAZORPAY] Checkout modal dismissed by user');
                    },
                },
            };

            // 4. Open Razorpay Checkout Modal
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
                            const isYearly = billingCycle === 'yearly';
                            const isPaid = plan.monthlyPrice !== null && plan.monthlyPrice > 0;

                            // Show full yearly total or monthly price
                            let displayPrice: string;
                            let displayPeriod: string;

                            if (plan.monthlyPrice === null) {
                                displayPrice = 'Custom';
                                displayPeriod = '';
                            } else if (plan.monthlyPrice === 0) {
                                displayPrice = '$0';
                                displayPeriod = 'forever';
                            } else if (isYearly && plan.annualPricePerMonth) {
                                displayPrice = `$${plan.annualPricePerMonth * 12}`;
                                displayPeriod = `/year ($${plan.annualPricePerMonth}/mo)`;
                            } else {
                                displayPrice = `$${plan.monthlyPrice}`;
                                displayPeriod = '/month';
                            }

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
                                        <span style={{ fontSize: '36px', fontWeight: 800, color: 'var(--text-primary)' }}>
                                            {displayPrice}
                                        </span>
                                        {displayPeriod && (
                                            <span style={{ fontSize: '14px', color: 'var(--text-muted)', marginLeft: '4px' }}>
                                                {displayPeriod}
                                            </span>
                                        )}
                                    </div>

                                    {/* Savings badge for yearly */}
                                    {isYearly && isPaid && plan.annualPricePerMonth && plan.monthlyPrice && (
                                        <div style={{
                                            padding: '4px 12px', borderRadius: '8px',
                                            background: '#00E67615', border: '1px solid #00E67630',
                                            color: '#00E676', fontSize: '11px', fontWeight: 600,
                                            marginBottom: '12px', display: 'inline-block', width: 'fit-content',
                                        }}>
                                            💰 You save ${(plan.monthlyPrice - plan.annualPricePerMonth) * 12}/year
                                        </div>
                                    )}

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
                                        listStyle: 'none', padding: 0, margin: '0 0 18px 0',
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

                                    {/* Payment Methods Mini-Badge */}
                                    {isPaid && (
                                        <div style={{
                                            display: 'flex', flexWrap: 'wrap', gap: '4px', justifyContent: 'center',
                                            marginBottom: '14px', fontSize: '9px', color: 'var(--text-muted)',
                                        }}>
                                            <span style={{ padding: '2px 6px', borderRadius: '4px', background: `${plan.color}08`, border: `1px solid ${plan.color}15` }}>💳 Cards</span>
                                            <span style={{ padding: '2px 6px', borderRadius: '4px', background: `${plan.color}08`, border: `1px solid ${plan.color}15` }}>📱 UPI</span>
                                            <span style={{ padding: '2px 6px', borderRadius: '4px', background: `${plan.color}08`, border: `1px solid ${plan.color}15` }}>🅿️ PayPal</span>
                                            <span style={{ padding: '2px 6px', borderRadius: '4px', background: `${plan.color}08`, border: `1px solid ${plan.color}15` }}> Apple Pay</span>
                                            <span style={{ padding: '2px 6px', borderRadius: '4px', background: `${plan.color}08`, border: `1px solid ${plan.color}15` }}>🌍 Intl</span>
                                        </div>
                                    )}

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
                                </div>
                            );
                        })}
                    </div>

                    {/* Accepted Payment Methods */}
                    <div style={{
                        textAlign: 'center', margin: '40px auto 0', maxWidth: '700px',
                        padding: '16px 20px',
                        background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                        borderRadius: '14px',
                    }}>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                            🔒 Secure Payments via Razorpay
                        </div>
                        <div style={{
                            display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center',
                            fontSize: '11px', color: 'var(--text-muted)',
                        }}>
                            <span>💳 Visa/MC/Amex</span>
                            <span>•</span>
                            <span>📱 UPI</span>
                            <span>•</span>
                            <span>🏦 Net Banking</span>
                            <span>•</span>
                            <span>💰 Wallets</span>
                            <span>•</span>
                            <span>🅿️ PayPal</span>
                            <span>•</span>
                            <span> Apple Pay</span>
                            <span>•</span>
                            <span>🌍 International</span>
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '6px', opacity: 0.7 }}>
                            Prices in USD • Auto-converted to your local currency
                        </div>
                    </div>

                    {/* FAQ Section */}
                    <div style={{ maxWidth: '700px', margin: '60px auto 0', textAlign: 'center' }}>
                        <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '24px' }}>
                            Frequently Asked Questions
                        </h2>
                        {[
                            {
                                q: 'How does billing work?',
                                a: 'The full amount is charged upfront securely in USD — monthly or yearly depending on your selection. No hidden fees. No ₹1 authorization charges. Razorpay auto-converts to your local currency.',
                            },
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
                                a: 'We accept credit/debit cards (Visa, Mastercard, Amex, Diners, JCB), UPI (Google Pay, PhonePe, Paytm), Net Banking, digital wallets, PayPal, Apple Pay, and international bank transfers — all via Razorpay.',
                            },
                            {
                                q: 'Do you accept international payments?',
                                a: 'Yes! We accept payments from all countries worldwide. PayPal, Apple Pay, international cards, and bank transfers are all supported via Razorpay.',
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
            </main >

            <MarkoModal isOpen={isMarkoModalOpen} onClose={() => setIsMarkoModalOpen(false)} />
        </div >
    );
}

