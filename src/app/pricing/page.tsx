'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function PricingPage() {
    const [isAnnual, setIsAnnual] = useState(false);

    const plans = [
        {
            name: 'Free',
            monthlyPrice: 0,
            annualPrice: 0,
            description: 'Get started with basic analytics and limited reports.',
            features: [
                '0 reports (View Only)',
                'Public Analyzer (20 profiles/mo)',
                '0 connected platforms',
                '30-day data range',
                'Community support',
                '10 Marko AI queries/mo'
            ],
            cta: 'Current Plan',
            highlighted: false,
            badge: null,
        },
        {
            name: 'Basic',
            monthlyPrice: 49,
            annualPrice: 46,
            description: 'For growing creators and small marketing teams.',
            features: [
                '30 reports/mo (CSV, Excel)',
                'Public Analyzer access',
                '3 connected platforms',
                '7-day data range',
                'Team Workspace (up to 3 members)',
                'Engagement analytics',
                '500 Marko AI queries/mo'
            ],
            cta: 'Upgrade to Basic',
            highlighted: false,
            badge: null,
        },
        {
            name: 'Pro',
            monthlyPrice: 200,
            annualPrice: 190,
            description: 'For agencies and professional marketing teams.',
            features: [
                '100 reports/mo (CSV, Excel, PPT)',
                'Unlimited connected platforms',
                'Priority data fetching',
                '2-year data range',
                'Team Workspace (up to 10 members)',
                'Priority support',
                'Custom branding',
                'Advanced segment metrics',
                '1,000 Marko AI queries/mo'
            ],
            cta: 'Upgrade to Pro',
            highlighted: true,
            badge: 'Most Popular',
        },
        {
            name: 'Enterprise',
            monthlyPrice: null,
            annualPrice: null,
            description: 'For large organizations with custom needs.',
            features: [
                'Unlimited reports',
                'Unlimited connected platforms',
                'Unlimited team members',
                '3-year data range',
                'Dedicated account manager',
                'SLA guarantees (99.9%)',
                'Webhook notifications',
                'Custom data retention',
                '2,000 Marko AI queries/mo'
            ],
            cta: 'Contact Sales',
            highlighted: false,
            badge: 'Enterprise',
        },
    ];

    return (
        <div className="pricing-page">
            {/* Background Effects */}
            <div className="pricing-bg">
                <div className="login-orb login-orb-1"></div>
                <div className="login-orb login-orb-2"></div>
            </div>

            {/* Header */}
            <nav className="pricing-nav">
                <Link href="/" className="sidebar-logo">
                    <div className="logo-icon">V</div>
                    <span className="logo-text">VikDash</span>
                </Link>
                <div style={{ display: 'flex', gap: 12 }}>
                    <Link href="/login" className="btn btn-secondary">Sign In</Link>
                    <Link href="/login" className="btn btn-primary">Get Started</Link>
                </div>
            </nav>

            <div className="pricing-container">
                <div className="pricing-header">
                    <div className="pricing-badge-small">💎 Pricing</div>
                    <h1>Choose Your <span className="gradient-text">Growth Plan</span></h1>
                    <p>Start free. Scale as you grow. No hidden fees.</p>

                    {/* Toggle */}
                    <div className="pricing-toggle">
                        <span className={!isAnnual ? 'active' : ''}>Monthly</span>
                        <button
                            className="toggle-switch"
                            onClick={() => setIsAnnual(!isAnnual)}
                        >
                            <div className={`toggle-dot ${isAnnual ? 'active' : ''}`}></div>
                        </button>
                        <span className={isAnnual ? 'active' : ''}>
                            Annual <span className="discount-badge">Save 5%</span>
                        </span>
                    </div>
                </div>

                {/* Plans Grid */}
                <div className="pricing-grid">
                    {plans.map((plan) => (
                        <div key={plan.name} className={`pricing-card ${plan.highlighted ? 'highlighted' : ''}`}>
                            {plan.badge && (
                                <div className={`pricing-card-badge ${plan.highlighted ? 'popular' : 'enterprise'}`}>
                                    {plan.badge}
                                </div>
                            )}
                            <h3 className="pricing-card-name">{plan.name}</h3>
                            <p className="pricing-card-desc">{plan.description}</p>

                            <div className="pricing-card-price">
                                {plan.monthlyPrice !== null ? (
                                    <>
                                        <span className="price-currency">$</span>
                                        <span className="price-amount">
                                            {isAnnual ? plan.annualPrice : plan.monthlyPrice}
                                        </span>
                                        <span className="price-period">/month</span>
                                    </>
                                ) : (
                                    <span className="price-custom">Custom</span>
                                )}
                            </div>

                            {isAnnual && plan.monthlyPrice && plan.annualPrice && (
                                <div className="pricing-card-savings">
                                    Save ${(plan.monthlyPrice - plan.annualPrice) * 12}/year
                                </div>
                            )}

                            <button className={`btn ${plan.highlighted ? 'btn-primary' : 'btn-secondary'}`} style={{ width: '100%', padding: 14 }}>
                                {plan.cta}
                            </button>

                            <ul className="pricing-features-list">
                                {plan.features.map((feature, idx) => (
                                    <li key={idx}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--chart-positive)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M20 6L9 17l-5-5" />
                                        </svg>
                                        {feature}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Payment Terms Disclaimer */}
                <div style={{ textAlign: 'center', marginTop: '32px', marginBottom: '16px', fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                    By upgrading to a paid plan, you agree to our <Link href="/terms-of-service" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>Terms of Service</Link>. <br />
                    Secure payments are processed by Stripe and RevenueCat. We proudly follow and enforce the same terms and conditions as our payment processors. <br />
                    Users on paid plans are also subject to the <a href="https://stripe.com/legal/end-users" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>Stripe Terms</a> and <a href="https://www.revenuecat.com/terms/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>RevenueCat Terms</a>.
                </div>

                {/* FAQ Section */}
                <div className="pricing-faq">
                    <h2>Frequently Asked Questions</h2>
                    <div className="faq-grid">
                        <div className="faq-item">
                            <h4>Can I switch plans anytime?</h4>
                            <p>Yes! Upgrade or downgrade at any time. Prorated charges apply automatically.</p>
                        </div>
                        <div className="faq-item">
                            <h4>What payment methods do you accept?</h4>
                            <p>All major credit cards via Stripe. Enterprise plans support invoicing.</p>
                        </div>
                        <div className="faq-item">
                            <h4>Is there a free trial for paid plans?</h4>
                            <p>No, we do not offer a free trial at this time, however our Free plan allows you to try the basic features.</p>
                        </div>
                        <div className="faq-item">
                            <h4>What is Marko AI?</h4>
                            <p>Marko is your super-intelligent marketing data agent. Ask questions in plain English and get data-driven insights powered by AI.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
