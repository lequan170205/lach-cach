import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { listParts } from '@/features/catalog/api';
import { SITE_URL } from '@/shared/site-url';

const pages = [
  ...['', '/san-pham', '/rap-phim'],
  ...['/giao-hang', '/doi-tra', '/bao-hanh', '/lien-he'],
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Keeps the build independent of a running API.
  await connection();
  const products = (await listParts()).map(({ slug }) => `/san-pham/${slug}`);
  return [...pages, ...products].map((path) => ({ url: `${SITE_URL}${path}` }));
}
