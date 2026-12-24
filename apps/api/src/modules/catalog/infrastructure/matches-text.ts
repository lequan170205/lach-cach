import { and, sql, type SQL } from 'drizzle-orm';
import { products } from './catalog.schema.js';

const nameOf = sql`unaccent(${products.name} || ' ' || ${products.brand})`;

/**
 * What people call a product apart from its name: "linear", "gasket", "65%".
 * Every word follows a space, so that "pe" does not find "carpet". The layouts
 * of keycaps are left out: "75%" asks for a keyboard.
 */
const specsOf = sql`(select ' ' || concat_ws(' ',
  case ${products.kind}
    when 'keyboard-kit' then 'kits keyboards'
    when 'switch' then 'switches'
    when 'keycap-set' then 'keycaps sets'
  end,
  case when ${products.specs} -> 'silent' = 'true' then 'silent' end,
  case when ${products.specs} -> 'wireless' = 'true' then 'wireless bluetooth' end,
  string_agg(value #>> '{}', ' '),
  string_agg(replace(value #>> '{}', '-', ' '), ' '))
  from jsonb_path_query(${products.specs} - 'layouts', '$.** ? (@.type() == "string")') as value)`;

/** Without signs around them: people write "75%" and "(red)". */
const wordsOf = (text: string): string[] =>
  text
    .split(/\s+/)
    .map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter((word) => word !== '');

const every = (text: string, matches: (word: string) => SQL): SQL =>
  and(...wordsOf(text).map(matches)) ?? sql`false`;

const isInName = (word: string): SQL =>
  sql`${nameOf} ilike unaccent(${containing(word)})`;

const isInProduct = (word: string): SQL =>
  sql`(${isInName(word)} or ${specsOf} ilike ${containing(` ${word}`)})`;

/**
 * How much the name is like the search: 2 for the very words in that order, 1
 * for all of them. "cherry" means the brand, and not keycaps in that profile.
 */
export const likenessOfName = (text: string): SQL =>
  sql`case when ${isInName(text)} then 2 when ${every(text, isInName)} then 1 else 0 end`;

/** Has every word in its name, brand or specs. */
export const matchesText = (text: string): SQL => every(text, isInProduct);

/** Everything that a search can find a product by. */
export const searchable = sql<string>`lower(${nameOf} || ${specsOf})`;

/** Pattern for LIKE that takes every character of the text literally. */
export const containing = (text: string) =>
  `%${text.replace(/[\\%_]/g, '\\$&')}%`;
