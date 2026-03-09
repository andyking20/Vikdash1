import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // @ts-ignore
  eslint: {
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    return [
      {
        source: '/king',
        destination: '/king/index.html',
      },
      {
        source: '/hero',
        destination: '/landing.html',
      }
    ];
  },
};

export default nextConfig;
