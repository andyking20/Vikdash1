import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/king/', '/_next/', '/login'],
      },
    ],
    sitemap: 'https://vikdash.com/sitemap.xml',
  };
}
