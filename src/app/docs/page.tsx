'use client';

// ============================================================
// VikDash Scheduling — Documentation Hub
// Platform integration guides and getting started docs
// © VikDash. All rights reserved.
// ============================================================

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Book, ExternalLink, ChevronRight, Search, ArrowRight,
  Smartphone, Globe, Key, Shield, Code, Webhook
} from 'lucide-react';
import { PLATFORM_CONFIGS, ACTIVE_PLATFORMS, COMING_SOON_PLATFORMS } from '@/types/scheduling';
import type { PlatformId } from '@/types/scheduling';

const PLATFORM_DOCS: Record<string, {
  difficulty: 'Easy' | 'Medium' | 'Hard';
  setupTime: string;
  description: string;
  steps: string[];
  requirements: string[];
}> = {
  instagram: {
    difficulty: 'Medium',
    setupTime: '15 min',
    description: 'Connect your Instagram Business or Creator account to schedule posts, reels, and stories.',
    steps: [
      'Go to Meta for Developers (developers.facebook.com)',
      'Create a new app or select your existing app',
      'Add "Instagram Graph API" product',
      'Configure OAuth redirect URL to your VikDash instance',
      'Request necessary permissions (instagram_content_publish, instagram_basic)',
      'Connect your Instagram Business account via Facebook Business Suite',
      'Copy the access token into VikDash channel settings',
    ],
    requirements: ['Instagram Business or Creator account', 'Facebook Page linked to Instagram', 'Meta Developer account'],
  },
  youtube: {
    difficulty: 'Medium',
    setupTime: '10 min',
    description: 'Schedule YouTube community posts and manage your channel content.',
    steps: [
      'Go to Google Cloud Console (console.cloud.google.com)',
      'Create a project or select existing one',
      'Enable the YouTube Data API v3',
      'Create OAuth 2.0 credentials',
      'Configure consent screen and scopes',
      'Authorize your YouTube channel',
      'Copy the access credentials to VikDash',
    ],
    requirements: ['Google account with YouTube channel', 'Google Cloud project'],
  },
  tiktok: {
    difficulty: 'Medium',
    setupTime: '20 min',
    description: 'Connect your TikTok account to schedule video posts and manage content.',
    steps: [
      'Go to TikTok Developer Portal (developers.tiktok.com)',
      'Create a new app',
      'Configure Login Kit and Content Posting API',
      'Add OAuth redirect URL',
      'Submit for review (may take 1-3 days)',
      'Once approved, authenticate your TikTok account',
      'Connect in VikDash settings',
    ],
    requirements: ['TikTok Business account', 'TikTok Developer access'],
  },
  facebook: {
    difficulty: 'Easy',
    setupTime: '10 min',
    description: 'Schedule Facebook posts to your pages and groups.',
    steps: [
      'Go to Meta for Developers (developers.facebook.com)',
      'Create or select your app',
      'Add "Marketing API" or "Pages API" product',
      'Configure OAuth settings',
      'Request pages_manage_posts permission',
      'Authenticate your Facebook account',
      'Select the pages you want to manage',
    ],
    requirements: ['Facebook account', 'Facebook Page (admin access)', 'Meta Developer account'],
  },
  twitter: {
    difficulty: 'Medium',
    setupTime: '15 min',
    description: 'Schedule tweets and threads on X (formerly Twitter).',
    steps: [
      'Go to X Developer Portal (developer.twitter.com)',
      'Apply for developer account (if not already)',
      'Create a new project and app',
      'Configure OAuth 2.0 settings',
      'Generate access tokens',
      'Enable Read and Write permissions',
      'Add credentials to VikDash',
    ],
    requirements: ['X (Twitter) account', 'X Developer access (Basic tier minimum)'],
  },
  threads: {
    difficulty: 'Easy',
    setupTime: '10 min',
    description: 'Schedule posts to Threads using the Meta API.',
    steps: [
      'Threads API uses the same Meta Developer setup as Instagram',
      'Ensure your Instagram Business account is connected',
      'Enable Threads API access in your Meta app settings',
      'Request threads_content_publish permission',
      'Authenticate via the same Meta OAuth flow',
      'Your Threads account will automatically be available',
    ],
    requirements: ['Instagram Business account (linked to Threads)', 'Meta Developer account'],
  },
  linkedin: {
    difficulty: 'Medium',
    setupTime: '15 min',
    description: 'Schedule posts to your LinkedIn profile or company page.',
    steps: [
      'Go to LinkedIn Developer Portal (linkedin.com/developers)',
      'Create a new application',
      'Request "Share on LinkedIn" and "Sign In with LinkedIn" products',
      'Configure OAuth 2.0 redirect URLs',
      'Request w_member_social scope for posting',
      'Authenticate your LinkedIn profile',
      'Select profile or company page for posting',
    ],
    requirements: ['LinkedIn account', 'LinkedIn Developer application'],
  },
  reddit: {
    difficulty: 'Easy',
    setupTime: '5 min',
    description: 'Schedule Reddit posts to your subreddits.',
    steps: [
      'Go to reddit.com/prefs/apps',
      'Create a new application ("script" type)',
      'Note the client ID and secret',
      'Configure redirect URI',
      'Authenticate your Reddit account via OAuth 2.0',
      'Add credentials to VikDash',
    ],
    requirements: ['Reddit account', 'Reddit app registration'],
  },
  discord: {
    difficulty: 'Easy',
    setupTime: '5 min',
    description: 'Post to Discord channels using webhooks or bot tokens.',
    steps: [
      'Go to Discord Developer Portal (discord.com/developers)',
      'Create a new application',
      'Create a Bot within your application',
      'Copy the Bot token',
      'Or: Create a Webhook URL in your Discord channel settings',
      'Add the webhook URL or bot token to VikDash',
    ],
    requirements: ['Discord server with admin access'],
  },
  pinterest: {
    difficulty: 'Medium',
    setupTime: '15 min',
    description: 'Schedule pins to your Pinterest boards.',
    steps: [
      'Go to Pinterest Developer Portal (developers.pinterest.com)',
      'Create a new application',
      'Configure OAuth 2.0 settings',
      'Request necessary scopes (pins:read, pins:write, boards:read)',
      'Authenticate your Pinterest account',
      'Select boards for posting',
    ],
    requirements: ['Pinterest Business account', 'Pinterest Developer access'],
  },
  slack: {
    difficulty: 'Easy',
    setupTime: '5 min',
    description: 'Post content to Slack channels via webhooks.',
    steps: [
      'Go to api.slack.com/apps',
      'Create a new app',
      'Enable "Incoming Webhooks"',
      'Create a webhook for your desired channel',
      'Copy the webhook URL',
      'Add it to VikDash channel settings',
    ],
    requirements: ['Slack workspace with admin access'],
  },
};

