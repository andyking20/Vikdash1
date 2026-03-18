import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "VikDash — Investor Pitch Deck",
  description: "VikDash investor pitch deck — AI-native marketing intelligence platform. Explore our vision, traction, market opportunity, and roadmap.",
  alternates: {
    canonical: 'https://vikdash.com/pitch',
  },
  openGraph: {
    title: "VikDash — Investor Pitch Deck",
    description: "VikDash investor pitch deck — AI-native marketing intelligence platform.",
    url: 'https://vikdash.com/pitch',
    images: [
      {
        url: '/pitch-images/image1.png',
        width: 1920,
        height: 1080,
        alt: 'VikDash Investor Pitch Deck',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VikDash — Investor Pitch Deck',
    description: 'VikDash investor pitch deck — AI-native marketing intelligence platform.',
    images: ['/pitch-images/image1.png'],
  },
};

export default function PitchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
