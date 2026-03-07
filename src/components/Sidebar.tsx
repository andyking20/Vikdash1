'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Home, LayoutDashboard, Building2, FileText, Search, Bot,
    Activity, LineChart, Database, Send, Zap, Menu, ChevronDown
} from 'lucide-react';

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
            label: 'Workplaces',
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
                    <img src="/logo.png" alt="VikDash" className="logo-icon" />
                    <img src="/vikdash-text.png" alt="VIKDASH" className="logo-text" style={{ height: '28px', objectFit: 'contain', marginLeft: '-4px' }} />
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
const HomeIcon = () => <Home size={20} />;
const InsightsIcon = () => <LayoutDashboard size={20} />;
const SpacesIcon = () => <Building2 size={20} />;
const ReportsIcon = () => <FileText size={20} />;
const AnalyzerIcon = () => <Search size={20} />;
const MarkoIcon = () => <Bot size={20} />;
const OverviewIcon = () => <Activity size={20} />;
const MetricsIcon = () => <LineChart size={20} />;
const SourcesIcon = () => <Database size={20} />;
const DestinationsIcon = () => <Send size={20} />;
const GrowthPlanIcon = () => <Zap size={20} />;
const MenuIcon = () => <Menu size={20} />;
const ChevronIcon = ({ expanded }: { expanded: boolean }) => (
    <ChevronDown
        size={16}
        style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
    />
);

export default Sidebar;
