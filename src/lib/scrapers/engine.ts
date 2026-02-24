import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ScrapeResult {
    platform: string;
    handle: string;
    display_name?: string;
    avatar_url?: string;
    followers: number;
    following?: number;
    bio?: string;
    verified?: boolean;
    profile_url: string;
    stats?: any;
    raw_json?: any;
    scraped_at: string;
}

export const delay = (min: number, max: number) => {
    const ms = Math.floor(Math.random() * (max - min + 1) + min);
    return new Promise(resolve => setTimeout(resolve, ms));
};

export const parseKMB = (str: string | undefined | null): number => {
    if (!str) return 0;
    const clean = str.replace(/,/g, '').toUpperCase().trim();
    if (clean.endsWith('K')) return parseFloat(clean) * 1000;
    if (clean.endsWith('M')) return parseFloat(clean) * 1000000;
    if (clean.endsWith('B')) return parseFloat(clean) * 1000000000;
    return parseInt(clean) || 0;
};

// Generic stealth HTTP client using Axios instead of Playwright (Due to 0 MB disk space for Chromium)
export const stealthFetch = async (url: string) => {
    const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    // Add residential proxies here for IG/TikTok/X reliability
    // const proxy = process.env.PROXY_URL ? ... : undefined;

    const response = await axios.get(url, { headers, timeout: 15000 });
    return response.data;
};

// Safe JSON API Fetch for oEmbeds/etc
export const safeJsonFetch = async (url: string) => {
    try {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), 8000);
        const response = await fetch(url, { signal: controller.signal });
        clearTimeout(id);
        if (response.ok) return await response.json();
    } catch (e) { }
    return null;
};
