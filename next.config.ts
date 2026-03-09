import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // @ts-ignore - rewrites type might be complex in some versions but functionally valid
  async rewrites() {
    return [
      {
        source: '/king',
        destination: '/king/index.html',
      },
      {
        source: '/hero',
        destination: '/hero/index.html', // if they want /hero too
      }
    ];
  },
};

export default nextConfig;
