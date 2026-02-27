'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavItem {
    icon: React.ReactNode;
    label: string;
    href: string;
    badge?: string;
    children?: NavItem[];
}

const Sidebar: React.FC = () => {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);
    const [expandedSections, setExpandedSections] = useState<string[]>(['ads', 'data']);

    const toggleSection = (section: string) => {
        setExpandedSections(prev =>
            prev.includes(section)
                ? prev.filter(s => s !== section)
                : [...prev, section]
        );
    };

    const mainNavItems: NavItem[] = [
        {
            icon: <HomeIcon />,
            label: 'Home',
            href: '/',
        },
        {
            icon: <InsightsIcon />,
            label: 'Insights',
            href: '/insights',
            badge: 'New',
        },
        {
            icon: <SpacesIcon />,
            label: 'Spaces',
            href: '/spaces',
            badge: 'New',
        },
        {
            icon: <ReportsIcon />,
            label: 'Reports',
            href: '/reports',
        },
        {
            icon: <AnalyzerIcon />,
            label: 'Public Analyzer',
            href: '/public/analyzer',
            badge: 'Free',
        },
        {
            icon: <MarkoIcon />,
            label: 'Marko AI',
            href: '/marko',
            badge: 'AI',
        },
    ];

    const adsItems: NavItem[] = [
        {
            icon: <OverviewIcon />,
            label: 'Overview',
            href: '/overview',
        },
        {
            icon: <DimensionsIcon />,
            label: 'Dimensions',
            href: '/dimensions',
        },
        {
            icon: <MetricsIcon />,
            label: 'Metrics',
            href: '/metrics',
        },
    ];

    const dataItems: NavItem[] = [
        {
            icon: <SourcesIcon />,
            label: 'Sources',
            href: '/sources',
        },
        {
            icon: <DestinationsIcon />,
            label: 'Destinations',
            href: '/destinations',
        },
        {
            icon: <GrowthPlanIcon />,
            label: 'Growth Plan',
            href: '/growth-plan',
        },
    ];

    return (
        <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
            <div className="sidebar-header">
                <Link href="/" className="sidebar-logo">
                    <div className="logo-icon">V</div>
                    <span className="logo-text">VikDash</span>
                </Link>
                <button
                    className="sidebar-toggle"
                    onClick={() => setCollapsed(!collapsed)}
                    aria-label="Toggle sidebar"
                >
                    <MenuIcon />
                </button>
            </div>

            <nav className="sidebar-nav">
                {/* Main Navigation */}
                <div className="nav-section">
                    {mainNavItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`nav-link ${pathname === item.href ? 'active' : ''}`}
                        >
                            <span className="nav-link-icon">{item.icon}</span>
                            <span className="nav-link-text">{item.label}</span>
                            {item.badge && (
                                <span className="nav-badge new">{item.badge}</span>
                            )}
                        </Link>
                    ))}
                </div>

                {/* Ads Section */}
                <div className="nav-section">
                    <div
                        className="nav-section-title"
                        onClick={() => toggleSection('ads')}
                        style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                    >
                        <span>Ads</span>
                        <ChevronIcon expanded={expandedSections.includes('ads')} />
                    </div>
                    {expandedSections.includes('ads') && adsItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`nav-link ${pathname === item.href ? 'active' : ''}`}
                        >
                            <span className="nav-link-icon">{item.icon}</span>
                            <span className="nav-link-text">{item.label}</span>
                        </Link>
                    ))}
                </div>

                {/* Data Section */}
                <div className="nav-section">
                    <div
                        className="nav-section-title"
                        onClick={() => toggleSection('data')}
                        style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                    >
                        <span>Data</span>
                        <ChevronIcon expanded={expandedSections.includes('data')} />
                    </div>
                    {expandedSections.includes('data') && dataItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`nav-link ${pathname === item.href ? 'active' : ''}`}
                        >
                            <span className="nav-link-icon">{item.icon}</span>
                            <span className="nav-link-text">{item.label}</span>
                        </Link>
                    ))}
                </div>

                {/* Pinned Section */}
                <div className="sidebar-section">
                    <div className="sidebar-section-header">
                        <span className="sidebar-section-title">Pinned</span>
                        <span className="sidebar-section-count">0</span>
                    </div>
                    <div className="sidebar-section-empty">No pinned items yet</div>
                </div>

                {/* Favorites Section */}
                <div className="sidebar-section">
                    <div className="sidebar-section-header">
                        <span className="sidebar-section-title">Favorites</span>
                        <span className="sidebar-section-count">0</span>
                    </div>
                    <div className="sidebar-section-empty">No favorites yet</div>
                </div>
            </nav>
        </aside>
    );
};

