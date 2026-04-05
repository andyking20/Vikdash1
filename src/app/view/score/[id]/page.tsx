'use client';

import { useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';

// Backward compatibility: redirect old /view/score/[id] URLs to new /social-score/share/[id]
export default function OldScoreRedirect() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const id = params?.id as string;
    const query = searchParams?.toString();
    const newUrl = `/social-score/share/${id}${query ? `?${query}` : ''}`;
    router.replace(newUrl);
  }, [params, searchParams, router]);

  return (
    <div style={{ minHeight: '100vh', background: '#0F0F0F', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
      <p>Redirecting...</p>
    </div>
  );
}
