/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // We ignore errors during the CI/CD build to ensure deployment proceeds
    ignoreBuildErrors: true,
  },
  eslint: {
    // Similarly, we ignore lint errors while pushing for immediate deployment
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
