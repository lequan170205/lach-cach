import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/shared/site-url';

export default function robots(): MetadataRoute.Robots {
  return {
    // Carts and orders are kept out of search results by the pages themselves:
    // a search engine that may not read a page never sees that it should not
    // list it.
    rules: { userAgent: '*', allow: '/', disallow: '/quan-tri' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
