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
            description: 'For individuals exploring marketing analytics',
            features: [
                '1 connected source',
                '3 reports',
                '50 Marko AI queries/mo',
                'Public Analyzer access',
                'Community support',
                'Basic analytics dashboard',
            ],
            cta: 'Get Started',
            highlighted: false,
            badge: null,
        },
        {
            name: 'Basic',
            monthlyPrice: 49,
            annualPrice: 39,
            description: 'For small teams and growing businesses',
            features: [
                '5 connected sources',
                '10 reports',
                '1,000 Marko AI queries/mo',
                'Custom dimensions & metrics',
                'Email support',
                'Report scheduling',
                'Data export (CSV)',
            ],
            cta: 'Start Basic',
            highlighted: false,
            badge: null,
        },
        {
            name: 'Pro',
            monthlyPrice: 200,
            annualPrice: 160,
            description: 'For agencies and marketing teams',
            features: [
                '25 connected sources',
                'Unlimited reports',
                '10,000 Marko AI queries/mo',
                'Advanced analytics & attribution',
                'Priority support',
                'API access',
                'Custom branding',
                'Team collaboration (5 seats)',
                'Anomaly detection alerts',
            ],
            cta: 'Start Pro',
            highlighted: true,
            badge: 'Most Popular',
        },
        {
            name: 'Max',
            monthlyPrice: null,
            annualPrice: null,
            description: 'For enterprises with advanced needs',
            features: [
                'Unlimited everything',
                'Unlimited Marko AI queries',
                'Enterprise SSO & SAML',
                'Custom SLA',
                'Dedicated account manager',
                'Custom integrations',
                'Advanced permissions',
                'On-premise deployment option',
                'Training & onboarding',
                'SOC 2 compliance',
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
                            Annual <span className="discount-badge">Save 20%</span>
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
