'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function PricingPage() {
    const { data: session } = useSession();
    const router = useRouter();
    const [isAnnual, setIsAnnual] = useState(false);
    const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

    const handleCheckout = async (planId: string) => {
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
                theme: { color: '#8844ff' },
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
                    // PayPal — enabled via Razorpay PayPal integration  
                    // Apple Pay — enabled via Razorpay on Safari/iOS
                },
                // External payment methods (PayPal via Razorpay)
                external: {
                    wallets: ['paypal', 'applepay'],
                },
                config: {
                    display: {
                        // Show all available payment blocks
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
                            show_default_blocks: true, // Show UPI, Cards, Wallets etc. by default
                        },
                    },
                },
                // Allow international payments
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

    const plans = [
        {
            name: 'Free',
            monthlyPrice: 0,
            annualPrice: 0,
            description: 'Get started with basic analytics and limited reports.',
            features: [
                'Public Analyzer access',
                '❌ Marko File Upload',
                '❌ Marko Extracts',
                '❌ Report Downloads',
                '❌ Team Templates',
                '❌ Workspaces',
                '0 connected platforms',
                '30-day data range',
                'Standard data fetching',
                'Basic metrics',
                'Standard branding',
                'Personalized Marko AI',
            ],
            cta: 'Current Plan',
            planKey: 'free',
            highlighted: false,
            badge: null,
        },
        {
            name: 'Basic',
            monthlyPrice: 49,
            annualPrice: 46,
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
            cta: 'Upgrade to Basic',
            planKey: 'basic',
            highlighted: false,
            badge: null,
        },
        {
            name: 'Pro',
            monthlyPrice: 199,
            annualPrice: 189,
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
            cta: 'Upgrade to Pro',
            planKey: 'pro',
            highlighted: true,
            badge: 'Most Popular',
        },
        {
            name: 'Enterprise',
            monthlyPrice: null,
            annualPrice: null,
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
            cta: 'Contact Sales',
            planKey: 'enterprise',
            highlighted: false,
            badge: 'Enterprise',
        },
    ];

    return (
        <div className="pricing-page">
            <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

            {/* Background Effects */}
            <div className="pricing-bg">
                <div className="login-orb login-orb-1"></div>
                <div className="login-orb login-orb-2"></div>
            </div>

            {/* Header */}
            <nav className="pricing-nav">
                <Link href="/" className="sidebar-logo">
                    <img src="/logo.png" alt="VikDash" className="logo-icon" />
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
                            Yearly <span className="discount-badge">Save 5%</span>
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
                                            {isAnnual
                                                ? (plan.annualPrice! * 12)
                                                : plan.monthlyPrice}
                                        </span>
                                        <span className="price-period">
                                            {isAnnual ? '/year' : '/month'}
                                        </span>
                                    </>
                                ) : (
                                    <span className="price-custom">Custom</span>
                                )}
                            </div>

                            {isAnnual && plan.monthlyPrice !== null && plan.monthlyPrice > 0 && plan.annualPrice !== null && (
                                <div className="pricing-card-savings">
                                    You save ${(plan.monthlyPrice - plan.annualPrice) * 12}/year (${plan.annualPrice}/mo)
                                </div>
                            )}

                            <button
                                className={`btn ${plan.highlighted ? 'btn-primary' : 'btn-secondary'}`}
                                style={{ width: '100%', padding: 14 }}
                                onClick={() => handleCheckout(plan.planKey || 'free')}
                                disabled={loadingPlan === plan.planKey}
                            >
                                {loadingPlan === plan.planKey ? 'Processing...' : plan.cta}
                            </button>

                            {/* Payment Methods Badge */}
                            {plan.monthlyPrice !== null && plan.monthlyPrice > 0 && (
                                <div style={{
                                    display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center',
                                    marginTop: '12px', fontSize: '10px', color: 'var(--text-muted)',
                                }}>
                                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>💳 Cards</span>
                                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>📱 UPI</span>
                                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>🏦 Net Banking</span>
                                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>🅿️ PayPal</span>
                                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}> Apple Pay</span>
                                </div>
                            )}

                            <ul className="pricing-features-list" style={{ marginTop: '16px' }}>
                                {plan.features.map((feature, idx) => {
                                    const isLocked = feature.startsWith('❌');
                                    const text = isLocked ? feature.replace('❌ ', '') : feature;
                                    return (
                                        <li key={idx} style={{
                                            color: isLocked ? 'var(--text-muted)' : 'inherit',
                                            opacity: isLocked ? 0.6 : 1,
                                        }}>
                                            {isLocked ? (
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF5252" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginRight: '8px' }}>
                                                    <path d="M18 6L6 18M6 6l12 12" />
                                                </svg>
                                            ) : (
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--chart-positive)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginRight: '8px' }}>
                                                    <path d="M20 6L9 17l-5-5" />
                                                </svg>
                                            )}
                                            {text}
                                        </li>
                                    )
                                })}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Accepted Payment Methods Section */}
                <div style={{
                    textAlign: 'center', margin: '32px auto 16px',
                    padding: '20px 24px', maxWidth: '700px',
                    background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                    borderRadius: '16px',
                }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>
                        🔒 Secure Payments Powered by Razorpay
                    </div>
                    <div style={{
                        display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center',
                        fontSize: '12px', color: 'var(--text-muted)',
                    }}>
                        <span>💳 Visa / Mastercard / Amex</span>
                        <span>•</span>
                        <span>📱 UPI (GPay, PhonePe, Paytm)</span>
                        <span>•</span>
                        <span>🏦 Net Banking</span>
                        <span>•</span>
                        <span>💰 Wallets</span>
                        <span>•</span>
                        <span>🅿️ PayPal</span>
                        <span>•</span>
                        <span> Apple Pay</span>
                        <span>•</span>
                        <span>🌍 International Cards & Bank Transfer</span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px', opacity: 0.7 }}>
                        Prices displayed in USD • Converted to your local currency at checkout
                    </div>
                </div>

                {/* Payment Terms Disclaimer */}
                <div style={{ textAlign: 'center', marginTop: '16px', marginBottom: '16px', fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                    By upgrading to a paid plan, you agree to our <Link href="/terms-of-service" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>Terms of Service</Link>, <Link href="/refund-policy" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>Refund Policy</Link>, and <Link href="/cancellation-policy" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>Cancellation Policy</Link>. <br />
                    Users on paid plans are also subject to the <a href="https://razorpay.com/terms/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', textDecoration: 'underline' }}>Razorpay Terms</a>.
                </div>

                {/* FAQ Section */}
                <div className="pricing-faq">
                    <h2>Frequently Asked Questions</h2>
                    <div className="faq-grid">
                        <div className="faq-item">
                            <h4>Can I switch plans anytime?</h4>
                            <p>Yes! Upgrade or downgrade at any time. Prorated charges apply automatically. For more information you can drop a mail to support@vikdash.com</p>
                        </div>
                        <div className="faq-item">
                            <h4>What payment methods do you accept?</h4>
                            <p>We accept all major credit/debit cards (Visa, Mastercard, Amex, Diners, JCB), UPI (Google Pay, PhonePe, Paytm), Net Banking (all major banks), digital wallets, PayPal, Apple Pay, and international bank transfers — all powered securely by Razorpay.</p>
                        </div>
                        <div className="faq-item">
                            <h4>Do you accept international payments?</h4>
                            <p>Yes! We accept payments from all countries. Prices are in USD and automatically converted to your local currency at checkout. PayPal, Apple Pay, international cards, and bank transfers are all supported.</p>
                        </div>
                        <div className="faq-item">
                            <h4>Is there a free trial for paid plans?</h4>
                            <p>No, we do not offer a free trial at this time, however our Free plan allows you to try the basic features.</p>
                        </div>
                        <div className="faq-item">
                            <h4>How does billing work?</h4>
                            <p>The full amount is charged upfront securely — monthly or yearly depending on your selection. No hidden fees. No ₹1 authorization charges. You pay the exact plan price displayed.</p>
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
