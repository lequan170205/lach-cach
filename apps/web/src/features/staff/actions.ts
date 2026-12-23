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
    return { email, message: 'Nhập email và mật khẩu.' };
  }
  try {
    await startSession(
      await api(sessionSchema, '/admin/session', { body: credentials.data }),
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return { email, message: 'Email hoặc mật khẩu không đúng.' };
    }
    if (error instanceof ApiError && error.status === 429) {
      return { email, message: 'Sai quá nhiều lần. Đợi 15 phút rồi thử lại.' };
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
