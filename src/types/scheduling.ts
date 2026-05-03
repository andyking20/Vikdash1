// ============================================================
// VikDash Scheduling Module — Type Definitions
// Social Media Scheduling, Publishing & Analytics Platform
// © VikDash. All rights reserved.
// ============================================================

// ── Platform Types ──
export type PlatformId =
  | 'instagram'
  | 'youtube'
  | 'tiktok'
  | 'facebook'
  | 'twitter'
  | 'threads'
  | 'linkedin'
  | 'reddit'
  | 'discord'
  | 'pinterest'
  | 'slack'
  | 'twitch'
  | 'whop';

export type PlatformStatus = 'active' | 'coming_soon' | 'disabled';

export interface PlatformConfig {
  id: PlatformId;
  name: string;
  icon: string; // SVG path under /icons/platforms/
  color: string; // brand color hex
  bgGradient?: string;
  status: PlatformStatus;
  maxCharsPerPost?: number;
  supportsMedia: boolean;
  supportsVideo: boolean;
  supportsThreads: boolean;
  supportsStories: boolean;
  supportsReels: boolean;
}

// ── Channel (Connected Account) ──
export interface Channel {
  id: string;
  userId: string; // user email
  platformId: PlatformId;
  accountName: string;
  accountHandle: string; // @handle
  avatarUrl?: string;
  accessToken?: string; // encrypted, for future API use
  refreshToken?: string;
  tokenExpiresAt?: string;
  isActive: boolean;
  connectedAt: string;
  lastPostAt?: string;
  followerCount?: number;
  metadata?: Record<string, any>;
}

// ── Post ──
export type PostStatus = 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed' | 'repeated';

export interface MediaAttachment {
  id: string;
  type: 'image' | 'video' | 'gif' | 'carousel';
  url: string; // local or remote URL
  thumbnailUrl?: string;
  altText?: string;
  width?: number;
  height?: number;
  duration?: number; // seconds, for video
  fileSize?: number; // bytes
  fileName?: string;
}

export interface PostContent {
  text: string;
  media: MediaAttachment[];
  hashtags: string[];
  mentions: string[];
  linkUrl?: string;
  linkTitle?: string;
  firstComment?: string; // auto-first-comment
}

export interface PlatformOverride {
  platformId: PlatformId;
  content: Partial<PostContent>; // overrides for specific platform
}

export interface Post {
  id: string;
  userId: string;
  title?: string;
  content: PostContent;
  platformOverrides: PlatformOverride[];
  channelIds: string[]; // which channels to post to
  status: PostStatus;
  scheduledAt?: string; // ISO date
  publishedAt?: string;
  failedReason?: string;
  tags: string[];
  postingSetId?: string;
  signatureId?: string;
  repeatConfig?: RepeatConfig;
  delayMinutes?: number; // delay between channel posts
  createdAt: string;
  updatedAt: string;
  analytics?: PostAnalytics;
  tiktokMetadata?: {
    privacy_level: string;
    allow_comment: boolean;
    allow_duet: boolean;
    allow_stitch: boolean;
    content_disclosure: boolean;
    brand_content: boolean;
    your_brand: boolean;
  };
  youtubeMetadata?: {
    title: string;
    description: string;
    privacy_status: 'public' | 'unlisted' | 'private';
    made_for_kids: boolean;
    category_id: string;
    tags: string;
    thumbnail_url?: string;
  };
}

// ── Repeat Config ──
export interface RepeatConfig {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'custom';
  customDays?: number; // if frequency = custom
  endDate?: string;
  maxRepeats?: number;
  repeatCount: number; // how many times repeated so far
}

// ── Posting Sets ──
export interface PostingSet {
  id: string;
  userId: string;
  name: string;
  description?: string;
  schedule: PostingSetSchedule[];
  channelIds: string[];
  isActive: boolean;
  createdAt: string;
}

export interface PostingSetSchedule {
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Sunday
  timeSlots: string[]; // HH:mm format
}

// ── Signatures ──
export interface Signature {
  id: string;
  userId: string;
  name: string;
  text: string; // appended text
  hashtags: string[];
  isDefault: boolean;
  platforms: PlatformId[]; // which platforms to apply
  createdAt: string;
}

// ── RSS Auto-Post ──
export interface RSSFeed {
  id: string;
  userId: string;
  name: string;
  feedUrl: string;
  channelIds: string[];
  isActive: boolean;
  pollIntervalMinutes: number;
  lastPolledAt?: string;
  templateText?: string; // {{title}} {{link}} {{description}}
  autoHashtags: string[];
  createdAt: string;
}

