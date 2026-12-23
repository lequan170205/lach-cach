import 'server-only';
import { staffSchema, type Session, type Staff } from '@shop/contracts';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { z } from 'zod';
import { api, ApiError } from '@/shared/api';
import { COOKIES_ARE_SECURE } from '@/shared/site-url';

const COOKIE = 'staff_session';
const COOKIE_PATH = '/quan-tri';
const LOGIN_PAGE = '/quan-tri/dang-nhap';

/** The browser sends it to the admin pages only, and scripts cannot read it. */
export async function startSession({ token, expiresAt }: Session) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: COOKIES_ARE_SECURE,
    path: COOKIE_PATH,
    expires: new Date(expiresAt),
  });
}

export async function forgetSession() {
  (await cookies()).delete({ name: COOKIE, path: COOKIE_PATH });
}

/**
 * Calls the API as whoever is logged in. The API decides what they may do; the
 * pages only leave out what it would refuse.
 */
export async function adminApi<Schema extends z.ZodType>(
  schema: Schema,
  path: string,
  options: { body?: unknown; method?: string } = {},
): Promise<z.infer<Schema>> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) redirect(LOGIN_PAGE);
  try {
    return await api(schema, path, {
      ...options,
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(LOGIN_PAGE);
    throw error;
  }
}

/** Asked once per request, however many components need it. */
export const getStaff = cache((): Promise<Staff> =>
  adminApi(staffSchema, '/admin/session'),
);
