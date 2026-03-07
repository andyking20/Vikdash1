import type { Metadata } from "next";
import "./globals.css";
import { ClientProviders } from "@/components/ClientProviders";

export const metadata: Metadata = {
  title: "VikDash - AI-Native Marketing & Social Intelligence Platform",
  description: "Unified marketing analytics powered by Marko AI. Connect your ad platforms, social media, and e-commerce data in one intelligent dashboard.",
  keywords: "marketing analytics, social intelligence, AI dashboard, ad performance, ROAS, marketing insights",
  icons: {
    icon: '/vikdash-logo.png',
    apple: '/vikdash-logo.png',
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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
