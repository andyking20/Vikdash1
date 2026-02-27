'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

const MarkoSearch: React.FC = () => {
    const router = useRouter();

    const handleClick = () => {
        router.push('/marko');
    };

    return (
        <div
            className="rocky-search"
            onClick={handleClick}
            style={{ cursor: 'pointer' }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick(); }}
        >
            <span className="rocky-search-icon">
                <SearchIcon />
            </span>
            <span
                className="rocky-search-input"
                style={{
                    color: 'var(--text-muted)',
                    fontSize: '13px',
                    pointerEvents: 'none',
                    userSelect: 'none',
                }}
            >
                Ask Marko anything... &apos;Why did ROAS drop yesterday?&apos;
            </span>
            <div className="rocky-search-shortcut">
                <span className="shortcut-key">ctrl</span>
                <span className="shortcut-key">K</span>
            </div>
        </div>
    );
};

const SearchIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" />
        <path d="M21 21L16.65 16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
);

export default MarkoSearch;
