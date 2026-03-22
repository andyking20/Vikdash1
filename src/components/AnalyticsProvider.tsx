'use client';

import { useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { pushToDataLayer } from '@/lib/gtm';

function RouteChangeListener() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  useEffect(() => {
    if (pathname) {
      const url = searchParams?.toString()
        ? `${pathname}?${searchParams.toString()}`
        : pathname;

      // Small timeout to allow Next.js Head/Metadata to update document.title
      const timeoutId = setTimeout(() => {
        // Send page_view to GTM DataLayer
        pushToDataLayer('page_view', {
          page_path: url,
          page_location: window.location.href,
          page_title: document.title,
          user_id: session?.user?.email || undefined,
        });

        // Some tracking setups might expect a custom 'vpv' (Virtual Page View) event
        pushToDataLayer('vpv', {
          pageUrl: url,
          pageTitle: document.title,
          userId: session?.user?.email || undefined,
        });
      }, 150);

      return () => clearTimeout(timeoutId);
    }
  }, [pathname, searchParams, session]);

  return null;
}

export function AnalyticsProvider() {
  return (
    <Suspense fallback={null}>
      <RouteChangeListener />
    </Suspense>
  );
}
