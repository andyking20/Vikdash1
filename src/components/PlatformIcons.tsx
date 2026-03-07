'use client';

import React from 'react';

interface PlatformIconProps {
    size?: number;
    className?: string;
}

// Google "G" Logo (multi-color)
export const GoogleIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
);

// Google Ads — official triangle/dot logo
export const GoogleAdsIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M3.31 16.06l5.34-9.25c.4-.69 1.28-.93 1.97-.53l3.03 1.75L5.75 22 3.31 20.59c-1.02-.59-1.37-1.89-.78-2.91l.78-1.62z" fill="#FBBC04" />
        <path d="M20.69 16.06l-5.34-9.25c-.4-.69-.18-1.58.5-1.97l2.52-1.46c.69-.4 1.58-.16 1.97.53l5.34 9.25c.4.69.16 1.58-.53 1.97l-2.52 1.46c-.69.4-1.58.16-1.94-.53z" fill="#4285F4" />
        <circle cx="5.5" cy="19.5" r="3" fill="#34A853" />
    </svg>
);

// Facebook
export const FacebookIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#1877F2">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
);

// Instagram (gradient)
export const InstagramIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24">
        <defs>
            <radialGradient id="ig-grad-r1" cx="30%" cy="107%" r="150%">
                <stop offset="0%" stopColor="#fdf497" />
                <stop offset="5%" stopColor="#fdf497" />
                <stop offset="45%" stopColor="#fd5949" />
                <stop offset="60%" stopColor="#d6249f" />
                <stop offset="90%" stopColor="#285AEB" />
            </radialGradient>
        </defs>
        <path fill="url(#ig-grad-r1)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
);

// YouTube
export const YouTubeIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#FF0000">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
);

// TikTok
export const TikTokIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" fill="white" />
    </svg>
);

// X (Twitter)
export const XTwitterIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="white">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
);

// Shopify — proper bag icon
export const ShopifyIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 256 292">
        <path d="M223.774 57.34c-.201-1.46-1.48-2.268-2.537-2.357-1.055-.088-23.383-1.743-23.383-1.743s-15.507-15.395-17.209-17.099c-1.703-1.703-5.029-1.185-6.32-.828-.183.053-3.386 1.043-8.678 2.68-5.18-14.906-14.322-28.604-30.405-28.604-.444 0-.901.018-1.358.044C129.31 3.407 123.94.007 119.468.007 78.768.007 59.12 51.023 52.72 76.885c-16.616 5.152-28.424 8.807-29.838 9.268-9.302 2.918-9.593 3.209-10.808 11.903C11.048 105.212.007 191.854.007 191.854l166.96 31.275 90.666-22.252s-33.513-141.268-33.86-143.537zM156.49 40.848l-14.019 4.339c-.005-3.028-.301-7.456-1.283-12.476 12.601 2.404 16.767 10.527 15.302 8.137zm-24.39 7.549l-30.177 9.352c5.816-22.422 16.724-33.271 26.227-37.324 3.803 7.793 4.214 19.217 3.95 27.972zm-18.164-35.97c1.711 0 3.188.527 4.48 1.553-12.542 5.898-25.979 20.755-31.689 50.417l-23.86 7.378C69.396 47.704 84.574 12.427 113.936 12.427z" fill="#95BF47" />
        <path d="M221.237 54.983c-1.055-.088-23.383-1.743-23.383-1.743s-15.507-15.395-17.209-17.099c-.637-.634-1.496-.959-2.394-1.099l-12.527 255.593 90.666-22.252s-33.513-141.268-33.86-143.537c-.198-1.46-1.478-2.268-2.535-2.357l.242-.506z" fill="#5E8E3E" />
        <path d="M128.56 102.063l-10.935 32.4s-12.1-6.395-26.832-6.395c-21.747 0-22.833 13.643-22.833 17.09 0 18.792 48.991 25.99 48.991 70.064 0 34.66-21.962 56.97-51.585 56.97-35.537 0-53.722-22.104-53.722-22.104l9.517-31.385s18.706 16.055 34.478 16.055c10.317 0 14.574-8.127 14.574-14.065 0-24.548-40.21-25.645-40.21-65.918 0-33.89 24.348-66.729 73.479-66.729 18.904 0 25.078 5.018 25.078 5.018z" fill="white" />
    </svg>
);