// ── Plugs (Automation) ──
export type PlugType = 'internal' | 'global';
export type PlugTrigger =
  | 'on_publish'
  | 'on_milestone'
  | 'on_engagement'
  | 'on_schedule'
  | 'on_mention'
  | 'on_new_follower'
  | 'time_based';

export type PlugAction =
  | 'auto_like'
  | 'auto_comment'
  | 'auto_repost'
  | 'cross_post'
  | 'send_notification'
  | 'webhook_call'
  | 'auto_reply';

export interface Plug {
  id: string;
  userId: string;
  name: string;
  description?: string;
  type: PlugType;
  trigger: PlugTrigger;
  triggerConfig: Record<string, any>;
  action: PlugAction;
  actionConfig: Record<string, any>;
  channelIds: string[];
  isActive: boolean;
  executionCount: number;
  lastExecutedAt?: string;
  createdAt: string;
}

// ── Analytics ──
export interface PostAnalytics {
  postId: string;
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  clicks: number;
  engagementRate: number;
  lastUpdated: string;
}

export interface ChannelAnalytics {
  channelId: string;
  period: 'day' | 'week' | 'month';
  followerGrowth: number;
  totalPosts: number;
  totalImpressions: number;
  totalEngagement: number;
  avgEngagementRate: number;
  bestPostingTimes: string[];
  topPost?: string; // post ID
  data: AnalyticsDataPoint[];
}

export interface AnalyticsDataPoint {
  date: string;
  impressions: number;
  engagement: number;
  followers: number;
  posts: number;
}

// ── Webhook ──
export interface Webhook {
  id: string;
  userId: string;
  name: string;
  url: string;
  events: string[];
  secret?: string;
  isActive: boolean;
  lastCalledAt?: string;
  failureCount: number;
  createdAt: string;
}

// ── Customer Groups ──
export interface CustomerGroup {
  id: string;
  userId: string;
  name: string;
  description?: string;
  channelIds: string[];
  color: string;
  createdAt: string;
}

// ── Calendar View Types ──
export type CalendarViewType = 'day' | 'week' | 'month';

export interface CalendarEvent {
  id: string;
  postId: string;
  title: string;
  start: string; // ISO date
  end?: string;
  channelIds: string[];
  platforms: PlatformId[];
  status: PostStatus;
  color?: string;
  preview?: string; // short text preview
}

// ── Scheduling Database Schema ──
export interface SchedulingDB {
  channels: Channel[];
  posts: Post[];
  postingSets: PostingSet[];
  signatures: Signature[];
  rssFeeds: RSSFeed[];
  plugs: Plug[];
  webhooks: Webhook[];
  customerGroups: CustomerGroup[];
  tags: string[];
}

// ── Pricing Plans ──
export interface PricingPlan {
  id: 'starter' | 'basic' | 'pro';
  name: string;
  price: number; // monthly USD
  maxChannels: number; // -1 for unlimited
  maxPostsPerMonth: number; // -1 for unlimited
  features: string[];
  isPopular?: boolean;
}

// ── Platform Logo Component Helper ──
// Use <img src={PLATFORM_CONFIGS[pid].icon} /> everywhere
// All logos are SVG files in /icons/platforms/ for crisp rendering

