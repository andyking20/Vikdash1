'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Home, LayoutDashboard, Building2, FileText, Search, Bot,
    Activity, LineChart, Database, Send, Zap, Menu, ChevronDown, CalendarDays, Trash2
} from 'lucide-react';
import { useMobileMenu } from '@/components/MobileMenuProvider';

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
    const { isMobileMenuOpen, closeMobileMenu, isMobile } = useMobileMenu();

    const toggleSection = (section: string) => {
        setExpandedSections(prev =>
            prev.includes(section)
                ? prev.filter(s => s !== section)
                : [...prev, section]
        );
    };

    // Close mobile menu when navigating
    const handleNavClick = () => {
        if (isMobile) closeMobileMenu();
    };

    const mainNavItems: NavItem[] = [
        { icon: <HomeIcon />, label: 'Home', href: '/' },
        { icon: <InsightsIcon />, label: 'Insights', href: '/insights' },
        { icon: <SpacesIcon />, label: 'Workplaces', href: '/spaces' },
        { icon: <ReportsIcon />, label: 'Reports', href: '/reports' },
        { icon: <AnalyzerIcon />, label: 'Public Analyzer', href: '/public/analyzer', badge: 'Free' },
        { icon: <MarkoIcon />, label: 'Marko AI', href: '/marko', badge: 'AI' },
        { icon: <ScheduleIcon />, label: 'Scheduler', href: '/schedule' }
    ];

    const adsItems: NavItem[] = [
        { icon: <OverviewIcon />, label: 'Overview', href: '/overview' },
        { icon: <MetricsIcon />, label: 'Metrics', href: '/metrics' },
    ];

    const dataItems: NavItem[] = [
        { icon: <SourcesIcon />, label: 'Sources', href: '/sources' },
        { icon: <DestinationsIcon />, label: 'Destinations', href: '/destinations' },
    ];

    const subItems: NavItem[] = [
        { icon: <GrowthPlanIcon />, label: 'Subscriptions', href: '/growth-plan' },
        { icon: <HomeIcon />, label: 'Profile', href: '/settings' },
    ];

    return (
        <>
            {/* Mobile backdrop */}
            {isMobile && (
                <div
                    className={`sidebar-backdrop ${isMobileMenuOpen ? 'active' : ''}`}
                    onClick={closeMobileMenu}
                />
            )}
            <aside className={`sidebar ${collapsed && !isMobile ? 'collapsed' : ''} ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
                <div className="sidebar-header">
                    <Link href="/" className="sidebar-logo" onClick={handleNavClick}>
                        <video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline className="logo-icon" style={{ borderRadius: '8px', width: '36px', height: '36px', objectFit: 'contain' }} />
                        <img src="/vikdash-wordmark-new.png" alt="VIKDASH" className="logo-text" style={{ height: '28px', objectFit: 'contain', marginLeft: '-4px' }} />
                    </Link>
                    {!isMobile && (
                        <button
                            className="sidebar-toggle"
                            onClick={() => setCollapsed(!collapsed)}
                            aria-label="Toggle sidebar"
                        >
                            <MenuIcon />
                        </button>
                    )}
                    {isMobile && (
                        <button
                            className="sidebar-toggle"
                            onClick={closeMobileMenu}
                            aria-label="Close sidebar"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                        </button>
                    )}
                </div>

                <nav className="sidebar-nav">
                    {/* Main Navigation */}
                    <div className="nav-section">
                        {mainNavItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`nav-link ${pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href)) ? 'glass-nav-active' : ''}`}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '12px', marginBottom: '4px',
                                    background: pathname === item.href ? 'inherit' : 'transparent',
                                    transition: 'all 0.2s',
                                }}
                                onMouseEnter={e => { if (pathname !== item.href) e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
                                onMouseLeave={e => { if (pathname !== item.href) e.currentTarget.style.background = 'transparent' }}
                                onClick={handleNavClick}
                            >
                                <span className="nav-link-icon">{item.icon}</span>
                                <span className="nav-link-text">{item.label}</span>
                                {item.badge && (
                                    <span className={`nav-badge ${item.badge === 'New' || item.badge === 'AI' ? 'new' : ''}`} style={item.badge === 'Free' ? { background: '#444', color: '#fff' } : {}}>{item.badge}</span>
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
                                className={`nav-link ${pathname === item.href ? 'glass-nav-active' : ''}`}
                                style={{ padding: '10px 16px', borderRadius: '12px', marginBottom: '2px', transition: 'all 0.2s' }}
                                onMouseEnter={e => { if (pathname !== item.href) e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
                                onMouseLeave={e => { if (pathname !== item.href) e.currentTarget.style.background = 'transparent' }}
                                onClick={handleNavClick}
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
                                className={`nav-link ${pathname === item.href ? 'glass-nav-active' : ''}`}
                                style={{ padding: '10px 16px', borderRadius: '12px', marginBottom: '2px', transition: 'all 0.2s' }}
                                onMouseEnter={e => { if (pathname !== item.href) e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
                                onMouseLeave={e => { if (pathname !== item.href) e.currentTarget.style.background = 'transparent' }}
                                onClick={handleNavClick}
                            >
                                <span className="nav-link-icon">{item.icon}</span>
                                <span className="nav-link-text">{item.label}</span>
                            </Link>
                        ))}
                    </div>

                    <div className="nav-section">
                        {subItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`nav-link ${pathname === item.href ? 'glass-nav-active' : ''}`}
                                style={{ padding: '10px 16px', borderRadius: '12px', marginBottom: '2px', transition: 'all 0.2s' }}
                                onMouseEnter={e => { if (pathname !== item.href) e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
                                onMouseLeave={e => { if (pathname !== item.href) e.currentTarget.style.background = 'transparent' }}
                                onClick={handleNavClick}
                            >
                                <span className="nav-link-icon">{item.icon}</span>
                                <span className="nav-link-text">{item.label}</span>
                            </Link>
                        ))}
                    </div>
                </nav>
            </aside>
        </>
    );
};

// Icons
const HomeIcon = () => <Home size={20} />;
const InsightsIcon = () => <LayoutDashboard size={20} />;
const SpacesIcon = () => <Building2 size={20} />;
const ReportsIcon = () => <FileText size={20} />;
const AnalyzerIcon = () => <Search size={20} />;
const MarkoIcon = () => <img src="/icons/marko-logo.png" alt="Marko" style={{ width: '20px', height: '20px', objectFit: 'contain' }} />;
const OverviewIcon = () => <Activity size={20} />;
const MetricsIcon = () => <LineChart size={20} />;
const SourcesIcon = () => <Database size={20} />;
const DestinationsIcon = () => <Send size={20} />;
const GrowthPlanIcon = () => <Zap size={20} />;
const ScheduleIcon = () => <CalendarDays size={20} />;
const MenuIcon = () => <Menu size={20} />;
const ChevronIcon = ({ expanded }: { expanded: boolean }) => (
    <ChevronDown
        size={16}
        style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
    />
);

export default Sidebar;