// Stripe
export const StripeIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#635BFF">
        <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z" />
    </svg>
);

// Slack (multi-color)
export const SlackIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24">
        <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313z" fill="#E01E5A" />
        <path d="M8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312z" fill="#36C5F0" />
        <path d="M18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.27 0a2.528 2.528 0 0 1-2.522 2.521 2.528 2.528 0 0 1-2.52-2.521V2.522A2.528 2.528 0 0 1 15.165 0a2.528 2.528 0 0 1 2.521 2.522v6.312z" fill="#2EB67D" />
        <path d="M15.165 18.956a2.528 2.528 0 0 1 2.521 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.27a2.527 2.527 0 0 1-2.52-2.522 2.527 2.527 0 0 1 2.52-2.52h6.313A2.528 2.528 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.521h-6.313z" fill="#ECB22E" />
    </svg>
);

// Telegram
export const TelegramIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="12" fill="#2AABEE" />
        <path d="M5.432 11.873l11.36-4.608c.527-.19.99.128.818.927l-1.933 9.104c-.144.643-.523.8-1.058.498l-2.93-2.159-1.413 1.36c-.157.157-.288.288-.59.288l.21-2.99 5.44-4.916c.237-.21-.052-.327-.366-.117l-6.726 4.234-2.898-.904c-.63-.197-.643-.63.132-.934z" fill="white" />
    </svg>
);

// Google Analytics 4 — official orange/yellow analytics icon
export const GoogleAnalyticsIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M20.5 2h-2c-.828 0-1.5.672-1.5 1.5v17c0 .828.672 1.5 1.5 1.5h2c.828 0 1.5-.672 1.5-1.5v-17c0-.828-.672-1.5-1.5-1.5z" fill="#F9AB00" />
        <path d="M12.5 9h-2c-.828 0-1.5.672-1.5 1.5v10c0 .828.672 1.5 1.5 1.5h2c.828 0 1.5-.672 1.5-1.5v-10c0-.828-.672-1.5-1.5-1.5z" fill="#E37400" />
        <circle cx="4.5" cy="19.5" r="2.5" fill="#E37400" />
    </svg>
);

// Google Search Console
export const GoogleSearchConsoleIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="#4285F4" strokeWidth="2.5" />
        <line x1="15.5" y1="15.5" x2="21" y2="21" stroke="#4285F4" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
);

// Google My Business
export const GoogleMyBusinessIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#4285F4" />
        <circle cx="12" cy="9" r="2.5" fill="white" />
    </svg>
);

// Google Sheets
export const GoogleSheetsIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6z" fill="#0F9D58" />
        <path d="M14 2v6h6" fill="#87CEAC" opacity="0.5" />
        <rect x="7" y="12" width="10" height="1.5" fill="white" rx=".5" opacity="0.9" />
        <rect x="7" y="15" width="10" height="1.5" fill="white" rx=".5" opacity="0.9" />
        <rect x="7" y="18" width="6" height="1.5" fill="white" rx=".5" opacity="0.9" />
    </svg>
);

// Excel
export const ExcelIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <rect x="14" y="1" width="9" height="22" rx="1" fill="#185C37" />
        <rect x="14" y="5" width="8" height="3" fill="#21A366" fillOpacity="0.4" />
        <rect x="14" y="10" width="8" height="3" fill="#21A366" fillOpacity="0.4" />
        <rect x="14" y="15" width="8" height="3" fill="#21A366" fillOpacity="0.4" />
        <path d="M1 3.5C1 2.672 1.672 2 2.5 2H14v20H2.5c-.828 0-1.5-.672-1.5-1.5v-17z" fill="#185C37" />
        <path d="M5 8l2.5 4L5 16h2l1.5-2.7L10 16h2l-2.5-4L12 8h-2L8.5 10.7 7 8H5z" fill="white" />
    </svg>
);

