// ═══════════════════════════════════════════════════════════════
// Adapter Registry — Central hub for all platform adapters
// Add new platforms here with a single line.
// ═══════════════════════════════════════════════════════════════

import { PlatformAdapter } from '../platform-adapter';
import { YouTubeAdapter } from './youtube';
import { InstagramAdapter } from './instagram';
import { TikTokAdapter } from './tiktok';
import { TwitterAdapter } from './twitter';
import { FacebookAdapter } from './facebook';

const adapters: Record<string, PlatformAdapter> = {
    youtube: new YouTubeAdapter(),
    instagram: new InstagramAdapter(),
    tiktok: new TikTokAdapter(),
    twitter: new TwitterAdapter(),
    x: new TwitterAdapter(),
    facebook: new FacebookAdapter(),
};

export function getAdapter(platform: string): PlatformAdapter | null {
    return adapters[platform.toLowerCase()] || null;
}

export function getAllPlatforms(): string[] {
    return ['youtube', 'instagram', 'tiktok', 'twitter', 'facebook'];
}

// Auto-detect platform from URL
export function detectPlatform(input: string): string | null {
    const lower = input.toLowerCase();
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
    if (lower.includes('instagram.com')) return 'instagram';
    if (lower.includes('tiktok.com')) return 'tiktok';
    if (lower.includes('twitter.com') || lower.includes('x.com')) return 'twitter';
    if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'facebook';
    return null;
}
