'use client';

import React, { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import SocialScoreModal from '@/components/SocialScoreModal';

export default function SocialScorePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    // GA: track page view via dataLayer (for GTM) + gtag virtual pageview
    if (typeof window !== 'undefined') {
      // GTM dataLayer push
      (window as any).dataLayer = (window as any).dataLayer || [];
      (window as any).dataLayer.push({
        event: 'page_view',
        page_path: '/social-score',
        page_title: 'Social Score',
        page_location: window.location.href,
      });

      // Also push custom event for tracking
      (window as any).dataLayer.push({
        event: 'social_score_page_view',
        page_path: '/social-score',
        page_title: 'Social Score',
      });
    }
  }, []);

  // Redirect to HOMEPAGE if not authenticated (not login page)
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div style={{ minHeight: '100vh', background: '#0F0F0F', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#fff', fontSize: '18px' }}>Loading...</div>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#0F0F0F' }}>
      <SocialScoreModal isOpen={true} onClose={() => router.push('/')} />
    </div>
  );
}
