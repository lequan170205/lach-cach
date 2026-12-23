import 'server-only';
import { businessErrorSchema } from '@shop/contracts';
import type { z } from 'zod';

// Without the slash that some hosts put at the end of addresses they generate.
const API_URL = (process.env.API_URL ?? 'http://localhost:4000').replace(
  /\/$/,
  '',
);
const API_KEY = process.env.API_KEY;
/** The API may sit behind a connection that hangs instead of failing. */
const TIMEOUT_MS = 10_000;

/** A 4xx answer. `code` is set when a business rule caused it. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
    readonly details?: unknown,
  ) {
    super(`API answered ${status}${code ? ` (${code})` : ''}`);
    this.name = 'ApiError';
  }
}

/** Every response is checked against the contract before the UI sees it. */
export async function api<Schema extends z.ZodType>(
  schema: Schema,
  path: string,
  {
    body,
    headers,
    method = body ? 'POST' : 'GET',
  }: { body?: unknown; headers?: Record<string, string>; method?: string } = {},
): Promise<z.infer<Schema>> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      ...(API_KEY ? { 'X-Api-Key': API_KEY } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const error = businessErrorSchema.safeParse(
      await response.json().catch(() => null),
    );
    throw new ApiError(response.status, error.data?.code, error.data?.details);
  }
  return schema.parse(
    response.status === 204 ? undefined : await response.json(),
  );
}
