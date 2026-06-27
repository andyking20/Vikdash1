import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { ClientProviders } from "@/components/ClientProviders";

export const metadata: Metadata = {
  metadataBase: new URL('https://vikdash.com'),
  title: {
    default: "WeDash (VikDash) — AI Marketing Intelligence Platform",
    template: "%s | WeDash (VikDash)",
  },
  description: "The ultimate AI marketing intelligence platform. Unify your analytics, track real-time social performance, and generate automated reports with WeDash (VikDash).",
  keywords: "marketing AI, AI marketing intelligence, marketing analytics, social intelligence, AI dashboard, ad performance, ROAS, marketing insights, social media analytics, marketing automation, campaign optimization, VikDash, WeDash",
  authors: [{ name: "WeDash (VikDash)", url: "https://vikdash.com" }],
  creator: "WeDash (VikDash)",
  publisher: "WeDash (VikDash)",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://vikdash.com',
  },
  icons: {
    icon: '/vikdash-logo.png',
    apple: '/vikdash-logo.png',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://vikdash.com',
    siteName: 'WeDash (VikDash)',
    title: 'WeDash (VikDash) — AI Marketing Intelligence Platform',
    description: 'The ultimate AI marketing intelligence platform. Unify your analytics, track real-time social performance, and generate automated reports with WeDash (VikDash).',
    images: [
      {
        url: '/vikdash-logo.png',
        width: 512,
        height: 512,
        alt: 'WeDash (VikDash) — AI Marketing Intelligence Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'WeDash (VikDash) — AI Marketing Intelligence Platform',
    description: 'The ultimate AI marketing intelligence platform. Unify your analytics, track real-time social performance, and generate automated reports.',
    images: ['/vikdash-logo.png'],
    creator: '@vikdash',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script id="google-tag-manager" dangerouslySetInnerHTML={{ __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-5PPSGHC6');` }}></script>

        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              "name": "WeDash (VikDash)",
              "applicationCategory": "BusinessApplication",
              "operatingSystem": "Web",
              "url": "https://vikdash.com",
              "description": "AI-native marketing intelligence platform. Unify analytics, track social performance, and generate automated reports.",
              "offers": {
                "@type": "Offer",
                "price": "0",
                "priceCurrency": "USD",
                "description": "Free tier available"
              },
              "author": {
                "@type": "Organization",
                "name": "WeDash (VikDash)",
                "url": "https://vikdash.com",
                "logo": "https://vikdash.com/vikdash-logo.png",
                "sameAs": [
                  "https://x.com/vikdash"
                ]
              },
              "aggregateRating": {
                "@type": "AggregateRating",
                "ratingValue": "4.8",
                "ratingCount": "150"
              }
            }),
          }}
        />

        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes" />
        <meta name="tiktok-developers-site-verification" content="6phbgyT27etiR2dvGmQLHf8UOFtyamg8" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="facebook-domain-verification" content="wehc0v9ixyvdwcpk2u4n7pfgysih19" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning>
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe 
            src="https://www.googletagmanager.com/ns.html?id=GTM-5PPSGHC6"
            height="0" 
            width="0" 
            style={{ display: 'none', visibility: 'hidden' }} 
          />
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
