'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface MobileMenuContextType {
    isMobileMenuOpen: boolean;
    toggleMobileMenu: () => void;
    closeMobileMenu: () => void;
    isMobile: boolean;
    isSidebarCollapsed: boolean;
    toggleSidebar: () => void;
}

const MobileMenuContext = createContext<MobileMenuContextType>({
    isMobileMenuOpen: false,
    toggleMobileMenu: () => { },
    closeMobileMenu: () => { },
    isMobile: false,
    isSidebarCollapsed: false,
    toggleSidebar: () => { },
});

export const useMobileMenu = () => useContext(MobileMenuContext);

export const MobileMenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

    useEffect(() => {
        const checkMobile = () => {
            const mobile = window.innerWidth <= 768;
            setIsMobile(mobile);
            if (mobile) {
                setIsMobileMenuOpen(false);
            }
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const toggleMobileMenu = useCallback(() => {
        setIsMobileMenuOpen(prev => !prev);
    }, []);

    const closeMobileMenu = useCallback(() => {
        setIsMobileMenuOpen(false);
    }, []);

    const toggleSidebar = useCallback(() => {
        setIsSidebarCollapsed(prev => !prev);
    }, []);

    // Lock body scroll when mobile menu is open
    useEffect(() => {
        if (isMobileMenuOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [isMobileMenuOpen]);

    // Sync sidebar collapsed state to body for CSS-only handling across all pages
    useEffect(() => {
        if (isSidebarCollapsed) {
            document.body.setAttribute('data-sidebar-hidden', 'true');
        } else {
            document.body.removeAttribute('data-sidebar-hidden');
        }
        return () => { document.body.removeAttribute('data-sidebar-hidden'); };
    }, [isSidebarCollapsed]);

    return (
        <MobileMenuContext.Provider value={{ isMobileMenuOpen, toggleMobileMenu, closeMobileMenu, isMobile, isSidebarCollapsed, toggleSidebar }}>
            {children}
        </MobileMenuContext.Provider>
    );
};