// ── Platform Registry ──
export const PLATFORM_CONFIGS: Record<PlatformId, PlatformConfig> = {
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    icon: '/icons/platforms/instagram.svg',
    color: '#E4405F',
    bgGradient: 'linear-gradient(45deg, #833AB4, #FD1D1D, #FCAF45)',
    status: 'active',
    maxCharsPerPost: 2200,
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: false,
    supportsStories: true,
    supportsReels: true,
  },
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    icon: '/icons/platforms/youtube.svg',
    color: '#FF0000',
    status: 'active',
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: false,
    supportsStories: false,
    supportsReels: false,
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    icon: '/icons/platforms/tiktok.svg',
    color: '#25F4EE',
    bgGradient: 'linear-gradient(45deg, #25F4EE, #FE2C55)',
    status: 'active',
    maxCharsPerPost: 2200,
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: false,
    supportsStories: false,
    supportsReels: false,
  },
  facebook: {
    id: 'facebook',
    name: 'Facebook',
    icon: '/icons/platforms/facebook.svg',
    color: '#1877F2',
    status: 'active',
    maxCharsPerPost: 63206,
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: false,
    supportsStories: true,
    supportsReels: true,
  },
  twitter: {
    id: 'twitter',
    name: 'X (Twitter)',
    icon: '/icons/platforms/twitter.svg',
    color: '#000000',
    status: 'active',
    maxCharsPerPost: 280,
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: true,
    supportsStories: false,
    supportsReels: false,
  },
  threads: {
    id: 'threads',
    name: 'Threads',
    icon: '/icons/platforms/threads.svg',
    color: '#A78BFA',
    status: 'active',
    maxCharsPerPost: 500,
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: true,
    supportsStories: false,
    supportsReels: false,
  },
  linkedin: {
    id: 'linkedin',
    name: 'LinkedIn',
    icon: '/icons/platforms/linkedin.svg',
    color: '#0A66C2',
    status: 'active',
    maxCharsPerPost: 3000,
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: false,
    supportsStories: false,
    supportsReels: false,
  },
  reddit: {
    id: 'reddit',
    name: 'Reddit',
    icon: '/icons/platforms/reddit.svg',
    color: '#FF4500',
    status: 'coming_soon',
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: true,
    supportsStories: false,
    supportsReels: false,
  },
  discord: {
    id: 'discord',
    name: 'Discord',
    icon: '/icons/platforms/discord.svg',
    color: '#5865F2',
    status: 'coming_soon',
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: true,
    supportsStories: false,
    supportsReels: false,
  },
  pinterest: {
    id: 'pinterest',
    name: 'Pinterest',
    icon: '/icons/platforms/pinterest.svg',
    color: '#E60023',
    status: 'coming_soon',
    supportsMedia: true,
    supportsVideo: true,
    supportsThreads: false,
    supportsStories: false,
    supportsReels: false,
  },
  slack: {
    id: 'slack',
    name: 'Slack',
    icon: '/icons/platforms/slack.svg',
    color: '#4A154B',
    status: 'coming_soon',
    supportsMedia: true,
    supportsVideo: false,
    supportsThreads: true,
    supportsStories: false,
    supportsReels: false,
  },
  twitch: {
    id: 'twitch',
    name: 'Twitch',
    icon: '/icons/platforms/twitch.svg',
    color: '#9146FF',
    status: 'coming_soon',
    supportsMedia: false,
    supportsVideo: true,
    supportsThreads: false,
    supportsStories: false,
    supportsReels: false,
  },
  whop: {
    id: 'whop',
    name: 'Whop',
    icon: '/icons/platforms/whop.svg',
    color: '#FF6B00',
    status: 'coming_soon',
    supportsMedia: true,
    supportsVideo: false,
    supportsThreads: false,
    supportsStories: false,
    supportsReels: false,
  },
};

// Active platforms (have developer accounts)
export const ACTIVE_PLATFORMS: PlatformId[] = [
  'instagram', 'youtube', 'tiktok', 'facebook', 'threads', 'linkedin',
];

// Coming soon platforms (show in UI but greyed out)
// Removed: google_business, dribbble, hashnode, kick, skool, devto, slack, reddit, whop
export const COMING_SOON_PLATFORMS: PlatformId[] = [
  'twitter', 'discord', 'pinterest', 'twitch',
];

// ── Platform Logo React component helper ──
// Use: <PlatformLogo platformId="instagram" size={24} />
// This renders real SVG brand icons, NOT emojis

// ── VikDash Pricing Plans ──
export const VIKDASH_PLANS: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 20,
    maxChannels: 2,
    maxPostsPerMonth: 100,
    features: [
      '2 channels',
      '100 posts per month',
      'Calendar views (Day/Week/Month)',
      'Marko AI copilot',
      'Post scheduling',
      'Save as draft',
      'Dark / Light mode',
      'Basic analytics',
      'Post preview',
      'Tags',
    ],
  },
  {
    id: 'basic',
    name: 'Basic',
    price: 49,
    maxChannels: 5,
    maxPostsPerMonth: -1,
    features: [
      '5 channels',
      'Unlimited posts per month',
      'Everything in Starter',
      'Advanced Picture Editor',
      'Marko AI copilot',
      'Cross posting',
      'Post comments',
      'Repeated posts',
      'Post delays',
      'Posting sets',
      'Signatures',
      'Analytics',
      'Calendar views',
      'Dark / Light mode',
      'RSS auto-post',
      'Internal Plugs',
    ],
    isPopular: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 99,
    maxChannels: -1,
    maxPostsPerMonth: -1,
    features: [
      'Unlimited channels',
      'Unlimited posts per month',
      'Unlimited team members',
      'Everything in Basic',
      'Advanced Picture Editor',
      'Marko AI copilot',
      'Smart Agent',
      'Custom Integrations',
      'API access',
      'Webhooks',
      'Post comments',
      'Repeated posts',
      'Post delays',
      'Any channel',
      'Cross posting',
      'Internal Plugs',
      'Global Plugs',
      'Advanced Analytics',
      'Customer groups',
      'Calendar views',
      'Dark / Light mode',
      'RSS auto-post',
      'Posting sets',
      'Signatures',
    ],
  },
];