// Reddit
export const RedditIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#FF4500">
        <circle cx="12" cy="12" r="12" />
        <path d="M19.5 12.5c0-.83-.67-1.5-1.5-1.5-.4 0-.75.16-1.01.41C15.83 10.56 14.22 10 12.5 10l.91-4.27 2.92.63c.03.55.48 1 1.04 1 .58 0 1.04-.47 1.04-1.04 0-.58-.47-1.04-1.04-1.04-.4 0-.76.23-.92.57l-3.27-.7a.26.26 0 0 0-.3.2l-1.02 4.77c-1.72.02-3.33.58-4.48 1.44A1.5 1.5 0 0 0 6 10.97c-.83 0-1.5.67-1.5 1.5 0 .6.35 1.11.85 1.35-.02.15-.03.3-.03.45 0 2.42 2.87 4.38 6.42 4.38s6.42-1.96 6.42-4.38c0-.16-.01-.31-.04-.46.5-.24.88-.76.88-1.31z" fill="white" />
        <circle cx="9.5" cy="13.3" r="1.05" fill="#FF4500" />
        <circle cx="14.5" cy="13.3" r="1.05" fill="#FF4500" />
        <path d="M9.75 16c.73.73 2.06.79 2.25.79s1.52-.06 2.25-.79a.16.16 0 0 0-.21-.24c-.6.47-1.37.53-2.04.53s-1.44-.06-2.04-.53a.16.16 0 0 0-.21.24z" fill="#FF4500" />
    </svg>
);

// Snapchat — proper ghost icon
export const SnapchatIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M12 2c-2.43 0-4.42 1.35-5.2 3.5-.28.78-.33 1.74-.25 2.76.02.33.05.66.08.97-.42-.05-.82-.18-1.09-.34-.13-.08-.29-.11-.44-.06-.25.08-.42.29-.42.56 0 .33.2.63.52.78.18.08.38.15.59.2.21.06.43.11.54.17.15.09.2.19.17.34-.1.43-.39.82-.78 1.23-.45.47-1.03.87-1.55 1.14-.2.1-.35.17-.45.23-.24.15-.37.32-.38.55-.02.29.2.54.54.65.13.04.28.07.44.08.22.02.44-.01.66-.07.27-.07.4.02.56.24.18.24.37.5.73.68.43.22.94.27 1.45.32.2.02.4.04.57.07.11.03.16.1.13.25-.11.5-.69.87-1.5 1.55-.22.18-.08.52.2.52h8.76c.28 0 .42-.34.2-.52-.81-.68-1.39-1.05-1.5-1.55-.03-.15.02-.22.13-.25.17-.03.37-.05.57-.07.51-.05 1.02-.1 1.45-.32.36-.18.55-.44.73-.68.16-.22.29-.31.56-.24.22.06.44.09.66.07.16 0 .31-.04.44-.08.34-.11.56-.36.54-.65-.01-.23-.14-.4-.38-.55-.1-.06-.25-.13-.45-.23-.52-.27-1.1-.67-1.55-1.14-.39-.41-.68-.8-.78-1.23-.03-.15.02-.25.17-.34.11-.06.33-.11.54-.17.21-.05.41-.12.59-.2.32-.15.52-.45.52-.78 0-.27-.17-.48-.42-.56-.15-.05-.31-.02-.44.06-.27.16-.67.29-1.09.34.03-.31.06-.64.08-.97.08-1.02.03-1.98-.25-2.76C16.42 3.35 14.43 2 12 2z" fill="#FFFC00" stroke="#333" strokeWidth="0.5" />
    </svg>
);

// Google Local Services Ads
export const GoogleLocalServicesIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
);
// Google Drive
export const GoogleDriveIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M7.71 3.502L1.15 14.782l3.44 5.956 6.56-11.28-3.44-5.956z" fill="#0066DA" />
        <path d="M11.59 13.558l-3.44 5.956 9.7 0.003L21.29 13.56l-9.7-0.002z" fill="#00AC47" />
        <path d="M16.29 3.502l6.56 11.28-3.44 5.956-6.56-11.28 3.44-5.956z" fill="#FFBA00" />
    </svg>
);

