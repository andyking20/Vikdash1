import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in or create your VikDash account. Access AI-powered marketing analytics, real-time social intelligence, and automated reports.",
  alternates: {
    canonical: 'https://vikdash.com/login',
  },
  openGraph: {
    title: "Login | VikDash",
    description: "Sign in or create your VikDash account to access AI-powered marketing intelligence.",
    url: 'https://vikdash.com/login',
  },
  twitter: {
    card: 'summary',
    title: 'Login | VikDash',
    description: 'Sign in or create your VikDash account to access AI-powered marketing intelligence.',
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
