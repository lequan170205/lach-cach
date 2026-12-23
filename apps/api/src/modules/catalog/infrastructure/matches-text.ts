import { sql, type SQL } from 'drizzle-orm';
import { products } from './catalog.schema.js';

/** Ignores case and Vietnamese accents, so "suong" finds "Sương". */
export function matchesText(text: string): SQL {
  return sql`unaccent(${products.name} || ' ' || ${products.brand}) ilike unaccent(${containing(text)})`;
}

/** Pattern for LIKE that takes every character of the text literally. */
export const containing = (text: string) =>
  `%${text.replace(/[\\%_]/g, '\\$&')}%`;
