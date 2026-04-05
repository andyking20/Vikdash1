import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Social Score Card | VikDash Social Intelligence',
  description: 'View this Social Score — Discover your global social media ranking across Instagram, YouTube, Facebook, Twitter & TikTok. Powered by VikDash Social Intelligence & Marko AI.',
  openGraph: {
    title: 'Social Score Card | VikDash',
    description: 'Discover your global social media ranking. Analyze followers, engagement & influence across all platforms. Powered by VikDash Social Intelligence.',
    url: 'https://vikdash.com/view/score',
    siteName: 'VikDash',
    images: [
      {
        url: 'https://vikdash.com/og-social-score.png',
        width: 1200,
        height: 630,
        alt: 'VikDash Social Score',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Social Score Card | VikDash',
    description: 'Discover your global social media ranking across all platforms. Powered by VikDash Social Intelligence.',
    images: ['https://vikdash.com/og-social-score.png'],
  },
};

export default function ScoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