// Gmail / Email
export const EmailIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M22 6.98a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10.04a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6.98z" fill="#EA4335" />
        <path d="M22 6.98l-10 7-10-7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

// WhatsApp
export const WhatsAppIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#25D366">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.414 0 .018 5.396.015 12.032c0 2.12.554 4.189 1.605 6.039l-1.706 6.234 6.38-1.674c1.777.969 3.785 1.48 5.83 1.481h.005c6.634 0 12.032-5.396 12.035-12.032a11.762 11.762 0 00-3.441-8.506z" />
    </svg>
);

// Messenger
export const MessengerIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M12 2C6.34 2 2 6.14 2 11.23c0 2.91 1.4 5.51 3.58 7.23V22l3.41-1.87c.94.26 1.94.4 3.01.4 5.66 0 10-4.14 10-9.23S17.66 2 12 2zm1.14 11.58L10.43 10.9l-4.14 2.68 4.54-4.83 2.71 2.68 4.14-2.68-4.54 4.83z" fill="#0084FF" />
    </svg>
);

// Microsoft Teams
export const TeamsIcon = ({ size = 24 }: PlatformIconProps) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M12.5 14.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 13s0-4 5-4 5 4 5 4v3H2v-3z" fill="#6264A7" />
        <path d="M18.5 13a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 12s0-3 4-3 4 3 4 3v2h-8v-2z" fill="#464775" />
    </svg>
);

// Map platform name to icon component — universal lookup
export const getPlatformIcon = (platformName: string, size: number = 24): React.ReactNode => {
    const name = platformName.toLowerCase().trim();

    // Google platforms
    if (name === 'google ads') return <GoogleAdsIcon size={size} />;
    if (name.includes('google analytics') || name === 'ga4') return <GoogleAnalyticsIcon size={size} />;
    if (name.includes('search console') || name === 'gsc') return <GoogleSearchConsoleIcon size={size} />;
    if (name.includes('my business') || name === 'gmb') return <GoogleMyBusinessIcon size={size} />;
    if (name.includes('google sheets')) return <GoogleSheetsIcon size={size} />;
    if (name.includes('local services')) return <GoogleLocalServicesIcon size={size} />;

    // Facebook / Meta
    if (name.includes('facebook')) return <FacebookIcon size={size} />;

    // Instagram
    if (name.includes('instagram')) return <InstagramIcon size={size} />;

    // YouTube
    if (name.includes('youtube')) return <YouTubeIcon size={size} />;

    // TikTok
    if (name.includes('tiktok')) return <TikTokIcon size={size} />;

    // X (Twitter)
    if (name.includes('twitter') || name === 'x (twitter)' || name === 'twitter / x' || name === 'x') return <XTwitterIcon size={size} />;

    // Shopify
    if (name.includes('shopify')) return <ShopifyIcon size={size} />;

    // Stripe
    if (name.includes('stripe')) return <StripeIcon size={size} />;

    // Slack
    if (name.includes('slack')) return <SlackIcon size={size} />;

    // Telegram
    if (name.includes('telegram')) return <TelegramIcon size={size} />;

    // Reddit
    if (name.includes('reddit')) return <RedditIcon size={size} />;

    // Snapchat
    if (name.includes('snapchat')) return <SnapchatIcon size={size} />;

    // Excel
    if (name.includes('excel')) return <ExcelIcon size={size} />;

    if (name.includes('google drive')) return <GoogleDriveIcon size={size} />;
    if (name.includes('email') || name.includes('gmail')) return <EmailIcon size={size} />;
    if (name.includes('whatsapp')) return <WhatsAppIcon size={size} />;
    if (name.includes('messenger')) return <MessengerIcon size={size} />;
    if (name.includes('teams')) return <TeamsIcon size={size} />;

    // Default fallback
    return <GoogleIcon size={size} />;
};
