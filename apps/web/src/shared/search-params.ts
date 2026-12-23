import type { z } from 'zod';

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** A hand-edited or outdated URL counts as one without parameters. */
export function parseParams<Schema extends z.ZodType>(
  schema: Schema,
  raw: RawSearchParams,
): z.infer<Schema> {
  const single = Object.fromEntries(
    Object.entries(raw)
      .map(([key, value]) => [key, Array.isArray(value) ? value[0] : value])
      .filter(([, value]) => value !== ''),
  );
  const result = schema.safeParse(single);
  return result.success ? result.data : schema.parse({});
}

/** Leaves out empty values. */
export function toQuery(params: object): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}