// Icons
const HomeIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3 9L12 2L21 9V20C21 20.5304 20.7893 21.0391 20.4142 21.4142C20.0391 21.7893 19.5304 22 19 22H5C4.46957 22 3.96086 21.7893 3.58579 21.4142C3.21071 21.0391 3 20.5304 3 20V9Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 22V12H15V22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const InsightsIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const SpacesIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2" />
        <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2" />
        <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2" />
        <rect x="14" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2" />
    </svg>
);

const ReportsIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 2V8H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 13H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 17H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M10 9H9H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const OverviewIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 20V10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 20V4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 20V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const DimensionsIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M21 16V8C20.9996 7.6481 20.9071 7.30243 20.7315 6.99765C20.5559 6.69288 20.3037 6.43977 20 6.26L13 2.26C12.6963 2.08021 12.3515 1.98517 12 1.98517C11.6485 1.98517 11.3037 2.08021 11 2.26L4 6.26C3.69626 6.43977 3.44414 6.69288 3.26854 6.99765C3.09294 7.30243 3.00036 7.6481 3 8V16C3.00036 16.3519 3.09294 16.6976 3.26854 17.0023C3.44414 17.3071 3.69626 17.5602 4 17.74L11 21.74C11.3037 21.9198 11.6485 22.0148 12 22.0148C12.3515 22.0148 12.6963 21.9198 13 21.74L20 17.74C20.3037 17.5602 20.5559 17.3071 20.7315 17.0023C20.9071 16.6976 20.9996 16.3519 21 16Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const MetricsIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3 3V21H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19 9L13 15L9 11L3 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const AggregationsIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
        <path d="M12 1V4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 20V23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M4.22 4.22L6.34 6.34" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M17.66 17.66L19.78 19.78" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M1 12H4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M20 12H23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M4.22 19.78L6.34 17.66" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M17.66 6.34L19.78 4.22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

const SourcesIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 11C4.55228 11 5 10.5523 5 10C5 9.44772 4.55228 9 4 9C3.44772 9 3 9.44772 3 10C3 10.5523 3.44772 11 4 11Z" fill="currentColor" stroke="currentColor" strokeWidth="2" />
        <path d="M4 5C4.55228 5 5 4.55228 5 4C5 3.44772 4.55228 3 4 3C3.44772 3 3 3.44772 3 4C3 4.55228 3.44772 5 4 5Z" fill="currentColor" stroke="currentColor" strokeWidth="2" />
        <path d="M4 17C4.55228 17 5 16.5523 5 16C5 15.4477 4.55228 15 4 15C3.44772 15 3 15.4477 3 16C3 16.5523 3.44772 17 4 17Z" fill="currentColor" stroke="currentColor" strokeWidth="2" />
        <path d="M9 4H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M9 10H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M9 16H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

const DestinationsIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke="currentColor" strokeWidth="2" />
        <path d="M16 12L12 8L8 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 16V8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const ExchangeIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M7 16V4M7 4L3 8M7 4L11 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M17 8V20M17 20L21 16M17 20L13 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const GrowthPlanIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const MenuIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 6H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M4 12H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M4 18H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

const ChevronIcon = ({ expanded }: { expanded: boolean }) => (
    <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
    >
        <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const AnalyzerIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" />
        <path d="M21 21L16.65 16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M8 11H14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 8V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

const MarkoIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
        <path d="M8 12C8 9.79 9.79 8 12 8C14.21 8 16 9.79 16 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
        <path d="M12 2V4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 20V22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

export default Sidebar;
