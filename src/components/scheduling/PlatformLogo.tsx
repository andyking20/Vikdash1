'use client';

// ============================================================
// VikDash — Platform Logo Component
// Renders real SVG brand logos for all platforms
// © VikDash. All rights reserved.
// ============================================================

import React from 'react';
import Image from 'next/image';
import { PLATFORM_CONFIGS } from '@/types/scheduling';
import type { PlatformId } from '@/types/scheduling';

interface PlatformLogoProps {
  platformId: PlatformId;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

export default function PlatformLogo({ platformId, size = 24, className, style }: PlatformLogoProps) {
  const config = PLATFORM_CONFIGS[platformId];
  if (!config) return null;

  return (
    <img
      src={config.icon}
      alt={config.name}
      width={size}
      height={size}
      className={className}
      style={{
        borderRadius: '4px',
        objectFit: 'cover',
        flexShrink: 0,
        ...style,
      }}
    />
  );
}
