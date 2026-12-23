import 'server-only';

const onVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** Where visitors reach the shop. Vercel tells; other hosts need SITE_URL. */
export const SITE_URL =
  process.env.SITE_URL ??
  (onVercel ? `https://${onVercel}` : 'http://localhost:3000');

/** Browsers send a secure cookie over HTTPS only. */
export const COOKIES_ARE_SECURE = SITE_URL.startsWith('https://');
