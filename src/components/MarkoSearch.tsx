'use client';

import React, { useState, useEffect, useRef } from 'react';

interface MarkoSearchProps {
    onOpenModal?: () => void;
}

const MarkoSearch: React.FC<MarkoSearchProps> = ({ onOpenModal }) => {
    const [inputValue, setInputValue] = useState('');
    const [isActive, setIsActive] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                inputRef.current?.focus();
                if (onOpenModal) onOpenModal();
            }
            if (e.key === 'Escape') {
                inputRef.current?.blur();
                setIsActive(false);
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onOpenModal]);

    return (
        <div className={`rocky-search ${isActive ? 'active' : ''}`}>
            <span className="rocky-search-icon">
                <SearchIcon />
            </span>
            <input
                ref={inputRef}
                type="text"
                className="rocky-search-input"
                placeholder="Ask Marko anything... 'Why did ROAS drop yesterday?'"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onFocus={() => {
                    setIsActive(true);
                    if (onOpenModal) onOpenModal();
                }}
                onBlur={() => setIsActive(false)}
            />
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
