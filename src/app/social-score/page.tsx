'use client';

import React, { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import SocialScoreModal from '@/components/SocialScoreModal';

export default function SocialScorePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    // GA: track page view via dataLayer
    if (typeof window !== 'undefined' && (window as any).dataLayer) {
      (window as any).dataLayer.push({
        event: 'social_score_page_view',
        page_path: '/social-score',
        page_title: 'Social Score',
      });
    }
  }, []);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login?redirect=/social-score');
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
