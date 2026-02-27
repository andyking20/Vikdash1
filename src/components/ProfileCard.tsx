'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { getPlatformIcon } from '@/components/PlatformIcons';

interface ProfileCardProps {
    platform: string;
    handle: string;
    name: string;
    bio: string;
    avatar: string;
    metrics: {
        followers: string;
        engagement: string;
        views30d: string;
        growth: string;
    };
    topPosts?: Array<{
        title: string;
        views: string;
        likes: string;
    }>;
}

const ProfileCard: React.FC<ProfileCardProps> = ({ platform, handle, name, bio, metrics, topPosts }) => {
    const router = useRouter();
    const platformColors: Record<string, string> = {
        youtube: '#FF0000',
        instagram: '#E1306C',
        tiktok: '#000000',
        facebook: '#1877F2',
    };

    const platformNames: Record<string, string> = {
        youtube: 'YouTube',
        instagram: 'Instagram',
        tiktok: 'TikTok',
        facebook: 'Facebook',
    };

    const handleConnectAccount = () => {
        router.push('/sources');
    };

    return (
        <div className="profile-card-container">
            {/* Profile Header */}
            <div className="profile-card-header">
                <div className="profile-avatar-wrapper">
                    <div className="profile-avatar" style={{ borderColor: platformColors[platform] || '#FF0000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {getPlatformIcon(platformNames[platform] || platform, 40) || 'V'}
                    </div>
                    <div className="profile-platform-badge" style={{ background: platformColors[platform] || '#FF0000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {getPlatformIcon(platformNames[platform] || platform, 14)}
                    </div>
                </div>
                <div className="profile-info">
                    <h3 className="profile-name">{name}</h3>
                    <p className="profile-handle">@{handle}</p>
                    <p className="profile-bio">{bio}</p>
                </div>
            </div>

            {/* Metrics Grid */}
            <div className="profile-metrics-grid">
                <div className="profile-metric">
                    <div className="profile-metric-value">{metrics.followers}</div>
                    <div className="profile-metric-label">Followers</div>
                </div>
                <div className="profile-metric">
                    <div className="profile-metric-value">{metrics.engagement}</div>
                    <div className="profile-metric-label">Engagement</div>
                </div>
                <div className="profile-metric">
                    <div className="profile-metric-value">{metrics.views30d}</div>
                    <div className="profile-metric-label">30d Views</div>
                </div>
                <div className="profile-metric">
                    <div className="profile-metric-value" style={{ color: 'var(--chart-positive)' }}>{metrics.growth}</div>
                    <div className="profile-metric-label">Growth</div>
                </div>
            </div>

            {/* Mini Chart */}
            <div className="profile-chart">
                <div className="profile-chart-title">Follower Trend (30 days)</div>
                <div className="profile-chart-visual">
                    <svg width="100%" height="60" viewBox="0 0 300 60" preserveAspectRatio="none">
                        <defs>
                            <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={platformColors[platform] || '#FF0000'} stopOpacity="0.3" />
                                <stop offset="100%" stopColor={platformColors[platform] || '#FF0000'} stopOpacity="0" />
                            </linearGradient>
                        </defs>
                        <path d="M0,45 L30,40 L60,35 L90,38 L120,30 L150,25 L180,28 L210,20 L240,15 L270,18 L300,10" fill="none" stroke={platformColors[platform] || '#FF0000'} strokeWidth="2" />
                        <path d="M0,45 L30,40 L60,35 L90,38 L120,30 L150,25 L180,28 L210,20 L240,15 L270,18 L300,10 L300,60 L0,60 Z" fill="url(#chartGrad)" />
                    </svg>
                </div>
            </div>

            {/* Top Posts */}
            {topPosts && topPosts.length > 0 && (
                <div className="profile-top-posts">
                    <h4>Top Performing Content</h4>
                    {topPosts.map((post, idx) => (
                        <div key={idx} className="profile-post-item">
                            <div className="profile-post-rank">#{idx + 1}</div>
                            <div className="profile-post-info">
                                <div className="profile-post-title">{post.title}</div>
                                <div className="profile-post-stats">
                                    <span>👁️ {post.views}</span>
                                    <span>❤️ {post.likes}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* CTA — Functional connect button */}
            <div className="profile-cta">
                <button className="btn btn-primary" onClick={handleConnectAccount} style={{ width: '100%', padding: '14px', fontSize: '15px' }}>
                    🔗 Connect {platformNames[platform] || platform} Account — Unlock Full Report
                </button>
                <p className="profile-cta-note">Connect via OAuth to access detailed analytics, audience insights, and AI-powered recommendations</p>
            </div>
        </div>
    );
};

export default ProfileCard;
