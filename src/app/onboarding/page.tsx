'use client';

import React, { useState } from 'react';
import Link from 'next/link';

interface FormData {
    // Section 1: Account Info
    fullName: string;
    workEmail: string;
    phone: string;
    companyName: string;
    websiteUrl: string;
    role: string;
    // Section 2: Business Overview
    businessType: string;
    teamSize: string;
    monthlyMarketingSpend: string;
    primaryRevenueModel: string;
    // Section 3: Marketing Channels
    channels: string[];
    // Section 4: Performance Intelligence
    biggestChallenge: string;
    currentTools: string;
    // Section 5: AI Assistant Config
    aiFrequency: string;
    mainGrowthGoal: string;
    enableAlerts: boolean;
    enableRecommendations: boolean;
    enableAutoReports: boolean;
}

export default function OnboardingPage() {
    const [step, setStep] = useState(1);
    const totalSteps = 5;

    const [formData, setFormData] = useState<FormData>({
        fullName: '',
        workEmail: '',
        phone: '',
        companyName: '',
        websiteUrl: '',
        role: '',
        businessType: '',
        teamSize: '',
        monthlyMarketingSpend: '',
        primaryRevenueModel: '',
        channels: [],
        biggestChallenge: '',
        currentTools: '',
        aiFrequency: '',
        mainGrowthGoal: '',
        enableAlerts: true,
        enableRecommendations: true,
        enableAutoReports: false,
    });

    const updateField = (field: keyof FormData, value: string | boolean | string[]) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const toggleChannel = (channel: string) => {
        setFormData(prev => ({
            ...prev,
            channels: prev.channels.includes(channel)
                ? prev.channels.filter(c => c !== channel)
                : [...prev.channels, channel]
        }));
    };

    const roles = ['CEO / Founder', 'CMO / VP Marketing', 'Marketing Manager', 'Marketing Analyst', 'Digital Marketing Specialist', 'Growth Hacker', 'Consultant / Freelancer', 'Other'];
    const businessTypes = ['E-commerce', 'SaaS', 'Agency', 'Local Business', 'Enterprise', 'Startup', 'Non-profit', 'Other'];
    const teamSizes = ['Solo (1)', '2–5', '6–15', '16–50', '51–200', '200+'];
    const spendRanges = ['< $1,000', '$1,000 – $5,000', '$5,000 – $25,000', '$25,000 – $100,000', '$100,000+'];
    const revenueModels = ['Direct Sales', 'Subscription', 'Marketplace', 'Advertising', 'Freemium', 'Affiliate', 'Mixed'];
    const channelOptions = [
        { name: 'Google Ads', icon: '??' },
        { name: 'Meta (Facebook/Instagram)', icon: '??' },
        { name: 'TikTok Ads', icon: '??' },
        { name: 'YouTube Ads', icon: '??' },
        { name: 'LinkedIn Ads', icon: '??' },
        { name: 'Twitter/X Ads', icon: '??' },
        { name: 'SEO', icon: '??' },
        { name: 'Email Marketing', icon: '??' },
        { name: 'Content Marketing', icon: '??' },
        { name: 'Influencer Marketing', icon: '?' },
        { name: 'Affiliate Marketing', icon: '??' },
        { name: 'SMS Marketing', icon: '??' },
    ];
    const frequencies = ['Real-time', 'Daily digest', 'Weekly summary', 'On-demand only'];
    const growthGoals = ['Increase Revenue', 'Reduce CAC', 'Improve ROAS', 'Grow Audience', 'Increase Engagement', 'Brand Awareness', 'Market Expansion'];

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <div className="onboarding-step">
                        <div className="step-icon">??</div>
                        <h2>Account Information</h2>
                        <p className="step-description">Let&apos;s set up your profile. This helps personalize your VikDash experience.</p>

                        <div className="onboarding-form-grid">
                            <div className="form-group">
                                <label>Full Name *</label>
                                <input className="form-input" placeholder="John Doe" value={formData.fullName} onChange={e => updateField('fullName', e.target.value)} maxLength={100} />
                            </div>
                            <div className="form-group">
                                <label>Work Email *</label>
                                <input className="form-input" type="email" placeholder="john@company.com" value={formData.workEmail} onChange={e => updateField('workEmail', e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label>Phone (optional)</label>
                                <input className="form-input" placeholder="+1 (555) 123-4567" value={formData.phone} onChange={e => updateField('phone', e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label>Company Name *</label>
                                <input className="form-input" placeholder="Acme Corp" value={formData.companyName} onChange={e => updateField('companyName', e.target.value)} />
                            </div>
                            <div className="form-group full-width">
                                <label>Company Website URL</label>
                                <input className="form-input" type="url" placeholder="https://company.com" value={formData.websiteUrl} onChange={e => updateField('websiteUrl', e.target.value)} />
                            </div>
                            <div className="form-group full-width">
                                <label>Role in Company</label>
                                <div className="select-grid">
                                    {roles.map(role => (
                                        <button key={role} className={`select-chip ${formData.role === role ? 'active' : ''}`} onClick={() => updateField('role', role)}>
                                            {role}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <button className="btn btn-secondary" style={{ marginTop: 16 }}>
                            ?? Import Profile from eProfile
                        </button>
                    </div>
                );

            case 2:
                return (
                    <div className="onboarding-step">
                        <div className="step-icon">??</div>
                        <h2>Business Overview</h2>
                        <p className="step-description">Help us understand your business so Marko can provide better insights.</p>

                        <div className="onboarding-form-grid">
                            <div className="form-group full-width">
                                <label>Business Type</label>
                                <div className="select-grid">
                                    {businessTypes.map(type => (
                                        <button key={type} className={`select-chip ${formData.businessType === type ? 'active' : ''}`} onClick={() => updateField('businessType', type)}>
                                            {type}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group full-width">
                                <label>Team Size</label>
                                <div className="select-grid">
                                    {teamSizes.map(size => (
                                        <button key={size} className={`select-chip ${formData.teamSize === size ? 'active' : ''}`} onClick={() => updateField('teamSize', size)}>
                                            {size}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group full-width">
                                <label>Monthly Marketing Spend</label>
                                <div className="select-grid">
                                    {spendRanges.map(range => (
                                        <button key={range} className={`select-chip ${formData.monthlyMarketingSpend === range ? 'active' : ''}`} onClick={() => updateField('monthlyMarketingSpend', range)}>
                                            {range}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group full-width">
                                <label>Primary Revenue Model</label>
                                <div className="select-grid">
                                    {revenueModels.map(model => (
                                        <button key={model} className={`select-chip ${formData.primaryRevenueModel === model ? 'active' : ''}`} onClick={() => updateField('primaryRevenueModel', model)}>
                                            {model}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 3:
                return (
                    <div className="onboarding-step">
                        <div className="step-icon">??</div>
                        <h2>Marketing Channels</h2>
                        <p className="step-description">Select all marketing channels you currently use. We&apos;ll help you connect them later.</p>

                        <div className="channel-grid">
                            {channelOptions.map(channel => (
                                <button
                                    key={channel.name}
                                    className={`channel-card ${formData.channels.includes(channel.name) ? 'active' : ''}`}
                                    onClick={() => toggleChannel(channel.name)}
                                >
                                    <div className="channel-card-icon">{channel.icon}</div>
                                    <div className="channel-card-name">{channel.name}</div>
                                    {formData.channels.includes(channel.name) && (
                                        <div className="channel-check">?</div>
                                    )}
                                </button>
                            ))}
                        </div>

                        <p className="channel-selected-count">
                            {formData.channels.length} channel{formData.channels.length !== 1 ? 's' : ''} selected
                        </p>
                    </div>
                );

            case 4:
                return (
                    <div className="onboarding-step">
                        <div className="step-icon">??</div>
                        <h2>Performance Intelligence</h2>
                        <p className="step-description">Tell us about your marketing challenges so Marko can help you better.</p>

                        <div className="onboarding-form-grid">
                            <div className="form-group full-width">
                                <label>What&apos;s your biggest marketing challenge right now?</label>
                                <textarea
                                    className="form-input form-textarea"
                                    placeholder="e.g., We're struggling to attribute revenue to specific campaigns across multiple channels..."
                                    value={formData.biggestChallenge}
                                    onChange={e => updateField('biggestChallenge', e.target.value)}
                                    maxLength={2000}
                                    rows={4}
                                />
                                <span className="char-count">{formData.biggestChallenge.length}/2000</span>
                            </div>
                            <div className="form-group full-width">
                                <label>What analytics tools do you currently use?</label>
                                <textarea
                                    className="form-input form-textarea"
                                    placeholder="e.g., Google Analytics, DataStudio, custom spreadsheets..."
                                    value={formData.currentTools}
                                    onChange={e => updateField('currentTools', e.target.value)}
                                    rows={3}
                                />
                            </div>
                        </div>

                        <div className="ai-privacy-notice">
                            <div className="privacy-icon">??</div>
                            <p>Your responses will be used to personalize Marko&apos;s recommendations. Data is encrypted and never shared with third parties.</p>
                        </div>
                    </div>
                );

            case 5:
                return (
                    <div className="onboarding-step">
                        <div className="step-icon">??</div>
                        <h2>Marko AI Configuration</h2>
                        <p className="step-description">Configure your AI assistant preferences. You can change these anytime in settings.</p>

                        <div className="onboarding-form-grid">
                            <div className="form-group full-width">
                                <label>How often would you like Marko to reach out?</label>
                                <div className="select-grid">
                                    {frequencies.map(freq => (
                                        <button key={freq} className={`select-chip ${formData.aiFrequency === freq ? 'active' : ''}`} onClick={() => updateField('aiFrequency', freq)}>
                                            {freq}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group full-width">
                                <label>Main Growth Goal</label>
                                <div className="select-grid">
                                    {growthGoals.map(goal => (
                                        <button key={goal} className={`select-chip ${formData.mainGrowthGoal === goal ? 'active' : ''}`} onClick={() => updateField('mainGrowthGoal', goal)}>
                                            {goal}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group full-width">
                                <label>AI Features</label>
                                <div className="toggle-list">
                                    <div className="toggle-item">
                                        <div>
                                            <strong>Performance Alerts</strong>
                                            <p>Get notified when metrics change significantly</p>
                                        </div>
                                        <button className={`toggle-switch ${formData.enableAlerts ? 'on' : ''}`} onClick={() => updateField('enableAlerts', !formData.enableAlerts)}>
                                            <div className={`toggle-dot ${formData.enableAlerts ? 'active' : ''}`}></div>
                                        </button>
                                    </div>
                                    <div className="toggle-item">
                                        <div>
                                            <strong>Smart Recommendations</strong>
                                            <p>AI-generated optimization suggestions</p>
                                        </div>
                                        <button className={`toggle-switch ${formData.enableRecommendations ? 'on' : ''}`} onClick={() => updateField('enableRecommendations', !formData.enableRecommendations)}>
                                            <div className={`toggle-dot ${formData.enableRecommendations ? 'active' : ''}`}></div>
                                        </button>
                                    </div>
                                    <div className="toggle-item">
                                        <div>
                                            <strong>Automated Reports</strong>
                                            <p>Auto-generate weekly performance reports</p>
                                        </div>
                                        <button className={`toggle-switch ${formData.enableAutoReports ? 'on' : ''}`} onClick={() => updateField('enableAutoReports', !formData.enableAutoReports)}>
                                            <div className={`toggle-dot ${formData.enableAutoReports ? 'active' : ''}`}></div>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
        }
    };

    return (
        <div className="onboarding-page">
            <div className="login-bg">
                <div className="login-orb login-orb-1"></div>
                <div className="login-orb login-orb-2"></div>
            </div>

            <div className="onboarding-container">
                {/* Header */}
                <div className="onboarding-header">
                    <Link href="/" className="sidebar-logo">
                        <video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline className="logo-icon" style={{ borderRadius: '8px', width: '36px', height: '36px', objectFit: 'contain' }} />
                        <img src="/vikdash-wordmark-new.png" alt="VIKDASH" className="logo-text" style={{ height: '28px', objectFit: 'contain' }} />
                    </Link>
                </div>

                {/* Progress Bar */}
                <div className="onboarding-progress">
                    {Array.from({ length: totalSteps }, (_, i) => (
                        <div key={i} className={`progress-step ${i + 1 <= step ? 'active' : ''} ${i + 1 < step ? 'completed' : ''}`}>
                            <div className="progress-dot">
                                {i + 1 < step ? '?' : i + 1}
                            </div>
                            <span className="progress-label">
                                {['Account', 'Business', 'Channels', 'Intelligence', 'AI Config'][i]}
                            </span>
                        </div>
                    ))}
                    <div className="progress-line">
                        <div className="progress-line-fill" style={{ width: `${((step - 1) / (totalSteps - 1)) * 100}%` }}></div>
                    </div>
                </div>

                {/* Step Content */}
                <div className="onboarding-content">
                    {renderStep()}
                </div>

                {/* Navigation */}
                <div className="onboarding-nav">
                    {step > 1 ? (
                        <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>
                            ? Back
                        </button>
                    ) : (
                        <Link href="/login" className="btn btn-secondary">? Back to Login</Link>
                    )}

                    {step < totalSteps ? (
                        <button className="btn btn-primary" onClick={() => setStep(s => s + 1)}>
                            Continue ?
                        </button>
                    ) : (
                        <Link href="/" className="btn btn-primary">
                            ?? Launch Dashboard
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}
