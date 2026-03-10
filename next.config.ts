/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    const kingPages = [
      'about', 'api-docs', 'blog', 'compliance', 'cookie-policy',
      'documentation', 'features', 'help-center', 'marko-ai',
      'pricing', 'privacy-policy', 'public-analyzer', 'reports',
      'workspaces', 'automated-reports'
    ];

    const rewrites = [
      {
        source: '/king',
        destination: '/king/index.html',
      },
      {
        source: '/hero',
        destination: '/landing.html',
      }
    ];

    kingPages.forEach(page => {
      rewrites.push({
        source: `/king/${page}`,
        destination: `/king/${page}.html`,
      });
      // Add root-level rewrites so vikdash.com/features goes to features.html
      rewrites.push({
        source: `/${page}`,
        destination: `/${page}.html`,
      });
    });

    return rewrites;
  },
};

export default nextConfig;
