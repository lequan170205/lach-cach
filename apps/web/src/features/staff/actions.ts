'use server';

import {
  DEMO_EMAILS,
  logInSchema,
  sessionSchema,
  STAFF_ROLES,
  type LogIn,
  type StaffRole,
} from '@shop/contracts';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { api, ApiError } from '@/shared/api';
import { adminApi, forgetSession, startSession } from './session';

export interface LogInState {
  email?: string;
  message?: string;
}

export async function logIn(
  _previous: LogInState,
  form: FormData,
): Promise<LogInState> {
  const email = String(form.get('email') ?? '');
  const credentials = logInSchema.safeParse({
    email,
    password: form.get('password'),
  });
  if (!credentials.success) {
    return { email, message: 'Nhập email và mật khẩu.' };
  }
  return { email, message: await start(credentials.data) };
}

/** The password stays on the server. Does nothing unless a demo is set up. */
export async function logInToDemo(role: StaffRole): Promise<void> {
  const password = process.env.DEMO_PASSWORD;
  if (!password) return;
  const email = DEMO_EMAILS[z.enum(STAFF_ROLES).parse(role)];
  const message = await start({ email, password });
  throw new Error(`Demo login failed: ${message}`);
}

/** @returns why it failed. On success it leaves for the admin pages. */
async function start(credentials: LogIn): Promise<string> {
  try {
    await startSession(
      await api(sessionSchema, '/admin/session', { body: credentials }),
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return 'Email hoặc mật khẩu không đúng.';
    }
    if (error instanceof ApiError && error.status === 429) {
      return 'Sai quá nhiều lần. Đợi 15 phút rồi thử lại.';
    }
    throw error;
  }
  redirect('/quan-tri');
}

export async function logOut(): Promise<void> {
  await adminApi(z.undefined(), '/admin/session', { method: 'DELETE' });
  await forgetSession();
  redirect('/quan-tri/dang-nhap');
}
