'use server';

import { logInSchema, sessionSchema } from '@shop/contracts';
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
    return { email, message: 'Enter your email and password.' };
  }
  try {
    await startSession(
      await api(sessionSchema, '/admin/session', { body: credentials.data }),
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return { email, message: 'Wrong email or password.' };
    }
    if (error instanceof ApiError && error.status === 429) {
      return {
        email,
        message: 'Too many wrong attempts. Wait 15 minutes, then try again.',
      };
    }
    throw error;
  }
  redirect('/admin');
}

export async function logOut(): Promise<void> {
  await adminApi(z.undefined(), '/admin/session', { method: 'DELETE' });
  await forgetSession();
  redirect('/admin/login');
}
