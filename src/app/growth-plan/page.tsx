'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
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
        price: '$200',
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
    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

    const handleSelectPlan = (planId: string) => {
        setSelectedPlan(planId);
        // In production: redirect to Stripe checkout or internal payment flow
        if (planId === 'enterprise') {
            alert('Our sales team will contact you within 24 hours. Email: sales@vikdash.marketing');
        } else if (planId !== 'free') {
            alert(`You selected the ${PLANS.find(p => p.id === planId)?.name} plan. Payment integration coming soon!`);
        }
    };

    return (
        <div className="app-container">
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
                            const yearlyPrice = plan.price === '$49' ? '$46' : plan.price === '$200' ? '$190' : plan.price;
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
                                        onClick={() => handleSelectPlan(plan.id)}
                                        disabled={plan.id === 'free'}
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
                                        {plan.cta}
                                    </button>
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