export default function DocsPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);

  const allPlatforms = [...ACTIVE_PLATFORMS, ...COMING_SOON_PLATFORMS.filter(p => PLATFORM_DOCS[p])];
  const filteredPlatforms = searchQuery
    ? allPlatforms.filter(p => PLATFORM_CONFIGS[p].name.toLowerCase().includes(searchQuery.toLowerCase()))
    : allPlatforms;

  const difficultyColor = (d: string) => {
    if (d === 'Easy') return '#22C55E';
    if (d === 'Medium') return '#F59E0B';
    return '#EF4444';
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-main)',
      color: 'var(--text-primary)',
    }}>
      {/* Header */}
      <div style={{
        borderBottom: '1px solid var(--border-default)',
        padding: '20px 24px',
        background: 'var(--bg-sidebar)',
      }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <Book size={24} style={{ color: '#8B5CF6' }} />
            <h1 style={{ fontSize: '24px', fontWeight: 700 }}>VikDash Documentation</h1>
          </div>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Learn how to integrate your social media platforms and get the most out of VikDash scheduling.
          </p>
          <div style={{ position: 'relative', maxWidth: '400px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search platforms..."
              style={{
                width: '100%',
                padding: '10px 14px 10px 36px',
                borderRadius: '10px',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-main)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                outline: 'none',
              }}
            />
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px' }}>
        {/* Quick Start */}
        {!selectedPlatform && (
          <>
            <div style={{
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(59, 130, 246, 0.1))',
              border: '1px solid rgba(139, 92, 246, 0.2)',
              borderRadius: '12px',
              padding: '24px',
              marginBottom: '32px',
            }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>🚀 Getting Started</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '12px' }}>
                VikDash Scheduling lets you schedule and publish content to multiple social media platforms from one dashboard.
                Follow these steps to get started:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                {[
                  { num: '1', title: 'Connect Channels', desc: 'Add your social media accounts', icon: <Smartphone size={16} /> },
                  { num: '2', title: 'Create Content', desc: 'Write posts with AI assistance', icon: <Globe size={16} /> },
                  { num: '3', title: 'Schedule & Publish', desc: 'Set dates or publish instantly', icon: <ArrowRight size={16} /> },
                ].map((step, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'start', gap: '10px',
                    padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)',
                  }}>
                    <div style={{
                      width: '28px', height: '28px', borderRadius: '50%',
                      background: '#8B5CF6', color: 'white', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: 700,
                      flexShrink: 0,
                    }}>{step.num}</div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{step.title}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{step.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Platform Guides */}
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>Platform Integration Guides</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
              {filteredPlatforms.map(pid => {
                const cfg = PLATFORM_CONFIGS[pid];
                const doc = PLATFORM_DOCS[pid];
                if (!doc) return (
                  <div key={pid} style={{
                    padding: '16px', borderRadius: '10px', border: '1px solid var(--border-default)',
                    background: 'var(--bg-card)', opacity: 0.4, cursor: 'not-allowed',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img src={cfg.icon} alt={cfg.name} width={22} height={22} style={{ borderRadius: '5px' }} />
                      <span style={{ fontSize: '14px', fontWeight: 500 }}>{cfg.name}</span>
                      <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: '#555', color: '#999' }}>Coming Soon</span>
                    </div>
                  </div>
                );

                return (
                  <div
                    key={pid}
                    onClick={() => setSelectedPlatform(pid)}
                    style={{
                      padding: '16px', borderRadius: '10px', border: '1px solid var(--border-default)',
                      background: 'var(--bg-card)', cursor: 'pointer', transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = cfg.color; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-default)'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <img src={cfg.icon} alt={cfg.name} width={22} height={22} style={{ borderRadius: '5px' }} />
                      <span style={{ fontSize: '14px', fontWeight: 600 }}>{cfg.name}</span>
                      {cfg.status === 'active' && (
                        <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: '#22C55E22', color: '#22C55E' }}>Active</span>
                      )}
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '10px' }}>
                      {doc.description}
                    </p>
                    <div style={{ display: 'flex', gap: '10px', fontSize: '11px' }}>
                      <span style={{ color: difficultyColor(doc.difficulty) }}>● {doc.difficulty}</span>
                      <span style={{ color: 'var(--text-muted)' }}>⏱ {doc.setupTime}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Selected Platform Detail */}
        {selectedPlatform && PLATFORM_DOCS[selectedPlatform] && (() => {
          const cfg = PLATFORM_CONFIGS[selectedPlatform as PlatformId];
          const doc = PLATFORM_DOCS[selectedPlatform];
          return (
            <div>
              <button
                onClick={() => setSelectedPlatform(null)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  background: 'none', border: 'none', color: '#8B5CF6',
                  fontSize: '13px', cursor: 'pointer', marginBottom: '20px',
                }}
              >
                ← Back to all platforms
              </button>

              <div style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                marginBottom: '20px',
              }}>
                <img src={cfg.icon} alt={cfg.name} width={40} height={40} style={{ borderRadius: '8px' }} />
                <div>
                  <h2 style={{ fontSize: '22px', fontWeight: 700 }}>{cfg.name} Integration</h2>
                  <div style={{ display: 'flex', gap: '10px', fontSize: '12px', marginTop: '4px' }}>
                    <span style={{ color: difficultyColor(doc.difficulty) }}>● {doc.difficulty}</span>
                    <span style={{ color: 'var(--text-muted)' }}>⏱ {doc.setupTime}</span>
                  </div>
                </div>
              </div>

              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '24px' }}>
                {doc.description}
              </p>

              {/* Requirements */}
              <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                borderRadius: '12px', padding: '20px', marginBottom: '20px',
              }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Key size={16} style={{ color: '#F59E0B' }} /> Requirements
                </h3>
                <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {doc.requirements.map((req, i) => (
                    <li key={i} style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: '#8B5CF6' }}>✓</span> {req}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Setup Steps */}
              <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-default)',
                borderRadius: '12px', padding: '20px',
              }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Shield size={16} style={{ color: '#3B82F6' }} /> Setup Steps
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {doc.steps.map((step, i) => (
                    <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'start' }}>
                      <div style={{
                        width: '24px', height: '24px', borderRadius: '50%',
                        background: 'rgba(139, 92, 246, 0.15)', color: '#A78BFA',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '12px', fontWeight: 600, flexShrink: 0,
                      }}>
                        {i + 1}
                      </div>
                      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Footer */}
        <div style={{
          marginTop: '60px', padding: '20px 0',
          borderTop: '1px solid var(--border-default)',
          textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)',
        }}>
          © {new Date().getFullYear()} VikDash. All rights reserved.
        </div>
      </div>
    </div>
  );
}
