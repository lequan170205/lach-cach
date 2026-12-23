import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { listParts } from '@/features/catalog/api';
import { SITE_URL } from '@/shared/site-url';

const pages = [
  ...['', '/products', '/builder'],
  ...['/shipping', '/returns', '/warranty', '/contact'],
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Keeps the build independent of a running API.
  await connection();
  const products = (await listParts()).map(({ slug }) => `/products/${slug}`);
  return [...pages, ...products].map((path) => ({ url: `${SITE_URL}${path}` }));
}
