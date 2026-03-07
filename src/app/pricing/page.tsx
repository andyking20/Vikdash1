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
    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            if (typeof window !== 'undefined' && typeof (window as any).Razorpay === 'function') {
                resolve(true);
                return;
            }
            if (document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')) {
                const check = setInterval(() => {
                    if (typeof (window as any).Razorpay === 'function') {
                        clearInterval(check);
                        resolve(true);
                    }
                }, 200);
                setTimeout(() => { clearInterval(check); resolve(false); }, 5000);
                return;
            }
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const handleCheckout = async (planId: string) => {
        if (!session?.user?.email) {
            router.push('/login');
            return;
        }

        if (planId === 'free' || planId === 'enterprise') {
            // Enterprise redirects to support/contact, Free does nothing if already free
            if (planId === 'enterprise') window.location.href = 'mailto:support@vikdash.com';
            return;
        }

        try {
            setLoadingPlan(planId);

            const isLoaded = await loadRazorpayScript();
            if (!isLoaded) {
                alert('Razorpay gateway failed to load. Please check your internet connection or disable adblockers.');
                setLoadingPlan(null);
                return;
            }

            // 0. Detect user currency to charge them in their native region's money natively
            let localCurrency = 'USD';
            try {
                const ipRes = await fetch('https://ipapi.co/currency');
                const currText = await ipRes.text();
                // Ensure valid 3 digit code like 'INR' or 'GBP'
                if (currText && currText.length === 3 && !currText.includes('Err')) {
                    localCurrency = currText.trim().toUpperCase();
                }
            } catch (e) {
                console.warn('Could not detect local currency. Defaulting to USD.', e);
            }

            // 1. Create order on secure backend dynamically in user's home currency
            const orderRes = await fetch(`/api/razorpay/create-order?t=${Date.now()}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ planId, isAnnual, currency: localCurrency })
            });

            const order = await orderRes.json();
            if (order.error) throw new Error(order.error);

            console.log('[DEBUG] Razorpay Order Payload Received:', order);

            // 2. Setup Razorpay options
            const options: any = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
                name: 'VikDash Analytics',
                description: `Upgrade to ${planId.toUpperCase()} ${isAnnual ? 'Plan (Billed Yearly)' : 'Plan (Monthly Subscription)'}`,
                theme: { color: '#8844ff' },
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

            // Fallback for native wallet popups: if it's an international payment (not INR), let Razorpay know.
            if (order.currency && order.currency !== 'INR') {
                options.external = {
                    wallets: ['paypal']
                }
            }

            // UPI has strict limits (usually ?1 Lakh). Disable UPI purely for massive Yearly plans to prevent declines.
            if (isAnnual) {
                options.config = {
                    display: {
                        hide: [
                            { method: "upi" }
                        ],
                        preferences: {
                            show_default_blocks: true
                        }
                    }
                };
            }

            // 4. Open Razorpay Check Modal
            const rzp = new (window as any).Razorpay(options);
            rzp.on('payment.failed', async function (response: any) {
                // Show localized/Razorpay error logo and description natively
                alert(`Payment Failed: ${response.error.description}`);

                // Track failure silently backend to monitor interest
                try {
                    await fetch('/api/razorpay/failed', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            error_code: response.error.code,
                            error_description: response.error.description,
                            error_reason: response.error.reason,
                            order_id: response.error.metadata.order_id,
                            payment_id: response.error.metadata.payment_id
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
                    <div className="pricing-badge-small">💳 Pricing</div>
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

                            <button
                                className={`btn ${plan.highlighted ? 'btn-primary' : 'btn-secondary'}`}
                                style={{ width: '100%', padding: 14 }}
                                onClick={() => handleCheckout(plan.planKey || 'free')}
                                disabled={loadingPlan === plan.planKey}
                            >
                                {loadingPlan === plan.planKey ? 'Processing...' : plan.cta}
                            </button>



                            <ul className="pricing-features-list" style={{ marginTop: '16px' }}>
                                {plan.features.map((feature, idx) => {
                                    const isLocked = feature.startsWith('?');
                                    const text = isLocked ? feature.replace('? ', '') : feature;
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

                {/* Payment Terms Disclaimer */}
                <div style={{ textAlign: 'center', marginTop: '32px', marginBottom: '16px', fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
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
                            <p>All major credit cards via Razorpay. Enterprise plans support invoicing.</p>
                        </div>
                        <div className="faq-item">
                            <h4>Is there a free trial for paid plans?</h4>
                            <p>No, we do not offer a free trial at this time, however our Free plan allows you to try the basic features.</p>
                        </div>
                        <div className="faq-item">
                            <h4>How does the billing and auto-renewal work?</h4>
                            <p>Auto-renews securely. No hidden fees. Ensure valid cards are used. The payment integration is fully enabled for each plan.</p>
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
