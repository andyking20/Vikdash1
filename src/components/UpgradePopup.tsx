'use client';

import React from 'react';

interface UpgradePopupProps {
    isOpen: boolean;
    onClose: () => void;
    currentPlan?: string;
}

const UpgradePopup: React.FC<UpgradePopupProps> = ({ isOpen, onClose, currentPlan = 'free' }) => {
    if (!isOpen) return null;

    const plans = [
        {
            name: 'Basic',
            price: 49,
            period: '/mo',
            features: ['5 connected sources', '10 reports', '1,000 Marko queries/mo', 'Email support', 'Basic analytics'],
            recommended: false,
        },
        {
            name: 'Pro',
            price: 200,
            period: '/mo',
            features: ['25 connected sources', 'Unlimited reports', '10,000 Marko queries/mo', 'Priority support', 'Advanced analytics', 'Custom dimensions', 'API access'],
            recommended: true,
        },
        {
            name: 'Max',
            price: null,
            period: '',
            features: ['Unlimited sources', 'Unlimited reports', 'Unlimited Marko queries', 'Dedicated support', 'Enterprise analytics', 'SSO & SAML', 'Custom SLA', 'Team permissions'],
            recommended: false,
        },
    ];

    return (
        <div className="upgrade-overlay" onClick={onClose}>
            <div className="upgrade-popup" onClick={e => e.stopPropagation()}>
                <button className="upgrade-close" onClick={onClose}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                </button>

                <div className="upgrade-header">
                    <div className="upgrade-icon">?</div>
                    <h2>Upgrade Your Plan</h2>
                    <p>You&apos;ve reached the limit of your <strong>{currentPlan}</strong> plan. Upgrade to unlock more features.</p>
                </div>

                <div className="upgrade-usage">
                    <div className="usage-item">
                        <span className="usage-label">API Calls</span>
                        <div className="usage-bar">
                            <div className="usage-fill" style={{ width: '95%' }}></div>
                        </div>
                        <span className="usage-text">950 / 1,000</span>
                    </div>
                    <div className="usage-item">
                        <span className="usage-label">Reports</span>
                        <div className="usage-bar">
                            <div className="usage-fill" style={{ width: '80%' }}></div>
                        </div>
                        <span className="usage-text">8 / 10</span>
                    </div>
                </div>

                <div className="upgrade-plans">
                    {plans.map((plan) => (
                        <div key={plan.name} className={`upgrade-plan-card ${plan.recommended ? 'recommended' : ''}`}>
                            {plan.recommended && <div className="recommended-badge">Most Popular</div>}
                            <h3>{plan.name}</h3>
                            <div className="plan-price">
                                {plan.price ? (
                                    <>
                                        <span className="price-amount">${plan.price}</span>
                                        <span className="price-period">{plan.period}</span>
                                    </>
                                ) : (
                                    <span className="price-amount">Custom</span>
                                )}
                            </div>
                            <ul className="plan-features">
                                {plan.features.map((feature, idx) => (
                                    <li key={idx}>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--chart-positive)" strokeWidth="3">
                                            <path d="M20 6L9 17l-5-5" />
                                        </svg>
                                        {feature}
                                    </li>
                                ))}
                            </ul>
                            <button className={`btn ${plan.recommended ? 'btn-primary' : 'btn-secondary'}`} style={{ width: '100%' }}>
                                {plan.price ? 'Upgrade Now' : 'Contact Sales'}
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default UpgradePopup;
